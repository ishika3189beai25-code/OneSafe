import { useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { Counter, EASE } from './ui.jsx';

/* Smooth line chart that draws itself on scroll */
export function LineChart({ data, labels }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  const [hover, setHover] = useState(null);
  const W = 600, H = 230, P = { l: 30, r: 16, t: 22, b: 30 };
  const max = Math.max(...data) * 1.15;
  const x = (i) => P.l + (i * (W - P.l - P.r)) / (data.length - 1);
  const y = (v) => P.t + (1 - v / max) * (H - P.t - P.b);
  const pts = data.map((v, i) => [x(i), y(v)]);
  // Catmull-Rom → cubic Bézier for a smooth curve
  const path = pts.reduce((d, p, i) => {
    if (i === 0) return `M${p[0]},${p[1]}`;
    const p0 = pts[i - 2] || pts[i - 1], p1 = pts[i - 1], p3 = pts[i + 1] || p;
    const c1 = [p1[0] + (p[0] - p0[0]) / 6, p1[1] + (p[1] - p0[1]) / 6];
    const c2 = [p[0] - (p3[0] - p1[0]) / 6, p[1] - (p3[1] - p1[1]) / 6];
    return `${d} C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p[0]},${p[1]}`;
  }, '');
  const area = `${path} L${x(data.length - 1)},${H - P.b} L${x(0)},${H - P.b} Z`;
  return (
    <div ref={ref} className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Incidents over the last seven days">
        <defs>
          <linearGradient id="lcFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.38" /><stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <line key={t} x1={P.l} x2={W - P.r} y1={P.t + t * (H - P.t - P.b)} y2={P.t + t * (H - P.t - P.b)} className="grid-line" />
        ))}
        <motion.path d={area} fill="url(#lcFill)" initial={{ opacity: 0 }} animate={inView ? { opacity: 1 } : {}} transition={{ duration: 1.2, delay: 0.5 }} />
        <motion.path d={path} className="line-stroke" fill="none" initial={{ pathLength: 0 }} animate={inView ? { pathLength: 1 } : {}} transition={{ duration: 1.6, ease: EASE }} />
        {pts.map((p, i) => (
          <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <rect x={p[0] - 24} y={0} width={48} height={H} fill="transparent" />
            <motion.circle cx={p[0]} cy={p[1]} r={hover === i ? 6.5 : 4} className="line-dot" initial={{ scale: 0 }} animate={inView ? { scale: 1 } : {}} transition={{ delay: 0.6 + i * 0.1, type: 'spring', stiffness: 400, damping: 18 }} />
            <text x={p[0]} y={H - 8} textAnchor="middle" className="axis-text">{labels[i]}</text>
            {hover === i && (
              <g>
                <rect x={p[0] - 20} y={p[1] - 36} width={40} height={24} rx={7} className="tip-bg" />
                <text x={p[0]} y={p[1] - 20} textAnchor="middle" className="tip-text">{data[i]}</text>
              </g>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

/* Horizontal bars that grow in */
export function BarChart({ rows }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const max = Math.max(...rows.map((r) => r.value));
  return (
    <div ref={ref} className="bars">
      {rows.map((r, i) => (
        <div key={r.label} className="bar-row">
          <span className="bar-label">{r.label}</span>
          <div className="bar-track">
            <motion.div className="bar-fill" style={{ background: r.color }} initial={{ width: 0 }} animate={inView ? { width: `${(r.value / max) * 100}%` } : {}} transition={{ duration: 1.2, delay: i * 0.09, ease: EASE }} />
          </div>
          <span className="bar-value mono">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

/* Semicircle safety-score gauge */
export function Gauge({ value }) {
  const R = 80, C = Math.PI * R;
  const tone = value >= 70 ? 'var(--green)' : value >= 45 ? 'var(--amber)' : 'var(--sos)';
  const label = value >= 70 ? 'Calm' : value >= 45 ? 'Stay aware' : 'High alert';
  return (
    <div className="gauge">
      <svg viewBox="0 0 200 118" role="img" aria-label={`Area safety score ${value} out of 100`}>
        <path d="M20,100 A80,80 0 0 1 180,100" className="gauge-track" fill="none" strokeWidth="14" strokeLinecap="round" />
        <motion.path d="M20,100 A80,80 0 0 1 180,100" fill="none" strokeWidth="14" strokeLinecap="round" stroke={tone}
          strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - value / 100) }} transition={{ duration: 1.4, ease: EASE }} />
      </svg>
      <div className="gauge-read">
        <strong className="mono"><Counter to={value} duration={1.4} /></strong>
        <span style={{ color: tone }}>{label}</span>
      </div>
    </div>
  );
}
