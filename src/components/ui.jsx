import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, animate, motion, useInView } from 'framer-motion';
import { Eye, EyeOff, ShieldCheck, X } from 'lucide-react';
import { useToast } from '../store.jsx';

export const EASE = [0.16, 1, 0.3, 1];
/* set once the intro curtain has played, so later visits to Home animate straight away */
export const intro = { played: false };

/* Brand mark */
export function Logo({ size = 22 }) {
  return (
    <span className="brand-mark" style={{ width: size * 1.7, height: size * 1.7 }}>
      <ShieldCheck size={size} strokeWidth={2.2} />
    </span>
  );
}

/* Scroll-triggered reveal (used once per block, not per element) */
export function Reveal({ children, delay = 0, y = 28, className = '', as = 'div' }) {
  const Tag = motion[as];
  return (
    <Tag className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-70px' }} transition={{ duration: 0.8, delay, ease: EASE }}>
      {children}
    </Tag>
  );
}

/* Staggered group: parent + child variants */
export const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.09 } } };
export const rise = { hidden: { opacity: 0, y: 26 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } } };

/* Number that counts up when it scrolls into view */
export function Counter({ to, decimals = 0, suffix = '', duration = 1.8 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  const [v, setV] = useState(0);
  const prev = useRef(0);                      // later changes animate from the last shown value
  useEffect(() => {
    if (!inView) return undefined;
    const c = animate(prev.current, to, { duration, ease: EASE, onUpdate: (n) => { prev.current = n; setV(n); } });
    return () => c.stop();
  }, [inView, to, duration]);
  return <span ref={ref}>{v.toFixed(decimals)}{suffix}</span>;
}

/* Card with a cursor-following spotlight and spring lift */
export function Spotlight({ children, className = '', tone, ...rest }) {
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  return (
    <motion.div className={`card spot ${tone ? `tone-${tone}` : ''} ${className}`} onMouseMove={move}
      whileHover={{ y: -6 }} transition={{ type: 'spring', stiffness: 320, damping: 22 }} {...rest}>
      {children}
    </motion.div>
  );
}

/* Spring-pressed button wrapper for <button> and router links alike */
export const Press = { whileHover: { scale: 1.035 }, whileTap: { scale: 0.96 }, transition: { type: 'spring', stiffness: 420, damping: 22 } };

/* Section heading */
export function Head({ eyebrow, title, children }) {
  return (
    <Reveal className="section-head">
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h2>{title}</h2>
      {children && <p>{children}</p>}
    </Reveal>
  );
}

/* Page hero for inner pages */
export function PageHero({ eyebrow, title, children, tone = 'accent' }) {
  return (
    <section className="page-hero">
      <div className="container">
        <motion.span className="eyebrow" style={{ color: `var(--${tone})` }} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: EASE }}>{eyebrow}</motion.span>
        <motion.h1 initial={{ opacity: 0, y: 30, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.9, delay: 0.08, ease: EASE }}>{title}</motion.h1>
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.22, ease: EASE }}>{children}</motion.p>
      </div>
    </section>
  );
}

/* Modal with backdrop, Esc to close, focus on open, scroll lock */
export function Modal({ open, onClose, children, label, wide }) {
  const card = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    document.body.style.overflow = 'hidden';
    const key = (e) => { if (e.key === 'Escape') closeRef.current?.(); };
    window.addEventListener('keydown', key);
    const t = setTimeout(() => card.current?.querySelector('input, button, a')?.focus(), 80);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', key);
      clearTimeout(t);
      prev?.focus?.();
    };
  }, [open]);
  // portal: a transformed/filtered page wrapper would otherwise trap position:fixed
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
          <motion.div ref={card} role="dialog" aria-modal="true" aria-label={label} className={`card modal ${wide ? 'wide' : ''}`}
            initial={{ opacity: 0, y: 40, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }} transition={{ type: 'spring', stiffness: 300, damping: 28 }}>
            {onClose && <button type="button" className="icon-btn modal-x" onClick={onClose} aria-label="Close"><X size={18} /></button>}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/* Form field with animated inline error */
export function Field({ label, error, hint, children, id }) {
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      {label && <label htmlFor={id}>{label}</label>}
      <motion.div animate={error ? { x: [0, -7, 7, -5, 5, 0] } : { x: 0 }} transition={{ duration: 0.4 }}>{children}</motion.div>
      <AnimatePresence initial={false}>
        {error ? (
          <motion.span key="e" className="field-error" role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>{error}</motion.span>
        ) : hint ? <span key="h" className="hint">{hint}</span> : null}
      </AnimatePresence>
    </div>
  );
}

export function PasswordInput({ id, value, onChange, autoComplete, invalid }) {
  const [show, setShow] = useState(false);
  return (
    <div className="input-wrap">
      <input id={id} type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} aria-invalid={invalid || undefined} />
      <button type="button" className="pw-toggle" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

/* Form-level status banner */
export function Status({ status }) {
  return (
    <AnimatePresence initial={false}>
      {status && (
        <motion.div key={status.text} className={`form-status ${status.type}`} role="alert"
          initial={{ opacity: 0, height: 0, marginBottom: 0 }} animate={{ opacity: 1, height: 'auto', marginBottom: 16 }} exit={{ opacity: 0, height: 0, marginBottom: 0 }}>
          {status.text}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* Toast stack */
export function Toasts() {
  const { toasts } = useToast();
  return (
    <div className="toast-region" role="status" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} layout className={`toast ${t.type === 'error' ? 'is-error' : ''}`}
            initial={{ opacity: 0, y: 30, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 60 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}>
            {t.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* Chips that share a sliding highlight */
export function Chips({ options, value, onChange, name }) {
  const uid = useId();
  return (
    <div className="chips" role="tablist" aria-label={name}>
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={value === o.value} className={`chip ${value === o.value ? 'is-on' : ''}`} onClick={() => onChange(o.value)}>
          {value === o.value && <motion.span layoutId={`chip-${uid}`} className="chip-bg" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
          <span className="chip-label">{o.label}{o.count != null && <em>{o.count}</em>}</span>
        </button>
      ))}
    </div>
  );
}
