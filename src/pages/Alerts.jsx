import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BarChart, Gauge, LineChart } from '../components/charts.jsx';
import { Chips, PageHero, Reveal } from '../components/ui.jsx';
import { useData } from '../store.jsx';

const MIN = 60000;
const SEED = [
  { id: 's1', level: 'critical', title: 'Flash flood warning', body: 'Heavy rainfall expected in low-lying sectors over the next 4 hours. Avoid underpasses.', at: Date.now() - 12 * MIN },
  { id: 's2', level: 'warning', title: 'Road closure: Sector 17 flyover', body: 'Closed for repair work until 6 PM today. Use the Sector 22 diversion.', at: Date.now() - 95 * MIN },
  { id: 's3', level: 'warning', title: 'Air quality advisory', body: 'AQI in the “poor” range this morning. Sensitive groups should limit outdoor activity.', at: Date.now() - 190 * MIN },
  { id: 's4', level: 'safe', title: 'Water supply disruption resolved', body: 'Sector 40 water supply has been fully restored as of last evening.', at: Date.now() - 20 * 60 * MIN },
];
// Simulated incoming alerts, so the feed behaves like a live service in the demo
const POOL = [
  { level: 'warning', title: 'Vehicle theft reported: Phase 7 parking', body: 'Police are checking CCTV. Lock your vehicle and avoid leaving valuables inside.' },
  { level: 'critical', title: 'Chain snatching incident: Sector 34 road', body: 'Two suspects on a motorbike. Avoid the stretch near the market after dark.' },
  { level: 'info', title: 'Police patrol increased near the bus terminal', body: 'Extra patrols are active from 8 PM to 2 AM this week.' },
  { level: 'warning', title: 'Suspicious activity: Sector 22 market', body: 'Report anything unusual using the Report page. Keep 112 handy.' },
  { level: 'safe', title: 'Traffic jam cleared near ISBT', body: 'The accident vehicle has been removed and traffic is flowing normally.' },
  { level: 'info', title: 'Streetlight outage: Sector 17 service road', body: 'Repair crew has been dispatched. Walk in groups until restored.' },
  { level: 'critical', title: 'Fire reported in a Sector 28 warehouse', body: 'Fire brigade on site. Keep clear of the area and follow police directions.' },
  { level: 'warning', title: 'Phishing calls impersonating police', body: 'Police never ask for OTPs or bank details on calls. Hang up and report.' },
];
const LABEL = { critical: 'Critical', warning: 'Warning', info: 'Info', safe: 'Resolved' };
const WEIGHT = { critical: 14, warning: 6, info: 2, safe: 0 };
const CATEGORIES = ['Fire', 'Medical Emergency', 'Road Accident', 'Crime / Theft', 'Flood / Natural Disaster', 'Other Hazard'];
const DEMO_CAT = [12, 18, 26, 9, 5, 7];
const CAT_COLORS = ['var(--sos)', 'var(--blue)', 'var(--amber)', 'var(--accent)', 'var(--green)', 'var(--faint)'];

const ago = (at, now) => {
  const s = Math.max(0, Math.floor((now - at) / 1000));
  if (s < 45) return 'Just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return 'Yesterday';
};

export default function Alerts() {
  const { reports } = useData();
  const [alerts, setAlerts] = useState(SEED);
  const [filter, setFilter] = useState('all');
  const [now, setNow] = useState(Date.now());
  const [paused, setPaused] = useState(false);

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (paused) return undefined;
    const t = setInterval(() => {
      const pick = POOL[Math.floor(Math.random() * POOL.length)];
      setAlerts((a) => [{ ...pick, id: `n${Date.now()}`, at: Date.now() }, ...a].slice(0, 9));
    }, 8000);
    return () => clearInterval(t);
  }, [paused]);

  const score = useMemo(() => {
    const penalty = alerts.reduce((s, a) => s + (Date.now() - a.at < 6 * 3600000 ? WEIGHT[a.level] : 0), 0);
    return Math.max(12, Math.min(96, 94 - penalty));
  }, [alerts]);

  const visible = alerts.filter((a) => filter === 'all' || (filter === 'critical' ? a.level === 'critical' : filter === 'warning' ? a.level === 'warning' : a.level === 'safe'));
  const count = (l) => alerts.filter((a) => a.level === l).length;

  // 7-day trend: demo baseline plus the reports filed in this browser
  const { labels, trend } = useMemo(() => {
    const base = [4, 6, 5, 9, 7, 11, 8], labels = [];
    for (let i = 6; i >= 0; i--) {
      const day = new Date(); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() - i);
      const next = new Date(day); next.setDate(day.getDate() + 1);
      labels.push(day.toLocaleDateString('en-IN', { weekday: 'short' }));
      base[6 - i] += reports.filter((r) => { const t = new Date(r.createdAt); return t >= day && t < next; }).length;
    }
    return { labels, trend: base };
  }, [reports]);
  const rows = CATEGORIES.map((c, i) => ({ label: c, value: DEMO_CAT[i] + reports.filter((r) => r.type === c).length, color: CAT_COLORS[i] }));

  return (
    <>
      <PageHero eyebrow="Safety alerts" title="Know what’s happening around you" tone="blue">
        Weather warnings, crime notices and road closures, with an area safety score that updates as alerts come in.
      </PageHero>

      <section className="section tight">
        <div className="container grid alerts-grid start">
          <Reveal>
            <div className="card" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
              <div className="card-head">
                <h3>Live alerts</h3>
                <span className="live-tag"><span className="live-dot" /> {paused ? 'Paused while you read' : 'Live'}</span>
              </div>
              <Chips name="Filter alerts" value={filter} onChange={setFilter} options={[
                { value: 'all', label: 'All', count: alerts.length }, { value: 'critical', label: 'Critical', count: count('critical') },
                { value: 'warning', label: 'Warning', count: count('warning') }, { value: 'safe', label: 'Resolved', count: count('safe') },
              ]} />
              <ul className="feed">
                <AnimatePresence initial={false} mode="popLayout">
                  {visible.map((a) => (
                    <motion.li key={a.id} layout className={`feed-item lvl-${a.level}`} initial={{ opacity: 0, y: -30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ type: 'spring', stiffness: 340, damping: 30 }}>
                      <span className="feed-time mono">{ago(a.at, now)}</span>
                      <div>
                        <h4>{a.title} <span className={`badge lvl-${a.level}`}>{LABEL[a.level]}</span></h4>
                        <p>{a.body}</p>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
                {visible.length === 0 && <li className="empty-state">Nothing in this category right now.</li>}
              </ul>
            </div>
          </Reveal>

          <div className="stack">
            <Reveal delay={0.1}>
              <div className="card center-card">
                <h3>Area safety score</h3>
                <Gauge value={score} />
                <p className="hint">Based on the active alerts from the last six hours. New alerts lower it; resolved ones do not count.</p>
              </div>
            </Reveal>
            <Reveal delay={0.15}>
              <div className="card"><h3>7-day incident trend</h3><LineChart data={trend} labels={labels} /></div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section alt">
        <div className="container">
          <Reveal className="section-head"><span className="eyebrow">Analytics</span><h2>Reports by category this month</h2></Reveal>
          <Reveal><div className="card"><BarChart rows={rows} /></div></Reveal>
        </div>
      </section>
    </>
  );
}
