/* ==========================================================================
   OneSafe :: main.js
   One file, many small modules. Each module checks that the elements it
   needs exist on the current page, so this file is safe to load everywhere.
   ========================================================================== */
(() => {
  'use strict';

  /* ---------------------------------------------------------------------
     Helpers
     --------------------------------------------------------------------- */
  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const KEYS = {
    reports: 'onesafe.reports',
    users:   'onesafe.users',
    session: 'onesafe.session',
    sosLog:  'onesafe.sosLog',
  };

  const storage = {
    read(key, fallback, area = localStorage) {
      try {
        const raw = area.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch { return fallback; }
    },
    write(key, value, area = localStorage) {
      try { area.setItem(key, JSON.stringify(value)); return true; }
      catch { return false; }
    },
    remove(key) {
      try { localStorage.removeItem(key); sessionStorage.removeItem(key); } catch { /* ignore */ }
    },
  };

  const escapeHTML = (value) =>
    String(value).replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));

  const cssVar = (name) =>
    getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const isValidPhone = (value) => {
    const digits = value.replace(/\D/g, '');
    return /^\+?[\d\s-]+$/.test(value) && digits.length >= 10 && digits.length <= 13;
  };

  /* Toast ---------------------------------------------------------------- */
  function toast(message, type = 'info') {
    let region = $('.toast-region');
    if (!region) {
      region = document.createElement('div');
      region.className = 'toast-region';
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      document.body.appendChild(region);
    }
    const el = document.createElement('div');
    el.className = `toast${type === 'error' ? ' is-error' : ''}`;
    el.textContent = message;
    region.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  /* Inline field errors -------------------------------------------------- */
  function showError(input, message) {
    const field = input.closest('.field');
    if (!field) return;
    let err = $('.field-error', field);
    if (!err) {
      err = document.createElement('span');
      err.className = 'field-error';
      err.id = `${input.id}-error`;
      field.appendChild(err);
    }
    err.textContent = message;
    field.classList.add('has-error');
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', err.id);
  }

  function clearError(input) {
    const field = input.closest('.field');
    if (!field) return;
    const err = $('.field-error', field);
    if (err) err.textContent = '';
    field.classList.remove('has-error');
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  }

  function clearAllErrors(form) {
    $$('input, select, textarea', form).forEach(clearError);
  }

  function setStatus(el, message, type = 'success') {
    if (!el) return;
    el.className = `form-status is-visible ${type}`;
    el.textContent = message;
  }

  function clearStatus(el) {
    if (!el) return;
    el.className = 'form-status';
    el.textContent = '';
  }

  /* Session -------------------------------------------------------------- */
  const getSession = () =>
    storage.read(KEYS.session, null, localStorage) ||
    storage.read(KEYS.session, null, sessionStorage);

  function startSession(user, remember) {
    storage.remove(KEYS.session);
    storage.write(KEYS.session, { name: user.name, email: user.email },
      remember ? localStorage : sessionStorage);
  }

  /* Only allow redirects to local pages like "alerts.html" */
  function safeNext() {
    const next = new URLSearchParams(location.search).get('next');
    return next && /^[a-z0-9-]+\.html$/i.test(next) ? next : 'index.html';
  }

  /* ---------------------------------------------------------------------
     0. Login gate: the Report Incident page needs an account.
        SOS, alerts, resources and the emergency numbers stay open to everyone.
     --------------------------------------------------------------------- */
  function initAuthGate() {
    if (!$('[data-incident-form]') || getSession()) return;
    const page = location.pathname.split('/').pop() || 'report-incident.html';
    location.replace(`login.html?next=${encodeURIComponent(page)}`);
  }

  /* ---------------------------------------------------------------------
     1. Footer year
     --------------------------------------------------------------------- */
  function initYear() {
    $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
  }

  /* ---------------------------------------------------------------------
     2. Mobile navigation
     --------------------------------------------------------------------- */
  function initNav() {
    const toggle = $('.nav-toggle');
    const nav = $('#navLinks');
    if (!toggle || !nav) return;
    const icon = $('i', toggle);

    const setOpen = (open) => {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      if (icon) {
        icon.classList.toggle('fa-bars', !open);
        icon.classList.toggle('fa-xmark', open);
      }
    };

    toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
    document.addEventListener('click', (e) => {
      if (!nav.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
    });
    window.matchMedia('(min-width: 1025px)').addEventListener('change', (e) => {
      if (e.matches) setOpen(false);
    });
  }

  /* ---------------------------------------------------------------------
     3. Nav: account dropdown (replaces the Login link when logged in)
        Name + email, My reports, Profile editor, Log out
     --------------------------------------------------------------------- */
  function updateSession(patch) {
    const area = storage.read(KEYS.session, null, localStorage) ? localStorage : sessionStorage;
    const current = storage.read(KEYS.session, null, area);
    if (current) storage.write(KEYS.session, { ...current, ...patch }, area);
  }

  function initAuthNav() {
    const link = $('#navLinks a[href="login.html"]');
    const session = getSession();
    if (!link || !session) return;

    const reportCount = () =>
      storage.read(KEYS.reports, []).filter((r) => r.owner === session.email).length;

    const wrap = document.createElement('div');
    wrap.className = 'nav-user';
    wrap.innerHTML = `
      <button type="button" class="nav-user-toggle" aria-haspopup="true" aria-expanded="false" aria-controls="userMenu">
        <span class="nav-avatar" data-user-initial></span>
        <span data-user-first></span>
        <i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
      </button>
      <div class="user-menu" id="userMenu" hidden>
        <div class="user-menu-head">
          <strong data-user-name></strong>
          <span data-user-email></span>
        </div>
        <a href="report-incident.html"><i class="fa-solid fa-file-circle-exclamation"></i> My reports <span class="menu-count" data-menu-count>0</span></a>
        <button type="button" data-open-profile><i class="fa-solid fa-user-pen"></i> Profile</button>
        <button type="button" class="is-danger" data-logout><i class="fa-solid fa-right-from-bracket"></i> Log out</button>
      </div>`;
    link.replaceWith(wrap);

    const toggle = $('.nav-user-toggle', wrap);
    const menu = $('.user-menu', wrap);
    const items = () => $$('a, button', menu);

    const renderName = (name) => {
      const clean = name || 'Account';
      $('[data-user-initial]', wrap).textContent = clean.charAt(0).toUpperCase();
      $('[data-user-first]', wrap).textContent = clean.split(' ')[0];
      $('[data-user-name]', wrap).textContent = clean;
      $('[data-user-email]', wrap).textContent = session.email;
    };
    renderName(session.name);

    const setMenu = (open, returnFocus = false) => {
      menu.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      if (open) $('[data-menu-count]', wrap).textContent = reportCount();
      else if (returnFocus) toggle.focus();
    };

    toggle.addEventListener('click', () => setMenu(menu.hidden));
    toggle.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setMenu(true); items()[0].focus(); }
    });
    menu.addEventListener('keydown', (e) => {
      const list = items();
      const i = list.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
      if (e.key === 'ArrowUp')   { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
    });
    document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) setMenu(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !menu.hidden) setMenu(false, true);
    });

    $('[data-logout]', wrap).addEventListener('click', () => {
      storage.remove(KEYS.session);
      location.reload();
    });

    $('[data-open-profile]', wrap).addEventListener('click', () => {
      setMenu(false);
      openProfile(session, (name) => renderName(name), toggle);
    });
  }

  /* Profile dialog: edit name + phone, or delete the account */
  function openProfile(session, onNameChange, returnFocusTo) {
    let modal = $('[data-profile-modal]');

    const close = () => {
      modal.hidden = true;
      document.body.style.overflow = '';
      if (returnFocusTo) returnFocusTo.focus();
    };

    if (!modal) {
      modal = document.createElement('div');
      modal.className = 'modal-backdrop';
      modal.setAttribute('data-profile-modal', '');
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'profileTitle');
      modal.hidden = true;
      modal.innerHTML = `
        <div class="card modal-card">
          <h3 id="profileTitle"><i class="fa-solid fa-user-pen" style="color: var(--info-blue);"></i> Your profile</h3>
          <form class="form-grid" novalidate>
            <div class="form-status" role="alert"></div>
            <div class="field">
              <label for="pf-email">Email</label>
              <input type="email" id="pf-email" disabled>
              <span class="hint">Email is your login and can't be changed in this demo.</span>
            </div>
            <div class="field">
              <label for="pf-name">Full name</label>
              <input type="text" id="pf-name" autocomplete="name" required>
            </div>
            <div class="field">
              <label for="pf-phone">Phone number (optional)</label>
              <input type="tel" id="pf-phone" autocomplete="tel">
            </div>
            <div class="modal-actions">
              <button type="submit" class="btn btn-primary">Save changes</button>
              <button type="button" class="btn btn-outline" data-close>Cancel</button>
            </div>
          </form>
          <button type="button" class="link-danger" data-delete-account>Delete my account</button>
        </div>`;
      document.body.appendChild(modal);

      const form = $('form', modal);
      const status = $('.form-status', modal);
      const nameInput = $('#pf-name', modal);
      const phoneInput = $('#pf-phone', modal);
      [nameInput, phoneInput].forEach((i) => i.addEventListener('input', () => { clearError(i); clearStatus(status); }));

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        clearAllErrors(form);
        clearStatus(status);
        const name = nameInput.value.trim();
        const phone = phoneInput.value.trim();

        if (name.length < 2) { showError(nameInput, 'Enter your full name.'); nameInput.focus(); return; }
        if (phone && !isValidPhone(phone)) { showError(phoneInput, 'Enter a valid phone number, or leave this blank.'); phoneInput.focus(); return; }

        const users = storage.read(KEYS.users, {});
        if (!users[session.email]) { setStatus(status, 'Account not found on this device.', 'error'); return; }
        users[session.email] = { ...users[session.email], name, phone };
        if (!storage.write(KEYS.users, users)) { setStatus(status, 'Could not save. Browser storage is full or blocked.', 'error'); return; }

        updateSession({ name });
        onNameChange(name);
        close();
        toast('Profile updated.');
      });

      $('[data-delete-account]', modal).addEventListener('click', () => {
        if (!window.confirm('Delete your account and all your reports? This cannot be undone.')) return;
        const users = storage.read(KEYS.users, {});
        delete users[session.email];
        storage.write(KEYS.users, users);
        storage.write(KEYS.reports, storage.read(KEYS.reports, []).filter((r) => r.owner !== session.email));
        storage.remove(KEYS.session);
        location.assign('index.html');
      });

      $$('[data-close]', modal).forEach((b) => b.addEventListener('click', close));
      modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
      document.addEventListener('keydown', (e) => {
        if (modal.hidden) return;
        if (e.key === 'Escape') { close(); return; }
        if (e.key === 'Tab') {                          // keep focus inside the dialog
          const f = $$('input:not([disabled]), button', modal);
          const first = f[0]; const last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      });
    }

    const account = storage.read(KEYS.users, {})[session.email] || {};
    const current = getSession() || session;
    $('#pf-email', modal).value = session.email;
    $('#pf-name', modal).value = current.name || account.name || '';
    $('#pf-phone', modal).value = account.phone || '';
    clearAllErrors($('form', modal));
    clearStatus($('.form-status', modal));

    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    $('#pf-name', modal).focus();
  }

  /* ---------------------------------------------------------------------
     4. SOS modal (home + SOS page)
     --------------------------------------------------------------------- */
  function initSOS() {
    const modal = $('[data-sos-modal]');
    const triggers = $$('[data-sos-trigger]');
    if (!modal || !triggers.length) return;

    const card = $('.card', modal);
    let lastFocus = null;

    let locationLine = $('[data-sos-location]', modal);
    if (!locationLine) {
      locationLine = document.createElement('p');
      locationLine.className = 'sos-location mono';
      locationLine.setAttribute('data-sos-location', '');
      locationLine.setAttribute('aria-live', 'polite');
      const firstPara = $('p', card);
      if (firstPara) firstPara.after(locationLine); else card.appendChild(locationLine);
    }

    const logSOS = (entry) => {
      const log = storage.read(KEYS.sosLog, []);
      log.unshift(entry);
      storage.write(KEYS.sosLog, log.slice(0, 10));
    };

    const captureLocation = () => {
      const entry = { time: new Date().toISOString(), coords: null };
      locationLine.textContent = 'Getting your location…';

      if (!('geolocation' in navigator)) {
        locationLine.textContent = 'Location is not available on this device. Share a landmark when you call.';
        logSOS(entry);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = +pos.coords.latitude.toFixed(5);
          const lng = +pos.coords.longitude.toFixed(5);
          entry.coords = { lat, lng };
          locationLine.textContent = `Location captured: ${lat}, ${lng}`;
          logSOS(entry);
        },
        () => {
          locationLine.textContent = 'Location blocked or unavailable. Share a landmark when you call.';
          logSOS(entry);
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
      );
    };

    const open = () => {
      lastFocus = document.activeElement;
      modal.classList.add('is-visible');
      modal.setAttribute('aria-hidden', 'false');
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      document.body.style.overflow = 'hidden';
      const first = $('a, button', card);
      if (first) first.focus();
      captureLocation();
    };

    const close = () => {
      modal.classList.remove('is-visible');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    };

    triggers.forEach((btn) => btn.addEventListener('click', open));
    $$('[data-sos-close]', modal).forEach((btn) => btn.addEventListener('click', close));
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });

    document.addEventListener('keydown', (e) => {
      if (!modal.classList.contains('is-visible')) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'Tab') {                       // keep focus inside the dialog
        const items = $$('a[href], button', card);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------------------------------------------------------------------
     5. Emergency contact list (SOS page)
     --------------------------------------------------------------------- */
  const EMERGENCY_CONTACTS = [
    { number: '112',  name: 'National Emergency',   note: 'Unified number for police, fire and ambulance.' },
    { number: '100',  name: 'Police',               note: 'Crime, theft, threats, public safety.' },
    { number: '101',  name: 'Fire Brigade',         note: 'Fires, rescues, gas leaks.' },
    { number: '102',  name: 'Ambulance',            note: 'Medical emergencies and patient transport.' },
    { number: '1091', name: 'Women Helpline',       note: 'Help for women in distress.' },
    { number: '1098', name: 'Child Helpline',       note: 'Help for children in need of care or protection.' },
  ];

  function initContactList() {
    const list = $('[data-contact-list]');
    if (!list) return;
    list.innerHTML = EMERGENCY_CONTACTS.map((c) => `
      <li class="contact-row">
        <div class="contact-num">${c.number}</div>
        <div class="contact-info">
          <h4>${escapeHTML(c.name)}</h4>
          <p>${escapeHTML(c.note)}</p>
        </div>
        <a class="btn btn-primary btn-sm" href="tel:${c.number}" aria-label="Call ${escapeHTML(c.name)} on ${c.number}">
          <i class="fa-solid fa-phone"></i> Call
        </a>
      </li>`).join('');
  }

  /* ---------------------------------------------------------------------
     6. Incident reporting (Report Incident page)
     --------------------------------------------------------------------- */
  const SEVERITY = {
    low:      { label: 'Low',      badge: 'badge-info' },
    moderate: { label: 'Moderate', badge: 'badge-warning' },
    critical: { label: 'Critical', badge: 'badge-critical' },
  };

  function initIncidentForm() {
    const form = $('[data-incident-form]');
    const session = getSession();
    if (!form || !session) return;
    const status = $('[data-form-status]');
    const list = $('[data-report-list]');
    const fields = {
      type: $('#incidentType', form),
      location: $('#location', form),
      description: $('#description', form),
      contact: $('#contact', form),
    };

    /* Who is reporting, and prefill their saved phone number */
    const intro = document.createElement('p');
    intro.className = 'hint report-owner';
    intro.innerHTML = `<i class="fa-solid fa-circle-user"></i> Logged in as <strong>${escapeHTML(session.email)}</strong>. Reports are saved to this account.`;
    form.before(intro);
    const account = storage.read(KEYS.users, {})[session.email];
    if (account && account.phone) {
      fields.contact.defaultValue = account.phone;
      fields.contact.value = account.phone;
    }

    /* "Use my current location" helper */
    const locField = fields.location.closest('.field');
    const locBtn = document.createElement('button');
    locBtn.type = 'button';
    locBtn.className = 'btn btn-outline btn-sm locate-btn';
    locBtn.innerHTML = '<i class="fa-solid fa-location-crosshairs"></i> Use my current location';
    locField.insertBefore(locBtn, $('.hint', locField));

    locBtn.addEventListener('click', () => {
      if (!('geolocation' in navigator)) { toast('Location is not available on this device.', 'error'); return; }
      locBtn.disabled = true;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          fields.location.value = `Near ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
          clearError(fields.location);
          locBtn.disabled = false;
        },
        () => { toast('Could not get your location. Type it in instead.', 'error'); locBtn.disabled = false; },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    });

    /* Rendering */
    const formatTime = (iso) =>
      new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

    const render = () => {
      const reports = storage.read(KEYS.reports, []).filter((r) => r.owner === session.email);
      if (!reports.length) {
        list.innerHTML = '<li class="empty-state">No reports yet. Reports you submit will show up here.</li>';
        return;
      }
      list.innerHTML = reports.map((r) => {
        const sev = SEVERITY[r.severity] || SEVERITY.moderate;
        return `
        <li class="alert-row" data-id="${escapeHTML(r.id)}">
          <div class="alert-time">${formatTime(r.createdAt)}</div>
          <div class="alert-body">
            <h4>${escapeHTML(r.type)} <span class="badge ${sev.badge}">${sev.label}</span></h4>
            <p><i class="fa-solid fa-location-dot"></i> ${escapeHTML(r.location)}</p>
            <p>${escapeHTML(r.description)}</p>
            <p class="mono report-meta">${escapeHTML(r.id)}${r.contact ? ' · ' + escapeHTML(r.contact) : ''}</p>
          </div>
          <button type="button" class="icon-btn" data-delete aria-label="Delete report ${escapeHTML(r.id)}">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </li>`;
      }).join('');
    };

    list.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-delete]');
      if (!btn) return;
      const id = btn.closest('[data-id]').dataset.id;
      storage.write(KEYS.reports, storage.read(KEYS.reports, [])
        .filter((r) => !(r.id === id && r.owner === session.email)));
      render();
      toast('Report deleted.');
    });

    /* Validation */
    const validate = () => {
      clearAllErrors(form);
      const errors = [];
      const add = (input, msg) => { showError(input, msg); errors.push(input); };

      if (!fields.type.value) add(fields.type, 'Choose the type of incident.');
      if (fields.location.value.trim().length < 3) add(fields.location, 'Enter a street, landmark or area.');
      if (fields.description.value.trim().length < 10) add(fields.description, 'Describe what is happening in at least 10 characters.');
      const phone = fields.contact.value.trim();
      if (phone && !isValidPhone(phone)) add(fields.contact, 'Enter a valid phone number, or leave this blank.');
      return errors;
    };

    Object.values(fields).forEach((input) => {
      input.addEventListener('input', () => clearError(input));
      input.addEventListener('change', () => clearError(input));
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      clearStatus(status);

      const errors = validate();
      if (errors.length) {
        setStatus(status, 'Fix the highlighted fields and submit again.', 'error');
        errors[0].focus();
        return;
      }

      const report = {
        id: `OS-${Date.now().toString(36).slice(-6).toUpperCase()}`,
        type: fields.type.value,
        severity: (new FormData(form).get('severity')) || 'moderate',
        location: fields.location.value.trim(),
        description: fields.description.value.trim(),
        contact: fields.contact.value.trim(),
        owner: session.email,
        createdAt: new Date().toISOString(),
      };

      const reports = storage.read(KEYS.reports, []);
      reports.unshift(report);
      if (!storage.write(KEYS.reports, reports.slice(0, 100))) {
        setStatus(status, 'Could not save the report. Browser storage is full or blocked.', 'error');
        return;
      }

      form.reset();
      render();
      setStatus(status, `Report ${report.id} saved on this device. In a live deployment it would reach responders.`, 'success');
      setTimeout(() => clearStatus(status), 7000);
    });

    render();
  }

  /* ---------------------------------------------------------------------
     7. Charts (Safety Alerts page) — needs Chart.js loaded first
     --------------------------------------------------------------------- */
  function initCharts() {
    const trendEl = $('#incidentTrendChart');
    const catEl = $('#categoryChart');
    if ((!trendEl && !catEl) || typeof Chart === 'undefined') return;

    Chart.defaults.font.family = cssVar('--font-body');
    Chart.defaults.color = cssVar('--slate');

    const reports = storage.read(KEYS.reports, []);
    const grid = { color: cssVar('--line') };
    const baseOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, grid, ticks: { precision: 0 } },
      },
    };

    if (trendEl) {
      const labels = [];
      const data = [4, 6, 5, 9, 7, 11, 8];          // demo baseline
      for (let i = 6; i >= 0; i--) {
        const day = new Date();
        day.setHours(0, 0, 0, 0);
        day.setDate(day.getDate() - i);
        labels.push(day.toLocaleDateString('en-IN', { weekday: 'short' }));
        const next = new Date(day); next.setDate(day.getDate() + 1);
        data[6 - i] += reports.filter((r) => {
          const t = new Date(r.createdAt);
          return t >= day && t < next;
        }).length;
      }
      new Chart(trendEl, {
        type: 'line',
        data: {
          labels,
          datasets: [{
            data,
            borderColor: cssVar('--alert-red'),
            backgroundColor: cssVar('--alert-red-tint'),
            fill: true,
            tension: 0.35,
            pointRadius: 3,
            pointBackgroundColor: cssVar('--alert-red'),
          }],
        },
        options: baseOptions,
      });
    }

    if (catEl) {
      const categories = ['Fire', 'Medical Emergency', 'Road Accident', 'Crime / Theft', 'Flood / Natural Disaster', 'Other Hazard'];
      const demo = [12, 18, 26, 9, 5, 7];             // demo baseline
      const counts = categories.map((c, i) => demo[i] + reports.filter((r) => r.type === c).length);
      new Chart(catEl, {
        type: 'bar',
        data: {
          labels: categories,
          datasets: [{
            data: counts,
            backgroundColor: [
              cssVar('--alert-red'), cssVar('--info-blue'), cssVar('--signal-amber'),
              cssVar('--slate'), cssVar('--safe-green'), cssVar('--slate-soft'),
            ],
            borderRadius: 6,
          }],
        },
        options: baseOptions,
      });
    }
  }

  /* ---------------------------------------------------------------------
     8. Map (Resources page) — needs Leaflet loaded first
     --------------------------------------------------------------------- */
  const FACILITIES = [
    { name: 'City General Hospital',    type: 'Hospital',      icon: 'fa-hospital',       tone: 'red',   pos: [30.7437, 76.7766] },
    { name: 'Central Police Station',   type: 'Police',        icon: 'fa-shield-halved',  tone: 'blue',  pos: [30.7345, 76.7810] },
    { name: 'Fire Station Sector 17',   type: 'Fire Brigade',  icon: 'fa-fire-extinguisher', tone: 'amber', pos: [30.7382, 76.7852] },
    { name: 'Community Shelter Point',  type: 'Relief Shelter', icon: 'fa-house-chimney', tone: 'green', pos: [30.7290, 76.7700] },
    { name: 'Blood Bank Sector 32',     type: 'Blood Bank',    icon: 'fa-droplet',        tone: 'navy',  pos: [30.7156, 76.7685] },
  ];

  function initMap() {
    const mapEl = $('#resourceMap');
    if (!mapEl) return;

    // Leaflet failed to load (offline, blocked CDN): show a plain OpenStreetMap embed instead
    if (typeof L === 'undefined') {
      mapEl.innerHTML =
        '<iframe title="Map of the area" loading="lazy" style="width:100%;height:100%;border:0;" ' +
        'src="https://www.openstreetmap.org/export/embed.html?bbox=76.74%2C30.70%2C76.82%2C30.77&amp;layer=mapnik"></iframe>';
      return;
    }

    const map = L.map(mapEl, { scrollWheelZoom: false });
    // Tile providers that need no API key. OpenStreetMap refuses requests that
    // carry no Referer (pages opened from a file), so Esri goes first in that case.
    // If the active provider keeps failing, the map switches to the next one.
    const PROVIDERS = {
      osm: {
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        options: { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' },
      },
      esri: {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
        options: { maxZoom: 19, attribution: 'Tiles &copy; Esri, HERE, Garmin, OpenStreetMap contributors' },
      },
    };
    const order = location.protocol === 'file:' ? ['esri', 'osm'] : ['osm', 'esri'];
    let providerIndex = 0;
    let tileErrors = 0;
    let baseLayer = null;

    const useProvider = (index) => {
      const p = PROVIDERS[order[index]];
      if (baseLayer) baseLayer.remove();
      tileErrors = 0;
      baseLayer = L.tileLayer(p.url, p.options).addTo(map);
      baseLayer.on('tileerror', () => {
        tileErrors += 1;
        if (tileErrors >= 4 && providerIndex < order.length - 1) {
          providerIndex += 1;
          useProvider(providerIndex);
        }
      });
    };
    useProvider(0);

    const markers = {};
    FACILITIES.forEach((f) => {
      const icon = L.divIcon({
        className: 'map-pin-wrap',
        html: `<span class="map-pin pin-${f.tone}"><i class="fa-solid ${f.icon}"></i></span>`,
        iconSize: [32, 32],
        iconAnchor: [16, 34],
        popupAnchor: [0, -34],
      });
      markers[f.name] = L.marker(f.pos, { icon, title: f.name })
        .addTo(map)
        .bindPopup(`<strong>${escapeHTML(f.name)}</strong><br>${escapeHTML(f.type)}<br><em>Demo location</em>`);
    });
    map.fitBounds(L.latLngBounds(FACILITIES.map((f) => f.pos)), { padding: [40, 40] });

    /* Click a table row to jump to its marker */
    $$('.data-table tbody tr').forEach((row) => {
      const name = row.cells[0] && row.cells[0].textContent.trim();
      const facility = FACILITIES.find((f) => f.name === name);
      if (!facility) return;
      row.setAttribute('tabindex', '0');
      row.dataset.facility = name;
      const go = () => {
        mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        map.flyTo(facility.pos, 16);
        markers[name].openPopup();
      };
      row.addEventListener('click', go);
      row.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    });

    /* "Find me" control */
    const Locate = L.Control.extend({
      options: { position: 'topright' },
      onAdd() {
        const btn = L.DomUtil.create('button', 'map-locate');
        btn.type = 'button';
        btn.innerHTML = '<i class="fa-solid fa-location-crosshairs"></i> Find me';
        L.DomEvent.disableClickPropagation(btn);
        let youMarker = null;
        btn.addEventListener('click', () => {
          if (!('geolocation' in navigator)) { toast('Location is not available on this device.', 'error'); return; }
          btn.disabled = true;
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const here = [pos.coords.latitude, pos.coords.longitude];
              if (youMarker) youMarker.remove();
              youMarker = L.circleMarker(here, {
                radius: 9, color: '#fff', weight: 3, fillColor: cssVar('--info-blue'), fillOpacity: 1,
              }).addTo(map).bindPopup('You are here').openPopup();
              map.flyTo(here, 14);
              btn.disabled = false;
            },
            () => { toast('Could not get your location.', 'error'); btn.disabled = false; },
            { enableHighAccuracy: true, timeout: 8000 }
          );
        });
        return btn;
      },
    });
    map.addControl(new Locate());
  }

  /* ---------------------------------------------------------------------
     9. Accounts: login + signup (demo only, stored in this browser)
     --------------------------------------------------------------------- */
  const randomSalt = () => {
    if (window.crypto && crypto.getRandomValues) {
      return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
    }
    return Math.random().toString(16).slice(2, 18);
  };

  async function hashPassword(password, salt) {
    if (window.crypto && crypto.subtle) {
      const bytes = new TextEncoder().encode(`${salt}:${password}`);
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    }
    return `x${btoa(encodeURIComponent(`${salt}:${password}`))}`;   // fallback for very old browsers
  }

  function passwordScore(pw) {
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
    if (/\d/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score++;
    return score;
  }

  function initPasswordToggles() {
    $$('[data-toggle-password]').forEach((btn) => {
      const input = $('input', btn.closest('.input-wrap'));
      const icon = $('i', btn);
      btn.addEventListener('click', () => {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.setAttribute('aria-pressed', String(show));
        btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
        icon.classList.toggle('fa-eye', !show);
        icon.classList.toggle('fa-eye-slash', show);
      });
    });
  }

  function initAuthForms() {
    const loginForm = $('[data-login-form]');
    const signupForm = $('[data-signup-form]');
    if (!loginForm && !signupForm) return;

    // Keep ?next=... when moving between login and signup
    $$('.auth-switch a').forEach((a) => { a.href += location.search; });

    // Already logged in? Skip the form.
    if (getSession()) { location.replace(safeNext()); return; }

    /* ---- Login ---- */
    if (loginForm) {
      const status = $('[data-form-status]', loginForm);
      const email = $('#email', loginForm);
      const password = $('#password', loginForm);
      if (new URLSearchParams(location.search).get('next')) {
        setStatus(status, 'Log in to continue. SOS and emergency numbers work without an account.', 'info');
      }
      [email, password].forEach((i) => i.addEventListener('input', () => { clearError(i); clearStatus(status); }));

      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearAllErrors(loginForm);
        clearStatus(status);

        const errors = [];
        if (!EMAIL_RE.test(email.value.trim())) { showError(email, 'Enter a valid email address.'); errors.push(email); }
        if (!password.value) { showError(password, 'Enter your password.'); errors.push(password); }
        if (errors.length) { errors[0].focus(); return; }

        const users = storage.read(KEYS.users, {});
        const user = users[email.value.trim().toLowerCase()];
        const hash = user ? await hashPassword(password.value, user.salt) : null;

        if (!user || hash !== user.hash) {
          setStatus(status, 'Email or password is incorrect.', 'error');
          password.value = '';
          password.focus();
          return;
        }

        startSession(user, $('#remember', loginForm).checked);
        setStatus(status, `Welcome back, ${user.name.split(' ')[0]}. Taking you in…`, 'success');
        setTimeout(() => location.assign(safeNext()), 700);
      });
    }

    /* ---- Signup ---- */
    if (signupForm) {
      const status = $('[data-form-status]', signupForm);
      const f = {
        name: $('#name', signupForm),
        email: $('#email', signupForm),
        phone: $('#phone', signupForm),
        password: $('#password', signupForm),
        confirm: $('#confirm', signupForm),
        terms: $('#terms', signupForm),
      };
      const meter = $('[data-strength]', signupForm);
      const meterLabel = $('[data-strength-label]', signupForm);
      const LABELS = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];

      Object.values(f).forEach((i) => i.addEventListener('input', () => { clearError(i); clearStatus(status); }));
      f.terms.addEventListener('change', () => clearStatus(status));

      f.password.addEventListener('input', () => {
        const pw = f.password.value;
        const score = pw ? passwordScore(pw) : 0;
        meter.dataset.level = String(score);
        meterLabel.textContent = pw ? LABELS[score] : 'Use 8+ characters with a letter and a number.';
      });

      signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearAllErrors(signupForm);
        clearStatus(status);

        const errors = [];
        const add = (input, msg) => { showError(input, msg); errors.push(input); };
        const pw = f.password.value;

        if (f.name.value.trim().length < 2) add(f.name, 'Enter your full name.');
        if (!EMAIL_RE.test(f.email.value.trim())) add(f.email, 'Enter a valid email address.');
        if (f.phone.value.trim() && !isValidPhone(f.phone.value.trim())) add(f.phone, 'Enter a valid phone number, or leave this blank.');
        if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) add(f.password, 'Use at least 8 characters, with a letter and a number.');
        if (f.confirm.value !== pw) add(f.confirm, 'Passwords do not match.');
        if (!f.terms.checked) {
          setStatus(status, 'Tick the box to confirm you understand this is a demo build.', 'error');
          if (!errors.length) f.terms.focus();
        }
        if (errors.length) { errors[0].focus(); return; }
        if (!f.terms.checked) return;

        const users = storage.read(KEYS.users, {});
        const key = f.email.value.trim().toLowerCase();
        if (users[key]) { add(f.email, 'An account with this email already exists. Log in instead.'); f.email.focus(); return; }

        const salt = randomSalt();
        const user = {
          name: f.name.value.trim(),
          email: key,
          phone: f.phone.value.trim(),
          salt,
          hash: await hashPassword(pw, salt),
          createdAt: new Date().toISOString(),
        };
        users[key] = user;
        if (!storage.write(KEYS.users, users)) {
          setStatus(status, 'Could not save your account. Browser storage is full or blocked.', 'error');
          return;
        }

        startSession(user, true);
        setStatus(status, 'Account created. Taking you in…', 'success');
        setTimeout(() => location.assign(safeNext()), 900);
      });
    }
  }

  /* ---------------------------------------------------------------------
     Boot — one failing module must not break the others
     --------------------------------------------------------------------- */
  const modules = [
    initAuthGate, initYear, initNav, initAuthNav, initSOS, initContactList,
    initIncidentForm, initCharts, initMap, initPasswordToggles, initAuthForms,
  ];

  const boot = () => modules.forEach((fn) => {
    try { fn(); } catch (err) { console.error(`[OneSafe] ${fn.name} failed:`, err); }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
