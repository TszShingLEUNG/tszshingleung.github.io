/* 日宅 Personal Hub Application Logic
 * - Bilingual zh-Hant / EN toggle
 * - Light / Dark theme toggle
 * - Dynamic Bento cards loaded from /shared/apps.json
 * - Optional read-only Supabase Today-at-a-Glance workspace strip (4-hour tab session)
 */
(function () {
  const LANG_KEY = 'nichitaku-lang';
  const THEME_KEY = 'nichitaku-theme';
  const LAST_EMAIL_KEY = 'nichitaku-last-email';
  // Share exact same sessionStorage keys as eTravel (Travel-Planner/account.js) for seamless SSO
  const AUTH_STORAGE_KEY = window.HUB_CONFIG?.supabaseUrl
    ? `sb-${new URL(window.HUB_CONFIG.supabaseUrl).hostname.split('.')[0]}-auth-token`
    : 'nichitaku-hub-auth';
  const AUTH_EXPIRY_KEY = `${AUTH_STORAGE_KEY}-etravel-expiry`;
  const SESSION_MS = 4 * 60 * 60 * 1000;

  const $ = (id) => document.getElementById(id);
  let lang = detectInitialLang();
  let manifest = null;
  let sbClient = null;
  let currentSession = null;
  let summaryData = null;

  function detectInitialLang() {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === 'zh-Hant' || saved === 'en') return saved;
    } catch (_) {}
    const nav = (navigator.language || 'zh-Hant').toLowerCase();
    return nav.startsWith('zh') ? 'zh-Hant' : 'en';
  }

  function t(key, vars = {}) {
    const dict = (window.HUB_I18N && window.HUB_I18N[lang]) || window.HUB_I18N['zh-Hant'];
    let text = dict[key] || key;
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(`{${k}}`, String(v));
    }
    return text;
  }

  function pick(field) {
    if (typeof field === 'string') return field;
    if (!field) return '';
    return field[lang] || field['zh-Hant'] || field.en || '';
  }

  function applyTheme(next) {
    if (next === 'dark' || next === 'light') {
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem(THEME_KEY, next); } catch (_) {}
    } else {
      delete document.documentElement.dataset.theme;
    }
    const isDark = getEffectiveTheme() === 'dark';
    $('themeToggleBtn').textContent = isDark ? '☀' : '☾';
  }

  function getEffectiveTheme() {
    const explicit = document.documentElement.dataset.theme;
    if (explicit === 'dark' || explicit === 'light') return explicit;
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (_) {}
    applyTheme(saved === 'dark' || saved === 'light' ? saved : null);
  }

  function applyLanguage() {
    document.documentElement.lang = lang;
    document.title = t('pageTitle');
    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const key = node.getAttribute('data-i18n');
      if (key) node.textContent = t(key);
    });
    const langBtn = $('langToggleBtn');
    langBtn.textContent = t('langSwitchLabel');
    langBtn.setAttribute('aria-label', t('langSwitchAria'));
    $('themeToggleBtn').setAttribute('aria-label', t('themeToggleAria'));
    $('closeLoginBtn').setAttribute('aria-label', t('closeAria'));
    updateAuthButton();
    if (window.SuiteSwitcher) window.SuiteSwitcher.setLang(lang);
    if (manifest) renderApps(manifest);
    if (currentSession) renderGlance();
  }

  function updateAuthButton() {
    const btn = $('workspaceAuthBtn');
    btn.replaceChildren();
    if (currentSession) {
      const dot = document.createElement('span');
      dot.className = 'dot-online';
      dot.setAttribute('aria-hidden', 'true');
      btn.append(dot, document.createTextNode(t('navSignedIn')));
    } else {
      btn.textContent = t('navSignIn');
    }
  }

  /* Stylized Live Mini-UI Previews */
  function createPreview(type) {
    const wrap = document.createElement('div');
    wrap.className = `app-preview preview-${type || 'etravel'}`;

    const bar = document.createElement('div');
    bar.className = 'mini-browser-bar';
    const dots = document.createElement('span');
    dots.className = 'mini-dots';
    dots.innerHTML = '<span></span><span></span><span></span>';
    const urlLabel = document.createElement('span');

    if (type === 'etravel') {
      urlLabel.textContent = '/travel-planner/';
      bar.append(dots, urlLabel);
      const stage = document.createElement('div');
      stage.className = 'preview-etravel-stage';

      const card = document.createElement('div');
      card.className = 'mini-paper-card';
      const title = document.createElement('div');
      title.className = 'mini-serif-title';
      title.textContent = lang === 'zh-Hant' ? '東京五日手帳' : 'Tokyo 5-Day Journal';
      const stop1 = document.createElement('div');
      stop1.className = 'mini-stop';
      stop1.innerHTML = `<span class="mini-pin">1</span><span>${lang === 'zh-Hant' ? '09:30 淺草寺' : '09:30 Senso-ji'}</span>`;
      const stop2 = document.createElement('div');
      stop2.className = 'mini-stop';
      stop2.innerHTML = `<span class="mini-pin">2</span><span>${lang === 'zh-Hant' ? '14:00 澀谷展望台' : '14:00 Shibuya Sky'}</span>`;
      card.append(title, stop1, stop2);

      const map = document.createElement('div');
      map.className = 'mini-map-card';
      map.innerHTML = `<div class="mini-map-route"></div><span class="mini-map-pill">${lang === 'zh-Hant' ? '路線地圖' : 'Route Map'}</span>`;
      stage.append(card, map);
      wrap.append(bar, stage);
    } else if (type === 'study-flow') {
      urlLabel.textContent = '/study-flow/';
      bar.append(dots, urlLabel);
      const stage = document.createElement('div');
      stage.className = 'preview-study-stage';

      const card = document.createElement('div');
      card.className = 'mini-study-card';
      const row = document.createElement('div');
      row.className = 'mini-study-row';
      row.innerHTML = `<span>${lang === 'zh-Hant' ? '今日溫習進度' : "Today's Revision"}</span><span>72%</span>`;
      const track = document.createElement('div');
      track.className = 'mini-bar-track';
      track.innerHTML = '<div class="mini-bar-fill"></div>';
      const tags = document.createElement('div');
      tags.className = 'mini-badges-row';
      tags.innerHTML =
        `<span class="mini-tag mini-tag-green">${lang === 'zh-Hant' ? '已完成 18 頁' : '18 Reviewed'}</span>` +
        `<span class="mini-tag mini-tag-indigo">${lang === 'zh-Hant' ? 'AI 出題' : 'AI Practice'}</span>` +
        `<span class="mini-tag mini-tag-amber">${lang === 'zh-Hant' ? '抽認卡' : 'Flashcards'}</span>`;
      card.append(row, track, tags);
      stage.append(card);
      wrap.append(bar, stage);
    } else {
      urlLabel.textContent = '/anime-radar/';
      bar.append(dots, urlLabel);
      const grid = document.createElement('div');
      grid.className = 'preview-anime-grid';
      const tile1 = document.createElement('div');
      tile1.className = 'mini-merch-tile';
      tile1.innerHTML =
        `<span class="mini-merch-badge">NEW</span>` +
        `<div class="mini-merch-title">${lang === 'zh-Hant' ? '限定立牌・景品情報' : 'New Merch Drops'}</div>` +
        `<div class="mini-merch-sub">${lang === 'zh-Hant' ? '自動排程抓取' : 'Scheduled feed'}</div>`;
      const tile2 = document.createElement('div');
      tile2.className = 'mini-merch-tile';
      tile2.innerHTML =
        `<span class="mini-merch-badge">${lang === 'zh-Hant' ? '預購倒數' : 'PRE-ORDER'}</span>` +
        `<div class="mini-merch-title">${lang === 'zh-Hant' ? '收藏與截單提醒' : 'Watchlist & Deadlines'}</div>` +
        `<div class="mini-merch-sub">GitHub Actions + DB</div>`;
      grid.append(tile1, tile2);
      wrap.append(bar, grid);
    }

    return wrap;
  }

  function renderApps(data) {
    const grid = $('appsGrid');
    grid.replaceChildren();
    for (const app of data.apps || []) {
      const isLive = app.status === 'live';
      const card = document.createElement('article');
      card.className = `app-card${isLive ? '' : ' is-coming-soon'}`;
      if (app.accent) card.style.setProperty('--card-accent', app.accent);

      card.appendChild(createPreview(app.preview || app.id));

      const body = document.createElement('div');
      body.className = 'app-body';

      const header = document.createElement('div');
      header.className = 'app-card-header';

      const titleWrap = document.createElement('div');
      const cat = document.createElement('div');
      cat.className = 'app-cat';
      const dot = document.createElement('span');
      dot.className = 'app-cat-dot';
      dot.style.background = app.accent || 'var(--primary)';
      cat.append(dot, document.createTextNode(pick(app.category)));

      const h3 = document.createElement('h3');
      h3.textContent = pick(app.name);
      titleWrap.append(cat, h3);

      const statusPill = document.createElement('span');
      statusPill.className = `status-pill ${isLive ? 'status-live' : 'status-soon'}`;
      statusPill.textContent = isLive ? t('statusLive') : t('statusSoon');

      header.append(titleWrap, statusPill);
      body.appendChild(header);

      const summary = document.createElement('p');
      summary.className = 'app-summary';
      summary.textContent = pick(app.summary);
      body.appendChild(summary);

      const highlights = pick(app.highlights);
      if (Array.isArray(highlights) && highlights.length) {
        const ul = document.createElement('ul');
        ul.className = 'app-highlights';
        for (const line of highlights) {
          const li = document.createElement('li');
          li.textContent = line;
          ul.appendChild(li);
        }
        body.appendChild(ul);
      }

      if (Array.isArray(app.stack) && app.stack.length) {
        const stackWrap = document.createElement('div');
        stackWrap.className = 'app-stack';
        for (const tech of app.stack) {
          const pill = document.createElement('span');
          pill.className = 'stack-pill';
          pill.textContent = tech;
          stackWrap.appendChild(pill);
        }
        body.appendChild(stackWrap);
      }

      const actions = document.createElement('div');
      actions.className = 'app-actions';
      if (isLive) {
        const openBtn = document.createElement('a');
        openBtn.className = 'btn btn-app-accent';
        openBtn.href = app.url;
        openBtn.textContent = `${t('openApp')} →`;
        actions.appendChild(openBtn);

        if (app.repoUrl) {
          const codeBtn = document.createElement('a');
          codeBtn.className = 'btn btn-secondary';
          codeBtn.href = app.repoUrl;
          codeBtn.target = '_blank';
          codeBtn.rel = 'noopener noreferrer';
          codeBtn.textContent = t('viewCode');
          actions.appendChild(codeBtn);
        }
      } else {
        const soonBtn = document.createElement('span');
        soonBtn.className = 'btn btn-disabled';
        soonBtn.textContent = t('comingSoonAction');
        actions.appendChild(soonBtn);
      }
      body.appendChild(actions);

      card.appendChild(body);
      grid.appendChild(card);
    }
  }

  /* Supabase 4-hour Tab Session Helper (synced with eTravel account.js) */
  function createTabStorage() {
    try {
      sessionStorage.setItem('hub-storage-check', '1');
      sessionStorage.removeItem('hub-storage-check');
      sessionStorage.removeItem('nichitaku-hub-auth');
      sessionStorage.removeItem('nichitaku-hub-auth-expiry');
    } catch (_) {
      return null;
    }
    return {
      getItem(key) {
        if (key === AUTH_STORAGE_KEY) {
          const exp = Number(sessionStorage.getItem(AUTH_EXPIRY_KEY));
          if (!exp || exp <= Date.now()) {
            sessionStorage.removeItem(AUTH_STORAGE_KEY);
            sessionStorage.removeItem(AUTH_EXPIRY_KEY);
            return null;
          }
        }
        return sessionStorage.getItem(key);
      },
      setItem(key, value) {
        if (key === AUTH_STORAGE_KEY) {
          const exp = Number(sessionStorage.getItem(AUTH_EXPIRY_KEY));
          if (!exp || exp <= Date.now()) {
            sessionStorage.setItem(AUTH_EXPIRY_KEY, String(Date.now() + SESSION_MS));
          }
        }
        sessionStorage.setItem(key, value);
      },
      removeItem(key) {
        sessionStorage.removeItem(key);
        if (key === AUTH_STORAGE_KEY) sessionStorage.removeItem(AUTH_EXPIRY_KEY);
      }
    };
  }

  function syncSessionFromStorage() {
    if (!sbClient) return;
    sbClient.auth.getSession().then(({ data }) => {
      const next = data?.session || null;
      const changed = (next?.user?.id || null) !== (currentSession?.user?.id || null);
      currentSession = next;
      updateAuthButton();
      if (currentSession && (changed || !summaryData)) loadSummary();
      else if (!currentSession) {
        summaryData = null;
        renderGlance();
      }
    }).catch(() => {});
  }

  function initSupabase() {
    if (!window.supabase?.createClient || !window.HUB_CONFIG?.supabaseUrl) return;
    const storage = createTabStorage();
    sbClient = window.supabase.createClient(
      window.HUB_CONFIG.supabaseUrl,
      window.HUB_CONFIG.supabasePublishableKey,
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          storageKey: AUTH_STORAGE_KEY,
          storage: storage || undefined,
          detectSessionInUrl: false
        }
      }
    );

    syncSessionFromStorage();
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) syncSessionFromStorage();
    });
  }

  function hkTodayIso() {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Hong_Kong',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    return `${map.year}-${map.month}-${map.day}`;
  }

  function daysBetweenIso(fromIso, toIso) {
    const a = Date.parse(`${fromIso}T00:00:00Z`);
    const b = Date.parse(`${toIso}T00:00:00Z`);
    return Math.round((b - a) / 86400000);
  }

  async function loadSummary() {
    if (!sbClient || !currentSession) return;
    $('glancePanel').hidden = false;
    $('glanceMeta').textContent = t('glanceSessionNote', { email: currentSession.user.email || '' });
    $('glanceGrid').innerHTML = `<div class="glance-card"><p class="glance-sub">${t('glanceLoading')}</p></div>`;
    $('glanceNotice').hidden = true;

    const result = {
      tripsCount: 0,
      featuredTrip: null,
      studyAuthorized: false,
      coursesCount: 0,
      reviewedPages: 0,
      totalActivePages: 0,
      nextExamDate: null,
      nextExamCourse: null
    };

    try {
      const { data: trips, error: tripsErr } = await sbClient
        .from('travel_trips')
        .select('id,title,created_at')
        .order('created_at', { ascending: false });

      if (!tripsErr && Array.isArray(trips)) {
        result.tripsCount = trips.length;
        if (trips.length) {
          const latest = trips[0];
          result.featuredTrip = { title: latest.title, start: '', end: '' };
          const { data: stateRow } = await sbClient
            .from('travel_trip_state')
            .select('data')
            .eq('trip_id', latest.id)
            .maybeSingle();
          if (stateRow?.data) {
            result.featuredTrip.start = stateRow.data.tripStartDate || '';
            result.featuredTrip.end = stateRow.data.tripEndDate || '';
          }
        }
      }

      const { data: isAuth, error: authErr } = await sbClient.rpc('revision_is_authorized');
      if (!authErr && isAuth === true) {
        result.studyAuthorized = true;
        const [coursesRes, pagesRes] = await Promise.all([
          sbClient.from('revision_courses').select('id,name,exam_date').order('created_at', { ascending: false }),
          sbClient.from('revision_pages').select('id,active,completed')
        ]);
        const courses = coursesRes.data || [];
        const pages = pagesRes.data || [];
        result.coursesCount = courses.length;
        const activePages = pages.filter((p) => p.active !== false);
        result.totalActivePages = activePages.length;
        result.reviewedPages = activePages.filter((p) => p.completed).length;

        const today = hkTodayIso();
        const upcoming = courses
          .filter((c) => c.exam_date && c.exam_date >= today)
          .sort((a, b) => a.exam_date.localeCompare(b.exam_date));
        if (upcoming.length) {
          result.nextExamDate = upcoming[0].exam_date;
          result.nextExamCourse = upcoming[0].name;
        }
      }
    } catch (_) {}

    summaryData = result;
    renderGlance();
  }

  function renderGlance() {
    if (!currentSession) {
      $('glancePanel').hidden = true;
      return;
    }
    $('glancePanel').hidden = false;
    $('glanceMeta').textContent = t('glanceSessionNote', { email: currentSession.user.email || '' });

    const grid = $('glanceGrid');
    grid.replaceChildren();
    if (!summaryData) return;

    // 1. eTravel Summary Card
    const travelCard = document.createElement('div');
    travelCard.className = 'glance-card';
    const travelTop = document.createElement('div');
    travelTop.className = 'glance-card-top';
    travelTop.innerHTML = `<span class="glance-card-label"><span class="glance-dot" style="background:var(--accent-travel)"></span>${t('glanceTripTitle')}</span>`;

    const travelMain = document.createElement('div');
    if (summaryData.featuredTrip) {
      const val = document.createElement('div');
      val.className = 'glance-value';
      val.textContent = summaryData.featuredTrip.title;
      const sub = document.createElement('p');
      sub.className = 'glance-sub';
      const dateStr = summaryData.featuredTrip.start
        ? `${summaryData.featuredTrip.start}${summaryData.featuredTrip.end ? ' → ' + summaryData.featuredTrip.end : ''}`
        : t('glanceTripNoDate');
      sub.textContent = `${t('glanceTripCount', { count: summaryData.tripsCount })} · ${dateStr}`;
      travelMain.append(val, sub);
    } else {
      const sub = document.createElement('p');
      sub.className = 'glance-sub';
      sub.textContent = t('glanceTripEmpty');
      travelMain.append(sub);
    }
    const travelLink = document.createElement('a');
    travelLink.className = 'glance-link';
    travelLink.href = '/travel-planner/';
    travelLink.textContent = t('glanceTripOpen');
    travelCard.append(travelTop, travelMain, travelLink);
    grid.appendChild(travelCard);

    // 2. Study Flow Summary Card (Only if authorised via RLS RPC)
    if (summaryData.studyAuthorized) {
      const studyCard = document.createElement('div');
      studyCard.className = 'glance-card';
      const studyTop = document.createElement('div');
      studyTop.className = 'glance-card-top';
      studyTop.innerHTML = `<span class="glance-card-label"><span class="glance-dot" style="background:var(--accent-study)"></span>${t('glanceStudyTitle')}</span>`;

      const studyMain = document.createElement('div');
      if (summaryData.coursesCount > 0) {
        const val = document.createElement('div');
        val.className = 'glance-value';
        if (summaryData.nextExamDate) {
          const diff = daysBetweenIso(hkTodayIso(), summaryData.nextExamDate);
          const daysText = diff <= 0 ? t('glanceDaysToday') : t('glanceDaysLeft', { n: diff });
          val.textContent = t('glanceStudyNextExam', { date: summaryData.nextExamDate, days: daysText });
        } else {
          val.textContent = t('glanceStudyNoExam');
        }
        const sub = document.createElement('p');
        sub.className = 'glance-sub';
        sub.textContent = t('glanceStudyStats', {
          courses: summaryData.coursesCount,
          reviewed: summaryData.reviewedPages,
          total: summaryData.totalActivePages
        });
        studyMain.append(val, sub);
      } else {
        const sub = document.createElement('p');
        sub.className = 'glance-sub';
        sub.textContent = t('glanceStudyEmpty');
        studyMain.append(sub);
      }

      const studyLink = document.createElement('a');
      studyLink.className = 'glance-link';
      studyLink.href = '/study-flow/';
      studyLink.textContent = t('glanceStudyOpen');
      studyCard.append(studyTop, studyMain, studyLink);
      grid.appendChild(studyCard);
      $('glanceNotice').hidden = true;
    } else {
      $('glanceNotice').textContent = t('glanceRestrictedHint');
      $('glanceNotice').hidden = false;
    }

    // 3. Upcoming Anime Radar Slot
    const animeCard = document.createElement('div');
    animeCard.className = 'glance-card';
    animeCard.style.borderStyle = 'dashed';
    animeCard.innerHTML =
      `<div class="glance-card-top"><span class="glance-card-label"><span class="glance-dot" style="background:var(--accent-anime)"></span>${t('glanceAnimeTitle')}</span><span class="status-pill status-soon">${t('statusSoon')}</span></div>` +
      `<p class="glance-sub">${t('glanceAnimeNote')}</p>`;
    grid.appendChild(animeCard);
  }

  function setupEvents() {
    $('langToggleBtn').addEventListener('click', () => {
      lang = lang === 'zh-Hant' ? 'en' : 'zh-Hant';
      try { localStorage.setItem(LANG_KEY, lang); } catch (_) {}
      applyLanguage();
    });

    $('themeToggleBtn').addEventListener('click', () => {
      applyTheme(getEffectiveTheme() === 'dark' ? 'light' : 'dark');
    });

    const dialog = $('loginDialog');
    $('workspaceAuthBtn').addEventListener('click', () => {
      if (currentSession) {
        $('glancePanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      $('loginError').hidden = true;
      try {
        const lastEmail = localStorage.getItem(LAST_EMAIL_KEY);
        if (lastEmail && !$('hubEmail').value) $('hubEmail').value = lastEmail;
      } catch (_) {}
      dialog.showModal();
    });

    $('closeLoginBtn').addEventListener('click', () => dialog.close());
    $('cancelLoginBtn').addEventListener('click', () => dialog.close());

    $('loginForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!sbClient) return;
      const btn = $('submitLoginBtn');
      const errBox = $('loginError');
      errBox.hidden = true;
      btn.disabled = true;
      btn.textContent = t('loginWorking');
      try {
        const email = $('hubEmail').value.trim();
        const password = $('hubPassword').value;
        try {
          localStorage.setItem(LAST_EMAIL_KEY, email);
          sessionStorage.removeItem(AUTH_EXPIRY_KEY);
        } catch (_) {}
        const { data, error } = await sbClient.auth.signInWithPassword({ email, password });
        if (error) throw error;
        currentSession = data.session;
        $('hubPassword').value = '';
        dialog.close();
        updateAuthButton();
        await loadSummary();
      } catch (error) {
        errBox.textContent = error?.message || t('loginFailed');
        errBox.hidden = false;
      } finally {
        btn.disabled = false;
        btn.textContent = t('loginSubmit');
      }
    });

    $('glanceRefreshBtn').addEventListener('click', () => loadSummary());

    $('glanceSignOutBtn').addEventListener('click', async () => {
      if (sbClient) {
        try { await sbClient.auth.signOut({ scope: 'local' }); } catch (_) {}
      }
      try {
        sessionStorage.removeItem(AUTH_STORAGE_KEY);
        sessionStorage.removeItem(AUTH_EXPIRY_KEY);
      } catch (_) {}
      currentSession = null;
      summaryData = null;
      updateAuthButton();
      renderGlance();
    });
  }

  async function init() {
    initTheme();
    setupEvents();
    initSupabase();
    if (window.SuiteSwitcher?.loadManifest) {
      manifest = await window.SuiteSwitcher.loadManifest();
    }
    applyLanguage();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
