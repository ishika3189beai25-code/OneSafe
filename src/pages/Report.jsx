import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, Car, Check, CircleUser, Flame, HeartPulse, Info, LocateFixed, MapPin, Send, ShieldAlert, Trash2, Waves, X } from 'lucide-react';
import { EASE, Field, PageHero, Press, Reveal, Status } from '../components/ui.jsx';
import { useAuth, useData, useToast } from '../store.jsx';

const TYPES = [
  { v: 'Crime / Theft', icon: ShieldAlert }, { v: 'Road Accident', icon: Car }, { v: 'Fire', icon: Flame },
  { v: 'Medical Emergency', icon: HeartPulse }, { v: 'Flood / Natural Disaster', icon: Waves }, { v: 'Other Hazard', icon: Info },
];
const SEVERITY = [
  { v: 'low', label: 'Low', color: 'var(--blue)' },
  { v: 'moderate', label: 'Moderate', color: 'var(--amber)' },
  { v: 'critical', label: 'Critical', color: 'var(--sos)' },
];
const STAGES = ['Received', 'In review', 'Responder assigned', 'Resolved'];
const AFTER = [0, 12000, 40000, 100000];     // demo: status advances with time since filing

const stageOf = (r, now) => { const dt = now - new Date(r.createdAt).getTime(); return AFTER.reduce((s, t, i) => (dt >= t ? i : s), 0); };
const isPhone = (v) => { const d = v.replace(/\D/g, ''); return /^\+?[\d\s-]+$/.test(v) && d.length >= 10 && d.length <= 13; };

/* Downscale a photo so it fits comfortably in localStorage */
const toThumb = (file) => new Promise((resolve) => {
  const img = new Image();
  const url = URL.createObjectURL(file);
  img.onload = () => {
    const s = Math.min(1, 520 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    resolve(c.toDataURL('image/jpeg', 0.6));
  };
  img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
  img.src = url;
});

function Tracker({ stage }) {
  return (
    <div className="tracker" aria-label={`Status: ${STAGES[stage]}`}>
      <div className="tracker-rail"><motion.span className="tracker-fill" initial={false} animate={{ width: `${(stage / (STAGES.length - 1)) * 100}%` }} transition={{ duration: 0.9, ease: EASE }} /></div>
      <div className="tracker-dots">
        {STAGES.map((s, i) => (
          <div key={s} className={`tdot ${i <= stage ? 'on' : ''} ${i === stage ? 'now' : ''}`}>
            <motion.i initial={false} animate={{ scale: i === stage ? 1.2 : 1 }}>{i < stage && <Check size={10} strokeWidth={4} />}</motion.i>
            <span>{s}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Report() {
  const { session, account } = useAuth();
  const { reports, addReport, deleteReport } = useData();
  const toast = useToast();
  const sevId = useId();
  const fileRef = useRef(null);
  const [f, setF] = useState({ type: '', severity: 'moderate', location: '', description: '', contact: account().phone || '', anonymous: false, photo: null });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 3000); return () => clearInterval(t); }, []);
  const mine = reports.filter((r) => r.owner === session.email);

  const set = (k, v) => { setF((s) => ({ ...s, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); setStatus(null); };

  const locate = () => {
    if (!('geolocation' in navigator)) { toast.push('Location is not available on this device.', 'error'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { set('location', `Near ${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)}`); setLocating(false); },
      () => { toast.push('Could not get your location. Type it in instead.', 'error'); setLocating(false); },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const pickPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.push('Choose an image file.', 'error'); return; }
    set('photo', await toThumb(file));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!f.type) errs.type = 'Choose the type of incident.';
    if (f.location.trim().length < 3) errs.location = 'Enter a street, landmark or area.';
    if (f.description.trim().length < 10) errs.description = 'Describe what is happening in at least 10 characters.';
    if (!f.anonymous && f.contact.trim() && !isPhone(f.contact.trim())) errs.contact = 'Enter a valid phone number, or leave this blank.';
    setErrors(errs);
    if (Object.keys(errs).length) { setStatus({ type: 'error', text: 'Fix the highlighted fields and submit again.' }); return; }

    setBusy(true);
    await new Promise((r) => setTimeout(r, 900));
    const report = {
      id: `OS-${Date.now().toString(36).slice(-6).toUpperCase()}`,
      type: f.type, severity: f.severity, location: f.location.trim(), description: f.description.trim(),
      contact: f.anonymous ? '' : f.contact.trim(), anonymous: f.anonymous, photo: f.photo,
      owner: session.email, createdAt: new Date().toISOString(),
    };
    addReport(report);
    setBusy(false);
    setF({ type: '', severity: 'moderate', location: '', description: '', contact: account().phone || '', anonymous: false, photo: null });
    if (fileRef.current) fileRef.current.value = '';
    setStatus({ type: 'success', text: `Report ${report.id} saved on this device. Watch its status on the right. In a live deployment it would reach responders.` });
    toast.push(`Report ${report.id} submitted.`);
    setTimeout(() => setStatus(null), 8000);
  };

  return (
    <>
      <PageHero eyebrow="Incident reporting" title="Report an incident" tone="amber">
        Tell responders what happened, where, and how urgent it is. It takes under a minute, and you can stay anonymous.
      </PageHero>

      <section className="section tight">
        <div className="container grid grid-2 start">
          <Reveal>
            <div className="card">
              <h3>Incident details</h3>
              <p className="hint report-owner"><CircleUser size={15} /> Logged in as <strong>{session.email}</strong></p>
              <Status status={status} />
              <form className="form-grid" onSubmit={submit} noValidate>
                <Field label="Type of incident" error={errors.type}>
                  <div className="type-grid" role="radiogroup" aria-label="Type of incident">
                    {TYPES.map(({ v, icon: Icon }) => (
                      <motion.button key={v} type="button" role="radio" aria-checked={f.type === v} className={`type-tile ${f.type === v ? 'on' : ''}`} onClick={() => set('type', v)} whileHover={{ y: -3 }} whileTap={{ scale: 0.95 }}>
                        <Icon size={22} /><span>{v}</span>
                      </motion.button>
                    ))}
                  </div>
                </Field>

                <Field label="Severity">
                  <div className="severity" role="radiogroup" aria-label="Severity">
                    {SEVERITY.map((s) => (
                      <button key={s.v} type="button" role="radio" aria-checked={f.severity === s.v} className={f.severity === s.v ? 'on' : ''} onClick={() => set('severity', s.v)}>
                        {f.severity === s.v && <motion.span layoutId={`sev-${sevId}`} className="sev-bg" style={{ background: s.color }} transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
                        <span>{s.label}</span>
                      </button>
                    ))}
                  </div>
                </Field>

                <Field label="Location" id="location" error={errors.location} hint="Be as specific as possible. This is what responders will search for.">
                  <input id="location" value={f.location} onChange={(e) => set('location', e.target.value)} placeholder="Street, landmark, or area" />
                  <motion.button {...Press} type="button" className="btn btn-ghost btn-sm locate-btn" onClick={locate} disabled={locating}>
                    <LocateFixed size={16} className={locating ? 'spin' : ''} /> {locating ? 'Locating…' : 'Use my current location'}
                  </motion.button>
                </Field>

                <Field label="What’s happening" id="description" error={errors.description}>
                  <textarea id="description" value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="Briefly describe the incident…" maxLength={400} />
                  <span className="counter mono">{f.description.length}/400</span>
                </Field>

                <Field label="Photo evidence (optional)">
                  <input ref={fileRef} type="file" accept="image/*" id="photo" className="visually-hidden" onChange={pickPhoto} />
                  <AnimatePresence mode="wait" initial={false}>
                    {f.photo ? (
                      <motion.div key="p" className="photo-prev" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}>
                        <img src={f.photo} alt="Attached evidence preview" />
                        <button type="button" className="icon-btn" aria-label="Remove photo" onClick={() => { set('photo', null); if (fileRef.current) fileRef.current.value = ''; }}><X size={16} /></button>
                      </motion.div>
                    ) : (
                      <motion.label key="u" htmlFor="photo" className="dropzone" whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        <Camera size={22} /> <span>Add a photo</span>
                      </motion.label>
                    )}
                  </AnimatePresence>
                </Field>

                <button type="button" role="switch" aria-checked={f.anonymous} className="anon-row" onClick={() => set('anonymous', !f.anonymous)}>
                  <span><strong>Report anonymously</strong><small>Your name and phone number are not attached to this report.</small></span>
                  <span className={`switch ${f.anonymous ? 'on' : ''}`}><motion.span layout className="switch-knob" transition={{ type: 'spring', stiffness: 500, damping: 30 }} /></span>
                </button>

                <AnimatePresence initial={false}>
                  {!f.anonymous && (
                    <motion.div key="contact" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>
                      <Field label="Your contact number (optional)" id="contact" error={errors.contact}>
                        <input id="contact" type="tel" value={f.contact} onChange={(e) => set('contact', e.target.value)} placeholder="For responders to reach you back" />
                      </Field>
                    </motion.div>
                  )}
                </AnimatePresence>

                <motion.button {...Press} type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>
                  {busy ? <><span className="spinner" /> Sending…</> : <><Send size={18} /> Submit report</>}
                </motion.button>
              </form>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="card">
              <h3>Your reports</h3>
              <p className="hint">Saved in this browser for the demo. A live version would sync to a shared authority dashboard. Status advances over time so you can see the tracker work.</p>
              <ul className="report-list">
                <AnimatePresence initial={false} mode="popLayout">
                  {mine.map((r) => {
                    const sev = SEVERITY.find((s) => s.v === r.severity) || SEVERITY[1];
                    return (
                      <motion.li key={r.id} layout className="report" initial={{ opacity: 0, y: -24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 60 }} transition={{ type: 'spring', stiffness: 360, damping: 30 }}>
                        <div className="report-top">
                          <h4>{r.type} <span className="badge" style={{ '--b': sev.color }}>{sev.label}</span>{r.anonymous && <span className="badge anon">Anonymous</span>}</h4>
                          <button type="button" className="icon-btn" aria-label={`Delete report ${r.id}`} onClick={() => { deleteReport(r.id); toast.push('Report deleted.'); }}><Trash2 size={17} /></button>
                        </div>
                        <p className="loc"><MapPin size={14} /> {r.location}</p>
                        <p>{r.description}</p>
                        {r.photo && <img className="report-photo" src={r.photo} alt="Evidence attached to this report" />}
                        <Tracker stage={stageOf(r, now)} />
                        <p className="mono report-meta">{r.id}{r.contact ? ` · ${r.contact}` : ''}</p>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
                {mine.length === 0 && <li className="empty-state">No reports yet. Reports you submit will show up here.</li>}
              </ul>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
