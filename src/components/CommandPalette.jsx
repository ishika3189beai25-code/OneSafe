import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CornerDownLeft, Search } from 'lucide-react';
import { THEMES, useTheme } from '../store.jsx';

/* Ctrl/⌘ + K quick launcher: jump to a page, switch theme, call 112 */
export default function CommandPalette({ open, onClose }) {
  const nav = useNavigate();
  const { setTheme, toggleMode } = useTheme();
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const input = useRef(null);

  const items = useMemo(() => [
    { id: 'home', group: 'Go to', label: 'Home', run: () => nav('/') },
    { id: 'sos', group: 'Go to', label: 'SOS assistance', run: () => nav('/sos') },
    { id: 'report', group: 'Go to', label: 'Report an incident', run: () => nav('/report') },
    { id: 'alerts', group: 'Go to', label: 'Safety alerts', run: () => nav('/alerts') },
    { id: 'resources', group: 'Go to', label: 'Nearby resources map', run: () => nav('/resources') },
    { id: 'about', group: 'Go to', label: 'About & contact', run: () => nav('/about') },
    { id: 'login', group: 'Account', label: 'Log in', run: () => nav('/login') },
    { id: 'call', group: 'Action', label: 'Call 112 national emergency', run: () => { window.location.href = 'tel:112'; } },
    { id: 'mode', group: 'Action', label: 'Switch light / dark mode', run: toggleMode },
    ...THEMES.map((t) => ({ id: `t-${t.id}`, group: 'Theme', label: `${t.name} theme`, dot: t.a, run: () => setTheme(t.id) })),
  ], [nav, setTheme, toggleMode]);

  const list = useMemo(() => items.filter((i) => `${i.group} ${i.label}`.toLowerCase().includes(q.toLowerCase())), [items, q]);
  useEffect(() => { setIdx(0); }, [q]);
  useEffect(() => { if (open) { setQ(''); setTimeout(() => input.current?.focus(), 60); } }, [open]);

  const run = (item) => { if (!item) return; onClose(); setTimeout(item.run, 60); };
  const onKey = (e) => {
    if (e.key === 'Escape') onClose();
    if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(i + 1, list.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); }
    if (e.key === 'Enter') run(list[idx]);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="backdrop top" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
          <motion.div className="palette card" role="dialog" aria-modal="true" aria-label="Quick search" onKeyDown={onKey}
            initial={{ opacity: 0, y: -30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -16, scale: 0.98 }} transition={{ type: 'spring', stiffness: 340, damping: 28 }}>
            <div className="palette-input">
              <Search size={18} />
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search pages and actions…" aria-label="Search" />
              <kbd>Esc</kbd>
            </div>
            <ul className="palette-list">
              {list.length === 0 && <li className="palette-empty">Nothing matches “{q}”. Try “report”, “map” or a theme name.</li>}
              {list.map((it, i) => (
                <li key={it.id}>
                  <button type="button" className={`palette-item ${i === idx ? 'is-active' : ''}`} onMouseEnter={() => setIdx(i)} onClick={() => run(it)}>
                    {i === idx && <motion.span layoutId="pal-hl" className="pal-hl" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
                    <span className="pal-row">
                      {it.dot && <i className="pal-dot" style={{ background: it.dot }} />}
                      <span>{it.label}</span>
                      <small>{it.group}</small>
                      {i === idx && <CornerDownLeft size={14} />}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
