import { useEffect } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

/* Drifting colour blobs that follow the active theme, plus a soft cursor glow */
export default function Background() {
  const x = useMotionValue(-500), y = useMotionValue(-500);
  const sx = useSpring(x, { stiffness: 90, damping: 22, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 90, damping: 22, mass: 0.6 });
  useEffect(() => {
    const move = (e) => { x.set(e.clientX - 220); y.set(e.clientY - 220); };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, [x, y]);
  return (
    <div className="bg" aria-hidden="true">
      <span className="blob b1" /><span className="blob b2" /><span className="blob b3" />
      <span className="bg-grid" />
      <motion.span className="cursor-glow" style={{ x: sx, y: sy }} />
    </div>
  );
}
