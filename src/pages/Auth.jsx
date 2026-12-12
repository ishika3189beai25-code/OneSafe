import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HardDrive, KeyRound, PhoneCall } from 'lucide-react';
import { EASE, Field, PasswordInput, Press, Status, rise, stagger } from '../components/ui.jsx';
import { useAuth } from '../store.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const isPhone = (v) => { const d = v.replace(/\D/g, ''); return /^\+?[\d\s-]+$/.test(v) && d.length >= 10 && d.length <= 13; };
const useNext = () => {
  const [p] = useSearchParams();
  const n = p.get('next');
  return n && /^\/[a-z-]*$/i.test(n) ? n : '/';
};

function Shell({ title, lead, children, aside }) {
  return (
    <section className="auth-section">
      <div className="container auth-shell">
        <motion.aside className="auth-aside" initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, ease: EASE }}>
          <span className="eyebrow">Account</span>
          <h1>{aside.title}</h1>
          <p>{aside.text}</p>
          <motion.ul className="auth-points" variants={stagger} initial="hidden" animate="show">
            <motion.li variants={rise}><PhoneCall size={19} /><span>SOS and emergency numbers work without an account. <Link to="/sos">Open SOS</Link></span></motion.li>
            <motion.li variants={rise}><HardDrive size={19} /><span>This is a demo build. Your account and reports are stored only in this browser.</span></motion.li>
            <motion.li variants={rise}><KeyRound size={19} /><span>Do not reuse a real password from another site.</span></motion.li>
          </motion.ul>
        </motion.aside>
        <motion.div className="auth-panel card" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.1, ease: EASE }}>
          <h2>{title}</h2>
          <p>{lead}</p>
          {children}
        </motion.div>
      </div>
    </section>
  );
}

export function Login() {
  const { session, login } = useAuth();
  const next = useNext();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '', remember: false });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(params.get('next') ? { type: 'info', text: 'Log in to continue. SOS and emergency numbers work without an account.' } : null);
  const [busy, setBusy] = useState(false);
  if (session && !busy) return <Navigate to={next} replace />;
  const set = (k, v) => { setF((s) => ({ ...s, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); setStatus(null); };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!EMAIL_RE.test(f.email.trim())) errs.email = 'Enter a valid email address.';
    if (!f.password) errs.password = 'Enter your password.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const res = await login(f);
    if (!res.ok) { setBusy(false); setStatus({ type: 'error', text: res.error }); setF((s) => ({ ...s, password: '' })); return; }
    setStatus({ type: 'success', text: `Welcome back, ${res.user.name.split(' ')[0]}. Taking you in…` });
    setTimeout(() => nav(next, { replace: true }), 700);
  };

  return (
    <Shell title="Log in" lead="Enter your email and password to continue." aside={{ title: 'Welcome back', text: 'Log in to pick up where you left off.' }}>
      <Status status={status} />
      <form className="form-grid" onSubmit={submit} noValidate>
        <Field label="Email" id="email" error={errors.email}><input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={f.email} onChange={(e) => set('email', e.target.value)} /></Field>
        <Field label="Password" id="password" error={errors.password}><PasswordInput id="password" autoComplete="current-password" value={f.password} onChange={(e) => set('password', e.target.value)} /></Field>
        <label className="check"><input type="checkbox" checked={f.remember} onChange={(e) => set('remember', e.target.checked)} /> Keep me logged in on this device</label>
        <motion.button {...Press} type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>{busy ? <><span className="spinner" /> Logging in…</> : 'Log in'}</motion.button>
      </form>
      <p className="auth-switch">New to OneSafe? <Link to={params.get('next') ? `/signup?next=${encodeURIComponent(params.get('next'))}` : '/signup'}>Create an account</Link></p>
    </Shell>
  );
}

const score = (pw) => [pw.length >= 8, /[a-z]/.test(pw) && /[A-Z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw) || pw.length >= 12].filter(Boolean).length;
const LEVELS = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
const COLORS = ['var(--line)', 'var(--sos)', 'var(--amber)', 'var(--blue)', 'var(--green)'];

export function Signup() {
  const { session, signup } = useAuth();
  const next = useNext();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', confirm: '', terms: false });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  if (session && !busy) return <Navigate to={next} replace />;
  const set = (k, v) => { setF((s) => ({ ...s, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); setStatus(null); };
  const lvl = f.password ? score(f.password) : 0;

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (f.name.trim().length < 2) errs.name = 'Enter your full name.';
    if (!EMAIL_RE.test(f.email.trim())) errs.email = 'Enter a valid email address.';
    if (f.phone.trim() && !isPhone(f.phone.trim())) errs.phone = 'Enter a valid phone number, or leave this blank.';
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) errs.password = 'Use at least 8 characters, with a letter and a number.';
    if (f.confirm !== f.password) errs.confirm = 'Passwords do not match.';
    setErrors(errs);
    if (!f.terms) setStatus({ type: 'error', text: 'Tick the box to confirm you understand this is a demo build.' });
    if (Object.keys(errs).length || !f.terms) return;
    setBusy(true);
    const res = await signup(f);
    if (!res.ok) {
      setBusy(false);
      if (res.field) setErrors({ [res.field]: res.error }); else setStatus({ type: 'error', text: res.error });
      return;
    }
    setStatus({ type: 'success', text: 'Account created. Taking you in…' });
    setTimeout(() => nav(next, { replace: true }), 900);
  };

  return (
    <Shell title="Create your account" lead="It takes under a minute." aside={{ title: 'Join OneSafe', text: 'Keep your details ready so reporting an incident takes seconds.' }}>
      <Status status={status} />
      <form className="form-grid" onSubmit={submit} noValidate>
        <Field label="Full name" id="name" error={errors.name}><input id="name" autoComplete="name" value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label="Email" id="email" error={errors.email}><input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={f.email} onChange={(e) => set('email', e.target.value)} /></Field>
        <Field label="Phone number (optional)" id="phone" error={errors.phone}><input id="phone" type="tel" autoComplete="tel" placeholder="So responders can reach you" value={f.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
        <Field label="Password" id="password" error={errors.password} hint={f.password ? LEVELS[lvl] : 'Use 8+ characters with a letter and a number.'}>
          <PasswordInput id="password" autoComplete="new-password" value={f.password} onChange={(e) => set('password', e.target.value)} />
          <div className="strength" aria-hidden="true">
            {[1, 2, 3, 4].map((i) => <motion.span key={i} animate={{ background: i <= lvl ? COLORS[lvl] : 'var(--line)', scaleY: i <= lvl ? 1.4 : 1 }} transition={{ duration: 0.3 }} />)}
          </div>
        </Field>
        <Field label="Confirm password" id="confirm" error={errors.confirm}><PasswordInput id="confirm" autoComplete="new-password" value={f.confirm} onChange={(e) => set('confirm', e.target.value)} /></Field>
        <label className="check"><input type="checkbox" checked={f.terms} onChange={(e) => set('terms', e.target.checked)} /> I understand this is a demo and my details are stored only in this browser.</label>
        <motion.button {...Press} type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>{busy ? <><span className="spinner" /> Creating…</> : 'Create account'}</motion.button>
      </form>
      <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
    </Shell>
  );
}
