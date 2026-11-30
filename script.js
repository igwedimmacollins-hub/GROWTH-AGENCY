(() => {
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('site-nav');
  const desktop = window.matchMedia('(min-width: 900px)');

  /* ---------- Hamburger menu ---------- */
  const setOpen = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('click', (e) => { if (!header.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
  });
  desktop.addEventListener('change', (e) => { if (e.matches) setOpen(false); });

  /* ---------- Header: transparent over the hero, solid once the hero is behind you ---------- */
  const heroEl = document.querySelector('.hero');
  const onScroll = () => header.classList.toggle('is-stuck', heroEl.getBoundingClientRect().bottom <= 0);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Payment scene (checkout -> success -> 97/3 split) ---------- */
  const hero = document.querySelector('.hero');
  const scene = hero.querySelector('.scene');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const el = {
    sales: scene.querySelector('[data-count="sales"]'),
    you: scene.querySelector('[data-count="you"]'),
    gr: scene.querySelector('[data-count="gr"]'),
  };
  const START = { sales: 204000, you: 0, gr: 0 };
  const END = { sales: 301000, you: 97000, gr: 3000 };
  const STATES = ['is-loading', 'is-paid', 'is-split'];
  const fmt = (n) => '₦' + Math.round(n).toLocaleString('en-US');

  let timers = [];
  let frames = [];
  let running = false;

  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const setCounts = (v) => { for (const k in el) el[k].textContent = fmt(v[k]); };
  const clearAll = () => {
    timers.forEach(clearTimeout);
    frames.forEach(cancelAnimationFrame);
    timers = [];
    frames = [];
  };
  const countUp = (key, ms) => {
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min((now - t0) / ms, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el[key].textContent = fmt(START[key] + (END[key] - START[key]) * eased);
      if (p < 1) frames.push(requestAnimationFrame(tick));
    };
    frames.push(requestAnimationFrame(tick));
  };

  const play = () => {
    clearAll();
    scene.classList.add('is-reset');
    scene.classList.remove(...STATES);
    setCounts(START);
    later(() => scene.classList.remove('is-reset'), 150);
    later(() => scene.classList.add('is-loading'), 1600);
    later(() => scene.classList.add('is-paid'), 2800);
    later(() => {
      scene.classList.add('is-split');
      Object.keys(el).forEach((k) => countUp(k, 1100));
    }, 3700);
    later(() => scene.classList.add('is-reset'), 8400);
    later(play, 9100);
  };

  const showFinalState = () => {
    clearAll();
    scene.classList.remove('is-reset');
    scene.classList.add(...STATES);
    setCounts(END);
  };

  const startScene = () => { if (!running) { running = true; play(); } };
  const stopScene = () => { running = false; clearAll(); };

  /* ---------- Cursor parallax (desktop pointers only) ---------- */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion.matches) {
    let frame = 0, x = 0, y = 0;
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      y = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (!frame) frame = requestAnimationFrame(() => {
        scene.style.setProperty('--px', x.toFixed(3));
        scene.style.setProperty('--py', y.toFixed(3));
        frame = 0;
      });
    }, { passive: true });
  }

  /* ---------- Pause everything when it can't be seen ---------- */
  let inView = true;
  const syncMotion = () => {
    if (reduceMotion.matches) { hero.classList.add('is-paused'); stopScene(); showFinalState(); return; }
    const run = inView && !document.hidden;
    hero.classList.toggle('is-paused', !run);
    run ? startScene() : stopScene();
  };

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; syncMotion(); }).observe(hero);
  }
  document.addEventListener('visibilitychange', syncMotion);
  reduceMotion.addEventListener('change', syncMotion);
  syncMotion();
  /* ---------- Problem scenes: loop while on screen, pause when not ---------- */
  const fmtN = (n) => '₦' + Math.round(n).toLocaleString('en-US');
  const TOTAL = { look: 8000, leak: 9000, cash: 9200, brand: 7000, web: 8000, chat: 8500, pay: 7500 };

  const makeScene = (card, total, setup) => {
    let timers = [], frames = [], on = false;
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    const tween = (from, to, ms, apply) => {
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min((now - t0) / ms, 1);
        apply(from + (to - from) * (1 - Math.pow(1 - p, 3)));
        if (p < 1) frames.push(requestAnimationFrame(tick));
      };
      frames.push(requestAnimationFrame(tick));
    };
    const clear = () => { timers.forEach(clearTimeout); frames.forEach(cancelAnimationFrame); timers = []; frames = []; };
    const api = setup(card, at, tween);
    const play = () => {
      clear();
      card.classList.remove('is-a', 'is-b', 'is-hit');
      card.classList.add('is-out', 'is-snap');
      api.reset();
      api.steps();
      at(150, () => card.classList.remove('is-out', 'is-snap'));
      at(total - 600, () => card.classList.add('is-out'));
      at(total, play);
    };
    return {
      start: () => { if (!on) { on = true; play(); } },
      stop: () => { on = false; clear(); },
      final: () => { clear(); api.reset(); api.final(); },
    };
  };

  const setups = {
    look: (card, at) => ({
      reset: () => {},
      steps: () => at(900, () => card.classList.add('is-b')),
      final: () => card.classList.add('is-b'),
    }),
    leak: (card, at) => {
      const label = card.querySelector('.chip-label');
      const count = card.querySelector('.chip-n');
      const set = (text, n) => { label.textContent = text; count.textContent = n; };
      return {
        reset: () => set('Leads lost', 0),
        steps: () => {
          at(300, () => card.classList.add('is-a'));
          [1, 2, 3, 4].forEach((n, i) => at(600 + i * 600, () => set('Leads lost', n)));
          at(4300, () => { card.classList.add('is-b'); set('Leads captured', 4); });
        },
        final: () => { card.classList.add('is-a', 'is-b'); set('Leads captured', 4); },
      };
    },
    cash: (card, at, tween) => {
      const amount = card.querySelector('[data-bal]');
      const fill = card.querySelector('[data-fill]');
      const show = (v) => { amount.textContent = fmtN(v); fill.style.transform = 'scaleX(' + (v / 3200000) + ')'; };
      return {
        reset: () => show(3200000),
        steps: () => {
          at(1500, () => card.classList.add('is-hit'));
          at(1950, () => tween(3200000, 200000, 900, show));
          at(4400, () => { card.classList.add('is-b'); tween(200000, 3200000, 500, show); });
          at(5300, () => tween(3200000, 3175000, 500, show));
        },
        final: () => { card.classList.add('is-b'); show(3175000); },
      };
    },
  };

  const phased = (tb) => (card, at) => ({
    reset: () => {},
    steps: () => { at(300, () => card.classList.add('is-a')); at(tb, () => card.classList.add('is-b')); },
    final: () => card.classList.add('is-a', 'is-b'),
  });
  Object.assign(setups, { brand: phased(2600), web: phased(3600), chat: phased(4300), pay: phased(3000) });

  const scenes = new Map();
  document.querySelectorAll('.pcard, .shelf').forEach((card) => {
    const kind = card.dataset.scene;
    scenes.set(card, makeScene(card, TOTAL[kind], setups[kind]));
  });

  if (reduceMotion.matches || !('IntersectionObserver' in window)) {
    scenes.forEach((scene) => scene.final());
  } else {
    const visible = new Set();
    const refresh = () => scenes.forEach((scene, card) => (visible.has(card) && !document.hidden ? scene.start() : scene.stop()));
    const sceneObserver = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
      refresh();
    }, { threshold: 0.3 });
    scenes.forEach((scene, card) => sceneObserver.observe(card));
    document.addEventListener('visibilitychange', refresh);
  }
  /* ---------- Shelves: cursor spotlight + staggered reveal ---------- */
  const shelves = document.querySelectorAll('.shelf');
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    shelves.forEach((card) => card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true }));
  }
  const shelfGrid = document.querySelector('.shelf-grid');
  if (shelfGrid && 'IntersectionObserver' in window && !reduceMotion.matches) {
    shelves.forEach((card, i) => { card.classList.add('will-reveal'); card.style.setProperty('--ri', i); });
    const revealObserver = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      shelves.forEach((card) => card.classList.add('is-in'));
      setTimeout(() => shelves.forEach((card) => card.classList.remove('will-reveal', 'is-in')), 1400);
      revealObserver.disconnect();
    }, { threshold: 0.12 });
    revealObserver.observe(shelfGrid);
  }
  /* ---------- 3% calculator ---------- */
  const calc = document.querySelector('.calc');
  if (calc) {
    const range = calc.querySelector('.range');
    const out = {
      sales: calc.querySelector('[data-sales]'),
      keep: calc.querySelector('[data-keep]'),
      fee: calc.querySelector('[data-fee]'),
    };
    const lo = Number(range.min);
    const hi = Number(range.max);
    const render = () => {
      const v = Number(range.value);
      out.sales.textContent = fmtN(v);
      out.keep.textContent = fmtN(v * 0.97);
      out.fee.textContent = fmtN(v * 0.03);
      range.style.setProperty('--p', ((v - lo) / (hi - lo)) * 100 + '%');
    };
    range.addEventListener('input', render);
    render();
  }
  /* ---------- Work gallery: repeat each row to fill the screen, drift slowly, pause off-screen ---------- */
  const workSec = document.querySelector('.work-sec');
  if (workSec) {
    if (!reduceMotion.matches) {
      workSec.querySelectorAll('.row').forEach((row) => {
        const items = Array.from(row.children);
        const setWidth = row.getBoundingClientRect().width;
        const sets = Math.max(2, Math.ceil((window.innerWidth * 1.3) / setWidth) + 1);
        for (let i = 1; i < sets; i++) {
          items.forEach((item) => {
            const copy = item.cloneNode(true);
            copy.setAttribute('aria-hidden', 'true');
            row.appendChild(copy);
          });
        }
        row.style.setProperty('--shift', (-100 / sets) + '%');
      });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => workSec.classList.toggle('is-paused', !entry.isIntersecting)).observe(workSec);
    }
  }
  /* ---------- How it works: light each step as it scrolls into view ---------- */
  const stepEls = document.querySelectorAll('.step');
  if (reduceMotion.matches || !('IntersectionObserver' in window)) {
    stepEls.forEach((s) => s.classList.add('is-lit'));
  } else {
    const stepObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('is-lit'); stepObserver.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    stepEls.forEach((s) => stepObserver.observe(s));
  }
  /* ---------- Shelf order flow: package, details, sample, confirm ---------- */
  const WHATSAPP = '2349164079337';
  const ART = { a1: '<b>K</b>', a2: '', a3: '<b>Fresh<br>drop</b>', a4: '<b>LUMO</b>', a5: '<i class="ph"></i>', a6: '<i></i><i></i>', a7: '<i class="c"></i>', a8: '' };
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const digitsOf = (v) => String(v).replace(/\D/g, '');
  const toPhone = (v) => { const d = digitsOf(v); return d.startsWith('0') ? '234' + d.slice(1) : d; };
  const chat = (text) => window.open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text), '_blank', 'noopener');

  /* MOCK PACKAGES, PRICES AND SAMPLES: replace with your real ones. The first package's price should match the "From" price on the card. */
  const SERVICES = {
    brand: { title: 'Brand graphics', price: 'From ₦50,000',
      samples: [['a1', 'Kora Foods', 'Brand'], ['a3', 'Kora Foods', 'Social'], ['a4', 'Lumo Health', 'Logo']],
      fields: [
        { kind: 'text', name: 'business', label: 'Business name', required: true },
        { kind: 'chips', name: 'style', label: 'Style you like', options: ['Minimal', 'Bold', 'Playful', 'Premium'] },
        { kind: 'text', name: 'colours', label: 'Colours you like or want to avoid', placeholder: 'e.g. green and black, no red' },
      ],
      packages: [
        { name: 'Essentials', price: 50000, items: ['Logo with 3 concepts and 2 revisions', 'Colour palette and fonts', '5 social post templates', 'Profile and cover images for 2 platforms', 'All files delivered (PNG, SVG)'] },
        { name: 'Standard', price: 90000, rec: true, items: ['Everything in Essentials', 'Full brand guide (PDF)', '12 social post templates', 'Business card and email signature', 'WhatsApp Business profile kit'] },
        { name: 'Complete', price: 150000, items: ['Everything in Standard', 'Flyer or packaging design', '20 social post templates', '30-day content calendar', 'Launch pack: 5 posts and 3 stories', '1 month of free tweaks'] },
      ] },
    web: { title: 'Sales-driven website', price: 'From ₦150,000',
      samples: [['a2', 'Lumo Health', 'Website'], ['a5', 'Zuri Store', 'Store design'], ['a8', 'Zuri Store', 'Dashboard']],
      fields: [
        { kind: 'text', name: 'business', label: 'Business name', required: true },
        { kind: 'chips', name: 'pages', label: 'What should the site include?', multi: true, options: ['Home', 'Shop', 'Booking', 'Contact', 'Blog'] },
        { kind: 'text', type: 'url', name: 'current', label: 'Current website or page (if any)', placeholder: 'https://' },
      ],
      packages: [
        { name: 'One page', price: 150000, items: ['Custom-coded, mobile-first page', 'Order or enquiry buttons', 'Fast hosting set up', 'Search and share previews'] },
        { name: 'Up to 5 pages', price: 250000, rec: true, items: ['Everything in One page', 'Up to 5 pages', 'Contact and WhatsApp forms', 'Visitor analytics set up'] },
        { name: 'Online store', price: 400000, items: ['Everything in 5 pages', 'Product catalog (up to 30 items)', 'Checkout with Paystack or Flutterwave', 'Order notifications'] },
      ] },
    chat: { title: 'WhatsApp funnel', price: 'From ₦40,000',
      samples: [['a3', 'Kora Foods', 'Social'], ['a5', 'Zuri Store', 'Store design'], ['a7', 'Ayo Learn', 'Campaign']],
      fields: [
        { kind: 'text', name: 'sell', label: 'What do you sell?', required: true },
        { kind: 'chips', name: 'source', label: 'Where do your customers find you?', multi: true, options: ['Instagram', 'TikTok', 'Facebook', 'Ads', 'Other'] },
        { kind: 'chips', name: 'volume', label: 'Enquiries you get a month', options: ['Under 50', '50 to 200', 'Over 200'] },
      ],
      packages: [
        { name: 'Basic', price: 40000, items: ['Click-to-chat links and QR code', 'Auto-reply and away message', 'Product catalog set up'] },
        { name: 'Standard', price: 80000, rec: true, items: ['Everything in Basic', 'Lead capture page', 'Follow-up message templates'] },
        { name: 'Advanced', price: 150000, items: ['Everything in Standard', 'Payment links inside the chat', 'Lead tracker sheet'] },
      ] },
    pay: { title: 'Payment gateway setup', price: 'From ₦60,000',
      samples: [['a8', 'Zuri Store', 'Dashboard'], ['a5', 'Zuri Store', 'Store design'], ['a2', 'Lumo Health', 'Website']],
      fields: [
        { kind: 'chips', name: 'gateway', label: 'Which gateway?', options: ['Paystack', 'Flutterwave', 'Not sure'] },
        { kind: 'chips', name: 'registered', label: 'Is your business registered?', options: ['Registered (CAC)', 'Not yet'] },
        { kind: 'text', type: 'url', name: 'current', label: 'Where will it be used? (site or app link)', placeholder: 'https://' },
      ],
      packages: [
        { name: 'Setup', price: 60000, items: ['One gateway connected', 'Tested from start to finish', 'Clear success and failure screens'] },
        { name: 'Plus', price: 100000, rec: true, items: ['Everything in Setup', 'Receipts and confirmation emails', 'Failed-payment handling'] },
        { name: 'Store', price: 150000, items: ['Everything in Plus', 'Split payments or subscriptions', 'Test and live mode handover'] },
      ] },
  };

  let openOrder = () => {};
  const dialog = document.getElementById('order-dialog');
  if (dialog) {
    const form = document.getElementById('order-form');
    const panes = Array.from(form.querySelectorAll('.ds'));
    const stepLis = Array.from(document.querySelectorAll('#dlg-steps li'));
    const pkgList = document.getElementById('pkg-list');
    const fieldsHost = document.getElementById('dlg-fields');
    const customHost = document.getElementById('dlg-custom');
    const thumbsHost = document.getElementById('dlg-thumbs');
    const sumHost = document.getElementById('dlg-sum');
    const backBtn = document.getElementById('dlg-back');
    const nextBtn = document.getElementById('dlg-next');
    const doneBox = dialog.querySelector('.dlg-done');
    const fileInput = document.getElementById('f-sample-files');
    const fileList = document.getElementById('file-list');
    const LAST = panes.length - 1;
    let key = 'brand';
    let pane = 0;

    const chosen = () => (form.elements.pkg ? form.elements.pkg.value : '');
    const fieldHTML = (f) => {
      if (f.kind === 'chips') {
        const type = f.multi ? 'checkbox' : 'radio';
        const chips = f.options.map((o) => '<label class="chip"><input type="' + type + '" name="' + f.name + '" value="' + o + '"><span>' + o + '</span></label>').join('');
        return '<fieldset class="field"><legend class="f-label">' + f.label + '</legend><div class="chips">' + chips + '</div></fieldset>';
      }
      return '<div class="field"><label class="f-label" for="f-' + f.name + '">' + f.label + '</label><input class="in" id="f-' + f.name + '" name="' + f.name + '" type="' + (f.type || 'text') + '"' + (f.required ? ' required' : '') + (f.placeholder ? ' placeholder="' + f.placeholder + '"' : '') + '></div>';
    };

    const isValid = (n) => {
      if (n === 0) return chosen() !== '';
      return Array.from(panes[n].querySelectorAll('[required]')).filter((el) => el.offsetParent !== null).every((el) =>
        el.type === 'tel' ? digitsOf(el.value).length >= 10 : el.value.trim().length > 0);
    };
    const refresh = () => { nextBtn.disabled = !isValid(pane); };

    const renderSummary = () => {
      const s = SERVICES[key];
      const v = chosen();
      if (v === 'custom') {
        sumHost.innerHTML = '<div class="sum-row"><span>Custom request</span><b>We’ll quote you</b></div><p>We’ll read your brief and send you a price on WhatsApp. There’s no obligation.</p>';
      } else {
        const p = s.packages[Number(v)];
        sumHost.innerHTML = '<div class="sum-row"><span>' + s.title + ': ' + p.name + '</span><b>' + fmtN(p.price) + '</b></div><ul>' + p.items.map((i) => '<li>' + i + '</li>').join('') + '</ul>';
      }
    };

    const showPane = (n) => {
      pane = n;
      panes.forEach((p, i) => { p.hidden = i !== n; });
      stepLis.forEach((li, i) => { li.classList.toggle('is-on', i === n); li.classList.toggle('is-done', i < n); });
      backBtn.hidden = n === 0;
      nextBtn.textContent = n === LAST ? 'Send my request' : 'Continue';
      if (n === 1) { const custom = chosen() === 'custom'; fieldsHost.hidden = custom; customHost.hidden = !custom; }
      if (n === LAST) renderSummary();
      refresh();
      dialog.querySelector('.dlg-panel').scrollTop = 0;
      panes[n].focus({ preventScroll: true });
    };

    openOrder = (k, pkgIndex) => {
      const s = SERVICES[k];
      if (!s || dialog.open) return;
      key = k;
      document.getElementById('dlg-title').textContent = s.title;
      document.getElementById('dlg-tag').textContent = s.price;
      thumbsHost.innerHTML = s.samples.map(([art, name, tag]) =>
        '<figure class="thumb"><div class="thumb-art"><div class="art ' + art + '">' + ART[art] + '</div></div><figcaption>' + name + '<br>' + tag + '</figcaption></figure>').join('');
      pkgList.innerHTML = s.packages.map((p, i) =>
        '<label class="pkg"><input type="radio" name="pkg" value="' + i + '"><span class="pkg-in">' + (p.rec ? '<i class="pkg-tag">Recommended</i>' : '') +
        '<b class="pkg-name">' + p.name + '</b><em class="pkg-price">' + fmtN(p.price) + '</em><ul class="pkg-list">' + p.items.map((x) => '<li>' + x + '</li>').join('') + '</ul></span></label>').join('') +
        '<label class="pkg pkg-custom"><input type="radio" name="pkg" value="custom"><span class="pkg-in"><b class="pkg-name">Something different</b><span class="pkg-note">Need something that isn’t listed? Tell us what you want and we’ll send you a quote.</span></span></label>';
      fieldsHost.innerHTML = s.fields.map(fieldHTML).join('');
      form.reset();
      if (typeof pkgIndex === 'number') form.elements.pkg.value = String(pkgIndex);
      fileList.textContent = '';
      form.hidden = false;
      doneBox.hidden = true;
      dialog.querySelector('.dlg-head').hidden = false;
      stepLis[0].parentElement.hidden = false;
      showPane(0);
      dialog.showModal();
    };

    document.querySelectorAll('[data-open]').forEach((btn) => btn.addEventListener('click', () => openOrder(btn.dataset.open)));
    dialog.querySelector('.dlg-x').addEventListener('click', () => dialog.close());
    dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    form.addEventListener('change', refresh);
    form.addEventListener('input', refresh);
    form.addEventListener('submit', (e) => e.preventDefault());
    backBtn.addEventListener('click', () => { if (pane > 0) showPane(pane - 1); });

    fileInput.addEventListener('change', () => {
      const files = Array.from(fileInput.files).slice(0, 3);
      const tooBig = files.some((f) => f.size > 5 * 1024 * 1024);
      fileList.textContent = files.map((f) => f.name).join(', ') + (tooBig ? ' (a file is over 5 MB, please send it in the chat instead)' : '');
    });

    /* Right now a request opens WhatsApp with the details filled in.
       When Supabase is connected, insert the request into the leads table here and upload the files to Storage. */
    const sendRequest = () => {
      const s = SERVICES[key];
      const data = new FormData(form);
      const v = chosen();
      const lines = ['Hi GROWTH, I’d like to order: ' + s.title];
      if (v === 'custom') {
        lines.push('Package: Custom request (please quote me)', '', 'What I need: ' + data.get('brief'));
        if (data.get('budget')) lines.push('Budget: ' + data.get('budget'));
      } else {
        const p = s.packages[Number(v)];
        lines.push('Package: ' + p.name + ' (' + fmtN(p.price) + ')', '');
        s.fields.forEach((f) => {
          const vals = data.getAll(f.name).filter(Boolean);
          if (vals.length) lines.push(f.label + ': ' + vals.join(', '));
        });
      }
      if (data.get('sample_link')) lines.push('Sample link: ' + data.get('sample_link'));
      const files = Array.from(fileInput.files).slice(0, 3).map((f) => f.name);
      if (files.length) lines.push('Sample files to attach: ' + files.join(', '));
      if (data.get('notes')) lines.push('Notes: ' + data.get('notes'));
      lines.push('', 'Name: ' + data.get('name'), 'WhatsApp: +' + toPhone(data.get('whatsapp')));
      chat(lines.join('\n'));
      form.hidden = true;
      dialog.querySelector('.dlg-head').hidden = true;
      stepLis[0].parentElement.hidden = true;
      doneBox.hidden = false;
    };
    nextBtn.addEventListener('click', () => { if (!isValid(pane)) return; pane === LAST ? sendRequest() : showPane(pane + 1); });
  }

  /* ---------- Free Growth Check-up: paste a link, scan it, show a report ---------- */
  const cuForm = document.getElementById('cu-form');
  if (cuForm) {
    const $ = (id) => document.getElementById(id);
    const urlInput = $('cu-url');
    const errorEl = $('cu-error');
    const scanBox = $('cu-scan');
    const reportBox = $('cu-report');
    const zeroBox = $('cu-zero');
    const panels = [cuForm, scanBox, reportBox, zeroBox];
    const showOnly = (p) => panels.forEach((x) => { x.hidden = x !== p; });
    const CIRC = 2 * Math.PI * 52;
    const SCAN = ['Opening your page', 'Testing speed on mobile', 'Checking your brand look', 'Looking for ways to pay or order', 'Writing your report'];
    const state = { url: '', data: null, unlocked: false, phone: '' };

    /* MOCK ANALYSIS: this only invents plausible results from the link so you can see the design.
       Replace analyse() with a request to your Cloudflare Worker, which should return the same shape:
       { score, areas: [{ label, score }], findings: [{ area, title, detail, fix }] } with fix one of brand, web, chat, pay.
       Until then the report is labelled "Preview data". Do not publish the mock as if it were a real scan. */
    const ISSUES = {
      brand: ['Your visuals look inconsistent', 'Colours and fonts change from post to post, which makes a business feel less established and less worth full price.'],
      speed: ['Your page is slow and awkward on a phone', 'Many of your customers are on mobile data. If the page takes too long to load or is hard to tap, they leave before they see your offer.'],
      trust: ['Little here shows customers they can trust you', 'There are no clear reviews, past work, or contact details near the top. First-time buyers look for these before paying.'],
      pay: ['Visitors can’t pay or order directly', 'Interested people have to ask how to pay. Every extra step loses some of them, so a built-in checkout would turn more visits into sales.'],
      chat: ['There’s no quick way to reach you on WhatsApp', 'Without a chat button and an automatic first reply, interested buyers drift away before you can respond.'],
    };
    const hashOf = (s) => { let x = 0; for (const ch of s) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x; };
    const analyse = (url) => new Promise((resolve) => {
      const h = hashOf(url.toLowerCase());
      const salesKey = h % 2 ? 'pay' : 'chat';
      const rows = [
        { label: 'Brand look', issue: 'brand', fix: 'brand' },
        { label: 'Speed and mobile', issue: 'speed', fix: 'web' },
        { label: 'Trust', issue: 'trust', fix: 'web' },
        { label: 'Sales capture', issue: salesKey, fix: salesKey },
      ].map((r, i) => ({ ...r, score: 34 + ((h >>> (i * 5)) % 52) }));
      const score = Math.round(rows.reduce((t, r) => t + r.score, 0) / rows.length);
      const findings = rows.slice().sort((a, b) => a.score - b.score).map((r) => ({ area: r.label, title: ISSUES[r.issue][0], detail: ISSUES[r.issue][1], fix: r.fix }));
      setTimeout(() => resolve({ score, areas: rows.map((r) => ({ label: r.label, score: r.score })), findings }), 200);
    });

    const runScan = () => new Promise((resolve) => {
      const list = $('scan-steps');
      const fill = $('scan-fill');
      list.innerHTML = SCAN.map((s) => '<li>' + s + '</li>').join('');
      fill.style.transform = 'scaleX(0)';
      let i = 0;
      const tick = () => {
        if (i > 0) list.children[i - 1].className = 'is-done';
        if (i < SCAN.length) {
          list.children[i].className = 'is-on';
          i += 1;
          fill.style.transform = 'scaleX(' + i / SCAN.length + ')';
          setTimeout(tick, reduceMotion.matches ? 120 : 750);
        } else resolve();
      };
      tick();
    });

    const lockIcon = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg>';
    const fixLabel = (f) => 'Fix this with ' + SERVICES[f].title.toLowerCase() + ': ' + SERVICES[f].price.toLowerCase();

    const renderReport = (animate) => {
      const d = state.data;
      const findings = d.findings.map((f, i) => {
        const open = i === 0 || state.unlocked;
        if (!open) {
          return '<li class="finding locked"><div class="f-head"><span>' + esc(f.area) + '</span><span class="lock">' + lockIcon + 'Locked</span></div><div class="f-body"><h4>This area needs attention before it costs you more sales</h4><p>Unlock the report to see what we found here and what to do about it.</p></div></li>';
        }
        return '<li class="finding"><div class="f-head"><span>' + esc(f.area) + '</span>' + (i === 0 ? '<span class="f-tag">Biggest issue</span>' : '') + '</div><h4>' + esc(f.title) + '</h4><p>' + esc(f.detail) + '</p><button class="btn btn-dark" type="button" data-fix="' + f.fix + '">' + fixLabel(f.fix) + '</button></li>';
      }).join('');
      const panel = state.unlocked
        ? '<div class="unlock"><h4>Your full report is unlocked</h4><p>Send it to us on WhatsApp and we’ll walk you through it and the best order to fix things.</p><button class="btn btn-dark" id="rp-send" type="button">Send my report on WhatsApp</button></div>'
        : '<form class="unlock" id="unlock-form" novalidate><h4>See the full report</h4><p>Enter your WhatsApp number to unlock every finding and your fix list.</p><div class="unlock-form"><label class="sr-only" for="unlock-wa">Your WhatsApp number</label><input class="in" id="unlock-wa" type="tel" inputmode="tel" autocomplete="tel" placeholder="0801 234 5678"><button class="btn btn-dark" type="submit">Send me the full report</button></div><p class="cu-error" id="unlock-error" role="alert" hidden>Please enter a valid WhatsApp number.</p></form>';
      reportBox.innerHTML =
        '<div class="rp-top"><div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="#E5E7EB" stroke-width="10"/><circle class="ring-fg" cx="60" cy="60" r="52" fill="none" stroke="#87E91C" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + CIRC + '" stroke-dashoffset="' + CIRC + '" transform="rotate(-90 60 60)"/></svg><b id="rp-score">0</b></div>' +
        '<div class="rp-info"><span class="demo-badge">Preview data</span><h3>Your Growth Score</h3><p class="rp-url">' + esc(state.url) + '</p><div class="areas">' +
        d.areas.map((a) => '<div class="area"><span>' + a.label + '</span><div class="area-bar"><i class="' + (a.score < 50 ? 'low' : '') + '" data-v="' + a.score + '"></i></div><b>' + a.score + '</b></div>').join('') +
        '</div></div></div><p class="rp-sum">We found ' + d.findings.length + ' things holding back your sales.</p><ul class="findings">' + findings + '</ul>' + panel +
        '<button class="link-btn" id="rp-again" type="button">Check another link</button>';
      const ring = reportBox.querySelector('.ring-fg');
      const scoreEl = $('rp-score');
      const bars = reportBox.querySelectorAll('.area-bar i');
      const apply = () => {
        ring.style.strokeDashoffset = String(CIRC * (1 - d.score / 100));
        bars.forEach((b) => { b.style.transform = 'scaleX(' + b.dataset.v / 100 + ')'; });
      };
      if (!animate || reduceMotion.matches) {
        ring.style.transition = 'none';
        bars.forEach((b) => { b.style.transition = 'none'; });
        apply();
        scoreEl.textContent = d.score;
      } else {
        requestAnimationFrame(() => requestAnimationFrame(apply));
        const t0 = performance.now();
        const tick = (now) => {
          const p = Math.min((now - t0) / 1200, 1);
          scoreEl.textContent = Math.round(d.score * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    };

    const normalise = (raw) => {
      const v = raw.trim();
      if (!v) return null;
      if (/^@[\w.]{2,}$/.test(v)) return { text: 'instagram.com/' + v.slice(1), instagram: true };
      if (/^[^\s]+\.[^\s]{2,}$/.test(v) || /^https?:\/\//i.test(v)) return { text: v.replace(/^https?:\/\//i, '').replace(/\/$/, ''), instagram: /instagram\.com/i.test(v) };
      return null;
    };

    cuForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const parsed = normalise(urlInput.value);
      if (!parsed) { errorEl.textContent = 'Please enter a website or Instagram link, like yourbusiness.com or @yourhandle.'; errorEl.hidden = false; urlInput.focus(); return; }
      errorEl.hidden = true;
      state.url = parsed.text;
      state.unlocked = false;
      $('scan-url').textContent = parsed.text;
      showOnly(scanBox);
      const [data] = await Promise.all([analyse(parsed.text), runScan()]);
      state.data = data;
      renderReport(true);
      showOnly(reportBox);
      reportBox.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'nearest' });
    });

    reportBox.addEventListener('click', (e) => {
      const fix = e.target.closest('[data-fix]');
      if (fix) openOrder(fix.dataset.fix, 0);
      if (e.target.closest('#rp-again')) { showOnly(cuForm); urlInput.value = ''; urlInput.focus(); }
      if (e.target.closest('#rp-send')) {
        const first = state.data.findings[0];
        chat(['Hi GROWTH, I ran the Growth Check-up on ' + state.url + '.', 'My score was ' + state.data.score + '/100.', 'Biggest issue: ' + first.title, '', 'WhatsApp: +' + state.phone].join('\n'));
      }
    });
    reportBox.addEventListener('submit', (e) => {
      if (e.target.id !== 'unlock-form') return;
      e.preventDefault();
      const value = $('unlock-wa').value;
      if (digitsOf(value).length < 10) { $('unlock-error').hidden = false; return; }
      /* When Supabase is connected, save this lead (number, link, score) here before unlocking. */
      state.phone = toPhone(value);
      state.unlocked = true;
      renderReport(false);
    });

    $('cu-none').addEventListener('click', () => showOnly(zeroBox));
    $('zero-back').addEventListener('click', () => { showOnly(cuForm); urlInput.focus(); });
    $('zero-send').addEventListener('click', () => chat('Hi GROWTH, I don’t have a website or page yet and I’d like the Starter Kit (₦25,000 plus 3% of sales).'));
  }
})();