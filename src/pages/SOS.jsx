import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Phone, Plus, Trash2, Users } from 'lucide-react';
import HoldSOS from '../components/HoldSOS.jsx';
import { Field, Head, PageHero, Press, Reveal, Spotlight, stagger, rise } from '../components/ui.jsx';
import { useData, useToast } from '../store.jsx';

const NUMBERS = [
  { number: '112', name: 'National Emergency', note: 'Unified number for police, fire and ambulance.' },
  { number: '100', name: 'Police', note: 'Crime, theft, threats, public safety.' },
  { number: '101', name: 'Fire Brigade', note: 'Fires, rescues, gas leaks.' },
  { number: '102', name: 'Ambulance', note: 'Medical emergencies and patient transport.' },
  { number: '1091', name: 'Women Helpline', note: 'Help for women in distress.' },
  { number: '1098', name: 'Child Helpline', note: 'Help for children who need care or protection.' },
];

/* Trusted contacts: people who get your location when you send an SOS */
function Contacts() {
  const { contacts, addContact, removeContact } = useData();
  const toast = useToast();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState({});

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    const digits = phone.replace(/\D/g, '');
    if (name.trim().length < 2) errs.name = 'Enter a name.';
    if (!(/^\+?[\d\s-]+$/.test(phone) && digits.length >= 10 && digits.length <= 13)) errs.phone = 'Enter a valid phone number.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    addContact({ name: name.trim(), phone: phone.trim() });
    setName(''); setPhone('');
    toast.push(`${name.trim()} added as a trusted contact.`);
  };

  return (
    <div className="card">
      <h3><Users size={20} className="ico-accent" /> Trusted contacts</h3>
      <p className="hint">They get your location by WhatsApp or text when you send an SOS. Stored only on this device. Up to 5.</p>
      <ul className="contact-list">
        <AnimatePresence initial={false} mode="popLayout">
          {contacts.map((c) => (
            <motion.li key={c.id} layout initial={{ opacity: 0, scale: 0.9, x: -20 }} animate={{ opacity: 1, scale: 1, x: 0 }} exit={{ opacity: 0, scale: 0.9, x: 40 }} transition={{ type: 'spring', stiffness: 400, damping: 30 }}>
              <span className="avatar">{c.name.charAt(0).toUpperCase()}</span>
              <span className="grow"><strong>{c.name}</strong><span className="mono muted">{c.phone}</span></span>
              <button type="button" className="icon-btn" aria-label={`Remove ${c.name}`} onClick={() => removeContact(c.id)}><Trash2 size={17} /></button>
            </motion.li>
          ))}
        </AnimatePresence>
        {contacts.length === 0 && <li className="empty-state">No trusted contacts yet. Add someone you would want told first.</li>}
      </ul>
      {contacts.length < 5 && (
        <form className="inline-form" onSubmit={submit} noValidate>
          <Field id="tc-name" error={errors.name}><input id="tc-name" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Contact name" /></Field>
          <Field id="tc-phone" error={errors.phone}><input id="tc-phone" type="tel" placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} aria-label="Contact phone" /></Field>
          <motion.button {...Press} type="submit" className="btn btn-primary"><Plus size={17} /> Add</motion.button>
        </form>
      )}
    </div>
  );
}

export default function SOS() {
  return (
    <>
      <PageHero eyebrow="SOS assistance" title="Help is one hold away" tone="sos">
        Hold the SOS button for an active emergency, or call one of the verified numbers directly.
      </PageHero>

      <section className="section tight">
        <div className="container grid grid-2 start">
          <div className="stack">
            <HoldSOS />
            <Reveal>
              <div className="card">
                <h3>What happens when you hold SOS</h3>
                <ol className="plain-steps">
                  <li><strong>Location capture.</strong> Your live coordinates are attached to the alert.</li>
                  <li><strong>Nearest responder.</strong> The closest available service is notified first.</li>
                  <li><strong>Trusted contacts.</strong> One tap shares your location with the people you chose.</li>
                </ol>
              </div>
            </Reveal>
            <Reveal><Contacts /></Reveal>
          </div>

          <Reveal>
            <div className="card">
              <h3>Verified emergency numbers</h3>
              <p className="hint">Tap to call directly on a mobile device.</p>
              <motion.ul className="numbers" variants={stagger} initial="hidden" animate="show">
                {NUMBERS.map((n) => (
                  <motion.li key={n.number} variants={rise} className="number-row">
                    <span className="num mono">{n.number}</span>
                    <span className="grow"><h4>{n.name}</h4><p>{n.note}</p></span>
                    <motion.a {...Press} className="btn btn-sos btn-sm" href={`tel:${n.number}`} aria-label={`Call ${n.name} on ${n.number}`}><Phone size={15} /> Call</motion.a>
                  </motion.li>
                ))}
              </motion.ul>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section alt">
        <div className="container">
          <Head eyebrow="Stay calm, act fast" title="While you wait for help" />
          <motion.div className="grid grid-3" variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true }}>
            {[
              ['Share your exact location', 'A landmark, street name or building number saves responders critical minutes.', 'sos'],
              ['Keep the line open', 'Stay reachable. Operators may call back to confirm details or give instructions.', 'green'],
              ['Alert people nearby', 'A calm, clear call for help from bystanders can matter as much as the call itself.', 'blue'],
            ].map(([t, d, tone]) => (
              <motion.div key={t} variants={rise}><Spotlight tone={tone}><h4>{t}</h4><p>{d}</p></Spotlight></motion.div>
            ))}
          </motion.div>
        </div>
      </section>
    </>
  );
}
