import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { Check, ChevronDown, FileWarning, LogOut, Menu, Moon, Palette, Phone, Search, Sun, UserPen, X } from 'lucide-react';
import { THEMES, useAuth, useData, useTheme, useToast } from '../store.jsx';
import { EASE, Field, Logo, Modal, Press, Status } from './ui.jsx';

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/sos', label: 'SOS' },
  { to: '/report', label: 'Report' },
  { to: '/alerts', label: 'Alerts' },
  { to: '/resources', label: 'Resources' },
  { to: '/about', label: 'About' },
];

function useClickAway(ref, handler) {
  useEffect(() => {
    const fn = (e) => { if (ref.current && !ref.current.contains(e.target)) handler(); };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, [ref, handler]);
}

const pop = {
  initial: { opacity: 0, y: -10, scale: 0.95 }, animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -8, scale: 0.97 }, transition: { duration: 0.22, ease: EASE },
};

/* Accent theme + light/dark picker */
function ThemePicker() {
  const { theme, setTheme, mode, toggleMode } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickAway(ref, () => setOpen(false));
  return (
    <div className="pop-wrap" ref={ref}>
      <motion.button type="button" className="icon-btn" aria-label="Change colour theme" aria-expanded={open} onClick={() => setOpen((o) => !o)} whileTap={{ scale: 0.9, rotate: -12 }}>
        <Palette size={19} />
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.div className="popover theme-pop" {...pop}>
            <strong>Accent colour</strong>
            <div className="swatches">
              {THEMES.map((t) => (
                <motion.button key={t.id} type="button" className="swatch" aria-label={t.name} aria-pressed={theme === t.id}
                  style={{ background: `linear-gradient(135deg, ${t.a}, ${t.b})` }} onClick={() => setTheme(t.id)} whileHover={{ scale: 1.12 }} whileTap={{ scale: 0.9 }}>
                  {theme === t.id && <motion.span layoutId="swatch-ring" className="swatch-ring" transition={{ type: 'spring', stiffness: 400, damping: 28 }} />}
                  {theme === t.id && <Check size={16} strokeWidth={3} />}
                </motion.button>
              ))}
            </div>
            <button type="button" className="mode-switch" onClick={toggleMode} aria-label="Toggle light and dark mode">
              <span>{mode === 'dark' ? 'Dark mode' : 'Light mode'}</span>
              <span className={`switch ${mode === 'light' ? 'on' : ''}`}>
                <motion.span layout className="switch-knob" transition={{ type: 'spring', stiffness: 500, damping: 30 }}>
                  {mode === 'dark' ? <Moon size={12} /> : <Sun size={12} />}
                </motion.span>
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* Edit name / phone, or delete the account */
function ProfileModal({ open, onClose }) {
  const { session, account, updateProfile, deleteAccount } = useAuth();
  const toast = useToast();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const nav = useNavigate();

  useEffect(() => {
    if (open) { setName(session?.name || ''); setPhone(account().phone || ''); setErrors({}); setStatus(null); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (name.trim().length < 2) errs.name = 'Enter your full name.';
    const digits = phone.replace(/\D/g, '');
    if (phone.trim() && !(/^\+?[\d\s-]+$/.test(phone) && digits.length >= 10 && digits.length <= 13)) errs.phone = 'Enter a valid phone number, or leave this blank.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const res = updateProfile({ name: name.trim(), phone: phone.trim() });
    if (!res.ok) { setStatus({ type: 'error', text: res.error }); return; }
    onClose(); toast.push('Profile updated.');
  };

  return (
    <Modal open={open} onClose={onClose} label="Your profile">
      <h3>Your profile</h3>
      <Status status={status} />
      <form className="form-grid" onSubmit={submit} noValidate>
        <Field label="Email" id="pf-email" hint="Email is your login and can't be changed in this demo.">
          <input id="pf-email" value={session?.email || ''} disabled />
        </Field>
        <Field label="Full name" id="pf-name" error={errors.name}>
          <input id="pf-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </Field>
        <Field label="Phone number (optional)" id="pf-phone" error={errors.phone}>
          <input id="pf-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
        </Field>
        <div className="modal-actions">
          <motion.button {...Press} type="submit" className="btn btn-primary">Save changes</motion.button>
          <motion.button {...Press} type="button" className="btn btn-ghost" onClick={onClose}>Cancel</motion.button>
        </div>
      </form>
      <button type="button" className="link-danger" onClick={() => {
        if (!window.confirm('Delete your account and all your reports? This cannot be undone.')) return;
        deleteAccount(); onClose(); nav('/');
      }}>Delete my account</button>
    </Modal>
  );
}

function UserMenu() {
  const { session, logout } = useAuth();
  const { reports } = useData();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState(false);
  const ref = useRef(null);
  useClickAway(ref, () => setOpen(false));
  const mine = reports.filter((r) => r.owner === session.email).length;
  return (
    <div className="pop-wrap" ref={ref}>
      <button type="button" className="user-toggle" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="avatar">{session.name.charAt(0).toUpperCase()}</span>
        <span className="user-first">{session.name.split(' ')[0]}</span>
        <ChevronDown size={15} className={open ? 'flip' : ''} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="popover user-pop" {...pop}>
            <div className="user-head"><strong>{session.name}</strong><span>{session.email}</span></div>
            <Link to="/report" onClick={() => setOpen(false)}><FileWarning size={17} /> My reports <em className="count">{mine}</em></Link>
            <button type="button" onClick={() => { setOpen(false); setProfile(true); }}><UserPen size={17} /> Profile</button>
            <button type="button" className="danger" onClick={() => { logout(); setOpen(false); toast.push('Logged out.'); }}><LogOut size={17} /> Log out</button>
          </motion.div>
        )}
      </AnimatePresence>
      <ProfileModal open={profile} onClose={() => setProfile(false)} />
    </div>
  );
}

export default function Navbar({ onPalette }) {
  const { session } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const loc = useLocation();
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 12));
  useEffect(() => setOpen(false), [loc.pathname]);

  return (
    <>
      <motion.header className={`site-header ${scrolled ? 'is-scrolled' : ''}`} initial={{ y: -90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.9, delay: 0.1, ease: EASE }}>
        <div className="container header-row">
          <Link to="/" className="brand"><Logo /> <span>OneSafe</span></Link>

          <nav className="nav-links" aria-label="Main">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.to === '/'} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                {({ isActive }) => (<>
                  {isActive && <motion.span layoutId="nav-pill" className="nav-pill" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                  <span className="nav-text">{l.label}</span>
                </>)}
              </NavLink>
            ))}
          </nav>

          <div className="header-tools">
            <button type="button" className="search-btn" onClick={onPalette} aria-label="Open quick search">
              <Search size={16} /> <span>Search</span> <kbd>Ctrl K</kbd>
            </button>
            <ThemePicker />
            {session ? <UserMenu /> : <Link to="/login" className="btn btn-ghost btn-sm login-link">Log in</Link>}
            <motion.a {...Press} href="tel:112" className="btn btn-sos btn-sm nav-cta"><Phone size={15} /> 112</motion.a>
            <button type="button" className="icon-btn burger" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div className="drawer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.nav initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } } }}>
              {[...LINKS, ...(session ? [] : [{ to: '/login', label: 'Log in' }])].map((l) => (
                <motion.div key={l.to} variants={{ hidden: { opacity: 0, x: -30 }, show: { opacity: 1, x: 0 } }}>
                  <NavLink to={l.to} end={l.to === '/'} className="drawer-link">{l.label}</NavLink>
                </motion.div>
              ))}
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
