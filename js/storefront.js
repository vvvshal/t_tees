    (() => {
      'use strict';

      const GARMENT_ASPECT = 4 / 3;

      let SITE_CONFIG = {};
      let PRODUCTS = [];
      let TABS = [];

      const SIZE_ICON = `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M10 8l3-2h10l3 2 5 4.5-3.5 5-3.5-2.5v15H12V15L8.5 17.5 5 12.5 10 8Z"/>
      </svg>`;
      const SWATCH_ICON = `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M18 6c4.5 6.5 8 10.8 8 15a8 8 0 1 1-16 0c0-4.2 3.5-8.5 8-15Z"/>
      </svg>`;
      const GENERIC_ICON = `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="8" y="8" width="20" height="20" rx="4"/>
        <path d="M13 15h10M13 21h6"/>
      </svg>`;

      const DEFAULT_TABS = [
        {
          id: 'size', label: 'Size', type: 'size', icon: SIZE_ICON,
          options: [
            { name: 'Small', code: 'S' },
            { name: 'Medium', code: 'M' },
            { name: 'Large', code: 'L' },
            { name: 'X-Large', code: 'XL' }
          ]
        },
        {
          id: 'fit', label: 'Fit', type: 'swatch', icon: SWATCH_ICON,
          options: [
            { name: 'Boxy', color: '#1C1E24' },
            { name: 'Relaxed', color: '#5A6070' },
            { name: 'Tailored', color: '#9BA2B2' },
            { name: 'Oversized', color: '#D6DAE3' }
          ]
        },
        {
          id: 'fabric', label: 'Wash', type: 'swatch', icon: SWATCH_ICON,
          options: [
            { name: 'Garment Dyed', color: '#C24E17' },
            { name: 'Enzyme Soft', color: '#5B32A3' },
            { name: 'Raw Cotton', color: '#EFE7D8' },
            { name: 'Mineral Wash', color: '#395541' }
          ]
        },
        {
          id: 'print', label: 'Finish', type: 'swatch', icon: GENERIC_ICON,
          options: [
            { name: 'Blank', color: '#FFFFFF' },
            { name: 'Chest Crest', color: '#1B1D22' },
            { name: 'Back Script', color: '#244CA8' },
            { name: 'Tonal Stitch', color: '#D8C7A8' }
          ]
        }
      ];

      const FALLBACK_PALETTES = [
        { stage: '#FFD4B0', ink: '#1C1008', panelOpen: '#FFF7F0', swatch: '#EE6D1C', plus: '#C24E17', tint: '#FFE8D6', on: '#1C1008', accent: '#C24E17' },
        { stage: '#DFD0FA', ink: '#160D26', panelOpen: '#F8F4FF', swatch: '#592B80', plus: '#5B32A3', tint: '#EDE5FC', on: '#160D26', accent: '#5B32A3' },
        { stage: '#C8DDFF', ink: '#0B152C', panelOpen: '#F3F8FF', swatch: '#1655B5', plus: '#244CA8', tint: '#DFEBFF', on: '#0B152C', accent: '#244CA8' },
        { stage: '#CBE6D4', ink: '#0D1F14', panelOpen: '#F3FAF5', swatch: '#395541', plus: '#2A5C3E', tint: '#E0F0E6', on: '#0D1F14', accent: '#2A5C3E' },
        { stage: '#FFD0D4', ink: '#260C10', panelOpen: '#FFF5F6', swatch: '#D45749', plus: '#B83842', tint: '#FFE4E6', on: '#260C10', accent: '#B83842' },
        { stage: '#F4E4B8', ink: '#211A08', panelOpen: '#FEFBF2', swatch: '#C49A2C', plus: '#9B7418', tint: '#F8EED2', on: '#211A08', accent: '#9B7418' },
        { stage: '#CFE8EA', ink: '#0D2022', panelOpen: '#F4FBFB', swatch: '#2D7E85', plus: '#20646A', tint: '#E1F2F3', on: '#0D2022', accent: '#20646A' }
      ];

      function hashString(str) {
        let h = 0;
        for (let i = 0; i < str.length; i += 1) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
        return Math.abs(h);
      }

      function paletteFor(product, index) {
        const key = `${product.category || ''}:${product.name || product.label || index}`;
        return FALLBACK_PALETTES[hashString(key) % FALLBACK_PALETTES.length];
      }

      function currencySymbol() {
        return (SITE_CONFIG.store && SITE_CONFIG.store.currencySymbol) || '₹';
      }

      function formatMoney(value) {
        const num = Number(value) || 0;
        return `${currencySymbol()}${num.toLocaleString(undefined, { minimumFractionDigits: num % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
      }

      function escapeHtml(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
      }

      function normalizeProduct(raw, index) {
        const src = raw && typeof raw === 'object' ? raw : {};
        const name = String(src.name || src.label || `Piece ${index + 1}`).trim();
        const words = name.split(/\s+/).filter(Boolean);
        const priceNum = Number(src.price ?? src.priceNum ?? 0) || 0;
        const images = Array.isArray(src.images) && src.images.length
          ? src.images.filter(Boolean)
          : (src.image ? [src.image] : []);
        const image = src.image || images[0] || '';
        const palette = {
          stage: '#121014',
          ink: '#f6f2ee',
          panelOpen: '#1e1b22',
          swatch: src.swatch || '#f6f2ee',
          plus: '#f6f2ee',
          tint: '#2a2630',
          on: '#f6f2ee',
          accent: '#f6f2ee'
        };
        const oldPriceNum = src.oldPrice != null && Number(src.oldPrice) > priceNum ? Number(src.oldPrice) : null;
        return {
          ...src,
          id: String(src.id || `p_${index}_${hashString(name)}`),
          name,
          label: src.label || name,
          firstWord: src.firstWord || words[0] || name,
          secondWord: src.secondWord || words.slice(1).join(' ') || (src.categoryLabel || 'piece').toLowerCase(),
          category: String(src.category || 'all'),
          categoryLabel: src.categoryLabel || (src.category ? String(src.category) : 'Studio piece'),
          priceNum,
          price: formatMoney(priceNum),
          oldPriceNum,
          oldPrice: oldPriceNum ? formatMoney(oldPriceNum) : '',
          image,
          images: images.length ? images : [image],
          meta: src.meta || src.spec || '',
          fabric: src.fabric || (src.specs && src.specs.Fabric) || '—',
          fit: src.fit || (src.specs && src.specs.Fit) || '—',
          weight: src.weight || (src.specs && (src.specs.Weight || src.specs.GSM)) || '—',
          desc: src.desc || src.description || '',
          stock: src.stock || 'in_stock',
          badge: src.badge || '',
          swatch: palette.swatch,
          stage: palette.stage,
          ink: palette.ink,
          panelOpen: palette.panelOpen,
          plus: palette.plus,
          tint: palette.tint,
          on: palette.on,
          accent: palette.accent
        };
      }

      function normalizeTabs(rawOptions) {
        if (!Array.isArray(rawOptions) || !rawOptions.length) return DEFAULT_TABS;
        const tabs = rawOptions.map((tab, idx) => {
          const opts = Array.isArray(tab.options) ? tab.options : [];
          if (!opts.length) return null;
          const type = tab.type === 'size' || tab.type === 'sizes' || opts.every(o => o.code || o.size) ? 'size' : 'swatch';
          return {
            id: String(tab.id || `opt_${idx}`),
            label: String(tab.label || tab.name || `Option ${idx + 1}`),
            type,
            icon: tab.icon || (type === 'size' ? SIZE_ICON : (idx % 2 ? SWATCH_ICON : GENERIC_ICON)),
            options: opts.map((o, oi) => ({
              name: String(o.name || o.label || o.value || `Option ${oi + 1}`),
              code: String(o.code || o.name || o.label || (oi + 1)),
              color: o.color || o.hex || (type === 'swatch' ? FALLBACK_PALETTES[(idx + oi) % FALLBACK_PALETTES.length].swatch : '')
            }))
          };
        }).filter(Boolean);
        return tabs.length ? tabs : DEFAULT_TABS;
      }

      async function fetchJsonWithFallback(primary, fallback) {
        try {
          let r = await fetch(`${primary}?ts=${Date.now()}`, { cache: 'no-store' });
          if (!r.ok) r = await fetch(`${fallback}?ts=${Date.now()}`, { cache: 'no-store' });
          if (!r.ok) return null;
          return await r.json();
        } catch (e) {
          try {
            const r = await fetch(`${fallback}?ts=${Date.now()}`, { cache: 'no-store' });
            return r.ok ? await r.json() : null;
          } catch (e2) {
            return null;
          }
        }
      }

      function applySiteConfig() {
        const cfg = SITE_CONFIG || {};
        const store = cfg.store || {};
        const design = cfg.design || {};
        const navLabels = cfg.nav || {};
        if (store.name) {
          document.title = store.name + (store.tagline ? ` — ${store.tagline}` : '');
          logo.setAttribute('aria-label', `${store.name} — home`);
        }
        if (navLabels.home) navHome.textContent = navLabels.home;
        if (navLabels.shop) navProducts.textContent = navLabels.shop;
        if (navLabels.customize) navCustomize.textContent = navLabels.customize;
        if (navLabels.journal) navJournal.textContent = navLabels.journal;

        document.documentElement.setAttribute('data-d', '2');
        document.documentElement.style.setProperty('--brand-accent', '#f6f2ee');
        const nightVars = {
          '--stage': '#121014',
          '--ink': '#f6f2ee',
          '--panel-open': '#1e1b22',
          '--plus': '#f6f2ee',
          '--tint': '#2a2630',
          '--on': '#f6f2ee',
          '--accent': '#f6f2ee',
          '--shop-bg': '#121014',
          '--shop-ink': '#f6f2ee'
        };
        Object.entries(nightVars).forEach(([key, value]) => document.documentElement.style.setProperty(key, value));

        const ann = cfg.announcement || {};
        let bar = document.getElementById('announcementBar');
        if (ann.enabled && ann.text) {
          if (!bar) {
            bar = document.createElement('div');
            bar.id = 'announcementBar';
            bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:120;padding:8px 16px;text-align:center;font-size:12px;letter-spacing:.04em;font-weight:500;pointer-events:none;';
            document.body.appendChild(bar);
          }
          bar.textContent = ann.text;
          bar.style.background = ann.bgColor || '#22251F';
          bar.style.color = ann.textColor || '#FFFFFF';
          bar.style.display = '';
        } else if (bar) {
          bar.style.display = 'none';
        }
        const totalEl = document.getElementById('counterTot');
        if (totalEl) totalEl.textContent = `/ ${String(PRODUCTS.length || 0).padStart(2, '0')}`;
      }

      async function loadStoreData() {
        const [cfg, prods] = await Promise.all([
          fetchJsonWithFallback('/api/config', './config.json'),
          fetchJsonWithFallback('/api/products', './products.json')
        ]);
        SITE_CONFIG = cfg && typeof cfg === 'object' ? cfg : {};
        const list = Array.isArray(prods) ? prods : (Array.isArray(prods && prods.products) ? prods.products : []);
        PRODUCTS = list.filter(p => p && (p.name || p.label)).map(normalizeProduct);
        TABS = normalizeTabs(SITE_CONFIG.productOptions);
        applySiteConfig();
      }

      const GARMENT_FALLBACK_SVG = `<svg class="garment-fallback" viewBox="0 0 120 100" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">
        <path d="M36 16l10-6h28l10 6 20 16-12 18-12-8v44H40V42l-12 8-12-18 20-16Z"/>
      </svg>`;

      const params = new URLSearchParams(window.location.search);
      const stillMode = params.has('still');
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // Easing functions
      const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
      const lerp = (a, b, t) => a + (b - a) * t;
      const inOut3 = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const out3 = (t) => 1 - Math.pow(1 - t, 3);
      const out4 = (t) => 1 - Math.pow(1 - t, 4);
      const in2 = (t) => t * t * (1.25 - 0.25 * t);

      // DOM refs
      const stage = document.getElementById('stage');
      const nav = document.getElementById('nav');
      const logo = document.getElementById('logo');
      const navLinks = document.getElementById('navLinks');
      const navHome = document.getElementById('navHome');
      const navProducts = document.getElementById('navProducts');
      const navCustomize = document.getElementById('navCustomize');
      const navJournal = document.getElementById('navJournal');
      const navBag = document.getElementById('navBag');

      const shopOverlay = document.getElementById('shopOverlay');
      const shopWrap = document.getElementById('shopWrap');

      const panel = document.getElementById('panel');
      const garmentsLayer = document.getElementById('garments');
      const heroKicker = document.getElementById('heroKicker');
      const kickerInner = document.getElementById('kickerInner');
      const titleEl = document.getElementById('title');
      const titleFirst = document.getElementById('titleFirst');
      const titleWord = document.getElementById('titleWord');
      const controls = document.getElementById('controls');
      const stageCategory = document.getElementById('stageCategory');
      const stageCategoryName = document.getElementById('stageCategoryName');
      const stageBuyNow = document.getElementById('stageBuyNow');
      const styleItBtn = document.getElementById('styleItBtn');
      const counter = document.getElementById('counter');
      const counterCur = document.getElementById('counterCur');
      const arrows = document.getElementById('arrows');
      const prevBtn = document.getElementById('prevBtn');
      const nextBtn = document.getElementById('nextBtn');

      const openUI = document.getElementById('openUI');
      const openName = document.getElementById('openName');
      const openPriceLbl = document.getElementById('openPriceLbl');
      const openPrice = document.getElementById('openPrice');
      const openPlus = document.getElementById('openPlus');
      const backBtn = document.getElementById('backBtn');
      const cfgTitle = document.getElementById('cfgTitle');
      const cfgTabs = document.getElementById('cfgTabs');
      const cfgOptLabel = document.getElementById('cfgOptLabel');
      const cfgTiles = document.getElementById('cfgTiles');

      const drawerBackdrop = document.getElementById('drawerBackdrop');
      const drawer = document.getElementById('drawer');
      const drawerTitle = document.getElementById('drawerTitle');
      const drawerClose = document.getElementById('drawerClose');
      const drawerBody = document.getElementById('drawerBody');

      async function bootStore() {
      await loadStoreData();
      if (!PRODUCTS.length) {
        await new Promise((resolve) => setTimeout(resolve, 10));
      }

      // State
      let activeView = 'stage'; // 'stage' | 'products' | 'detail' | 'checkout'
      let detailProductIdx = 0;
      let checkoutItems = [];
      let checkoutOrigin = 'detail'; // 'detail' | 'products' | 'stage'
      let checkoutFromBag = false;

      const N = PRODUCTS.length;
      let cur = 0; // Start on Sunset Tee (Orange)
      let transitionFrom = -1;
      let pos = 0; // Continuous row position
      let introP = (stillMode || reducedMotion) ? 1 : 0;
      let introDone = (stillMode || reducedMotion);
      let openP = 0; // 0 = closed, 1 = open
      let settle = 1; // 0..1 overshoot return
      let isOpen = false;
      let busy = false;
      let queuedDir = 0;

      let activeTabIdx = 0;
      const selectedPerTab = TABS.map((tab) => {
        const medium = tab.options.findIndex((o) => /^(medium|m)$/i.test(String(o.name || o.code || '')));
        return medium >= 0 ? medium : Math.min(1, Math.max(0, tab.options.length - 1));
      });
      let activeOptionIdx = selectedPerTab[0] || 0;

      let bagCount = 0;
      let bagItems = [];
      try {
        const rawBag = localStorage.getItem('tt_bag');
        const legacyBag = rawBag === null ? localStorage.getItem('sk_cart') : null;
        const storedBag = JSON.parse((rawBag !== null ? rawBag : legacyBag) || '[]');
        if (Array.isArray(storedBag)) {
          bagItems = storedBag.filter(it => it && (it.label || it.name) && Number(it.price) >= 0).map(it => ({
            ...it,
            id: String(it.id || ''),
            label: String(it.label || it.name || ''),
            name: String(it.name || it.label || ''),
            spec: String(it.spec || 'Standard'),
            image: String(it.image || ''),
            tint: String(it.tint || ''),
            price: Number(it.price) || 0,
            qty: Math.min(99, Math.max(1, Math.floor(Number(it.qty) || 1)))
          }));
          bagCount = bagItems.reduce((sum, it) => sum + it.qty, 0);
          navBag.textContent = `Bag (${bagCount})`;
          if (legacyBag !== null) {
            try {
              localStorage.setItem('tt_bag', JSON.stringify(bagItems));
              localStorage.removeItem('sk_cart');
            } catch (e) {}
          }
        }
      } catch (e) { bagItems = []; }

      function saveBag() {
        bagCount = bagItems.reduce((sum, it) => sum + (Number(it.qty) || 1), 0);
        navBag.textContent = `Bag (${bagCount})`;
        try { localStorage.setItem('tt_bag', JSON.stringify(bagItems)); } catch (e) {}
      }

      function saveCheckoutDraft() {
        try {
          sessionStorage.setItem('tt_checkout_draft', JSON.stringify({
            items: checkoutItems.map((it) => ({
              id: it.id,
              label: it.label,
              spec: it.spec,
              price: it.price,
              image: it.image,
              tint: it.tint,
              qty: it.qty
            })),
            origin: checkoutOrigin,
            fromBag: !!checkoutFromBag
          }));
        } catch (e) {}
      }

      function readCheckoutDraft() {
        try {
          const raw = JSON.parse(sessionStorage.getItem('tt_checkout_draft') || 'null');
          if (!raw || !Array.isArray(raw.items) || !raw.items.length) return null;
          const items = raw.items.filter((it) => it && it.id && (it.label || it.name)).map((it) => ({
            id: String(it.id),
            label: String(it.label || it.name || ''),
            spec: String(it.spec || 'Standard'),
            price: Number(it.price) || 0,
            image: String(it.image || ''),
            tint: String(it.tint || ''),
            qty: Math.min(99, Math.max(1, Math.floor(Number(it.qty) || 1)))
          }));
          if (!items.length) return null;
          return {
            items,
            origin: ['detail', 'products', 'stage'].includes(raw.origin) ? raw.origin : 'stage',
            fromBag: !!raw.fromBag
          };
        } catch (e) {
          return null;
        }
      }

      function clearCheckoutDraft() {
        try { sessionStorage.removeItem('tt_checkout_draft'); } catch (e) {}
      }

      function releaseCheckoutHash(fallbackHash) {
        if (window.location.hash === '#checkout') {
          try { history.replaceState(null, '', fallbackHash); } catch (e) {}
        }
      }

      // Build garment hero showcase elements
      const garmentEls = PRODUCTS.map((p, i) => {
        const el = document.createElement('div');
        el.className = 'garment';
        el.dataset.idx = String(i);

        const img = document.createElement('img');
        img.className = 'garment-photo';
        img.alt = p.label;
        if (i === cur) {
          img.src = p.image;
          el.dataset.requested = 'true';
        } else {
          img.dataset.src = p.image;
        }
        img.draggable = false;
        img.setAttribute('referrerpolicy', 'no-referrer');
        img.addEventListener('error', () => {
          el.classList.add('img-error');
        });

        el.appendChild(img);
        el.insertAdjacentHTML('beforeend', GARMENT_FALLBACK_SVG);
        garmentsLayer.appendChild(el);
        return el;
      });

      function ensureGarmentLoaded(idx) {
        const garment = garmentEls[idx];
        if (!garment || garment.dataset.requested === 'true') return;
        const img = garment.querySelector('.garment-photo');
        if (!img) return;
        garment.dataset.requested = 'true';
        img.src = img.dataset.src || PRODUCTS[idx].image;
      }

      // Build configurator tabs
      const tabEls = TABS.map((tab, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cfg-tab' + (idx === 0 ? ' active' : '');
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
        btn.setAttribute('aria-label', tab.label);
        btn.innerHTML = tab.icon;
        btn.addEventListener('click', () => {
          selectTab(idx);
        });
        cfgTabs.appendChild(btn);
        return btn;
      });

      function selectTab(idx) {
        if (!TABS[idx]) return;
        activeTabIdx = idx;
        activeOptionIdx = selectedPerTab[idx] || 0;
        tabEls.forEach((el, i) => {
          const active = i === idx;
          el.classList.toggle('active', active);
          el.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        cfgOptLabel.textContent = TABS[idx].label;
        buildTiles();
        layout();
      }

      function buildTiles() {
        const tab = TABS[activeTabIdx];
        if (!tab) return;
        cfgTiles.innerHTML = '';
        tab.options.forEach((opt, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cfg-tile' + (idx === activeOptionIdx ? ' active' : '');
          btn.setAttribute('role', 'radio');
          btn.setAttribute('aria-checked', idx === activeOptionIdx ? 'true' : 'false');
          btn.setAttribute('aria-label', `${tab.label}: ${opt.name}`);

          const visual = document.createElement('div');
          visual.className = 'tile-visual';

          if (tab.type === 'size') {
            const badge = document.createElement('span');
            badge.className = 'size-badge';
            badge.textContent = opt.code;
            visual.appendChild(badge);
          } else {
            const swatch = document.createElement('span');
            swatch.className = 'swatch';
            swatch.style.backgroundColor = opt.color;
            visual.appendChild(swatch);
          }

          const cap = document.createElement('span');
          cap.className = 'tile-caption';
          cap.textContent = opt.name;

          btn.appendChild(visual);
          btn.appendChild(cap);

          btn.addEventListener('click', () => {
            activeOptionIdx = idx;
            selectedPerTab[activeTabIdx] = idx;
            Array.from(cfgTiles.children).forEach((child, cIdx) => {
              const active = cIdx === idx;
              child.classList.toggle('active', active);
              child.setAttribute('aria-checked', active ? 'true' : 'false');
            });
          });

          cfgTiles.appendChild(btn);
        });
      }

      buildTiles();

      // Apply Night theme variables and product text across stage
      function applyProductTheme(idx, updateWords = true) {
        const p = PRODUCTS[idx];
        const root = document.documentElement.style;
        root.setProperty('--stage', '#121014');
        root.setProperty('--ink', '#f6f2ee');
        root.setProperty('--panel-open', '#1e1b22');
        root.setProperty('--plus', '#f6f2ee');
        root.setProperty('--tint', '#2a2630');
        root.setProperty('--on', '#f6f2ee');
        root.setProperty('--accent', '#f6f2ee');

        openName.textContent = p.label;
        openPrice.textContent = p.price;

        panel.setAttribute('aria-label', `Style ${p.label}`);
        openPlus.setAttribute('aria-label', `Add styled ${p.label} to bag`);
        stageBuyNow.setAttribute('aria-label', `Buy ${p.label} now`);
        styleItBtn.setAttribute('aria-label', `Style ${p.label}`);
        counterCur.textContent = String(idx + 1).padStart(2, '0');

        if (updateWords) {
          titleFirst.textContent = p.firstWord;
          titleWord.textContent = p.secondWord;
          kickerInner.textContent = `${p.categoryLabel} · ${p.price}`;
        }
      }

      applyProductTheme(cur, true);

      // Compute responsive design metrics & layout every element
      function getMetrics() {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const mobile = vw < 820 || (vw / Math.max(1, vh)) < 0.9;

        if (!mobile) {
          const u = Math.min(vw / 1440, vh / 956);
          const fx = (vw - 1440 * u) / 2;
          const fy = (vh - 956 * u) / 2;
          const X = (x) => fx + x * u;
          const Y = (y) => fy + y * u;
          return { mobile: false, vw, vh, u, fx, fy, X, Y };
        } else {
          const m = Math.min(vw / 390, vh / 844);
          const fx = (vw - 390 * m) / 2;
          const X = (x) => fx + x * m;
          const Y = (y) => y * m;
          return { mobile: true, vw, vh, u: m, fx, fy: 0, X, Y };
        }
      }

      function layout() {
        const M = getMetrics();
        const { mobile, vw, vh, u, fx, X, Y } = M;
        const sheetH = mobile ? Math.min(vh * 0.62, 390 * u + 20) : 0;
        const sheetTop = mobile ? vh - sheetH : 0;

        // Nav
        const onShopOverlay = activeView !== 'stage';
        nav.classList.toggle('on-shop', onShopOverlay);
        const catName = productFilter === 'all'
          ? 'All pieces'
          : (categoryLabelFor(productFilter) || productFilter);
        stageCategoryName.textContent = catName;
        stageCategory.classList.toggle('shown', activeView === 'stage' && introDone && !isOpen);
        stageBuyNow.classList.toggle('shown', activeView === 'stage' && introDone && !isOpen);
        styleItBtn.classList.toggle('shown', activeView === 'stage' && introDone && !isOpen);

        if (!mobile) {
          logo.style.fontSize = `${22 * u}px`;
          logo.style.left = `${X(70)}px`;
          logo.style.top = `${Y(50) - 14 * u}px`;

          const linkSize = Math.max(12, 14 * u);
          navLinks.style.right = `${vw - X(1369)}px`;
          navLinks.style.left = 'auto';
          navLinks.style.top = `${Y(48) - 10 * u}px`;
          navLinks.style.gap = `${34 * u}px`;

          navCustomize.style.display = '';
          navJournal.style.display = '';
          navHome.style.fontSize = `${linkSize}px`;
          navProducts.style.fontSize = `${linkSize}px`;
          navCustomize.style.fontSize = `${linkSize}px`;
          navJournal.style.fontSize = `${linkSize}px`;
          navBag.style.fontSize = `${linkSize}px`;
          navBag.style.marginLeft = `${20 * u}px`;
        } else {
          logo.style.fontSize = `${17 * u}px`;
          logo.style.left = `${24 * u}px`;
          logo.style.top = `${29 * u}px`;

          const linkSize = Math.max(13, 14 * u);
          navLinks.style.right = `${24 * u}px`;
          navLinks.style.left = 'auto';
          navLinks.style.top = `${29 * u}px`;
          navLinks.style.gap = `${16 * u}px`;

          navCustomize.style.display = 'none';
          navJournal.style.display = 'none';
          navHome.style.fontSize = `${linkSize}px`;
          navProducts.style.fontSize = `${linkSize}px`;
          navBag.style.fontSize = `${linkSize}px`;
          navBag.style.marginLeft = '0px';
        }

        // Garment row geometry (tailored for 4:3 T-shirt & Hoodie silhouettes)
        const w0 = (mobile ? 300 : 440) * u;
        const w1 = (mobile ? 190 : 300) * u;
        const gap = (mobile ? 12 : 28) * u;
        const d1 = w0 / 2 + gap + w1 / 2;
        const d2Step = w1 + gap;
        const b0 = Y(mobile ? 410 : 570);
        const b1 = Y(mobile ? 385 : 528);

        // Open target garment parameters
        const openGarmentW = mobile ? Math.min(250 * u, vw * 0.66) : 530 * u;
        const openGarmentCx = mobile ? vw / 2 : X(87) + openGarmentW / 2;
        const openGarmentBottom = mobile ? sheetTop - 10 * u : Y(640);

        // Morphing panel (hidden until opened): bottom sheet on phone, side panel on desktop
        const closedOrigin = mobile
          ? { x: vw / 2 - 110 * u, y: Y(160), w: 220 * u, h: 260 * u, rTL: 4, rTR: 4, rBR: 4, rBL: 4 }
          : { x: vw / 2 - 180 * u, y: Y(160), w: 360 * u, h: 420 * u, rTL: 4, rTR: 4, rBR: 4, rBL: 4 };

        const openTarget = mobile
          ? { x: 0, y: sheetTop, w: vw, h: sheetH, rTL: 4, rTR: 4, rBR: 0, rBL: 0 }
          : { x: 0, y: 0, w: fx + 602 * u, h: vh, rTL: 0, rTR: 4, rBR: 4, rBL: 0 };

        const tOpen = in2(openP);
        const overAmt = in2(openP) * (1 - settle) * 0.09 * openTarget.w;

        const curPanelX = lerp(closedOrigin.x, openTarget.x, tOpen);
        const curPanelY = lerp(closedOrigin.y, openTarget.y, tOpen);
        const curPanelW = lerp(closedOrigin.w, openTarget.w, tOpen) + (mobile ? 0 : overAmt);
        const curPanelH = lerp(closedOrigin.h, openTarget.h, tOpen) + (mobile ? overAmt * 0.5 : 0);
        const rTL = lerp(closedOrigin.rTL, openTarget.rTL, tOpen);
        const rTR = lerp(closedOrigin.rTR, openTarget.rTR, tOpen);
        const rBR = lerp(closedOrigin.rBR, openTarget.rBR, tOpen);
        const rBL = lerp(closedOrigin.rBL, openTarget.rBL, tOpen);

        panel.style.left = `${curPanelX}px`;
        panel.style.top = `${curPanelY}px`;
        panel.style.width = `${curPanelW}px`;
        panel.style.height = `${curPanelH}px`;
        panel.style.borderRadius = `${rTL}px ${rTR}px ${rBR}px ${rBL}px`;
        panel.style.opacity = openP > 0 ? String(clamp(openP * 2.5, 0, 1)) : '0';
        panel.style.pointerEvents = openP > 0.05 ? 'auto' : 'none';
        panel.classList.toggle('is-open', isOpen || openP > 0.01);

        // Garments row layout
        const flyEase = inOut3(openP);
        const othersFade = 1 - Math.min(1, openP * 2.2);

        for (let i = 0; i < N; i++) {
          let k = ((i - pos) % N + N) % N;
          if (k > N / 2) k -= N;
          const a = Math.abs(k);
          const xDist = a <= 1 ? d1 * a : d1 + d2Step * (a - 1);
          const rowCx = vw / 2 + (k === 0 ? 0 : Math.sign(k) * xDist);
          const rowW = a < 1 ? lerp(w0, w1, a) : w1;
          const rowBottom = a < 1 ? lerp(b0, b1, a) : b1;

          const isCurrent = i === cur && openP > 0;
          const w = isCurrent ? lerp(rowW, openGarmentW, flyEase) : rowW;
          const cx = isCurrent ? lerp(rowCx, openGarmentCx, flyEase) : rowCx;
          const bottom = isCurrent ? lerp(rowBottom, openGarmentBottom, flyEase) : rowBottom;
          const h = w / GARMENT_ASPECT;

          const introShift = introDone ? 0 : (1 - out4(clamp(introP * 1.6 - ((k + 2.5) / 5) * 0.6, 0, 1))) * 90 * u;
          const introOp = introDone ? 1 : out4(clamp(introP * 1.6 - ((k + 2.5) / 5) * 0.6, 0, 1));

          const el = garmentEls[i];
          el.style.width = `${w}px`;
          el.style.height = `${h}px`;
          el.style.left = `${cx - w / 2 + introShift}px`;
          el.style.top = `${bottom - h}px`;

          const inSelectedCategory = productFilter === 'all' || PRODUCTS[i].category === productFilter;
          const isStagePiece = i === cur || i === transitionFrom;
          const op = activeView === 'stage' && openP === 0
            ? (isStagePiece && inSelectedCategory ? introOp : 0)
            : ((i === cur && openP > 0) ? introOp : introOp * othersFade) * (inSelectedCategory ? 1 : 0);
          el.style.opacity = String(op);

          const isNearest = i === cur && inSelectedCategory;
          el.style.zIndex = (isCurrent && openP > 0.01) ? '4' : (isNearest ? '3' : '2');
          el.style.pointerEvents = (isNearest && !isOpen && openP === 0) ? 'auto' : 'none';
          el.style.cursor = (isNearest && !isOpen && openP === 0) ? 'pointer' : 'default';
        }

        // Hero kicker & title: small, low and in front of the higher garment
        const titleSize = (mobile ? 32 : 48) * u;
        const titleIntroOp = introDone ? 1 : out3(clamp((introP - 0.45) / 0.55, 0, 1));
        const closedFade = clamp(1 - openP * 3, 0, 1);

        heroKicker.style.fontSize = `${Math.max(11, (mobile ? 11 : 13) * u)}px`;
        heroKicker.style.left = `${mobile ? X(22) : X(70)}px`;
        heroKicker.style.top = `${(mobile ? Y(548) : Y(738))}px`;
        heroKicker.style.opacity = String(titleIntroOp * closedFade);

        titleEl.style.fontSize = `${titleSize}px`;
        titleEl.style.left = `${mobile ? X(22) : X(70)}px`;
        titleEl.style.top = `${(mobile ? Y(570) : Y(768))}px`;
        titleEl.style.opacity = String(titleIntroOp * closedFade);
        stageBuyNow.style.left = `${mobile ? X(22) : X(72)}px`;
        stageBuyNow.style.top = `${mobile ? Y(640) : Y(854)}px`;
        stageBuyNow.style.transform = stageBuyNow.classList.contains('shown') ? 'translateY(0)' : 'translateY(8px)';
        styleItBtn.style.left = mobile
          ? `${X(22) + stageBuyNow.getBoundingClientRect().width + 10}px`
          : `${X(72) + 154 * u}px`;
        styleItBtn.style.top = `${mobile ? Y(640) : Y(854)}px`;
        stageCategory.style.fontSize = `${Math.max(10, 11 * u)}px`;

        // Controls
        if (!mobile) {
          controls.style.left = 'auto';
          controls.style.right = `${vw - X(1369)}px`;
          controls.style.top = `${Y(817) - 17 * u}px`;
          controls.style.justifyContent = 'flex-end';

          counter.style.fontSize = `${Math.max(12, 14 * u)}px`;
          counter.style.marginRight = `${20 * u}px`;
          arrows.style.gap = `${14 * u}px`;

          const arrSize = 36 * u;
          prevBtn.style.width = `${arrSize}px`;
          prevBtn.style.height = `${arrSize}px`;
          nextBtn.style.width = `${arrSize}px`;
          nextBtn.style.height = `${arrSize}px`;
        } else {
          controls.style.left = `${X(22)}px`;
          controls.style.right = `${vw - X(368)}px`;
          controls.style.top = `${Y(756)}px`;
          controls.style.justifyContent = 'space-between';

          counter.style.fontSize = `${Math.max(12, 14 * u)}px`;
          counter.style.marginRight = '0px';
          arrows.style.gap = `${10 * u}px`;

          const arrSize = 44 * u;
          prevBtn.style.width = `${arrSize}px`;
          prevBtn.style.height = `${arrSize}px`;
          nextBtn.style.width = `${arrSize}px`;
          nextBtn.style.height = `${arrSize}px`;
        }
        controls.style.opacity = introDone ? String(closedFade) : '';
        controls.style.pointerEvents = (closedFade > 0.2 && introDone) ? 'auto' : 'none';

        // Open configurator items
        if (!mobile) {
          openName.style.fontSize = `${48 * u}px`;
          openName.style.left = `${X(70)}px`;
          openName.style.top = `${Y(122)}px`;

          openPriceLbl.style.fontSize = `${20 * u}px`;
          openPriceLbl.style.left = `${X(72)}px`;
          openPriceLbl.style.top = `${Y(789)}px`;
          openPriceLbl.style.right = 'auto';
          openPriceLbl.style.textAlign = 'left';

          openPrice.style.fontSize = `${38 * u}px`;
          openPrice.style.left = `${X(70)}px`;
          openPrice.style.top = `${Y(818)}px`;
          openPrice.style.right = 'auto';
          openPrice.style.textAlign = 'left';

          openPlus.style.width = `${66 * u}px`;
          openPlus.style.height = `${66 * u}px`;
          openPlus.style.left = `${X(275)}px`;
          openPlus.style.top = `${Y(803)}px`;

          backBtn.style.width = `${100 * u}px`;
          backBtn.style.height = `${42 * u}px`;
          backBtn.style.left = `${X(790)}px`;
          backBtn.style.top = `${Y(135)}px`;
          backBtn.style.fontSize = `${Math.max(12, 14 * u)}px`;
          backBtn.querySelector('svg').style.width = `${16 * u}px`;
          backBtn.querySelector('svg').style.height = `${16 * u}px`;

          cfgTitle.style.fontSize = `${76 * u}px`;
          cfgTitle.style.left = `${X(786)}px`;
          cfgTitle.style.top = `${Y(196)}px`;

          cfgTabs.style.left = `${X(790)}px`;
          cfgTabs.style.top = `${Y(402)}px`;
          cfgTabs.style.gap = `${20 * u}px`;
          tabEls.forEach((tab) => {
            tab.style.width = `${98 * u}px`;
            tab.style.height = `${85 * u}px`;
            tab.style.borderRadius = '4px';
            const svg = tab.querySelector('svg');
            svg.style.width = `${34 * u}px`;
            svg.style.height = `${34 * u}px`;
          });

          cfgOptLabel.style.fontSize = `${20 * u}px`;
          cfgOptLabel.style.left = `${X(790)}px`;
          cfgOptLabel.style.top = `${Y(532)}px`;

          cfgTiles.style.left = `${X(789)}px`;
          cfgTiles.style.top = `${Y(577)}px`;
          cfgTiles.style.gap = `${17 * u}px`;
          Array.from(cfgTiles.children).forEach((tile) => {
            tile.style.width = `${133 * u}px`;
            tile.style.height = `${147 * u}px`;
            tile.style.borderRadius = '4px';
            tile.style.paddingTop = `${10 * u}px`;
            tile.style.paddingBottom = `${14 * u}px`;
            const cap = tile.querySelector('.tile-caption');
            cap.style.fontSize = `${Math.max(12, 14 * u)}px`;
            const badge = tile.querySelector('.size-badge');
            if (badge) {
              badge.style.fontSize = `${32 * u}px`;
            }
            const sw = tile.querySelector('.swatch');
            if (sw) {
              sw.style.width = `${64 * u}px`;
              sw.style.height = `${64 * u}px`;
            }
          });
        } else {
          const rightEdge = vw - X(22);
          const plusSize = 44 * u;

          openName.style.fontSize = `${25 * u}px`;
          openName.style.left = `${X(22)}px`;
          openName.style.top = `${sheetTop + 24 * u}px`;

          backBtn.style.width = `${82 * u}px`;
          backBtn.style.height = `${34 * u}px`;
          backBtn.style.left = `${rightEdge - 82 * u}px`;
          backBtn.style.top = `${sheetTop + 18 * u}px`;
          backBtn.style.fontSize = `${Math.max(11, 12 * u)}px`;
          backBtn.querySelector('svg').style.width = `${13 * u}px`;
          backBtn.querySelector('svg').style.height = `${13 * u}px`;

          openPriceLbl.style.fontSize = `${10 * u}px`;
          openPriceLbl.style.left = `${X(22)}px`;
          openPriceLbl.style.right = 'auto';
          openPriceLbl.style.top = `${sheetTop + 64 * u}px`;
          openPriceLbl.style.textAlign = 'left';

          openPrice.style.fontSize = `${20 * u}px`;
          openPrice.style.left = `${X(22)}px`;
          openPrice.style.right = 'auto';
          openPrice.style.top = `${sheetTop + 80 * u}px`;
          openPrice.style.textAlign = 'left';

          openPlus.style.width = `${plusSize}px`;
          openPlus.style.height = `${plusSize}px`;
          openPlus.style.left = `${rightEdge - plusSize}px`;
          openPlus.style.top = `${sheetTop + 68 * u}px`;

          cfgTitle.style.fontSize = `${22 * u}px`;
          cfgTitle.style.left = `${X(22)}px`;
          cfgTitle.style.top = `${sheetTop + 118 * u}px`;

          cfgTabs.style.left = `${X(22)}px`;
          cfgTabs.style.top = `${sheetTop + 158 * u}px`;
          cfgTabs.style.gap = `${8 * u}px`;
          cfgTabs.style.maxWidth = `${vw - X(44)}px`;
          tabEls.forEach((tab) => {
            tab.style.width = `${70 * u}px`;
            tab.style.height = `${50 * u}px`;
            tab.style.borderRadius = '4px';
            const svg = tab.querySelector('svg');
            svg.style.width = `${22 * u}px`;
            svg.style.height = `${22 * u}px`;
          });

          cfgOptLabel.style.fontSize = `${13 * u}px`;
          cfgOptLabel.style.left = `${X(22)}px`;
          cfgOptLabel.style.top = `${sheetTop + 220 * u}px`;

          cfgTiles.style.left = `${X(22)}px`;
          cfgTiles.style.top = `${sheetTop + 244 * u}px`;
          cfgTiles.style.gap = `${8 * u}px`;
          cfgTiles.style.maxWidth = `${vw - X(44)}px`;
          Array.from(cfgTiles.children).forEach((tile) => {
            tile.style.width = `${74 * u}px`;
            tile.style.height = `${90 * u}px`;
            tile.style.borderRadius = '4px';
            tile.style.paddingTop = `${7 * u}px`;
            tile.style.paddingBottom = `${8 * u}px`;
            const cap = tile.querySelector('.tile-caption');
            cap.style.fontSize = `${Math.max(10, 11 * u)}px`;
            const badge = tile.querySelector('.size-badge');
            if (badge) {
              badge.style.fontSize = `${20 * u}px`;
            }
            const sw = tile.querySelector('.swatch');
            if (sw) {
              sw.style.width = `${34 * u}px`;
              sw.style.height = `${34 * u}px`;
            }
          });
        }
      }

      // Tween helper
      function tween(duration, onUpdate, onDone) {
        if (reducedMotion || duration <= 0) {
          onUpdate(1);
          if (onDone) onDone();
          return { cancel: () => {} };
        }
        let cancelled = false;
        let rafId = 0;
        const start = performance.now();
        function step(now) {
          if (cancelled) return;
          const p = clamp((now - start) / duration, 0, 1);
          onUpdate(p);
          if (p < 1) {
            rafId = requestAnimationFrame(step);
          } else if (onDone) {
            onDone();
          }
        }
        rafId = requestAnimationFrame(step);
        return {
          cancel: () => {
            cancelled = true;
            cancelAnimationFrame(rafId);
          }
        };
      }

      // Animate a masked title span vertically up and replace with new word sliding up
      let titleTweens = [];
      let titleTimers = [];
      function animateMaskWord(el, newText, delayMs) {
        if (reducedMotion) {
          el.textContent = newText;
          el.style.transform = 'translateY(0%)';
          return;
        }
        const tId = setTimeout(() => {
          const outTw = tween(240, (p) => {
            el.style.transform = `translateY(${-108 * p}%)`;
          }, () => {
            el.textContent = newText;
            el.style.transform = 'translateY(108%)';
            const inTw = tween(480, (p) => {
              const e = out3(p);
              el.style.transform = `translateY(${108 * (1 - e)}%)`;
            }, () => {
              el.style.transform = 'translateY(0%)';
            });
            titleTweens.push(inTw);
          });
          titleTweens.push(outTw);
        }, delayMs);
        titleTimers.push(tId);
      }

      function swapTitleWords(firstWord, secondWord, kickerText) {
        titleTimers.forEach((id) => clearTimeout(id));
        titleTimers = [];
        titleTweens.forEach((t) => t.cancel());
        titleTweens = [];

        animateMaskWord(titleFirst, firstWord, 0);
        animateMaskWord(titleWord, secondWord, 60);
        animateMaskWord(kickerInner, kickerText, 25);
      }

      function setStageCategory(category) {
        productFilter = category;
        if (category !== 'all' && PRODUCTS[cur].category !== category) {
          const targetIdx = PRODUCTS.findIndex((p) => p.category === category);
          if (targetIdx >= 0) {
            ensureGarmentLoaded(targetIdx);
            transitionFrom = -1;
            cur = targetIdx;
            pos = targetIdx;
            applyProductTheme(cur, false);
            const p = PRODUCTS[cur];
            swapTitleWords(p.firstWord, p.secondWord, `${p.categoryLabel} · ${p.price}`);
          }
        }
        stageCategoryName.textContent = ({ all: 'All pieces', tee: 'T-shirts', hoodie: 'Hoodies' })[category];
        layout();
      }

      // Switch garment sequence: colour-matched stage + upward kinetic name reveal + smooth row slide
      function switchProduct(dir) {
        if (isOpen || !introDone || activeView !== 'stage') return;
        if (busy) {
          queuedDir = dir;
          return;
        }
        busy = true;
        queuedDir = 0;

        const available = productFilter === 'all'
          ? PRODUCTS.map((_, idx) => idx)
          : PRODUCTS.map((p, idx) => p.category === productFilter ? idx : -1).filter((idx) => idx >= 0);
        const currentSlot = Math.max(0, available.indexOf(cur));
        const targetIdx = available[(currentSlot + dir + available.length) % available.length];
        const startPos = pos;
        let step = targetIdx - cur;
        if (dir > 0 && step <= 0) step += N;
        if (dir < 0 && step >= 0) step -= N;
        const endPos = pos + step;

        transitionFrom = cur;
        ensureGarmentLoaded(targetIdx);
        cur = targetIdx;
        applyProductTheme(cur, false);
        const p = PRODUCTS[cur];
        swapTitleWords(p.firstWord, p.secondWord, `${p.categoryLabel} · ${p.price}`);

        tween(820, (t) => {
          pos = lerp(startPos, endPos, inOut3(t));
          layout();
        }, () => {
          pos = ((endPos % N) + N) % N;
          transitionFrom = -1;
          layout();
          busy = false;
          if (queuedDir !== 0) {
            const nextD = queuedDir;
            queuedDir = 0;
            switchProduct(nextD);
          }
        });
      }

      // Open configurator animation
      const allOpenItems = [openName, openPriceLbl, openPrice, openPlus, backBtn, cfgTitle, cfgTabs, cfgOptLabel, cfgTiles];
      let openTimers = [];
      let openTweens = [];

      function clearOpenAnims() {
        openTimers.forEach((id) => clearTimeout(id));
        openTimers = [];
        openTweens.forEach((t) => t.cancel());
        openTweens = [];
      }

      function openConfigurator() {
        if (isOpen || busy || !introDone) return;
        isOpen = true;
        busy = true;
        clearOpenAnims();

        openUI.classList.add('active');
        openUI.setAttribute('aria-hidden', 'false');
        panel.setAttribute('aria-expanded', 'true');

        const { u } = getMetrics();
        allOpenItems.forEach((el) => {
          el.style.opacity = '0';
        });

        settle = 0;
        openP = 0;
        layout();

        const t1 = tween(600, (p) => {
          openP = p;
          layout();
        }, () => {
          const t2 = tween(700, (p) => {
            settle = out3(p);
            layout();
          }, () => {
            settle = 1;
            busy = false;
            openUI.classList.add('interactive');
            backBtn.focus({ preventScroll: true });
          });
          openTweens.push(t2);
        });
        openTweens.push(t1);

        const staggerTimer = setTimeout(() => {
          const itemOrder = [
            { el: openName, axis: 'y', dist: 16 * u },
            { el: openPriceLbl, axis: 'y', dist: 16 * u },
            { el: openPrice, axis: 'y', dist: 16 * u },
            { el: openPlus, axis: 'y', dist: 16 * u },
            { el: backBtn, axis: 'x', dist: 40 * u },
            { el: cfgTitle, axis: 'x', dist: 40 * u },
            { el: cfgTabs, axis: 'x', dist: 40 * u },
            { el: cfgOptLabel, axis: 'x', dist: 40 * u },
            { el: cfgTiles, axis: 'x', dist: 40 * u }
          ];

          if (reducedMotion) {
            itemOrder.forEach(({ el }) => {
              el.style.opacity = '1';
              el.style.transform = 'none';
            });
            openUI.classList.add('interactive');
            backBtn.focus({ preventScroll: true });
            return;
          }

          itemOrder.forEach(({ el, axis, dist }, idx) => {
            const id = setTimeout(() => {
              const tw = tween(600, (p) => {
                const e = out3(p);
                el.style.opacity = String(e);
                const offset = dist * (1 - e);
                el.style.transform = axis === 'y'
                  ? `translateY(${offset}px)`
                  : `translateX(${offset}px)`;
              }, () => {
                el.style.transform = 'none';
              });
              openTweens.push(tw);
            }, idx * 55);
            openTimers.push(id);
          });
        }, reducedMotion ? 0 : 380);
        openTimers.push(staggerTimer);
      }

      function closeConfigurator() {
        if (!isOpen) return;
        clearOpenAnims();
        busy = true;
        openUI.classList.remove('interactive');

        const startOps = allOpenItems.map((el) => parseFloat(el.style.opacity || '0'));
        const tFade = tween(250, (p) => {
          allOpenItems.forEach((el, idx) => {
            el.style.opacity = String(startOps[idx] * (1 - p));
          });
        });
        openTweens.push(tFade);

        settle = 1;
        const startOpen = openP;
        const tClose = tween(850, (p) => {
          openP = lerp(startOpen, 0, out3(p));
          layout();
        }, () => {
          openP = 0;
          isOpen = false;
          busy = false;
          openUI.classList.remove('active');
          openUI.setAttribute('aria-hidden', 'true');
          panel.setAttribute('aria-expanded', 'false');
          layout();
          panel.focus({ preventScroll: true });
        });
        openTweens.push(tClose);
      }

      // Add to bag fly animation
      function addToBag() {
        const p = PRODUCTS[cur];
        if (!p) return;
        if (p.stock === 'out_of_stock') {
          if (typeof showToast === 'function') showToast(`${p.name} is out of stock`);
          return;
        }
        const sourceEl = garmentEls[cur];
        const srcRect = sourceEl.getBoundingClientRect();
        const bagRect = navBag.getBoundingClientRect();
        const { u } = getMetrics();

        const specParts = TABS.map((t, i) => (t.options[selectedPerTab[i]] || t.options[0] || {}).name).filter(Boolean);
        const spec = isOpen ? specParts.join(' · ') : (specParts.join(' · ') || 'Standard');
        bagItems.push({
          id: p.id,
          label: p.label,
          spec,
          price: p.priceNum,
          image: p.image,
          tint: p.tint,
          qty: 1
        });

        const incrementBag = () => {
          saveBag();
          if (!reducedMotion && navBag.animate) {
            navBag.animate(
              [
                { transform: 'scale(1, 1)' },
                { transform: 'scale(0.8, 1.15)', offset: 0.3 },
                { transform: 'scale(1.15, 0.9)', offset: 0.65 },
                { transform: 'scale(1, 1)' }
              ],
              { duration: 420, easing: 'cubic-bezier(.3,.7,.4,1)' }
            );
          }
        };

        if (reducedMotion) {
          incrementBag();
          return;
        }

        const flyer = document.createElement('div');
        flyer.className = 'fly-garment';
        flyer.style.width = `${srcRect.width}px`;
        flyer.style.height = `${srcRect.height}px`;
        flyer.style.left = `${srcRect.left}px`;
        flyer.style.top = `${srcRect.top}px`;

        const flyImg = document.createElement('img');
        flyImg.src = p.image;
        flyImg.alt = '';
        flyImg.setAttribute('referrerpolicy', 'no-referrer');
        flyer.appendChild(flyImg);
        document.body.appendChild(flyer);

        const startCx = srcRect.left + srcRect.width / 2;
        const startCy = srcRect.top + srcRect.height / 2;
        const endCx = bagRect.left + bagRect.width / 2;
        const endCy = bagRect.top + bagRect.height / 2;
        const liftH = 110 * u;

        tween(820, (raw) => {
          const t = inOut3(raw);
          const curCx = lerp(startCx, endCx, t);
          const curCy = lerp(startCy, endCy, t) - Math.sin(Math.PI * t) * liftH;
          const sc = lerp(1, 0.08, in2(t));
          const dx = curCx - startCx;
          const dy = curCy - startCy;
          flyer.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sc})`;
          flyer.style.opacity = t > 0.85 ? String(clamp(1 - (t - 0.85) / 0.15, 0, 1)) : '1';
        }, () => {
          flyer.remove();
          incrementBag();
        });
      }

      // Event bindings
      prevBtn.addEventListener('click', () => {
        switchProduct(-1);
      });

      nextBtn.addEventListener('click', () => {
        switchProduct(1);
      });

      panel.addEventListener('click', () => {
        if (!isOpen && !dragging) {
          openConfigurator();
        }
      });

      styleItBtn.addEventListener('click', () => {
        if (!isOpen) openConfigurator();
      });

      panel.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !isOpen) {
          e.preventDefault();
          openConfigurator();
        }
      });

      openPlus.addEventListener('click', () => {
        addToBag();
      });

      backBtn.addEventListener('click', () => {
        closeConfigurator();
      });

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          if (drawer.classList.contains('open')) {
            closeDrawer();
          } else if (activeView !== 'stage') {
            if (activeView === 'checkout') {
              if (checkoutOrigin === 'detail') openProductDetail(detailProductIdx);
              else if (checkoutOrigin === 'stage') showStage();
              else openProductsPage();
            } else if (activeView === 'detail') {
              openProductsPage();
            } else {
              showStage();
            }
          } else if (isOpen) {
            closeConfigurator();
          }
          return;
        }
        if (isOpen || activeView !== 'stage') return;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          switchProduct(1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          switchProduct(-1);
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          if (!busy) {
            const filters = ['all', 'tee', 'hoodie'];
            const currentFilterIndex = filters.indexOf(productFilter);
            const direction = e.key === 'ArrowDown' ? 1 : -1;
            setStageCategory(filters[(currentFilterIndex + direction + filters.length) % filters.length]);
          }
        }
      });

      // Mouse wheel / trackpad gesture filter
      let wheelArmed = true;
      let wheelSmoothed = 0;
      let wheelQuietTimer = 0;
      let lastWheelStepTime = 0;

      window.addEventListener('wheel', (e) => {
        if (activeView !== 'stage') return;
        e.preventDefault();
        if (isOpen || !introDone) return;

        const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
        const d = horizontal ? e.deltaX : e.deltaY;
        const absD = Math.abs(d);
        if (absD < 1) return;

        clearTimeout(wheelQuietTimer);
        wheelQuietTimer = setTimeout(() => {
          wheelArmed = true;
          wheelSmoothed = 0;
        }, 220);

        const now = performance.now();
        const canRefire = (!busy || (now - lastWheelStepTime > 350 && queuedDir === 0));
        const isNotchOrSpike = absD >= 60 || absD > 1.6 * wheelSmoothed + 3;

        if (wheelArmed || (canRefire && isNotchOrSpike)) {
          wheelArmed = false;
          lastWheelStepTime = now;
          if (horizontal) {
            switchProduct(d > 0 ? 1 : -1);
          } else if (!busy) {
            const filters = ['all', 'tee', 'hoodie'];
            const currentFilterIndex = filters.indexOf(productFilter);
            const nextFilterIndex = (currentFilterIndex + (d > 0 ? -1 : 1) + filters.length) % filters.length;
            setStageCategory(filters[nextFilterIndex]);
          }
        }

        wheelSmoothed = 0.6 * wheelSmoothed + 0.4 * absD;
      }, { passive: false });

      // Pointer swipe / drag on stage (updates background colour dynamically)
      let pointerDown = false;
      let dragging = false;
      let dragStartX = 0;
      let dragStartY = 0;
      let lastPointerY = 0;
      let dragAxis = '';
      let dragStartPos = 0;
      let lastMoveX = 0;
      let lastMoveTime = 0;
      let dragVel = 0;
      let previewIdx = cur;

      stage.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || isOpen || busy || !introDone || activeView !== 'stage') return;
        if (e.target.closest('.nav, .controls, .arrow-btn, .buy-now-stage, .stage-category')) return;

        pointerDown = true;
        dragging = false;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        lastPointerY = e.clientY;
        dragAxis = '';
        lastMoveX = e.clientX;
        lastMoveTime = performance.now();
        dragVel = 0;
        dragStartPos = pos;
        previewIdx = cur;
      });

      window.addEventListener('pointermove', (e) => {
        if (!pointerDown) return;
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        lastPointerY = e.clientY;
        const now = performance.now();
        const dt = Math.max(1, now - lastMoveTime);
        dragVel = (e.clientX - lastMoveX) / dt;
        lastMoveX = e.clientX;
        lastMoveTime = now;

        if (!dragging && Math.max(Math.abs(dx), Math.abs(dy)) > 10) {
          dragging = true;
          dragAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
        }

        if (dragging && dragAxis === 'x') {
          const { mobile, u } = getMetrics();
          const w0 = (mobile ? 316 : 470) * u;
          const w1 = (mobile ? 196 : 316) * u;
          const gap = (mobile ? 12 : 28) * u;
          const d1 = w0 / 2 + gap + w1 / 2;

          pos = dragStartPos - dx / d1;
          let snapIdx = ((Math.round(pos) % N) + N) % N;
          if (productFilter !== 'all' && PRODUCTS[snapIdx].category !== productFilter) {
            const visibleProducts = PRODUCTS.map((p, idx) => p.category === productFilter ? idx : -1).filter((idx) => idx >= 0);
            snapIdx = visibleProducts.reduce((closest, idx) => {
              const distance = Math.min(Math.abs(idx - snapIdx), N - Math.abs(idx - snapIdx));
              const closestDistance = Math.min(Math.abs(closest - snapIdx), N - Math.abs(closest - snapIdx));
              return distance < closestDistance ? idx : closest;
            }, visibleProducts[0]);
          }
          if (snapIdx !== previewIdx) {
            previewIdx = snapIdx;
            applyProductTheme(previewIdx, false);
          }
          layout();
        }
      });

      function endDrag(e) {
        if (!pointerDown) return;
        pointerDown = false;
        if (!dragging) {
          if (e && activeView === 'stage' && !isOpen && !busy && introDone) {
            const r = garmentEls[cur].getBoundingClientRect();
            if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
              openConfigurator();
            }
          }
          return;
        }
        dragging = false;
        if (dragAxis === 'y') {
          const filters = ['all', 'tee', 'hoodie'];
          const currentFilterIndex = filters.indexOf(productFilter);
          const swipeY = Number.isFinite(e?.clientY) ? e.clientY : lastPointerY;
          const nextFilterIndex = (currentFilterIndex + (swipeY < dragStartY ? 1 : -1) + filters.length) % filters.length;
          setStageCategory(filters[nextFilterIndex]);
          dragAxis = '';
          return;
        }
        dragAxis = '';

        const { mobile, u } = getMetrics();
        const w0 = (mobile ? 316 : 470) * u;
        const w1 = (mobile ? 196 : 316) * u;
        const gap = (mobile ? 12 : 28) * u;
        const d1 = w0 / 2 + gap + w1 / 2;

        const projected = Math.round(pos - (dragVel * 150) / d1);
        let targetPos = clamp(projected, dragStartPos - 1, dragStartPos + 1);
        let targetIdx = ((targetPos % N) + N) % N;
        if (productFilter !== 'all') {
          const direction = targetPos > dragStartPos ? 1 : (targetPos < dragStartPos ? -1 : (dragVel < 0 ? 1 : -1));
          const available = PRODUCTS.map((p, idx) => p.category === productFilter ? idx : -1).filter((idx) => idx >= 0);
          const currentSlot = Math.max(0, available.indexOf(cur));
          targetIdx = available[(currentSlot + direction + available.length) % available.length];
          let step = targetIdx - cur;
          if (direction > 0 && step <= 0) step += N;
          if (direction < 0 && step >= 0) step -= N;
          targetPos = cur + step;
        }

        busy = true;
        transitionFrom = cur;
        ensureGarmentLoaded(targetIdx);
        cur = targetIdx;
        applyProductTheme(cur, false);
        const p = PRODUCTS[cur];
        if (titleFirst.textContent !== p.firstWord || titleWord.textContent !== p.secondWord) {
          swapTitleWords(p.firstWord, p.secondWord, `${p.categoryLabel} · ${p.price}`);
        }

        const fromPos = pos;
        tween(640, (t) => {
          pos = lerp(fromPos, targetPos, out3(t));
          layout();
        }, () => {
          pos = ((targetPos % N) + N) % N;
          transitionFrom = -1;
          layout();
          busy = false;
        });
      }

      window.addEventListener('pointerup', endDrag);
      window.addEventListener('pointercancel', endDrag);

      function bumpBagCount(addedItem) {
        const existing = bagItems.find((it) => (it.id && addedItem.id ? it.id === addedItem.id : it.label === addedItem.label) && it.spec === addedItem.spec && Number(it.price) === Number(addedItem.price));
        if (existing) existing.qty = Math.max(1, Math.floor(Number(existing.qty) || 1)) + 1;
        else bagItems.push({ ...addedItem, qty: Math.max(1, Math.floor(Number(addedItem.qty) || 1)) });
        saveBag();
        if (!reducedMotion && navBag.animate) {
          navBag.animate(
            [
              { transform: 'scale(1, 1)' },
              { transform: 'scale(0.8, 1.15)', offset: 0.3 },
              { transform: 'scale(1.15, 0.9)', offset: 0.65 },
              { transform: 'scale(1, 1)' }
            ],
            { duration: 420, easing: 'cubic-bezier(.3,.7,.4,1)' }
          );
        }
      }

      function updateNavActive() {
        navHome.classList.toggle('is-active', activeView === 'stage');
        navProducts.classList.toggle('is-active', activeView === 'products' || activeView === 'detail');
      }

      function showStage() {
        clearCheckoutDraft();
        releaseCheckoutHash('#home');
        activeView = 'stage';
        shopOverlay.classList.remove('active');
        shopOverlay.setAttribute('aria-hidden', 'true');
        updateNavActive();
        layout();
      }

      let productFilter = 'all';
      let productSort = 'featured';
      let productQuery = '';
      let wishlist = [];
      try {
        const storedWishlist = JSON.parse(localStorage.getItem('tt_wishlist') || '[]');
        if (Array.isArray(storedWishlist)) wishlist = storedWishlist.map(String);
      } catch (e) { wishlist = []; }

      function saveWishlist() {
        try { localStorage.setItem('tt_wishlist', JSON.stringify(wishlist)); } catch (e) {}
      }

      function isWished(id) {
        return wishlist.includes(String(id));
      }

      function toggleWishlist(id) {
        const key = String(id || '');
        if (!key) return;
        if (isWished(key)) wishlist = wishlist.filter((x) => x !== key);
        else wishlist.push(key);
        saveWishlist();
      }

      function categoryLabelFor(cat) {
        if (!cat || cat === 'all') return 'All';
        const cfgCat = (SITE_CONFIG.categories && SITE_CONFIG.categories[cat]) || null;
        if (cfgCat && cfgCat.label) return cfgCat.label;
        if (typeof cfgCat === 'string') return cfgCat;
        const found = PRODUCTS.find((p) => p.category === cat);
        return found && found.categoryLabel ? found.categoryLabel : String(cat).replace(/[-_]/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
      }

      function categoriesList() {
        const seen = [];
        PRODUCTS.forEach((p) => {
          const cat = p.category || 'all';
          if (cat !== 'all' && !seen.includes(cat)) seen.push(cat);
        });
        if (SITE_CONFIG.categories && typeof SITE_CONFIG.categories === 'object') {
          Object.keys(SITE_CONFIG.categories).forEach((cat) => {
            if (!seen.includes(cat)) seen.push(cat);
          });
        }
        return seen;
      }

      function showToast(message) {
        let el = document.getElementById('ttToast');
        if (!el) {
          el = document.createElement('div');
          el.id = 'ttToast';
          el.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%) translateY(14px);z-index:200;background:#22251F;color:#fff;padding:11px 18px;border-radius:999px;font-size:13px;letter-spacing:.01em;opacity:0;transition:opacity .2s,transform .2s;pointer-events:none;max-width:88vw;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.18);';
          document.body.appendChild(el);
        }
        el.textContent = message;
        el.style.opacity = '1';
        el.style.transform = 'translateX(-50%) translateY(0)';
        clearTimeout(el._timer);
        el._timer = setTimeout(() => {
          el.style.opacity = '0';
          el.style.transform = 'translateX(-50%) translateY(14px)';
        }, 2200);
      }

      function cardMarkup(p, idx) {
        const wished = isWished(p.id);
        const out = p.stock === 'out_of_stock';
        return `
          <article class="product-card${out ? ' is-out' : ''}" data-product-idx="${idx}" role="button" tabindex="0" aria-label="View ${escapeHtml(p.label)}">
            <div class="product-thumb-box" style="background:radial-gradient(circle at 50% 45%, ${p.tint}, #F7F8FA 82%);">
              <img class="product-photo" src="${escapeHtml(p.image)}" alt="${escapeHtml(p.label)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" />
              <svg class="product-photo-fallback" viewBox="0 0 120 100" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">
                <path d="M36 16l10-6h28l10 6 20 16-12 18-12-8v44H40V42l-12 8-12-18 20-16Z"/>
              </svg>
              ${p.badge ? `<span class="tt-badge">${escapeHtml(p.badge)}</span>` : ''}
              ${out ? '<span class="tt-out">Out of stock</span>' : ''}
              <button type="button" class="tt-wish${wished ? ' active' : ''}" data-wish-id="${escapeHtml(p.id)}" aria-label="${wished ? 'Remove from saved' : 'Save for later'}" aria-pressed="${wished}">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="${wished ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8Z"/></svg>
              </button>
            </div>
            <div class="product-info">
              <div class="product-title-row">
                <div class="product-name">
                  <span class="product-swatch" style="background:${p.swatch};" aria-hidden="true"></span>
                  <span>${escapeHtml(p.firstWord)} <em>${escapeHtml(p.secondWord)}</em></span>
                </div>
                <span class="product-idx">${String(idx + 1).padStart(2, '0')}</span>
              </div>
              <div class="product-meta">${escapeHtml(p.meta)}</div>
              <p class="product-desc">${escapeHtml(p.desc)}</p>
            </div>
            <div class="product-bottom">
              <span class="product-price-wrap">
                <span class="product-price">${escapeHtml(p.price)}</span>
                ${p.oldPrice ? `<span class="tt-old-price">${escapeHtml(p.oldPrice)}</span>` : ''}
              </span>
              <div class="product-card-actions">
                <button type="button" class="quick-add-btn" data-quick-idx="${idx}" ${out ? 'disabled' : ''}>${out ? 'Sold out' : 'Add'}</button>
                <span class="product-cta">Details &rarr;</span>
              </div>
            </div>
          </article>
        `;
      }

      function bindProductCards(container) {
        container.querySelectorAll('.product-photo').forEach((img) => {
          img.addEventListener('error', () => {
            img.closest('.product-thumb-box')?.classList.add('img-error');
          });
        });
        container.querySelectorAll('.tt-wish').forEach((btn) => {
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            toggleWishlist(btn.dataset.wishId);
            renderCurrentProductsView();
            if (drawer.classList.contains('open') && drawerTitle.textContent.startsWith('Saved')) openDrawer('saved');
          });
        });
        container.querySelectorAll('.quick-add-btn').forEach((btn) => {
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            if (btn.disabled) return;
            const idx = parseInt(btn.dataset.quickIdx || '0', 10);
            const p = PRODUCTS[idx];
            if (!p || p.stock === 'out_of_stock') return;
            const spec = TABS.map((t, i) => (t.options[selectedPerTab[i]] || t.options[0] || {}).name).filter(Boolean).join(' · ');
            bumpBagCount({ id: p.id, label: p.label, spec: spec || 'Standard', price: p.priceNum, image: p.image, tint: p.tint, qty: 1 });
            btn.textContent = 'Added';
            setTimeout(() => {
              if (document.body.contains(btn)) btn.textContent = 'Add';
            }, 1200);
          });
        });
        container.querySelectorAll('.product-card').forEach((card) => {
          const goDetail = () => {
            const idx = parseInt(card.dataset.productIdx || '0', 10);
            openProductDetail(idx);
          };
          card.addEventListener('click', goDetail);
          card.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault();
              goDetail();
            }
          });
        });
      }

      function openProductsPage() {
        clearCheckoutDraft();
        releaseCheckoutHash('#products');
        closeDrawer();
        if (isOpen) {
          openP = 0;
          isOpen = false;
          busy = false;
          openUI.classList.remove('active', 'interactive');
          openUI.setAttribute('aria-hidden', 'true');
        }
        activeView = 'products';
        updateNavActive();
        shopOverlay.classList.add('active');
        shopOverlay.setAttribute('aria-hidden', 'false');
        shopOverlay.scrollTop = 0;

        const cats = categoriesList();
        if (productFilter !== 'all' && !cats.includes(productFilter)) productFilter = 'all';
        renderCurrentProductsView();
        layout();
      }

      function applyHashRoute() {
        const raw = window.location.hash.replace(/^#/, '');
        if (!raw || raw === 'home') {
          closeDrawer();
          showStage();
          return;
        }
        if (raw === 'products') {
          openProductsPage();
          return;
        }
        if (raw === 'bag') {
          openDrawer('bag');
          return;
        }
        if (raw === 'saved') {
          openDrawer('saved');
          return;
        }
        if (raw === 'journal') {
          openDrawer('journal');
          return;
        }
        if (raw === 'checkout') {
          const draft = readCheckoutDraft();
          if (draft) openCheckout(draft.items, draft.origin, draft.fromBag);
          else showStage();
          return;
        }
        if (raw.startsWith('search=')) {
          let q = raw.slice(7);
          try { q = decodeURIComponent(q.replace(/\+/g, ' ')); } catch (e) {}
          productQuery = q;
          openProductsPage();
          return;
        }
        if (raw === 'customize') {
          showStage();
          if (!isOpen) {
            if (introDone) openConfigurator();
            else setTimeout(() => {
              if (!isOpen && window.location.hash === '#customize') openConfigurator();
            }, 950);
          }
        }
      }

      function renderCurrentProductsView() {
        if (activeView === 'products') renderProducts();
        else if (activeView === 'detail' && PRODUCTS[detailProductIdx]) openProductDetail(detailProductIdx);
      }

      function renderProducts() {
        const wasSearchFocused = document.activeElement && document.activeElement.id === 'productsSearch';
        const cats = categoriesList();
        let list = PRODUCTS.map((p, idx) => ({ p, idx }));
        if (productFilter !== 'all') list = list.filter(({ p }) => p.category === productFilter);
        if (productQuery.trim()) {
          const q = productQuery.trim().toLowerCase();
          list = list.filter(({ p }) => [p.name, p.label, p.categoryLabel, p.meta, p.desc, p.fabric, p.fit].join(' ').toLowerCase().includes(q));
        }
        if (productSort === 'asc') list.sort((a, z) => a.p.priceNum - z.p.priceNum);
        else if (productSort === 'desc') list.sort((a, z) => z.p.priceNum - a.p.priceNum);
        else if (productSort === 'az') list.sort((a, z) => a.p.name.localeCompare(z.p.name));

        const sortLabel = productSort === 'featured'
          ? 'Sort: Featured'
          : (productSort === 'asc' ? 'Price: Low to High' : (productSort === 'desc' ? 'Price: High to Low' : 'Name: A to Z'));

        const featuredProducts = list.filter(({ p }) => p.featured);
        const savedCount = wishlist.length;

        shopWrap.innerHTML = `
          <button type="button" class="shop-back-btn" id="productsBackBtn">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M13 8H3M7 4L3 8l4 4" />
            </svg>
            <span>Back to line-up</span>
          </button>

          <div class="shop-header">
            <div class="shop-header-copy">
              <h1 class="shop-h1">${escapeHtml(SITE_CONFIG.nav?.shop || 'Shop all').replace(/\s+(\S+)$/, ' <em>$1</em>')}</h1>
              <p class="shop-sub">${escapeHtml(SITE_CONFIG.store?.tagline || 'Everyday tees and fleece, made in substantial cotton and considered fits.')}</p>
            </div>
            <div class="shop-controls">
              <div class="tt-search-wrap">
                <input class="tt-search" id="productsSearch" type="search" placeholder="Search pieces…" value="${escapeHtml(productQuery)}" aria-label="Search products" />
              </div>
              <button type="button" class="sort-btn" id="productsSortBtn">${sortLabel}</button>
              <button type="button" class="sort-btn tt-saved-btn" id="productsSavedBtn">Saved (${savedCount})</button>
            </div>
          </div>

          <div class="shop-category-list" aria-label="Shop by category">
            <button type="button" class="shop-category-card ${productFilter === 'all' ? 'active' : ''}" data-filter="all" aria-pressed="${productFilter === 'all'}"><span class="shop-category-title">All</span><span class="shop-category-count">${PRODUCTS.length}</span></button>
            ${cats.map((cat) => `
              <button type="button" class="shop-category-card ${productFilter === cat ? 'active' : ''}" data-filter="${escapeHtml(cat)}" aria-pressed="${productFilter === cat}"><span class="shop-category-title">${escapeHtml(categoryLabelFor(cat))}</span><span class="shop-category-count">${PRODUCTS.filter((p) => p.category === cat).length}</span></button>
            `).join('')}
          </div>

          ${list.length ? `<div class="products-grid" id="productsGrid">${list.map(({ p, idx }) => cardMarkup(p, idx)).join('')}</div>` : `<div class="tt-empty"><h3>No pieces found</h3><p>Try a different search or category.</p></div>`}
        `;

        document.getElementById('productsBackBtn').addEventListener('click', showStage);
        bindProductCards(document.getElementById('productsGrid') || shopWrap);

        shopWrap.querySelectorAll('.filter-btn, .shop-category-card').forEach((btn) => {
          btn.addEventListener('click', () => {
            productFilter = btn.dataset.filter || 'all';
            renderProducts();
          });
        });

        const searchEl = document.getElementById('productsSearch');
        if (searchEl) {
          searchEl.addEventListener('input', () => {
            productQuery = searchEl.value;
            renderProducts();
          });
        }

        document.getElementById('productsSortBtn').addEventListener('click', () => {
          productSort = productSort === 'featured' ? 'asc' : (productSort === 'asc' ? 'desc' : (productSort === 'desc' ? 'az' : 'featured'));
          renderProducts();
        });

        document.getElementById('productsSavedBtn').addEventListener('click', () => openDrawer('saved'));

        if (wasSearchFocused) {
          const el = document.getElementById('productsSearch');
          if (el) {
            el.focus();
            try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) {}
          }
        }
      }

      function openProductDetail(idx) {
        const p = PRODUCTS[idx];
        if (!p) return;
        clearCheckoutDraft();
        releaseCheckoutHash('#products');
        detailProductIdx = idx;
        activeView = 'detail';
        updateNavActive();
        shopOverlay.classList.add('active');
        shopOverlay.setAttribute('aria-hidden', 'false');
        shopOverlay.scrollTop = 0;

        const chosen = TABS.map((t, i) => Math.min(selectedPerTab[i] || 0, Math.max(0, t.options.length - 1)));
        const detailImages = (p.images && p.images.length ? p.images : [p.image]).filter(Boolean);
        let activeImageIdx = 0;
        const out = p.stock === 'out_of_stock';

        const renderDetail = () => {
          const specString = TABS.map((t, ti) => (t.options[chosen[ti]] || t.options[0] || {}).name).filter(Boolean).join(' · ') || 'Standard';
          const mainImage = detailImages[activeImageIdx] || p.image;
          const wished = isWished(p.id);
          shopWrap.innerHTML = `
            <button type="button" class="shop-back-btn" id="detailBackBtn">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M13 8H3M7 4L3 8l4 4" />
              </svg>
              <span>Shop all</span>
            </button>
            <div class="detail-grid">
              <div class="detail-gallery">
                <div class="detail-stage" style="background:radial-gradient(circle at 50% 45%, ${p.tint}, #F7F8FA 85%);">
                  <img class="detail-photo" id="detailMainPhoto" src="${escapeHtml(mainImage)}" alt="${escapeHtml(p.label)}" referrerpolicy="no-referrer" />
                  ${p.badge ? `<span class="tt-badge">${escapeHtml(p.badge)}</span>` : ''}
                  ${out ? '<span class="tt-out">Out of stock</span>' : ''}
                </div>
                ${detailImages.length > 1 ? `<div class="tt-gallery-thumbs">${detailImages.map((src, ii) => `<button type="button" class="tt-thumb${ii === activeImageIdx ? ' active' : ''}" data-img-idx="${ii}"><img src="${escapeHtml(src)}" alt="${escapeHtml(p.label)} ${ii + 1}" referrerpolicy="no-referrer" /></button>`).join('')}</div>` : ''}
                <div class="detail-specs">
                  <div class="spec-item"><span class="spec-lbl">Fabric</span><span class="spec-val">${escapeHtml(p.fabric)}</span></div>
                  <div class="spec-item"><span class="spec-lbl">Fit</span><span class="spec-val">${escapeHtml(p.fit)}</span></div>
                  <div class="spec-item"><span class="spec-lbl">Weight</span><span class="spec-val">${escapeHtml(p.weight)}</span></div>
                </div>
              </div>

              <div class="detail-panel">
                <div class="tt-detail-top">
                  <h1 class="shop-h1">${escapeHtml(p.firstWord)} <em>${escapeHtml(p.secondWord)}</em></h1>
                  <button type="button" class="tt-wish tt-wish-lg${wished ? ' active' : ''}" id="detailWishBtn" aria-label="${wished ? 'Remove from saved' : 'Save for later'}" aria-pressed="${wished}">
                    <svg viewBox="0 0 24 24" width="19" height="19" fill="${wished ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8Z"/></svg>
                  </button>
                </div>
                <div class="detail-price">${escapeHtml(p.price)} ${p.oldPrice ? `<span class="tt-old-price">${escapeHtml(p.oldPrice)}</span>` : ''}</div>
                <p class="detail-desc">${escapeHtml(p.desc)}</p>

                <div class="detail-options">
                  ${TABS.map((tab, tIdx) => `
                    <div class="opt-group">
                      <span class="opt-group-lbl">${escapeHtml(tab.label)}</span>
                      <div class="opt-row">
                        ${tab.options.map((opt, oIdx) => `
                          <button type="button" class="opt-btn ${chosen[tIdx] === oIdx ? 'active' : ''}" data-t="${tIdx}" data-o="${oIdx}">
                            ${opt.color ? `<span class="opt-dot" style="background:${opt.color};"></span>` : ''}
                            <span>${escapeHtml(opt.name)}</span>
                          </button>
                        `).join('')}
                      </div>
                    </div>
                  `).join('')}
                </div>

                <div class="detail-actions">
                  <button type="button" class="btn-primary" id="detailBuyNow" ${out ? 'disabled' : ''}>${out ? 'Out of stock' : 'Buy Now'}</button>
                  <button type="button" class="btn-secondary" id="detailAddBag" ${out ? 'disabled' : ''}>${out ? 'Sold out' : 'Add to Bag'}</button>
                </div>
              </div>
            </div>
          `;

          document.getElementById('detailBackBtn').addEventListener('click', openProductsPage);
          const detailPhoto = document.getElementById('detailMainPhoto');
          if (detailPhoto) detailPhoto.addEventListener('error', () => detailPhoto.closest('.detail-stage')?.classList.add('img-error'));

          shopWrap.querySelectorAll('.tt-thumb').forEach((btn) => {
            btn.addEventListener('click', () => {
              activeImageIdx = parseInt(btn.dataset.imgIdx || '0', 10);
              renderDetail();
            });
          });

          shopWrap.querySelectorAll('.opt-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
              const tIdx = parseInt(btn.dataset.t, 10);
              const oIdx = parseInt(btn.dataset.o, 10);
              chosen[tIdx] = oIdx;
              selectedPerTab[tIdx] = oIdx;
              renderDetail();
            });
          });

          document.getElementById('detailWishBtn').addEventListener('click', () => {
            toggleWishlist(p.id);
            renderDetail();
            showToast(isWished(p.id) ? 'Saved' : 'Removed from saved');
          });

          document.getElementById('detailAddBag').addEventListener('click', (ev) => {
            if (out) return;
            bumpBagCount({
              id: p.id,
              label: p.label,
              spec: specString,
              price: p.priceNum,
              image: p.image,
              tint: p.tint,
              qty: 1
            });
            const btn = ev.currentTarget;
            btn.textContent = 'Added to Bag';
            setTimeout(() => {
              if (document.body.contains(btn)) btn.textContent = 'Add to Bag';
            }, 1400);
          });

          document.getElementById('detailBuyNow').addEventListener('click', () => {
            if (out) return;
            openCheckout(
              [{ id: p.id, label: p.label, spec: specString, price: p.priceNum, image: p.image, tint: p.tint, qty: 1 }],
              'detail',
              false
            );
          });
        };

        renderDetail();
        layout();
      }

      function normalizeCouponsLocal(coupons) {
        if (Array.isArray(coupons)) {
          return coupons.filter((c) => c && typeof c === 'object').map((c) => ({ ...c, code: String(c.code || '').trim().toUpperCase() }));
        }
        if (coupons && typeof coupons === 'object') {
          return Object.entries(coupons).map(([code, val]) => ({
            code: code.trim().toUpperCase(),
            ...(val && typeof val === 'object' ? val : { percent: Number(val) || 0 })
          }));
        }
        return [];
      }

      function localTotals(items, couponCode) {
        const subtotal = Math.round(items.reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.qty) || 1), 0) * 100) / 100;
        const code = String(couponCode || '').trim().toUpperCase();
        const all = normalizeCouponsLocal(SITE_CONFIG.coupons);
        let coupon = null;
        let couponIssue = '';
        if (code) {
          coupon = all.find((c) => c.code === code && c.active !== false) || null;
          if (!coupon) couponIssue = 'Coupon code not found';
          else if (coupon.expiresAt) {
            const exp = Date.parse(coupon.expiresAt);
            if (Number.isFinite(exp) && exp < Date.now()) { coupon = null; couponIssue = 'This coupon has expired'; }
          }
          if (coupon) {
            const min = Number(coupon.minSubtotal) || 0;
            if (min > 0 && subtotal < min) { coupon = null; couponIssue = `Requires a minimum order of ${formatMoney(min)}`; }
          }
        }
        let discount = 0;
        if (coupon) {
          if (coupon.percent != null && Number(coupon.percent) > 0) discount = subtotal * Math.min(100, Number(coupon.percent)) / 100;
          else if (coupon.amount != null && Number(coupon.amount) > 0) discount = Number(coupon.amount);
          else if (coupon.value != null && Number(coupon.value) > 0) discount = Number(coupon.value);
          discount = Math.min(subtotal, Math.round(discount * 100) / 100);
        }
        const checkout = SITE_CONFIG.checkout || {};
        const shippingFee = Math.max(0, Number(checkout.shippingFee) || 0);
        const freeThreshold = Math.max(0, Number(checkout.freeShippingThreshold) || 0);
        const shipping = shippingFee > 0 && !(freeThreshold > 0 && subtotal >= freeThreshold) ? Math.round(shippingFee * 100) / 100 : 0;
        const taxPercent = Math.max(0, Number(checkout.taxPercent) || 0);
        const tax = Math.round((subtotal - discount) * taxPercent) / 100;
        const total = Math.round(Math.max(0, subtotal - discount + shipping + tax) * 100) / 100;
        return { subtotal, discount, coupon, couponIssue, code: coupon ? coupon.code : '', shipping, tax, total };
      }

      function deductPurchasedFromBag(purchasedItems) {
        const pool = new Map();
        (Array.isArray(purchasedItems) ? purchasedItems : []).forEach((item) => {
          const key = `${item.id}||${item.spec || ''}`;
          pool.set(key, (pool.get(key) || 0) + Math.max(1, Math.floor(Number(item.qty) || 1)));
        });
        const remaining = [];
        bagItems.forEach((bagItem) => {
          const key = `${bagItem.id}||${bagItem.spec || ''}`;
          const qty = Math.max(1, Math.floor(Number(bagItem.qty) || 1));
          const available = pool.get(key) || 0;
          const deduct = Math.min(qty, available);
          if (deduct > 0) pool.set(key, available - deduct);
          if (qty - deduct > 0) remaining.push({ ...bagItem, qty: qty - deduct });
        });
        bagItems = remaining;
        saveBag();
      }

      function openCheckout(items, origin, fromBag) {
        closeDrawer();
        checkoutItems = items.map((it) => ({
          ...it,
          qty: Math.max(1, Math.floor(Number(it.qty) || 1)),
          price: Number(it.price) || 0
        }));
        checkoutOrigin = origin;
        checkoutFromBag = !!fromBag;
        activeView = 'checkout';
        updateNavActive();
        shopOverlay.classList.add('active');
        shopOverlay.setAttribute('aria-hidden', 'false');
        shopOverlay.scrollTop = 0;
        saveCheckoutDraft();
        if (window.location.hash !== '#checkout') {
          try { history.replaceState(null, '', '#checkout'); } catch (e) {}
        }

        let requestedCoupon = '';
        let checkoutBusy = false;
        let quote = null;
        let quoteLoading = false;
        let quoteError = '';
        let quoteSeq = 0;
        const checkoutCfg = SITE_CONFIG.checkout || {};
        const payCfg = SITE_CONFIG.payments || {};
        const payMethods = payCfg.methods || { cod: true };
        const methodDefs = [
          { id: 'cod', label: 'Cash on Delivery', hint: 'Pay when your order arrives.' },
          { id: 'social', label: 'Order via Message', hint: 'We confirm your order through chat.' },
          { id: 'stripe', label: 'Card Payment (Stripe)', hint: 'Secure card checkout.' },
          { id: 'paypal', label: 'PayPal', hint: 'Pay with your PayPal account.' },
          { id: 'razorpay', label: 'Razorpay', hint: 'Cards, UPI and netbanking.' }
        ];
        const enabledMethods = methodDefs.filter((m) => payMethods[m.id] === true);
        const methodsToShow = enabledMethods.length ? enabledMethods : [methodDefs[0]];
        const firstEnabledId = methodsToShow.some((m) => m.id === checkoutCfg.paymentMethod) ? checkoutCfg.paymentMethod : methodsToShow[0].id;

        const summaryHtml = (data) => {
          if (!checkoutItems.length) {
            return `<div class="tt-empty"><h3>Your bag is empty</h3><p>Add a piece before checking out.</p></div>`;
          }
          const items = checkoutItems.map((it, idx) => {
            const line = data && Array.isArray(data.items) ? data.items[idx] : null;
            const lineTotal = line && Number.isFinite(Number(line.lineTotal)) ? Number(line.lineTotal) : null;
            return `
              <div class="summary-item">
                <div class="summary-thumb" style="background:${it.tint || '#F5F6F9'};">
                  <img src="${escapeHtml(it.image)}" alt="${escapeHtml(it.label)}" referrerpolicy="no-referrer" />
                </div>
                <div class="summary-meta">
                  <div class="summary-name">${escapeHtml(it.label)}</div>
                  <div class="summary-spec">${escapeHtml(it.spec || 'Standard')}</div>
                  <div class="tt-qty-row">
                    <div class="tt-qty">
                      <button type="button" data-chk-dec="${idx}" aria-label="Decrease quantity" ${it.qty <= 1 || checkoutBusy ? 'disabled' : ''}>−</button>
                      <span>${it.qty}</span>
                      <button type="button" data-chk-inc="${idx}" aria-label="Increase quantity" ${it.qty >= 99 || checkoutBusy ? 'disabled' : ''}>+</button>
                    </div>
                    <button type="button" class="bag-item-remove tt-remove" data-chk-remove="${idx}" ${checkoutBusy ? 'disabled' : ''}>Remove</button>
                  </div>
                </div>
                <div class="summary-price">${lineTotal != null ? formatMoney(lineTotal) : '…'}</div>
              </div>
            `;
          }).join('');
          if (!data) return `<div class="summary-items">${items}</div>`;
          return `
            <div class="summary-items">${items}</div>
            <div class="summary-row">
              <span>Subtotal</span>
              <span>${formatMoney(data.subtotal)}</span>
            </div>
            ${data.discount > 0 ? `<div class="summary-row tt-discount-row"><span>Discount (${escapeHtml(data.couponCode || '')})</span><span>−${formatMoney(data.discount)}</span></div>` : ''}
            <div class="summary-row">
              <span>Shipping</span>
              <span>${data.shipping > 0 ? formatMoney(data.shipping) : 'Free'}</span>
            </div>
            ${data.tax > 0 ? `<div class="summary-row"><span>Tax</span><span>${formatMoney(data.tax)}</span></div>` : ''}
            <div class="summary-total">
              <span>Total</span>
              <span>${formatMoney(data.total)}</span>
            </div>
          `;
        };

        const countryDefault = checkoutCfg.defaultCountry || 'United States';

        shopWrap.innerHTML = `
          <button type="button" class="shop-back-btn" id="chkBackBtn">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M13 8H3M7 4L3 8l4 4" />
            </svg>
            <span>${origin === 'detail' ? 'Back to product' : (origin === 'stage' ? 'Back to lookbook' : 'Back to products')}</span>
          </button>

          <div class="shop-header">
            <div class="shop-header-copy">
              <h1 class="shop-h1">Express <em>checkout</em></h1>
              <p class="shop-sub">${escapeHtml(checkoutCfg.deliveryNote || 'Enter your delivery details to place your order.')}</p>
            </div>
          </div>

          <div class="checkout-grid" id="checkoutGrid">
            <form class="checkout-card" id="checkoutForm" novalidate>
              <h2 class="checkout-sec-title">Contact &amp; Shipping</h2>
              <div class="form-grid">
                <div class="form-field full">
                  <label class="form-lbl" for="chkName">Full name *</label>
                  <input class="form-input" id="chkName" name="name" type="text" required autocomplete="name" />
                </div>
                <div class="form-field">
                  <label class="form-lbl" for="chkPhone">Phone${checkoutCfg.requirePhone !== false ? ' *' : ''}</label>
                  <input class="form-input" id="chkPhone" name="phone" type="tel" ${checkoutCfg.requirePhone !== false ? 'required' : ''} autocomplete="tel" />
                </div>
                <div class="form-field">
                  <label class="form-lbl" for="chkEmail">Email${checkoutCfg.requireEmail ? ' *' : ''}</label>
                  <input class="form-input" id="chkEmail" name="email" type="email" ${checkoutCfg.requireEmail ? 'required' : ''} autocomplete="email" />
                </div>
                <div class="form-field full">
                  <label class="form-lbl" for="chkAddr">Street address *</label>
                  <input class="form-input" id="chkAddr" name="address1" type="text" required autocomplete="address-line1" />
                </div>
                <div class="form-field full">
                  <label class="form-lbl" for="chkAddr2">Apartment, suite, etc.</label>
                  <input class="form-input" id="chkAddr2" name="address2" type="text" autocomplete="address-line2" />
                </div>
                <div class="form-field">
                  <label class="form-lbl" for="chkCity">City *</label>
                  <input class="form-input" id="chkCity" name="city" type="text" required autocomplete="address-level2" />
                </div>
                <div class="form-field">
                  <label class="form-lbl" for="chkState">State / Region</label>
                  <input class="form-input" id="chkState" name="state" type="text" autocomplete="address-level1" />
                </div>
                <div class="form-field">
                  <label class="form-lbl" for="chkZip">Postal code</label>
                  <input class="form-input" id="chkZip" name="zip" type="text" autocomplete="postal-code" />
                </div>
                <div class="form-field">
                  <label class="form-lbl" for="chkCountry">Country *</label>
                  <input class="form-input" id="chkCountry" name="country" type="text" required value="${escapeHtml(countryDefault)}" autocomplete="country-name" />
                </div>
                <div class="form-field full">
                  <label class="form-lbl" for="chkNotes">Order notes</label>
                  <textarea class="form-input" id="chkNotes" name="notes" rows="2"></textarea>
                </div>
              </div>

              <h2 class="checkout-sec-title">Payment Method</h2>
              <div class="pay-methods">
                ${methodsToShow.map((m) => `
                  <label class="pay-opt">
                    <input type="radio" name="payMethod" value="${m.id}" ${m.id === firstEnabledId ? 'checked' : ''} />
                    <span>${escapeHtml(m.label)}</span>
                  </label>
                `).join('')}
              </div>

              <h2 class="checkout-sec-title">Coupon</h2>
              <div class="tt-coupon-row">
                <input class="form-input" id="chkCoupon" type="text" placeholder="Promo code" autocomplete="off" />
                <button type="button" class="btn-secondary" id="chkApplyCoupon">Apply</button>
              </div>
              <p class="tt-coupon-msg" id="chkCouponMsg"></p>
              <p class="tt-form-msg" id="chkFormMsg" role="alert"></p>

              <button type="submit" class="btn-primary" id="placeOrderBtn" style="width:100%;" disabled>Updating total…</button>
            </form>

            <div class="checkout-card">
              <h2 class="checkout-sec-title">Order Summary</h2>
              <div id="checkoutSummary">${summaryHtml(null)}</div>
            </div>
          </div>
        `;

        const summaryEl = document.getElementById('checkoutSummary');
        const orderBtn = document.getElementById('placeOrderBtn');
        const couponMsg = document.getElementById('chkCouponMsg');
        const formMsg = document.getElementById('chkFormMsg');
        const couponInput = document.getElementById('chkCoupon');
        const couponApplyBtn = document.getElementById('chkApplyCoupon');

        const updateOrderButton = () => {
          if (checkoutBusy) return;
          const method = shopWrap.querySelector('input[name="payMethod"]:checked')?.value || firstEnabledId;
          const prefix = method === 'stripe' ? 'Pay with Card' : 'Place Order';
          if (!checkoutItems.length) {
            orderBtn.disabled = true;
            orderBtn.textContent = 'Place Order';
            return;
          }
          if (quoteLoading) {
            orderBtn.disabled = true;
            orderBtn.textContent = 'Updating total…';
            return;
          }
          if (quoteError || !quote) {
            orderBtn.disabled = true;
            orderBtn.textContent = prefix;
            return;
          }
          orderBtn.disabled = false;
          orderBtn.textContent = `${prefix} — ${formatMoney(quote.total)}`;
        };

        const bindSummaryControls = () => {
          summaryEl.querySelectorAll('[data-chk-dec]').forEach((btn) => {
            btn.addEventListener('click', () => {
              if (checkoutBusy) return;
              const idx = parseInt(btn.dataset.chkDec, 10);
              if (!checkoutItems[idx]) return;
              const next = Math.max(1, (Number(checkoutItems[idx].qty) || 1) - 1);
              if (next === checkoutItems[idx].qty) return;
              checkoutItems[idx].qty = next;
              requestQuote();
            });
          });
          summaryEl.querySelectorAll('[data-chk-inc]').forEach((btn) => {
            btn.addEventListener('click', () => {
              if (checkoutBusy) return;
              const idx = parseInt(btn.dataset.chkInc, 10);
              if (!checkoutItems[idx]) return;
              const next = Math.min(99, (Number(checkoutItems[idx].qty) || 1) + 1);
              if (next === checkoutItems[idx].qty) return;
              checkoutItems[idx].qty = next;
              requestQuote();
            });
          });
          summaryEl.querySelectorAll('[data-chk-remove]').forEach((btn) => {
            btn.addEventListener('click', () => {
              if (checkoutBusy) return;
              const idx = parseInt(btn.dataset.chkRemove, 10);
              if (!checkoutItems[idx]) return;
              checkoutItems.splice(idx, 1);
              requestQuote();
            });
          });
        };

        const renderSummary = () => {
          summaryEl.innerHTML = summaryHtml(quote);
          if (checkoutItems.length) {
            if (quoteLoading) {
              summaryEl.insertAdjacentHTML('beforeend', '<p class="tt-quote-state">Updating total…</p>');
            } else if (quoteError) {
              summaryEl.insertAdjacentHTML('beforeend', `<p class="tt-quote-state tt-quote-error">${escapeHtml(quoteError)}</p>`);
            }
          }
          bindSummaryControls();
          updateOrderButton();
        };

        const requestQuote = async () => {
          const seq = ++quoteSeq;
          quote = null;
          quoteError = '';
          quoteLoading = true;
          renderSummary();
          if (!checkoutItems.length) {
            quoteLoading = false;
            renderSummary();
            return;
          }
          if (requestedCoupon) {
            couponMsg.textContent = 'Checking coupon…';
            couponMsg.style.color = '';
          }
          try {
            const res = await fetch('/api/orders', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                quote: true,
                items: checkoutItems.map((it) => ({
                  id: it.id,
                  name: it.label,
                  label: it.label,
                  qty: it.qty,
                  spec: it.spec,
                  image: it.image
                })),
                couponCode: requestedCoupon
              })
            });
            const data = await res.json().catch(() => ({}));
            if (seq !== quoteSeq) return;
            if (!res.ok) throw new Error(data.error || 'Could not update your total. Please try again.');
            quote = data;
            quoteLoading = false;
            if (requestedCoupon) {
              if (data.couponCode) {
                requestedCoupon = data.couponCode;
                couponMsg.textContent = `Coupon ${data.couponCode} applied.`;
                couponMsg.style.color = '#2A5C3E';
              } else {
                couponMsg.textContent = data.couponMessage || 'Coupon could not be applied.';
                couponMsg.style.color = '#B83842';
              }
            } else {
              couponMsg.textContent = '';
              couponMsg.style.color = '';
            }
            renderSummary();
          } catch (e) {
            if (seq !== quoteSeq) return;
            quote = null;
            quoteLoading = false;
            quoteError = e && e.message ? e.message : 'Could not update your total. Please try again.';
            if (requestedCoupon) couponMsg.textContent = '';
            renderSummary();
          }
        };

        shopWrap.querySelectorAll('input[name="payMethod"]').forEach((radio) => {
          radio.addEventListener('change', updateOrderButton);
        });

        couponApplyBtn.addEventListener('click', () => {
          if (checkoutBusy) return;
          requestedCoupon = couponInput.value.trim().toUpperCase();
          if (!requestedCoupon) {
            couponMsg.textContent = '';
            couponMsg.style.color = '';
          }
          requestQuote();
        });

        couponInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            couponApplyBtn.click();
          }
        });

        document.getElementById('chkBackBtn').addEventListener('click', () => {
          if (origin === 'detail') openProductDetail(detailProductIdx);
          else if (origin === 'stage') showStage();
          else openProductsPage();
        });

        document.getElementById('checkoutForm').addEventListener('submit', async (ev) => {
          ev.preventDefault();
          if (checkoutBusy) return;
          formMsg.textContent = '';
          if (!checkoutItems.length) { formMsg.textContent = 'Your bag is empty.'; return; }
          if (quoteLoading) { formMsg.textContent = 'Your total is still updating. Please wait a moment.'; return; }
          if (quoteError || !quote) { formMsg.textContent = quoteError || 'Could not confirm your total. Please try again.'; return; }
          const val = (id) => (document.getElementById(id)?.value || '').trim();
          const customer = {
            name: val('chkName'),
            phone: val('chkPhone'),
            email: val('chkEmail'),
            address1: val('chkAddr'),
            address2: val('chkAddr2'),
            city: val('chkCity'),
            state: val('chkState'),
            zip: val('chkZip'),
            country: val('chkCountry'),
            notes: val('chkNotes')
          };
          if (!customer.name) { formMsg.textContent = 'Please enter your full name.'; return; }
          if (checkoutCfg.requirePhone !== false && !customer.phone) { formMsg.textContent = 'Please enter your phone number.'; return; }
          if (checkoutCfg.requireEmail && !customer.email) { formMsg.textContent = 'Please enter your email address.'; return; }
          if (!customer.address1 || !customer.city || !customer.country) { formMsg.textContent = 'Please complete your shipping address.'; return; }

          const paymentMethod = shopWrap.querySelector('input[name="payMethod"]:checked')?.value || firstEnabledId;
          checkoutBusy = true;
          renderSummary();
          orderBtn.disabled = true;
          orderBtn.textContent = 'Placing order…';

          try {
            const orderRes = await fetch('/api/orders', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                items: checkoutItems.map((it) => ({
                  id: it.id,
                  name: it.label,
                  label: it.label,
                  price: it.price,
                  qty: it.qty,
                  spec: it.spec,
                  image: it.image
                })),
                customer,
                paymentMethod,
                couponCode: requestedCoupon,
                source: 'storefront'
              })
            });
            const order = await orderRes.json().catch(() => ({}));
            if (!orderRes.ok) throw new Error(order.error || 'Could not place your order. Please try again.');

            if (paymentMethod === 'stripe') {
              const payRes = await fetch('/api/create-checkout-session', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  orderId: order.id,
                  customerEmail: customer.email || undefined,
                  successUrl: `${window.location.origin}/congrats.html?order=${encodeURIComponent(order.id)}&method=stripe&session_id={CHECKOUT_SESSION_ID}`,
                  cancelUrl: `${window.location.origin}/index.html#products`
                })
              });
              const payData = await payRes.json().catch(() => ({}));
              if (!payRes.ok || !payData.url) throw new Error(payData.error || 'Could not start card payment.');
              clearCheckoutDraft();
              window.location.href = payData.url;
              return;
            }

            if (checkoutFromBag) {
              deductPurchasedFromBag(Array.isArray(order.items) ? order.items : checkoutItems);
            }
            clearCheckoutDraft();
            releaseCheckoutHash('#home');
            showOrderConfirmation(order);
          } catch (e) {
            formMsg.textContent = e && e.message ? e.message : 'Something went wrong. Please try again.';
            checkoutBusy = false;
            renderSummary();
          }
        });

        requestQuote();
        layout();
      }

      function showOrderConfirmation(order) {
        const items = Array.isArray(order.items) ? order.items : checkoutItems;
        const total = Number(order.total != null ? order.total : localTotals(checkoutItems, '').total);
        const symbol = order.currencySymbol || currencySymbol();
        const fmt = (n) => `${symbol}${(Number(n) || 0).toLocaleString(undefined, { minimumFractionDigits: (Number(n) || 0) % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
        const methodLabels = {
          cod: 'Cash on Delivery', social: 'Order via Message', stripe: 'Card Payment',
          paypal: 'PayPal', razorpay: 'Razorpay'
        };
        const methodLabel = methodLabels[order.paymentMethod] || order.paymentMethod || 'Cash on Delivery';
        const thankYou = (SITE_CONFIG.checkout && SITE_CONFIG.checkout.thankYouMessage) || 'Thank you for your order! We will be in touch shortly.';
        shopOverlay.scrollTop = 0;
        shopWrap.innerHTML = `
          <div class="confirm-card">
            <div class="confirm-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 class="shop-h1" style="font-size:clamp(1.85rem,3.5vw,2.6rem);">Order #${escapeHtml(order.id || '')} <em>confirmed</em></h1>
            <p class="shop-sub" style="margin-top:0;">
              ${escapeHtml(thankYou)} <br />Payment: ${escapeHtml(methodLabel)} · Total: ${fmt(total)}
            </p>
            <div class="summary-items" style="margin:6px 0 0;padding-top:14px;border-top:1px solid #EFF1F4;">
              ${items.map((it) => `
                <div class="summary-item">
                  <div class="summary-meta">
                    <div class="summary-name">${escapeHtml(it.name || it.label)}${Number(it.qty) > 1 ? ` × ${Number(it.qty)}` : ''}</div>
                    <div class="summary-spec">${escapeHtml(it.spec || '')}</div>
                  </div>
                  <div class="summary-price">${fmt((Number(it.price) || 0) * (Number(it.qty) || 1))}</div>
                </div>
              `).join('')}
            </div>
            <div class="detail-actions" style="margin-top:8px;">
              <button type="button" class="btn-primary" id="confShopBtn">Continue Shopping</button>
              <button type="button" class="btn-secondary" id="confHomeBtn">Back to Line-up</button>
            </div>
          </div>
        `;
        document.getElementById('confShopBtn').addEventListener('click', openProductsPage);
        document.getElementById('confHomeBtn').addEventListener('click', showStage);
        layout();
      }

      // Minimal Nav Links / Bag Drawer handlers
      function openDrawer(mode) {
        if (mode === 'bag') {
          renderBagDrawer();
        } else if (mode === 'saved') {
          renderSavedDrawer();
        } else if (mode === 'journal') {
          const notes = (SITE_CONFIG.journal && Array.isArray(SITE_CONFIG.journal.notes) && SITE_CONFIG.journal.notes.length)
            ? SITE_CONFIG.journal.notes
            : [
              { title: 'A closer look at the fleece', body: 'Dense loopback cotton, brushed on the inside and left clean at the neckline. Warm without feeling bulky.' },
              { title: 'Colour, after the wash', body: 'Garment dye gives the Coral tee its softened colour; an enzyme wash takes the edge off the Cobalt jersey.' }
            ];
          drawerTitle.textContent = (SITE_CONFIG.journal && SITE_CONFIG.journal.title) || 'Notes on the pieces';
          drawerBody.innerHTML = `
            <div class="bag-list">
              ${notes.map((n) => `
                <div class="bag-item">
                  <div class="bag-item-meta">
                    <span class="bag-item-name">${escapeHtml(n.title || '')}</span>
                    <span class="bag-item-spec">${escapeHtml(n.body || n.text || '')}</span>
                  </div>
                </div>
              `).join('')}
            </div>
          `;
        }
        drawerBackdrop.classList.add('open');
        drawer.classList.add('open');
        drawer.setAttribute('aria-hidden', 'false');
      }

      function renderBagDrawer() {
        drawerTitle.textContent = `Your Bag (${bagCount})`;
        const totals = localTotals(bagItems, '');
        drawerBody.innerHTML = bagItems.length ? `
          <div class="bag-list">
            ${bagItems.map((item, idx) => `
              <div class="bag-item">
                <div class="bag-item-meta">
                  <span class="bag-item-name">${escapeHtml(item.label)}</span>
                  <span class="bag-item-spec">${escapeHtml(item.spec || 'Standard')}</span>
                  <div class="tt-qty-row">
                    <div class="tt-qty">
                      <button type="button" data-bag-minus="${idx}" aria-label="Decrease quantity">−</button>
                      <span>${Number(item.qty) || 1}</span>
                      <button type="button" data-bag-plus="${idx}" aria-label="Increase quantity">+</button>
                    </div>
                    <button type="button" class="bag-item-remove" data-bag-remove="${idx}">Remove</button>
                  </div>
                </div>
                <span class="bag-item-price">${formatMoney(item.price * (Number(item.qty) || 1))}</span>
              </div>
            `).join('')}
          </div>
          <div class="bag-footer">
            <span>Subtotal</span>
            <span>${formatMoney(totals.subtotal)}</span>
          </div>
          <button type="button" class="bag-checkout-btn" id="bagCheckoutBtn">Checkout</button>
        ` : `
          <p style="font-size:14px;color:rgba(246,242,238,0.62);">Your bag is empty.</p>
        `;
        drawerBody.querySelectorAll('[data-bag-plus]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = parseInt(btn.dataset.bagPlus, 10);
            if (bagItems[idx]) {
              bagItems[idx].qty = Math.min(99, (Number(bagItems[idx].qty) || 1) + 1);
              saveBag();
              renderBagDrawer();
              if (activeView === 'checkout') openCheckout(bagItems, 'products', true);
            }
          });
        });
        drawerBody.querySelectorAll('[data-bag-minus]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = parseInt(btn.dataset.bagMinus, 10);
            if (!bagItems[idx]) return;
            const next = (Number(bagItems[idx].qty) || 1) - 1;
            if (next <= 0) bagItems.splice(idx, 1);
            else bagItems[idx].qty = next;
            saveBag();
            renderBagDrawer();
            if (activeView === 'checkout') {
              if (bagItems.length) openCheckout(bagItems, 'products', true);
              else openProductsPage();
            }
          });
        });
        drawerBody.querySelectorAll('[data-bag-remove]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = parseInt(btn.dataset.bagRemove, 10);
            bagItems.splice(idx, 1);
            saveBag();
            renderBagDrawer();
            if (activeView === 'checkout') {
              if (bagItems.length) openCheckout(bagItems, 'products', true);
              else openProductsPage();
            }
          });
        });
        const chkBtn = document.getElementById('bagCheckoutBtn');
        if (chkBtn) {
          chkBtn.addEventListener('click', () => {
            closeDrawer();
            openCheckout(bagItems, 'products', true);
          });
        }
      }

      function renderSavedDrawer() {
        const saved = PRODUCTS.filter((p) => isWished(p.id));
        drawerTitle.textContent = `Saved (${saved.length})`;
        drawerBody.innerHTML = saved.length ? `
          <div class="bag-list">
            ${saved.map((p) => {
              const idx = PRODUCTS.indexOf(p);
              const out = p.stock === 'out_of_stock';
              return `
                <div class="bag-item tt-saved-item">
                  <div class="tt-saved-thumb" style="background:${p.tint};"><img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.label)}" referrerpolicy="no-referrer" /></div>
                  <div class="bag-item-meta">
                    <span class="bag-item-name">${escapeHtml(p.label)}</span>
                    <span class="bag-item-spec">${escapeHtml(p.meta || p.categoryLabel || '')}</span>
                    <div class="tt-saved-actions">
                      <button type="button" class="btn-secondary" data-saved-view="${idx}" style="height:30px;padding:0 12px;font-size:11px;">View</button>
                      <button type="button" class="btn-primary" data-saved-add="${idx}" style="height:30px;padding:0 12px;font-size:11px;" ${out ? 'disabled' : ''}>${out ? 'Sold out' : 'Add to Bag'}</button>
                      <button type="button" class="bag-item-remove" data-saved-remove="${p.id}">Remove</button>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `
          <p style="font-size:14px;color:rgba(246,242,238,0.62);">Nothing saved yet. Tap the heart on a piece to keep it here.</p>
        `;
        drawerBody.querySelectorAll('[data-saved-view]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = parseInt(btn.dataset.savedView, 10);
            closeDrawer();
            openProductDetail(idx);
          });
        });
        drawerBody.querySelectorAll('[data-saved-add]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = parseInt(btn.dataset.savedAdd, 10);
            const p = PRODUCTS[idx];
            if (!p || p.stock === 'out_of_stock') return;
            const spec = TABS.map((t, i) => (t.options[selectedPerTab[i]] || t.options[0] || {}).name).filter(Boolean).join(' · ');
            bumpBagCount({ id: p.id, label: p.label, spec: spec || 'Standard', price: p.priceNum, image: p.image, tint: p.tint, qty: 1 });
            btn.textContent = 'Added';
            setTimeout(() => { if (document.body.contains(btn)) btn.textContent = 'Add to Bag'; }, 1200);
          });
        });
        drawerBody.querySelectorAll('[data-saved-remove]').forEach((btn) => {
          btn.addEventListener('click', () => {
            toggleWishlist(btn.dataset.savedRemove);
            renderSavedDrawer();
            if (activeView === 'products') renderProducts();
          });
        });
      }

      function closeDrawer() {
        drawerBackdrop.classList.remove('open');
        drawer.classList.remove('open');
        drawer.setAttribute('aria-hidden', 'true');
      }

      logo.addEventListener('click', (e) => {
        e.preventDefault();
        closeDrawer();
        showStage();
        if (isOpen) closeConfigurator();
      });

      navHome.addEventListener('click', (e) => {
        e.preventDefault();
        closeDrawer();
        showStage();
        if (isOpen) closeConfigurator();
      });

      navProducts.addEventListener('click', (e) => {
        e.preventDefault();
        openProductsPage();
      });

      stageBuyNow.addEventListener('click', () => {
        const p = PRODUCTS[cur];
        if (!p) return;
        if (p.stock === 'out_of_stock') {
          showToast(`${p.name} is out of stock`);
          return;
        }
        const spec = TABS.map((t, i) => (t.options[selectedPerTab[i]] || t.options[0] || {}).name).filter(Boolean).join(' · ');
        openCheckout([{ id: p.id, label: p.label, spec: spec || 'Standard', price: p.priceNum, image: p.image, tint: p.tint, qty: 1 }], 'stage', false);
      });

      navCustomize.addEventListener('click', (e) => {
        e.preventDefault();
        closeDrawer();
        showStage();
        if (!isOpen && introDone) openConfigurator();
      });

      navJournal.addEventListener('click', (e) => {
        e.preventDefault();
        openDrawer('journal');
      });

      navBag.addEventListener('click', (e) => {
        e.preventDefault();
        openDrawer('bag');
      });

      drawerClose.addEventListener('click', closeDrawer);
      drawerBackdrop.addEventListener('click', closeDrawer);

      updateNavActive();

      // Resize listener
      window.addEventListener('resize', layout);
      window.addEventListener('hashchange', applyHashRoute);
      applyHashRoute();

      // Start with the featured garment and fonts; other products load when selected.
      function startIntro() {
        layout();
        if (stillMode || reducedMotion) {
          introP = 1;
          introDone = true;
          nav.classList.add('shown');
          controls.classList.add('shown', 'intro-done');
          layout();
          return;
        }

        const navTimer = setTimeout(() => {
          nav.classList.add('shown');
          controls.classList.add('shown');
        }, 300);

        const failsafe = setTimeout(() => {
          if (!introDone) {
            clearTimeout(navTimer);
            introP = 1;
            introDone = true;
            nav.classList.add('shown');
            controls.classList.add('shown', 'intro-done');
            layout();
          }
        }, 2500);

        tween(900, (p) => {
          introP = p;
          layout();
        }, () => {
          clearTimeout(failsafe);
          introP = 1;
          introDone = true;
          nav.classList.add('shown');
          controls.classList.add('shown', 'intro-done');
          layout();
        });
      }

      const featuredImage = garmentEls[cur].querySelector('.garment-photo');
      const featuredImageReady = featuredImage.complete
        ? Promise.resolve()
        : new Promise((resolve) => {
          featuredImage.addEventListener('load', resolve, { once: true });
          featuredImage.addEventListener('error', resolve, { once: true });
        });

      const fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
      const bootFallback = new Promise((resolve) => setTimeout(resolve, 1800));

      Promise.race([
        Promise.all([featuredImageReady, fontsReady]),
        bootFallback
      ]).then(startIntro);
      }

      bootStore();
    })();
