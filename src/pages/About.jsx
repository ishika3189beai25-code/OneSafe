import { useState } from 'react';
import { motion } from 'framer-motion';
import { Atom, Database, GraduationCap, Mail, Map, Route, Send, Sparkles, User, Zap } from 'lucide-react';
import { Field, Head, PageHero, Press, Reveal, Spotlight, Status, rise, stagger } from '../components/ui.jsx';

const TECH = [
  { icon: Atom, name: 'React 18', text: 'Component-based UI with hooks across every page.' },
  { icon: Route, name: 'React Router', text: 'Client-side routing with animated page transitions.' },
  { icon: Database, name: 'Context API', text: 'Shared state for theme, session, reports and contacts.' },
  { icon: Sparkles, name: 'Framer Motion', text: 'Spring physics, layout animation and scroll reveals.' },
  { icon: Map, name: 'Leaflet', text: 'Interactive map of nearby emergency resources.' },
  { icon: Zap, name: 'Vite', text: 'Fast dev server and optimised production build.' },
];
const TEAM = [
  { name: 'Ishika Sharma', role: 'Team Leader', roll: 'Roll No. 2510993189', lead: true },
  { name: 'Arjun', role: 'Team Member' },
  { name: 'Aaryan', role: 'Team Member' },
  { name: 'Harsh', role: 'Team Member' },
];

function ContactForm() {
  const [f, setF] = useState({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErrors({ ...errors, [k]: undefined }); setStatus(null); };
  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (f.name.trim().length < 2) errs.name = 'Enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) errs.email = 'Enter a valid email address.';
    if (f.message.trim().length < 10) errs.message = 'Write at least 10 characters.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setF({ name: '', email: '', message: '' });
    setStatus({ type: 'success', text: 'Message sent. Thank you!' });
  };
  return (
    <div className="card">
      <Status status={status} />
      <form className="form-grid" onSubmit={submit} noValidate>
        <Field label="Name" id="c-name" error={errors.name}><input id="c-name" value={f.name} onChange={set('name')} /></Field>
        <Field label="Email" id="c-email" error={errors.email}><input id="c-email" type="email" value={f.email} onChange={set('email')} /></Field>
        <Field label="Message" id="c-msg" error={errors.message}><textarea id="c-msg" value={f.message} onChange={set('message')} /></Field>
        <motion.button {...Press} type="submit" className="btn btn-primary btn-block"><Send size={17} /> Send message</motion.button>
      </form>
    </div>
  );
}

export default function About() {
  return (
    <>
      <PageHero eyebrow="About the project" title="One platform. One tap. OneSafe.">
        A centralised emergency and public safety platform that gives citizens quick SOS access, nearby services, incident reporting, safety alerts and guidance in one place.
      </PageHero>

      <section className="section tight">
        <div className="container grid grid-2 start">
          <Reveal><Spotlight><h3>Objective</h3><p>To give citizens one place to reach emergency services, report incidents, receive safety alerts and find nearby resources, improving public safety and emergency awareness in local communities.</p></Spotlight></Reveal>
          <Reveal delay={0.1}><Spotlight tone="blue"><h3>Where this goes next</h3><p>AI-assisted emergency triage, multilingual support and direct integration with official emergency service APIs, without changing the core concept.</p></Spotlight></Reveal>
        </div>
      </section>

      <section className="section alt" id="tech">
        <div className="container">
          <Head eyebrow="Built with" title="Technology stack" />
          <motion.div className="grid grid-3" variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }}>
            {TECH.map((t) => (
              <motion.div key={t.name} variants={rise}><Spotlight><span className="icon-badge sm"><t.icon size={20} /></span><h4>{t.name}</h4><p>{t.text}</p></Spotlight></motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Head eyebrow="Made by" title="Project team" />
          <motion.div className="grid grid-4" variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }}>
            {TEAM.map((m) => (
              <motion.div key={m.name} variants={rise}>
                <Spotlight tone={m.lead ? 'sos' : undefined}>
                  <span className="icon-badge"><User size={22} /></span>
                  <h4>{m.name}</h4>
                  <p className="mono nomargin">{m.role}{m.roll && <><br />{m.roll}</>}</p>
                </Spotlight>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="section alt" id="contact">
        <div className="container grid grid-2 start">
          <Reveal>
            <span className="eyebrow">Get in touch</span>
            <h2>Contact</h2>
            <p>Questions about the project, or want to contribute to the next milestone? Send a message.</p>
            <ul className="contact-lines">
              <li><Mail size={18} /> onesafe.project@example.com</li>
              <li><GraduationCap size={18} /> Submitted for FEE, Academic Year 2025–26</li>
            </ul>
          </Reveal>
          <Reveal delay={0.1}><ContactForm /></Reveal>
        </div>
      </section>
    </>
  );
}
