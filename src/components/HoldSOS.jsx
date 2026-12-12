import { useEffect, useRef, useState } from 'react';
import { animate, motion } from 'framer-motion';
import { Check, Phone, Share2, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useData } from '../store.jsx';
import { Modal, Press } from './ui.jsx';

const HOLD = 1800;                       // ms the button must be held
const C = 2 * Math.PI * 92;              // progress ring circumference
const STEPS = [
  'Capturing your location',
  'Alerting the nearest responders',
  'Notifying your trusted contacts',
  'Responders acknowledged',
];

/* The dispatch sequence shown after the hold completes */
function Sequence({ open, onClose }) {
  const { contacts, logSOS } = useData();
  const [step, setStep] = useState(0);
  const [coords, setCoords] = useState(null);
  const [geoNote, setGeoNote] = useState('');
  const [secs, setSecs] = useState(0);

  useEffect(() => {
    if (!open) return undefined;
    setStep(0); setCoords(null); setGeoNote(''); setSecs(0);
    const entry = { time: new Date().toISOString(), coords: null };
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const c = { lat: +pos.coords.latitude.toFixed(5), lng: +pos.coords.longitude.toFixed(5) };
          entry.coords = c; setCoords(c); logSOS(entry);
        },
        () => { setGeoNote('Location blocked or unavailable. Share a landmark when you call.'); logSOS(entry); },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
      );
    } else { setGeoNote('Location is not available on this device.'); logSOS(entry); }
    const timers = [1000, 2300, 3700].map((t, i) => setTimeout(() => setStep(i + 1), t));
    const clock = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => { timers.forEach(clearTimeout); clearInterval(clock); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const mapUrl = coords ? `https://maps.google.com/?q=${coords.lat},${coords.lng}` : '';
  const msg = `SOS from OneSafe: I need help.${mapUrl ? ` My location: ${mapUrl}` : ' I could not capture my location.'}`;
  const sms = contacts.length ? `sms:${contacts.map((c) => c.phone.replace(/\s/g, '')).join(',')}?body=${encodeURIComponent(msg)}` : null;
  const done = step >= STEPS.length - 1;
  const clock = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;

  return (
    <Modal open={open} onClose={onClose} label="SOS dispatch" wide>
      <div className="seq-head">
        <span className="live-dot" /> <strong>SOS active</strong>
        <span className="mono seq-clock">{clock}</span>
      </div>
      <p className="seq-sub">This is a demo build, so no real responder is alerted. Call 112 for a real emergency.</p>

      <ol className="seq-steps">
        {STEPS.map((s, i) => {
          const state = i < step || (i === step && done && i === STEPS.length - 1) ? 'done' : i === step ? 'active' : 'wait';
          return (
            <motion.li key={s} className={`seq-step ${state}`} initial={{ opacity: 0, x: -20 }} animate={{ opacity: state === 'wait' ? 0.45 : 1, x: 0 }} transition={{ delay: i * 0.12, duration: 0.5 }}>
              <span className="seq-ico">
                {state === 'done' ? <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }}><Check size={15} strokeWidth={3} /></motion.span>
                  : state === 'active' ? <span className="spinner" /> : <i />}
              </span>
              <span>{s}</span>
            </motion.li>
          );
        })}
      </ol>

      <div className="seq-loc mono" aria-live="polite">
        {coords ? `Location captured: ${coords.lat}, ${coords.lng}` : geoNote || 'Getting your location…'}
      </div>

      <div className="seq-contacts">
        <Users size={16} />
        {contacts.length ? contacts.map((c) => <span key={c.id} className="pill">{c.name}</span>)
          : <span>No trusted contacts yet. <Link to="/sos" onClick={onClose}>Add some on the SOS page</Link>.</span>}
      </div>

      <div className="modal-actions">
        <motion.a {...Press} href="tel:112" className="btn btn-sos"><Phone size={17} /> Call 112</motion.a>
        <motion.a {...Press} href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer" className="btn btn-primary"><Share2 size={17} /> WhatsApp</motion.a>
        {sms && <motion.a {...Press} href={sms} className="btn btn-ghost">Text contacts</motion.a>}
        <motion.button {...Press} type="button" className="btn btn-ghost" onClick={onClose}>{done ? 'Close' : "I'm safe, cancel"}</motion.button>
      </div>
    </Modal>
  );
}

/* Hold-to-send SOS beacon: the hold prevents accidental alerts */
export default function HoldSOS() {
  const [p, setP] = useState(0);
  const [open, setOpen] = useState(false);
  const pr = useRef(0), raf = useRef(0), t0 = useRef(0), holding = useRef(false), decay = useRef(null);
  const set = (v) => { pr.current = v; setP(v); };

  const tick = () => {
    const v = Math.min(1, (performance.now() - t0.current) / HOLD);
    set(v);
    if (v >= 1) { holding.current = false; navigator.vibrate?.([120, 60, 120]); setOpen(true); }
    else raf.current = requestAnimationFrame(tick);
  };
  const begin = () => {
    if (holding.current || open) return;
    decay.current?.stop();
    holding.current = true;
    t0.current = performance.now() - pr.current * HOLD;
    raf.current = requestAnimationFrame(tick);
  };
  const cancel = () => {
    if (!holding.current) return;
    holding.current = false;
    cancelAnimationFrame(raf.current);
    decay.current = animate(pr.current, 0, { duration: 0.4, ease: 'easeOut', onUpdate: set });
  };
  useEffect(() => () => { cancelAnimationFrame(raf.current); decay.current?.stop(); }, []);

  return (
    <div className="sos-wrap">
      <div className="sos-stage">
        <span className="sos-ring" /><span className="sos-ring" /><span className="sos-ring" />
        <svg className="sos-progress" viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="92" className="sos-track" />
          <circle cx="100" cy="100" r="92" className="sos-arc" strokeDasharray={C} strokeDashoffset={C * (1 - p)} transform="rotate(-90 100 100)" />
        </svg>
        <button type="button" className="sos-button" style={{ transform: `scale(${1 + p * 0.06})` }}
          aria-label="SOS. Press and hold for two seconds to send an alert"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); begin(); }}
          onPointerUp={cancel} onPointerCancel={cancel} onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) begin(); } }}
          onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') cancel(); }}>
          <span className="sos-sweep" />
          <span className="sos-text">SOS</span>
          <span className="sub">{p > 0 ? 'Keep holding…' : 'Hold 2 sec'}</span>
        </button>
      </div>
      <p className="sos-hint">Press and hold to send. Keyboard users can hold Space.</p>
      <Sequence open={open} onClose={() => { setOpen(false); set(0); }} />
    </div>
  );
}
