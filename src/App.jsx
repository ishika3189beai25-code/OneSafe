import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import Background from './components/Background.jsx';
import CommandPalette from './components/CommandPalette.jsx';
import Footer from './components/Footer.jsx';
import Navbar from './components/Navbar.jsx';
import { EASE, Logo, Toasts, intro } from './components/ui.jsx';
import { useAuth } from './store.jsx';
import About from './pages/About.jsx';
import Alerts from './pages/Alerts.jsx';
import Home from './pages/Home.jsx';
import { Login, Signup } from './pages/Auth.jsx';
import Report from './pages/Report.jsx';
import Resources from './pages/Resources.jsx';
import SOS from './pages/SOS.jsx';

/* One orchestrated intro: the shield pops in, the bar fills, the curtain lifts */
function Intro({ done }) {
  return (
    <motion.div className="intro" initial={{ opacity: 1 }} exit={{ y: '-100%' }} transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}>
      <motion.div initial={{ scale: 0.4, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 16 }}>
        <Logo size={44} />
      </motion.div>
      <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.6, ease: EASE }}>OneSafe</motion.p>
      <div className="intro-bar"><motion.span initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 1.3, ease: 'easeInOut' }} onAnimationComplete={done} /></div>
    </motion.div>
  );
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) { setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 400); return; }
    window.scrollTo({ top: 0 });
  }, [pathname, hash]);
  return null;
}

/* Reporting needs an account; SOS, alerts and resources stay open to everyone */
function Protected({ children }) {
  const { session } = useAuth();
  const loc = useLocation();
  return session ? children : <Navigate to={`/login?next=${encodeURIComponent(loc.pathname)}`} replace />;
}

export default function App() {
  const loc = useLocation();
  const [booting, setBooting] = useState(true);
  const [palette, setPalette] = useState(false);

  useEffect(() => {
    const key = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <Background />
      <AnimatePresence>{booting && <Intro done={() => { intro.played = true; setBooting(false); }} />}</AnimatePresence>
      <ScrollToTop />
      <Navbar onPalette={() => setPalette(true)} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.main key={loc.pathname} initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -18 }} transition={{ duration: 0.45, ease: EASE }}>
          <Routes location={loc}>
            <Route path="/" element={<Home />} />
            <Route path="/sos" element={<SOS />} />
            <Route path="/report" element={<Protected><Report /></Protected>} />
            <Route path="/alerts" element={<Alerts />} />
            <Route path="/resources" element={<Resources />} />
            <Route path="/about" element={<About />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </motion.main>
      </AnimatePresence>
      <Footer />
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
      <Toasts />
    </MotionConfig>
  );
}
