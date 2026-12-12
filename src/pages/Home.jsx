import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Bell, FileWarning, MapPin, Siren } from 'lucide-react';
import HoldSOS from '../components/HoldSOS.jsx';
import { Counter, EASE, Head, Press, Reveal, Spotlight, intro, rise, stagger } from '../components/ui.jsx';

const WORDS = ['One', 'platform.', 'One', 'tap.', 'OneSafe.'];

const SERVICES = [
  { icon: Siren, tone: 'sos', title: 'SOS assistance', text: 'Hold one button to share your live location and alert trusted contacts.', to: '/sos', cta: 'Open SOS' },
  { icon: FileWarning, tone: 'amber', title: 'Incident reporting', text: 'Log a crime, accident or hazard with photo evidence. Report anonymously if you prefer.', to: '/report', cta: 'Report now' },
  { icon: Bell, tone: 'blue', title: 'Safety alerts', text: 'A live feed and an area safety score, so you know what is happening around you.', to: '/alerts', cta: 'View alerts' },
  { icon: MapPin, tone: 'green', title: 'Nearby resources', text: 'Find the closest hospital, police station or shelter, sorted by distance from you.', to: '/resources', cta: 'Open map' },
];

const STEPS = [
  { t: 'Spot it', d: 'You see a crime, an emergency or an unsafe situation unfolding.' },
  { t: 'Report or alert', d: 'Send an SOS or file a report. Location and time are captured for you.' },
  { t: 'Stay informed', d: 'Follow the status of your report and get follow-up alerts until it is resolved.' },
];

export default function Home() {
  const d = intro.played ? 0 : 1.4;          // wait for the intro curtain on first load only
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <motion.span className="eyebrow" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: d + 0.1, duration: 0.7, ease: EASE }}>
              <span className="live-dot" /> Live emergency network
            </motion.span>
            <h1 className="hero-title" aria-label="One platform. One tap. OneSafe.">
              {WORDS.map((w, i) => (
                <span className="word-mask" key={i} aria-hidden="true">
                  <motion.span initial={{ y: '110%', rotate: 4 }} animate={{ y: 0, rotate: 0 }} transition={{ delay: d + 0.15 + i * 0.1, duration: 0.9, ease: EASE }}>{w}&nbsp;</motion.span>
                </span>
              ))}
            </h1>
            <motion.p className="lead" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: d + 0.7, duration: 0.8, ease: EASE }}>
              Report crimes and incidents, reach emergency services, and follow real-time safety alerts. Built for the moments when seconds matter.
            </motion.p>
            <motion.div className="btn-row" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: d + 0.85, duration: 0.8, ease: EASE }}>
              <motion.span {...Press}><Link to="/report" className="btn btn-primary btn-lg"><FileWarning size={19} /> Report an incident</Link></motion.span>
              <motion.span {...Press}><Link to="/resources" className="btn btn-ghost btn-lg"><MapPin size={19} /> Find nearby help</Link></motion.span>
            </motion.div>
          </div>
          <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: d + 0.4, type: 'spring', stiffness: 90, damping: 14 }}>
            <HoldSOS />
          </motion.div>
        </div>
      </section>

      <section className="stat-strip">
        <Reveal className="container stat-grid">
          <div className="stat"><strong className="mono"><Counter to={2.7} decimals={1} suffix=" min" /></strong><span>Average response window</span></div>
          <div className="stat"><strong className="mono"><Counter to={6} /></strong><span>Emergency service lines</span></div>
          <div className="stat"><strong className="mono">24/7</strong><span>Alert monitoring</span></div>
          <div className="stat"><strong className="mono"><Counter to={100} suffix="%" /></strong><span>Reports stay on your device</span></div>
        </Reveal>
      </section>

      <section className="section">
        <div className="container">
          <Head eyebrow="What OneSafe does" title="Everything a citizen needs during an emergency">
            Four tools in one interface, designed to be usable under stress.
          </Head>
          <motion.div className="grid grid-4" variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }}>
            {SERVICES.map((s) => (
              <motion.div key={s.title} variants={rise}>
                <Spotlight tone={s.tone} className="service">
                  <span className="icon-badge"><s.icon size={24} /></span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                  <Link className="card-link" to={s.to}>{s.cta} <ArrowRight size={16} /></Link>
                </Spotlight>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="section alt">
        <div className="container">
          <Head eyebrow="How it works" title="From “I saw something” to “it’s handled”" />
          <div className="steps">
            <motion.span className="steps-line" initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, margin: '-100px' }} transition={{ duration: 1.4, ease: EASE }} />
            {STEPS.map((s, i) => (
              <Reveal key={s.t} delay={i * 0.18} className="step">
                <span className="step-num mono">{i + 1}</span>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <Reveal className="container cta">
          <div>
            <h2>Stay alert. Stay connected. Stay safe.</h2>
            <p>Next on the roadmap: multilingual support, AI-assisted triage, and direct integration with official emergency services.</p>
          </div>
          <motion.span {...Press}><Link to="/about" className="btn btn-light btn-lg">Learn about the project</Link></motion.span>
        </Reveal>
      </section>
    </>
  );
}
