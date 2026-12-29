/* 日宅 Shared App Switcher
 * Dynamically loads /shared/apps.json on the same origin with built-in offline fallback.
 */
(function () {
  const PRODUCTION_ORIGIN = 'https://tszshingleung.github.io';
  const FALLBACK_MANIFEST = {
    brand: {
      name: '日宅',
      subtitle: { 'zh-Hant': '個人網頁空間', en: 'Personal Web Suite' },
      hubUrl: '/'
    },
    apps: [
      {
        id: 'etravel',
        name: { 'zh-Hant': 'eTravel', en: 'eTravel' },
        category: { 'zh-Hant': '旅遊規劃', en: 'Travel Planner' },
        status: 'live',
        url: '/travel-planner/',
        accent: '#a56d4d'
      },
      {
        id: 'study-flow',
        name: { 'zh-Hant': 'Study Flow', en: 'Study Flow' },
        category: { 'zh-Hant': '個人溫習', en: 'Revision Space' },
        status: 'live',
        url: '/study-flow/',
        accent: '#5e6ad2'
      },
      {
        id: 'anime-radar',
        name: { 'zh-Hant': '動漫周邊情報站', en: 'Anime Merch Radar' },
        category: { 'zh-Hant': '興趣情報', en: 'Anime Intel' },
        status: 'coming_soon',
        url: '/anime-radar/',
        accent: '#e11d48'
      }
    ]
  };

  const UI_COPY = {
    'zh-Hant': {
      trigger: '日宅',
      aria: '切換日宅網站',
      home: '返回主頁',
      current: '目前',
      soon: '即將推出'
    },
    en: {
      trigger: '日宅',
      aria: 'Switch 日宅 web apps',
      home: 'Home',
      current: 'Current',
      soon: 'Soon'
    }
  };

  let manifestPromise = null;
  let useProductionOrigin = false;
  const instances = [];

  function normalizeLang(lang) {
    if (!lang) return 'zh-Hant';
    const lower = String(lang).toLowerCase();
    return lower.startsWith('zh') ? 'zh-Hant' : 'en';
  }

  function pickText(field, lang) {
    if (typeof field === 'string') return field;
    if (!field || typeof field !== 'object') return '';
    return field[lang] || field['zh-Hant'] || field.en || '';
  }

  function resolveUrl(path) {
    if (!path) return '#';
    if (/^https?:\/\//i.test(path)) return path;
    return useProductionOrigin ? `${PRODUCTION_ORIGIN}${path}` : path;
  }

  async function loadManifest() {
    if (manifestPromise) return manifestPromise;
    manifestPromise = (async () => {
      try {
        const response = await fetch('/shared/apps.json', { cache: 'no-cache' });
        if (!response.ok) throw new Error('Manifest unavailable');
        const data = await response.json();
        if (data && Array.isArray(data.apps)) return data;
      } catch (_) {
        const isLocalStandalone = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
        if (isLocalStandalone) useProductionOrigin = true;
      }
      return FALLBACK_MANIFEST;
    })();
    return manifestPromise;
  }

  function gridIconSvg() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('fill', 'currentColor');
    svg.setAttribute('aria-hidden', 'true');
    const coords = [3, 9, 15];
    for (const y of coords) {
      for (const x of coords) {
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('x', String(x));
        rect.setAttribute('y', String(y));
        rect.setAttribute('width', '2.4');
        rect.setAttribute('height', '2.4');
        rect.setAttribute('rx', '0.7');
        svg.appendChild(rect);
      }
    }
    return svg;
  }

  function renderInstance(instance, manifest) {
    const { root, currentApp, lang } = instance;
    const copy = UI_COPY[normalizeLang(lang)];
    const effectiveLang = normalizeLang(lang);
    const wasOpen = root.querySelector('.suite-switcher-menu')?.hidden === false;

    root.replaceChildren();
    root.classList.add('suite-switcher');

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'suite-switcher-btn';
    btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-expanded', String(wasOpen));
    btn.setAttribute('aria-label', copy.aria);
    btn.title = copy.aria;
    btn.appendChild(gridIconSvg());

    const label = document.createElement('span');
    label.className = 'suite-switcher-label';
    label.textContent = copy.trigger;
    btn.appendChild(label);

    const menu = document.createElement('div');
    menu.className = 'suite-switcher-menu';
    menu.setAttribute('role', 'menu');
    menu.hidden = !wasOpen;

    const head = document.createElement('div');
    head.className = 'suite-switcher-head';

    const brandLink = document.createElement('a');
    brandLink.className = 'suite-switcher-brand';
    brandLink.href = resolveUrl(manifest.brand?.hubUrl || '/');
    brandLink.textContent = manifest.brand?.name || '日宅';

    const homeLink = document.createElement('a');
    homeLink.className = 'suite-switcher-home';
    homeLink.href = resolveUrl(manifest.brand?.hubUrl || '/');
    homeLink.textContent = currentApp === 'hub' ? copy.current : copy.home;

    head.append(brandLink, homeLink);
    menu.appendChild(head);

    const list = document.createElement('div');
    list.className = 'suite-switcher-list';

    for (const app of manifest.apps || []) {
      const isActive = app.id === currentApp;
      const isSoon = app.status !== 'live';
      const item = document.createElement(isSoon ? 'div' : 'a');
      item.className = `suite-switcher-item${isActive ? ' is-active' : ''}${isSoon ? ' is-disabled' : ''}`;
      item.setAttribute('role', 'menuitem');
      if (!isSoon) item.href = resolveUrl(app.url);
      if (isActive) item.setAttribute('aria-current', 'page');

      const dot = document.createElement('span');
      dot.className = 'suite-switcher-dot';
      dot.style.background = app.accent || '#5e6ad2';

      const textWrap = document.createElement('span');
      textWrap.className = 'suite-switcher-text';

      const title = document.createElement('span');
      title.className = 'suite-switcher-title';
      title.textContent = pickText(app.name, effectiveLang);

      const cat = document.createElement('span');
      cat.className = 'suite-switcher-cat';
      cat.textContent = pickText(app.category, effectiveLang);

      textWrap.append(title, cat);
      item.append(dot, textWrap);

      if (isActive || isSoon) {
        const pill = document.createElement('span');
        pill.className = 'suite-switcher-pill';
        pill.textContent = isActive ? copy.current : copy.soon;
        item.appendChild(pill);
      }

      list.appendChild(item);
    }

    menu.appendChild(list);
    root.append(btn, menu);

    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      const nextOpen = menu.hidden;
      closeAllMenus();
      menu.hidden = !nextOpen;
      btn.setAttribute('aria-expanded', String(nextOpen));
    });
  }

  function closeAllMenus() {
    for (const inst of instances) {
      const menu = inst.root.querySelector('.suite-switcher-menu');
      const btn = inst.root.querySelector('.suite-switcher-btn');
      if (menu) menu.hidden = true;
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }
  }

  document.addEventListener('click', (event) => {
    for (const inst of instances) {
      if (inst.root.contains(event.target)) return;
    }
    closeAllMenus();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeAllMenus();
  });

  function mount(root, options = {}) {
    if (!root) return;
    const existing = instances.find((item) => item.root === root);
    const instance = existing || {
      root,
      currentApp: options.currentApp || root.dataset.currentApp || 'hub',
      lang: normalizeLang(options.lang || root.dataset.lang || document.documentElement.lang)
    };
    if (!existing) instances.push(instance);
    else {
      if (options.currentApp) instance.currentApp = options.currentApp;
      if (options.lang) instance.lang = normalizeLang(options.lang);
    }
    loadManifest().then((manifest) => renderInstance(instance, manifest));
  }

  function setLang(lang) {
    const normalized = normalizeLang(lang);
    loadManifest().then((manifest) => {
      for (const instance of instances) {
        instance.lang = normalized;
        renderInstance(instance, manifest);
      }
    });
  }

  function autoMount() {
    document.querySelectorAll('[data-suite-switcher]').forEach((node) => mount(node));
  }

  window.SuiteSwitcher = { mount, setLang, loadManifest };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoMount);
  else autoMount();
})();
