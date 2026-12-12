import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { AnimatePresence, motion } from 'framer-motion';
import { LocateFixed, Navigation } from 'lucide-react';
import { Chips, PageHero, Press, Reveal } from '../components/ui.jsx';
import { useToast } from '../store.jsx';

const CENTER = [30.7333, 76.7794];
const FACILITIES = [
  { id: 'hosp', name: 'City General Hospital', type: 'Hospital', letter: 'H', tone: 'sos', pos: [30.7437, 76.7766], status: 'Open', s: 'safe' },
  { id: 'pol', name: 'Central Police Station', type: 'Police', letter: 'P', tone: 'blue', pos: [30.7345, 76.781], status: 'Open', s: 'safe' },
  { id: 'fire', name: 'Fire Station Sector 17', type: 'Fire Brigade', letter: 'F', tone: 'amber', pos: [30.7382, 76.7852], status: 'Open', s: 'safe' },
  { id: 'shel', name: 'Community Shelter Point', type: 'Relief Shelter', letter: 'S', tone: 'green', pos: [30.729, 76.77], status: 'Standby', s: 'info' },
  { id: 'blood', name: 'Blood Bank Sector 32', type: 'Blood Bank', letter: 'B', tone: 'accent', pos: [30.7156, 76.7685], status: 'Low stock', s: 'warn' },
];
const TYPES = ['All', 'Hospital', 'Police', 'Fire Brigade', 'Relief Shelter', 'Blood Bank'];

const km = (a, b) => {
  const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

function MapView({ items, selected, userPos }) {
  const el = useRef(null), map = useRef(null), layer = useRef(null), markers = useRef({}), you = useRef(null);

  useEffect(() => {
    const m = L.map(el.current, { scrollWheelZoom: false, zoomControl: false }).setView(CENTER, 13);
    L.control.zoom({ position: 'bottomright' }).addTo(m);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    const t = setTimeout(() => m.invalidateSize(), 400);
    return () => { clearTimeout(t); m.remove(); map.current = null; markers.current = {}; you.current = null; };
  }, []);

  useEffect(() => {
    if (!map.current) return;
    layer.current.clearLayers(); markers.current = {};
    items.forEach((f, i) => {
      const icon = L.divIcon({
        className: 'map-pin-wrap', iconSize: [38, 38], iconAnchor: [19, 40], popupAnchor: [0, -38],
        html: `<span class="map-pin pin-${f.tone}" style="animation-delay:${i * 90}ms"><b>${f.letter}</b></span>`,
      });
      markers.current[f.id] = L.marker(f.pos, { icon, title: f.name }).addTo(layer.current)
        .bindPopup(`<strong>${f.name}</strong><br>${f.type}<br><em>Demo location</em>`);
    });
    if (items.length) map.current.flyToBounds(L.latLngBounds(items.map((f) => f.pos)), { padding: [60, 60], duration: 1.1, maxZoom: 15 });
  }, [items]);

  useEffect(() => {
    const f = items.find((x) => x.id === selected);
    if (!f || !map.current) return;
    map.current.flyTo(f.pos, 16, { duration: 1.2 });
    setTimeout(() => markers.current[f.id]?.openPopup(), 900);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  useEffect(() => {
    if (!userPos || !map.current) return;
    you.current?.remove();
    you.current = L.circleMarker(userPos, { radius: 9, color: '#fff', weight: 3, fillColor: '#3d8bff', fillOpacity: 1 }).addTo(map.current).bindPopup('You are here');
    map.current.flyTo(userPos, 14, { duration: 1.4 });
    you.current.openPopup();
  }, [userPos]);

  return <div className="map-frame" ref={el} />;
}

export default function Resources() {
  const toast = useToast();
  const [type, setType] = useState('All');
  const [selected, setSelected] = useState(null);
  const [userPos, setUserPos] = useState(null);
  const [locating, setLocating] = useState(false);

  const origin = userPos || CENTER;
  const list = useMemo(() => FACILITIES
    .filter((f) => type === 'All' || f.type === type)
    .map((f) => ({ ...f, dist: km(origin, f.pos) }))
    .sort((a, b) => a.dist - b.dist), [type, origin]);
  // The map only re-fits when the filter changes, not when distances re-sort
  const mapItems = useMemo(() => FACILITIES.filter((f) => type === 'All' || f.type === type), [type]);

  useEffect(() => { setSelected(null); }, [type]);

  const find = () => {
    if (!('geolocation' in navigator)) { toast.push('Location is not available on this device.', 'error'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setUserPos([p.coords.latitude, p.coords.longitude]); setLocating(false); toast.push('Distances now measured from your location.'); },
      () => { toast.push('Could not get your location.', 'error'); setLocating(false); },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <>
      <PageHero eyebrow="Emergency resources" title="Find help near you" tone="green">
        Hospitals, police stations, fire brigades, blood banks and shelters, sorted by how far they are from you.
      </PageHero>

      <section className="section tight">
        <div className="container">
          <Reveal className="toolbar">
            <Chips name="Facility type" value={type} onChange={setType} options={TYPES.map((t) => ({ value: t, label: t }))} />
            <motion.button {...Press} type="button" className="btn btn-primary btn-sm" onClick={find} disabled={locating}>
              <LocateFixed size={16} className={locating ? 'spin' : ''} /> {locating ? 'Locating…' : 'Find me'}
            </motion.button>
          </Reveal>
          <div className="map-layout">
            <Reveal><MapView items={mapItems} selected={selected} userPos={userPos} /></Reveal>
            <Reveal delay={0.1}>
              <div className="card nearby">
                <h3>Nearby facilities</h3>
                <p className="hint">{userPos ? 'Measured from your location.' : 'Measured from the city centre. Tap “Find me” to use your location.'}</p>
                <ul>
                  <AnimatePresence initial={false} mode="popLayout">
                    {list.map((f, i) => (
                      <motion.li key={f.id} layout initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
                        <button type="button" className={`facility ${selected === f.id ? 'on' : ''}`} onClick={() => setSelected(f.id)}>
                          <span className={`fac-badge pin-${f.tone}`}>{f.letter}</span>
                          <span className="grow">
                            <strong>{f.name}</strong>
                            <span className="muted">{f.type} · <span className={`status s-${f.s}`}>{f.status}</span></span>
                          </span>
                          <span className="fac-dist">
                            <span className="mono">{f.dist.toFixed(1)} km</span>
                            {i === 0 && <em className="nearest">Nearest</em>}
                          </span>
                        </button>
                        <a className="dir-link" href={`https://www.google.com/maps/dir/?api=1&destination=${f.pos[0]},${f.pos[1]}`} target="_blank" rel="noreferrer" aria-label={`Directions to ${f.name}`}><Navigation size={15} /></a>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
