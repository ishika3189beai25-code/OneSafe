import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/* ---------- storage helpers (same keys as the original build, so old accounts still work) ---------- */
const read = (key, fallback, area = localStorage) => {
  try { const raw = area.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
};
const write = (key, value, area = localStorage) => {
  try { area.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
};
const KEYS = {
  users: 'onesafe.users', session: 'onesafe.session', reports: 'onesafe.reports',
  contacts: 'onesafe.contacts', theme: 'onesafe.theme', mode: 'onesafe.mode', sosLog: 'onesafe.sosLog',
};

/* ================= THEME ================= */
export const THEMES = [
  { id: 'harbor', name: 'Harbor', a: '#3d8bff', b: '#22d3ee' },
  { id: 'beacon', name: 'Beacon', a: '#ff4d5e', b: '#ff9f43' },
  { id: 'verdant', name: 'Verdant', a: '#22c58b', b: '#a3e635' },
  { id: 'dusk', name: 'Dusk', a: '#8b5cf6', b: '#ec4899' },
  { id: 'solar', name: 'Solar', a: '#f5a524', b: '#ff6b35' },
];
const ThemeCtx = createContext(null);
function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => read(KEYS.theme, 'harbor'));
  const [mode, setMode] = useState(() => read(KEYS.mode, 'dark'));
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('theme-anim');                 // lets every colour glide to its new value
    root.dataset.theme = theme;
    root.dataset.mode = mode;
    write(KEYS.theme, theme); write(KEYS.mode, mode);
    const t = setTimeout(() => root.classList.remove('theme-anim'), 700);
    return () => clearTimeout(t);
  }, [theme, mode]);
  const value = useMemo(() => ({
    theme, setTheme, mode, setMode, toggleMode: () => setMode((m) => (m === 'dark' ? 'light' : 'dark')),
  }), [theme, mode]);
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}
export const useTheme = () => useContext(ThemeCtx);

/* ================= TOASTS ================= */
const ToastCtx = createContext(null);
function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, type = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);
  const value = useMemo(() => ({ toasts, push }), [toasts, push]);
  return <ToastCtx.Provider value={value}>{children}</ToastCtx.Provider>;
}
export const useToast = () => useContext(ToastCtx);

/* ================= AUTH (demo only: stored in this browser) ================= */
const randomSalt = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
async function hashPassword(password, salt) {
  if (crypto?.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${password}`));
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `x${btoa(encodeURIComponent(`${salt}:${password}`))}`;
}
const AuthCtx = createContext(null);
function AuthProvider({ children }) {
  const [session, setSession] = useState(() => read(KEYS.session, null, localStorage) || read(KEYS.session, null, sessionStorage));

  const startSession = (user, remember) => {
    localStorage.removeItem(KEYS.session); sessionStorage.removeItem(KEYS.session);
    const s = { name: user.name, email: user.email };
    write(KEYS.session, s, remember ? localStorage : sessionStorage);
    setSession(s);
  };

  const signup = async ({ name, email, phone, password }) => {
    const users = read(KEYS.users, {});
    const key = email.trim().toLowerCase();
    if (users[key]) return { ok: false, field: 'email', error: 'An account with this email already exists. Log in instead.' };
    const salt = randomSalt();
    const user = { name: name.trim(), email: key, phone: phone.trim(), salt, hash: await hashPassword(password, salt), createdAt: new Date().toISOString() };
    users[key] = user;
    if (!write(KEYS.users, users)) return { ok: false, error: 'Could not save your account. Browser storage is full or blocked.' };
    startSession(user, true);
    return { ok: true, user };
  };

  const login = async ({ email, password, remember }) => {
    const user = read(KEYS.users, {})[email.trim().toLowerCase()];
    const hash = user ? await hashPassword(password, user.salt) : null;
    if (!user || hash !== user.hash) return { ok: false, error: 'Email or password is incorrect.' };
    startSession(user, remember);
    return { ok: true, user };
  };

  const logout = () => {
    localStorage.removeItem(KEYS.session); sessionStorage.removeItem(KEYS.session);
    setSession(null);
  };

  const account = () => (session ? read(KEYS.users, {})[session.email] || {} : {});

  const updateProfile = ({ name, phone }) => {
    const users = read(KEYS.users, {});
    if (!users[session.email]) return { ok: false, error: 'Account not found on this device.' };
    users[session.email] = { ...users[session.email], name, phone };
    if (!write(KEYS.users, users)) return { ok: false, error: 'Could not save. Browser storage is full or blocked.' };
    const area = read(KEYS.session, null, localStorage) ? localStorage : sessionStorage;
    const next = { ...session, name };
    write(KEYS.session, next, area);
    setSession(next);
    return { ok: true };
  };

  const deleteAccount = () => {
    const users = read(KEYS.users, {});
    delete users[session.email];
    write(KEYS.users, users);
    write(KEYS.reports, read(KEYS.reports, []).filter((r) => r.owner !== session.email));
    logout();
  };

  const value = { session, signup, login, logout, account, updateProfile, deleteAccount };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => useContext(AuthCtx);

/* ================= REPORTS + TRUSTED CONTACTS ================= */
const DataCtx = createContext(null);
function DataProvider({ children }) {
  const [reports, setReports] = useState(() => read(KEYS.reports, []));
  const [contacts, setContacts] = useState(() => read(KEYS.contacts, []));
  useEffect(() => { write(KEYS.reports, reports.slice(0, 100)); }, [reports]);
  useEffect(() => { write(KEYS.contacts, contacts); }, [contacts]);

  const value = useMemo(() => ({
    reports, contacts,
    addReport: (r) => setReports((list) => [r, ...list]),
    deleteReport: (id) => setReports((list) => list.filter((r) => r.id !== id)),
    addContact: (c) => setContacts((list) => [...list, { id: Math.random().toString(36).slice(2), ...c }].slice(0, 5)),
    removeContact: (id) => setContacts((list) => list.filter((c) => c.id !== id)),
    logSOS: (entry) => write(KEYS.sosLog, [entry, ...read(KEYS.sosLog, [])].slice(0, 10)),
  }), [reports, contacts]);
  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}
export const useData = () => useContext(DataCtx);

export function AppProviders({ children }) {
  return (
    <ThemeProvider><ToastProvider><AuthProvider><DataProvider>{children}</DataProvider></AuthProvider></ToastProvider></ThemeProvider>
  );
}
