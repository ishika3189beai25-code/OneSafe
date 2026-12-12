# OneSafe (React edition)

Crime reporting and public safety platform: SOS, incident reporting, live alerts, nearby resources.
Converted from the original HTML/CSS/JS build to **React 18 + Vite**.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in /dist
```

Needs Node 18+. Uses hash routing (`/#/sos`), so the built site works on any static host.

## What changed from the original

| Original | Now |
| --- | --- |
| 7 HTML pages + one `main.js` | 8 routed React pages, components, Context API state |
| Hand-rolled modals / toasts / nav | `Modal`, `Toasts`, `Navbar` components |
| Chart.js | Custom SVG charts that animate themselves |
| Leaflet via CDN script | Leaflet used inside a React component |
| localStorage keys | **Same keys**, so accounts made in the old version still log in |

## New features

1. **Hold-to-send SOS** with a progress ring (prevents accidental alerts), a live dispatch sequence, and a running clock
2. **Trusted contacts**: add up to 5, share your location via WhatsApp or SMS from the SOS sequence
3. **Live theme picker**: 5 accent themes + light/dark mode, saved between visits
4. **Report upgrades**: anonymous mode, photo evidence, icon category picker, and a **status tracker** per report
5. **Live alerts feed** with filters and an animated **area safety score** gauge
6. **Smart resources map**: filter by type, distance sorted from your location, "Nearest" badge, directions links
7. **Command palette**: `Ctrl/⌘ + K` to jump to any page, switch theme, or call 112

## Animation notes

- Spring physics everywhere (Framer Motion), not linear tweens
- Page transitions, shared-layout pills (nav, chips, severity, themes), staggered reveals
- SVG charts draw on scroll; counters count up; map pins drop in
- `prefers-reduced-motion` is respected automatically

## Structure

```
src/
  store.jsx            theme, toasts, auth, reports + contacts (Context API)
  App.jsx              routes, intro, page transitions
  styles.css           design tokens + all styles
  components/          Navbar, HoldSOS, CommandPalette, charts, ui primitives...
  pages/               Home, SOS, Report, Alerts, Resources, About, Auth
```

Demo build: accounts and reports live only in the browser's localStorage.
