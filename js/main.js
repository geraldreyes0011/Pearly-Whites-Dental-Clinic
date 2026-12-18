(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const CLINIC_EMAIL = 'drstephval@gmail.com';
  const CLINIC_SMS = '+639324012718';

  /* Sticky header shadow */
  const header = $('.site-header');
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 10);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Mobile menu */
  const toggle = $('#menu-toggle');
  const nav = $('#nav');
  const setMenu = (open) => {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    $('.sr-only', toggle).textContent = open ? 'Close menu' : 'Open menu';
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); toggle.focus(); }
  });

  /* Active nav link */
  const links = $$('.nav ul a');
  const sections = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
  const spy = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const id = en.target.id === 'top' ? '#top' : '#' + en.target.id;
      links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => spy.observe(s));

  /* Reveal on scroll */
  const rev = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); rev.unobserve(en.target); }
  }), { threshold: 0.12 });
  $$('.reveal').forEach(el => rev.observe(el));

  /* Service tabs (WAI-ARIA tabs pattern) */
  const tabs = $$('.svc-list [role="tab"]');
  const select = (tab, focus) => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
    tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', e => {
      const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
      if (e.key in keys) { e.preventDefault(); select(tabs[(i + keys[e.key] + tabs.length) % tabs.length], true); }
      if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
      if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
    });
  });

  /* Results strip arrows */
  const strip = $('#strip');
  $$('[data-strip]').forEach(b => b.addEventListener('click', () => {
    strip.scrollBy({ left: Number(b.dataset.strip) * strip.clientWidth * 0.7, behavior: 'smooth' });
  }));

  /* Gallery lightbox */
  const items = $$('.g-item');
  const lb = $('#lightbox');
  const lbImg = $('img', lb);
  const lbCap = $('figcaption', lb);
  let idx = 0, lastFocus = null;
  const show = (i) => {
    idx = (i + items.length) % items.length;
    const img = $('img', items[idx]);
    lbImg.src = items[idx].dataset.full;
    lbImg.alt = img.alt;
    lbCap.textContent = img.alt + ' (' + (idx + 1) + ' of ' + items.length + ')';
  };
  const close = () => { lb.hidden = true; document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); };
  items.forEach((it, i) => it.addEventListener('click', () => {
    lastFocus = it; show(i); lb.hidden = false; document.body.style.overflow = 'hidden'; $('.lb-close', lb).focus();
  }));
  $('.lb-close', lb).addEventListener('click', close);
  $('.lb-prev', lb).addEventListener('click', () => show(idx - 1));
  $('.lb-next', lb).addEventListener('click', () => show(idx + 1));
  lb.addEventListener('click', e => { if (e.target === lb || e.target.tagName === 'FIGURE') close(); });
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
    if (e.key === 'Tab') { // keep focus inside the dialog
      const f = $$('button', lb);
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* Appointment request form: validates, then opens the visitor's SMS or email app with the request filled in */
  const form = $('#book-form');
  const status = $('#form-status');
  const todayISO = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());
  $('#f-date').min = todayISO;

  const rules = {
    name: v => v.trim().length >= 2 || 'Please enter your full name.',
    phone: v => /^(\+?63|0)9\d{9}$/.test(v.replace(/[\s-]/g, '')) || 'Please enter a valid PH mobile number, e.g. 0917 123 4567.',
    date: v => {
      if (!v || v < todayISO) return 'Please choose today or a future date.';
      if (new Date(v + 'T00:00:00').getDay() === 0) return 'The clinic is closed on Sundays. Please choose Monday to Saturday.';
      return true;
    },
    service: v => !!v || 'Please choose a service.'
  };
  const check = (name) => {
    const el = form.elements[name];
    const res = rules[name](el.value);
    const msg = res === true ? '' : res;
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    el.setAttribute('aria-describedby', 'e-' + name);
    $('#e-' + name).textContent = msg;
    return !msg;
  };
  Object.keys(rules).forEach(n => {
    form.elements[n].addEventListener('blur', () => { if (form.elements[n].value) check(n); });
    form.elements[n].addEventListener('input', () => { if (form.elements[n].getAttribute('aria-invalid') === 'true') check(n); });
  });

  let via = 'sms';
  $$('button[type="submit"]', form).forEach(b => b.addEventListener('click', () => { via = b.dataset.via; }));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = Object.keys(rules).map(check).every(Boolean);
    if (!ok) {
      status.className = 'form-status bad';
      status.textContent = 'Please check the highlighted fields.';
      form.querySelector('[aria-invalid="true"]').focus();
      return;
    }
    const f = form.elements;
    const nice = new Date(f.date.value + 'T00:00:00').toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    const lines = [
      'Hello Pearly Whites Dental Clinic! I would like to request an appointment.',
      'Name: ' + f.name.value.trim(),
      'Mobile: ' + f.phone.value.trim(),
      'Preferred date: ' + nice,
      'Service: ' + f.service.value
    ];
    if (f.message.value.trim()) lines.push('Message: ' + f.message.value.trim());
    const body = lines.join('\n');

    if (via === 'sms') {
      // iOS uses "&body=", other platforms "?body="
      const sep = /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) ? '&' : '?';
      window.location.href = 'sms:' + CLINIC_SMS + sep + 'body=' + encodeURIComponent(body);
      status.className = 'form-status ok';
      status.textContent = 'Your messaging app should open with the request filled in. Press send there. On a computer without texting, use "Send by email" or call 0932 401 2718.';
    } else {
      const subject = 'Appointment request: ' + f.service.value + ' (' + nice + ')';
      window.location.href = 'mailto:' + CLINIC_EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      status.className = 'form-status ok';
      status.textContent = 'Your email app should open with the request filled in. Press send there. The clinic will reply to confirm your schedule.';
    }
  });

  $('#year').textContent = new Date().getFullYear();
})();
