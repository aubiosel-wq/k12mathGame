(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const realms = [
    {
      name: 'Numberwood', topic: 'Counting & number sense', icon: 'leaf', x: 15, y: 71, scene: 'Windmill meadows and woodland villages', about: 'Follow the meadow trails through counting, place value, and the operations that bring numbers to life.'
    },
    {
      name: 'Measure Mesa', topic: 'Measurement & data', icon: 'sun', x: 50, y: 32, scene: 'Sunlit red-rock mesas and sandstone ruins', about: 'Survey canyon paths, measure treasure, and turn observations into useful data.'
    },
    {
      name: 'Fraction Isles', topic: 'Fractions, ratios & proportions', icon: 'wave', x: 49, y: 76, scene: 'Turquoise islands and coastal settlements', about: 'Navigate shares, rates, and proportions across a chain of island quests.'
    },
    {
      name: 'Algebra Highlands', topic: 'Patterns, algebra & functions', icon: 'mountain', x: 17, y: 30, scene: 'Towering blue mountains and alpine citadels', about: 'Read the patterns of the highlands and uncover the rules behind equations and functions.'
    },
    {
      name: 'Geometria', topic: 'Shapes, space & geometry', icon: 'tower', x: 85, y: 75, scene: 'Ancient geometric temples in a green valley', about: 'Study shapes, build solids, and explore the geometry behind ancient architecture.'
    },
    {
      name: 'Infinity Reach', topic: 'Probability & advanced mathematics', icon: 'stars', x: 84, y: 31, scene: 'An observatory beneath a star-filled sky', about: 'Explore uncertainty, model change, and investigate the mathematics of distant horizons.'
    }
  ];
  const explorations = {
    1: {element:'numberwood', mount:window.mountNumberwood, back:'Return to the village', key:'numberwood', completion:'Village quest complete.'},
    2: {element:'measure-mesa', mount:window.mountMeasureMesa, back:'Return to the canyon', key:'mesa', completion:'Canyon milestone complete.'},
    3: {element:'fraction-isles', mount:window.mountFractionIsles, back:'Return to the islands', key:'isles', completion:'Voyage entry recorded.', note:'In your voyage ledger'},
    4: {element:'algebra-highlands', mount:window.mountAlgebraHighlands, back:'Return to the highlands', key:'highlands', completion:'Lift milestone complete.', note:'In your lift notebook'},
    5: {element:'geometria', mount:window.mountGeometria, back:'Return to the temple valley', key:'geometria', completion:'Restoration recorded.', note:'In your restoration journal'},
    6: {element:'infinity-reach', mount:window.mountInfinityReach, back:'Return to the observatory', key:'infinity', completion:'Observation recorded.', note:'In your observatory log'}
  };
  const lessons = [...(window.PRIMARY_LESSONS || []), ...(window.SECONDARY_LESSONS || [])];
  const byId = new Map(lessons.map(l => [l.id, l]));
  const fractionRail = window.FractionRail;
  const fractionEvidence = window.createFractionEvidence();
  const fractionSequence = window.FRACTION_SKILL_IDS;
  const calculusLessons = new Map([window.PrecisionWorkshop, window.MarketLedger, window.TradingPostDiscounts, window.DoublingVault, window.BeaconSequences, window.RepeatingSpan, window.MissingPoint, window.SummitSpeed, window.ReservoirAccumulator].filter(Boolean).map(activity => [
    activity.lessonId, {
      ...activity,
      session: activity.createSession({
        onStorageError: () => notify('This browser can keep your lesson progress for this session only.')
      })
    }
  ]));
  const relayReviewSkills = ['3-fractions', '3-equivalence', '4-equivalent'];
  const grades = ['K', ...Array.from({ length: 12 }, (_, i) => String(i + 1))];
  const gradeName = g => String(g) === 'K' ? 'Kindergarten' : 'Grade ' + g;
  const getRealm = l => realms[l.realm - 1];
  const rankNames = ['Apprentice', 'Pathfinder', 'Trailblazer', 'Cartographer', 'Wayfinder', 'Atlas Keeper'];
  const pages = {
    map: ['World Map', 'map'], relay: ['The Starlight Relay', 'stars'], journal: ['Quest Journal', 'book'], tree: ['Skill Tree', 'branch'], games: ['Trail Games', 'flag'], achievements: ['Achievements', 'trophy'], guide: ['Field Guide', 'guide']
  };
  const key = 'mathlands-player-v1';
  const defaults = {
    name: 'Explorer', grade: 'all', complete: {}, trailWins: {}, sessions: {}, fractionSessions: {}, last: '', sound: false, motion: false, days: []
  };
  function readPlayer() {
    try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; }
    catch { return null; }
  }
  function playerState(raw) {
    const progress = { ...defaults, ...raw };
    if (!grades.includes(progress.grade)) progress.grade = 'all';
    for (const field of ['complete', 'trailWins', 'sessions', 'fractionSessions']) {
      const value = progress[field];
      progress[field] = value && typeof value === 'object' && !Array.isArray(value) ? { ...value } : {};
    }
    progress.days = Array.isArray(progress.days) ? [...progress.days] : [];
    return progress;
  }
  const player = playerState(readPlayer());
  const earned = () => Object.keys(player.complete).filter(id => byId.has(id)).length;
  const xp = () => earned() * 50 + Object.keys(player.trailWins).length * 25;
  const localDay = (date = new Date()) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  function streak() {
    const days = new Set(player.days);
    const d = new Date();
    if (!days.has(localDay(d)))
      d.setDate(d.getDate() - 1);
    let n = 0;
    while (days.has(localDay(d))) {
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }
  let noticeTimer;
  function notify(text) {
    $('#notice').textContent = text;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => $('#notice').textContent = '', 3300);
  }
  let sessionOnly = false;
  function save(edit) {
    // Apply this action to the latest profile so other lessons keep their saved state.
    const progress = playerState(sessionOnly ? player : (readPlayer() ?? player));
    const result = edit(progress);
    Object.assign(player, progress);
    if (!sessionOnly) {
      try { localStorage.setItem(key, JSON.stringify(progress)); }
      catch {
        sessionOnly = true;
        notify('Storage is unavailable. This session will keep your progress until you close it.');
      }
    }
    document.body.classList.toggle('reduce-motion', !!player.motion);
    return result;
  }
  function chime() {
    if (!player.sound)
      return;
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      const ctx = new C();
      [523.25, 659.25, 783.99].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(.0001, ctx.currentTime + i * .1);
        g.gain.exponentialRampToValueAtTime(.08, ctx.currentTime + i * .1 + .02);
        g.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + i * .1 + .24);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(ctx.currentTime + i * .1);
        o.stop(ctx.currentTime + i * .1 + .25);
      });
      setTimeout(() => ctx.close(), 800);
    }
    catch {
    }
  }
  const state = {
    page: 'map', id: '', search: '', realmFilter: 'all', status: 'all', limit: 24, zoom: 1, feedback: '', picked: null, expanded: false
  };
  const mobileNavigation = window.matchMedia('(max-width: 680px)');
  let drawerOpen = false;
  function setDrawer(open) {
    drawerOpen = mobileNavigation.matches && open;
    document.body.classList.toggle('sidebar-open', drawerOpen);
    $('#sidebar').inert = mobileNavigation.matches && !drawerOpen;
    $('[data-act="menu"]')?.setAttribute('aria-expanded', String(drawerOpen));
  }
  function closeDrawer(restoreFocus = false) {
    if (!drawerOpen) return;
    setDrawer(false);
    if (restoreFocus) $('[data-act="menu"]')?.focus({ preventScroll: true });
  }
  mobileNavigation.addEventListener('change', () => {
    const focusInDrawer = mobileNavigation.matches && $('#sidebar').contains(document.activeElement);
    setDrawer(false);
    if (focusInDrawer) $('[data-act="menu"]')?.focus({ preventScroll: true });
  });
  setDrawer(false);
  const go = (page, id = '') => {
    const path = '#' + page + (id ? '/' + encodeURIComponent(id) : '');
    if (location.hash === path)
      render();
    else
      location.hash = path;
  };
  function decodeRoute() {
    const parts = location.hash.slice(1).split('/');
    try {
      state.id = decodeURIComponent(parts[1] || '');
    }
    catch {
      state.id = '';
    }
    state.page = parts[0] || 'map';
    state.realmLessons = parts[2] === 'lessons';
    state.relayRoute = state.page === 'realm' && parts[2] === 'relay';
    state.railWorkshop = state.relayRoute && state.id === '3' && parts[3] === 'workshop';
    state.fromRailWorkshop = state.page === 'lesson' && parts[2] === 'relay' && relayReviewSkills.includes(state.id);
    if (!pages[state.page] && !['lesson', 'realm', 'victory'].includes(state.page))
      state.page = 'map';
    if (['lesson', 'victory'].includes(state.page) && !byId.has(state.id))
      state.page = 'journal';
    if (state.page === 'realm' && !(Number(state.id) >= 1 && Number(state.id) <= 6 && Number.isInteger(Number(state.id))))
      state.page = 'map';
  }
  function gradeFilter(l) {
    return player.grade === 'all' || String(l.grade) === player.grade;
  }
  function nextQuest(progress = player) {
    const chosen = lessons.filter(gradeFilter);
    const { last: lastId, complete } = progress;
    const last = byId.get(lastId);
    if (last && chosen.includes(last) && !complete[last.id])
      return last;
    return chosen.find(l => !complete[l.id] && l.prereqs.every(p => complete[p])) || chosen.find(l => !complete[l.id]) || chosen[0];
  }
  function inRealm(n) {
    return lessons.filter(l => l.realm === n);
  }
  function gradeRange(list) {
    const gs = [...new Set(list.map(l => String(l.grade)))].sort((a, b) => grades.indexOf(a) - grades.indexOf(b));
    if (!gs.length)
      return 'No quests';
    if (gs.length === 1)
      return gradeName(gs[0]);
    return 'Grades ' + gs[0] + '–' + gs.at(-1);
  }
  function selectGrade() {
    return '<label class="select-shell">' + icon('layers', 15) + '<select aria-label="Filter by grade" data-filter="grade"><option value="all">All grades</option>' + grades.map(g => '<option value="' + g + '" ' + (player.grade === g ? 'selected' : '') + '>' + gradeName(g) + '</option>').join('') + '</select>' + icon('down', 13) + '</label>';
  }
  function sectionHead(title, aside = '') {
    return '<div class="section-heading"><div class="section-title"><h2>' + title + '</h2></div>' + aside + '</div>';
  }
  function heading(tag, title, sub, extra = '') {
    return '<div class="page-heading"><div><div class="eyebrow">' + tag + '</div><h1>' + esc(title) + '</h1><p class="sub">' + esc(sub) + '</p></div>' + extra + '</div>';
  }
  function navItem(page, active) {
    const [label, i] = pages[page];
    return '<button class="nav-item ' + (active === page ? 'active' : '') + '" ' + (active === page ? 'aria-current="page"' : '') + ' data-go="' + page + '">' + icon(i, 19) + label + '</button>';
  }
  function progressSummary() {
    const points = xp(), days = streak();
    const level = Math.floor(points / 250) + 1;
    const rankPoints = points % 250;
    return {
      width: rankPoints / 2.5 + '%',
      xp: points + ' XP',
      streak: days + ' day' + (days === 1 ? '' : 's'),
      rank: rankNames[Math.min(level - 1, rankNames.length - 1)],
      level: 'Level ' + level,
      rankPoints: rankPoints + ' / 250 XP'
    };
  }
  function refreshProgress() {
    const { width, ...labels } = progressSummary();
    for (const [name, value] of Object.entries(labels)) {
      const target = $('[data-progress="' + name + '"]');
      if (target && target.textContent !== value) target.textContent = value;
    }
    const track = $('.rank-track i');
    if (track && track.style.width !== width) track.style.width = width;
  }
  function syncSharedProgress() {
    if (sessionOnly) return;
    const stored = readPlayer();
    if (!stored) return;
    const grid = $('.badge-grid');
    const previousBadges = grid && badgeCards();
    const progress = playerState(stored);
    const { complete, trailWins, days } = progress;
    const previousCompletions = player.complete;
    // Update shared totals without replacing the active lesson's local state or DOM.
    Object.assign(player, { complete, trailWins, days });
    refreshProgress();
    if (state.page === 'map') refreshMapRecommendation(progress);
    else if ($('#results') && lessons.some(lesson => !!complete[lesson.id] !== !!previousCompletions[lesson.id]))
      renderList();
    if (grid) {
      const cards = badgeCards();
      if (cards !== previousBadges) grid.innerHTML = cards;
    }
  }
  function chrome() {
    const parent = { lesson: 'journal', realm: state.relayRoute ? 'relay' : 'map', victory: 'journal' }[state.page] || state.page;
    const name = ({ realm: realms[Number(state.id) - 1]?.name, lesson: 'Quest', victory: 'Quest complete' })[state.page] || pages[parent][0];
    const progress = progressSummary();
    $('#sidebar').innerHTML = '<button class="brand" data-go="map" aria-label="Mathlands home">' + rose('logo') + '<span><span class="brand-name">Mathlands</span><span class="brand-caption">Adventure Atlas</span></span></button><div class="rail-rule"><span></span></div><nav aria-label="Main navigation"><div class="nav-group"><p class="nav-heading">Adventure</p>' + ['map', 'relay', 'journal', 'tree', 'games'].map(p => navItem(p, parent)).join('') + '</div><div class="nav-group"><p class="nav-heading">Explorer</p>' + ['achievements', 'guide'].map(p => navItem(p, parent)).join('') + '</div></nav>' + rose('side-decoration') +
      '<div class="sidebar-bottom"><div class="rank-box"><div class="rank-row"><div class="rank-icon">' + icon('stars', 25) + '</div><div><div class="rank-label tinycap">Explorer rank</div><div class="rank-name" data-progress="rank">' + progress.rank + '</div></div></div><div class="rank-track"><i style="width:' + progress.width + '"></i></div><div class="rank-meta"><span data-progress="level">' + progress.level + '</span><span data-progress="rankPoints">' + progress.rankPoints + '</span></div></div><div class="settings-nav"><button class="nav-item" data-act="settings">' + icon('settings', 17) + 'Settings</button></div></div>';
    $('#topbar').innerHTML = '<div class="crumbs"><button class="menu-button" data-act="menu" aria-label="Open navigation" aria-controls="sidebar" aria-expanded="' + drawerOpen + '">' + icon('menu', 20) + '</button>' + icon('compass', 16) + '<span>Adventure</span>' + icon('right', 12) + '<strong>' + esc(name) + '</strong></div>' +
      '<div class="head-tools"><span class="head-stat streak" title="Consecutive days with a completed quest or expedition">' + icon('flame', 17) + '<span data-progress="streak">' + progress.streak + '</span></span><span class="head-stat xp" role="group" aria-label="Experience earned" title="Experience earned">' + icon('gem', 17) + '<span data-progress="xp">' + progress.xp + '</span></span><span class="head-divider"></span><button class="avatar" data-act="settings" aria-label="Profile and settings for ' + esc(player.name) + '">' + icon('person', 21) + '</button></div>';
    document.title = 'Mathlands · ' + name;
  }
  function mapView(region) {
    const points = realms.map((realm, i) => {
      const number = i + 1;
      const active = number === region;
      return '<button class="map-point' + (active ? ' current' : '') + '"' + (active ? ' aria-current="true"' : '') +
        ' style="left:' + realm.x + '%;top:' + realm.y + '%" data-realm="' + number + '" aria-label="Explore realm ' + number + ', ' + realm.name +
        '"><span class="marker">' + number + '</span><span class="placename">' + realm.name + '</span></button>';
    }).join('');
    return '<section class="map-frame" aria-label="Interactive world map of the six realms"><div class="map-image"><img class="map-art" src="assets/world-map.webp" alt="A hand-painted atlas of six islands with mountains, a windmill village, canyon ruins, and a violet castle."><svg class="routes" aria-hidden="true" viewBox="0 0 1000 400" preserveAspectRatio="none"><g fill="none" stroke-linecap="round"><path id="trail" d="M150 277 C230 267 212 208 313 200 S396 179 500 117 M500 117 C568 137 559 227 490 294 M490 294 C413 280 400 219 311 202 S190 178 170 111 M490 294 C599 318 708 257 850 290 M850 290 C899 228 860 178 840 114"/><use href="#trail" stroke="#3d4c38" stroke-width="4" opacity=".66" stroke-dasharray="3 7"/><use href="#trail" stroke="#f6df9b" stroke-width="2.5" stroke-dasharray="3 7"/></g></svg>' + points + '</div><div class="map-stamp">' + icon('map', 14) + 'Overworld</div><button class="map-expand" data-act="expand" aria-label="Expand world map" title="Expand map">' + icon('expand', 15) + '</button><div class="map-rose">N' + rose() + '</div><div class="map-tools"><button data-act="zoom-out" aria-label="Zoom out" title="Zoom out">' + icon('minus', 15) + '</button><button data-act="zoom-in" aria-label="Zoom in" title="Zoom in">' + icon('plus', 15) + '</button></div></section>';
  }
  function mapRecommendation(progress) {
    const lesson = nextQuest(progress);
    if (!lesson) return null;
    return {
      lesson,
      action: progress.complete[lesson.id] ? 'Replay quest' : progress.sessions[lesson.id] ? 'Resume quest' : 'Begin quest'
    };
  }
  function nextCard(recommendation) {
    if (!recommendation) return '';
    const { lesson, action } = recommendation;
    return '<section class="next-card"><div class="next-emblem">' + icon('flag', 27) + '</div><div class="next-body"><div class="tinycap">Your next quest</div><h3 id="map-quest-title">' + esc(lesson.title) + '</h3>' +
      '<div class="next-small"><span data-next-quest="realm">' + esc(getRealm(lesson).name) + '</span><span class="dotsep">·</span><span data-next-quest="grade">' + gradeName(lesson.grade) + '</span></div></div>' +
      '<button class="btn" data-lesson="' + esc(lesson.id) + '" aria-labelledby="map-quest-action map-quest-title">' + icon('play', 14) + '<span id="map-quest-action">' + action + '</span></button></section>' +
      '<div id="map-recommendation-status" class="visually-hidden" role="status" aria-live="polite" aria-atomic="true"></div>';
  }
  function refreshMapRecommendation(progress) {
    const recommendation = mapRecommendation(progress);
    const card = $('.next-card');
    if (!card || !recommendation) return;
    const { lesson, action } = recommendation;
    const button = $('button[data-lesson]', card);
    const label = $('#map-quest-action', card);
    const questChanged = button.dataset.lesson !== lesson.id;
    const actionChanged = label.textContent !== action;
    if (!questChanged && !actionChanged) return;

    const scroll = [window.scrollX, window.scrollY];
    if (questChanged) {
      $('#map-quest-title', card).textContent = lesson.title;
      $('[data-next-quest="realm"]', card).textContent = getRealm(lesson).name;
      $('[data-next-quest="grade"]', card).textContent = gradeName(lesson.grade);
      button.dataset.lesson = lesson.id;
    }
    if (actionChanged) label.textContent = action;
    const current = $('.map-point.current');
    const marker = $('.map-point[data-realm="' + lesson.realm + '"]');
    if (marker !== current) {
      current?.classList.remove('current');
      current?.removeAttribute('aria-current');
      marker?.classList.add('current');
      marker?.setAttribute('aria-current', 'true');
    }
    if (window.scrollX !== scroll[0] || window.scrollY !== scroll[1]) window.scrollTo(...scroll);
    $('#map-recommendation-status').textContent = lesson.title + '. ' + action + '.';
  }
  function realmCard(r, i) {
    const all = inRealm(i + 1), list = all.filter(gradeFilter);
    const mode = explorations[i + 1] ? '<span class="nw-card-mode">' + icon('cube', 12) + 'Explore in 3D</span>' : '';
    return '<button class="realm-card" data-realm="' + (i + 1) + '"><div class="realm-art"><img src="assets/realm-' + (i + 1) + '.webp" alt="' + r.scene + '" loading="lazy"><span class="realm-no">' + icon(r.icon, 12) + 'Realm 0' + (i + 1) + '</span>' + mode + '</div><div class="realm-copy"><h3>' + r.name + '</h3><p>' + r.topic + '</p><div class="card-foot"><span>' + icon('flag', 13) + list.length + ' quests</span><span class="realm-grade">' + gradeRange(list) + '</span></div></div></button>';
  }
  function mapPage() {
    const progress = sessionOnly ? player : playerState(readPlayer() ?? player);
    const recommendation = mapRecommendation(progress);
    return heading('Adventure overview', 'World Map', 'Chart your course through six realms of K–12 mathematics.', selectGrade()) + mapView(recommendation?.lesson.realm ?? 1) + window.RelayAtlas.card(relay.view()) + nextCard(recommendation) + '<div class="section-heading"><div class="section-title"><h2>Explore the realms</h2><span class="sub-count">6 realms</span></div><button class="text-button" data-go="journal">' + icon('book', 15) + 'Quest journal</button></div><div class="card-grid">' + realms.map(realmCard).join('') + '</div>';
  }
  function questRow(l) {
    const realm = explorations[l.realm];
    const record = realm?.note && player.trailWins[realm.key + ':' + l.id] ? '<span class="dotsep">·</span>' + esc(realm.note) : '';
    return '<button class="quest-row" data-lesson="' + esc(l.id) + '"><span class="row-emblem">' + icon(player.complete[l.id] ? 'check' : getRealm(l).icon, 19) + '</span><div><strong>' + esc(l.title) + '</strong><span class="quest-objective">' + esc(l.concept) + '</span><small>' + esc(getRealm(l).name) + '<span class="dotsep">·</span>' + gradeName(l.grade) + record + '</small></div><span class="quest-state">' + (player.complete[l.id] ? 'Completed' : player.sessions[l.id] ? 'In progress' : '50 XP') + '</span>' + icon('right', 14) + '</button>';
  }
  function reconcileQuestRows(container, nextRows) {
    const wanted = new Set(nextRows.map(row => row.dataset.lesson));
    for (const row of Array.from(container.children)) {
      if (!wanted.has(row.dataset.lesson)) row.remove();
    }
    // Results follow catalog order. Insert new rows around the ones already mounted.
    let current = container.firstElementChild;
    for (const row of nextRows) {
      if (current && current.dataset.lesson === row.dataset.lesson) {
        if (!current.isEqualNode(row)) current.replaceChildren(...row.childNodes);
        current = current.nextElementSibling;
      } else {
        container.insertBefore(row, current);
      }
    }
  }
  function renderList() {
    const target = $('#results');
    if (!target)
      return;
    const realmList = state.page === 'realm';
    const query = state.search.toLocaleLowerCase().trim();
    const list = (realmList ? inRealm(Number(state.id)) : lessons).filter(lesson =>
      gradeFilter(lesson) &&
      (realmList || state.realmFilter === 'all' || lesson.realm === Number(state.realmFilter)) &&
      (state.status === 'all' || (state.status === 'completed' ? player.complete[lesson.id] : !!player.sessions[lesson.id] && !player.complete[lesson.id])) &&
      (!query || [lesson.title, lesson.concept, getRealm(lesson).name, lesson.id, gradeName(lesson.grade), ...(lesson.standards || [lesson.standard || ''])].join(' ').toLocaleLowerCase().includes(query))
    );
    const status = $('.journal-count', target);
    const count = list.length + ' quest' + (list.length === 1 ? '' : 's');
    const focused = document.activeElement;
    const hadFocus = target.contains(focused);
    const scroll = [window.scrollX, window.scrollY];
    const template = document.createElement('template');
    template.innerHTML = list.length
      ? list.slice(0, state.limit).map(questRow).join('')
      : '<div class="empty">No quests match these filters. <button class="text-button" data-act="clear-filters">Show all quests</button></div>';
    reconcileQuestRows($('.quest-list', target), Array.from(template.content.children));
    if (status.textContent !== count) status.textContent = count;
    const more = $('.load-more', target);
    if (list.length <= state.limit) more?.remove();
    else if (!more) target.insertAdjacentHTML('beforeend', '<button class="btn-outline load-more" data-act="more">Show more quests</button>');
    if (hadFocus && !focused.isConnected) status.focus({ preventScroll: true });
    if (window.scrollX !== scroll[0] || window.scrollY !== scroll[1]) window.scrollTo(...scroll);
  }
  function filters(isRealm) {
    return '<div class="filter-bar"><label class="searchbox">' + icon('search', 16) + '<input aria-label="Search quests" data-filter="search" type="search" placeholder="Search quests…" value="' + esc(state.search) + '"></label>' + (!isRealm ? '<label class="select-shell"><select data-filter="realm" aria-label="Filter by realm"><option value="all">All realms</option>' + realms.map((r, i) => '<option value="' + (i + 1) + '" ' + (String(i + 1) === state.realmFilter ? 'selected' : '') + '>' + r.name + '</option>').join('') + '</select>' + icon('down', 13) + '</label>' : '') + selectGrade() + '</div><div class="tabs" aria-label="Quest status">' + [['all', 'All quests'], ['active', 'In progress'], ['completed', 'Completed']].map(([s, t]) => '<button data-status="' + s + '" aria-pressed="' + (state.status === s) + '" class="' + (state.status === s ? 'active' : '') + '">' + t + '</button>').join('') + '</div>' +
      '<div id="results"><p class="journal-count" role="status" tabindex="-1"></p><div class="quest-list"></div></div>';
  }
  function journalPage() {
    return heading('Expedition log', 'Quest Journal', 'Find a quest by concept, grade, or realm.') + window.RelayAtlas.card(relay.view()) + filters(false);
  }
  function realmPage() {
    const id = Number(state.id), r = realms[id - 1];
    const exploration = explorations[id];
    if (exploration && !state.realmLessons) {
      return '<section id="' + exploration.element + '" data-exploration></section>';
    }
    const back = exploration
      ? '<a class="back" href="#realm/' + id + '">' + icon('left', 14) + exploration.back + '</a>'
      : '<button class="back" data-go="map">' + icon('left', 14) + 'World Map</button>';
    return back + '<div class="realm-banner"><img alt="' + r.scene + '" src="assets/realm-' + id + '.webp"><div class="banner-content"><div class="eyebrow">Realm 0' + id + '</div><h1>' + r.name + '</h1><p>' + r.about + '</p></div></div>' + sectionHead('Realm quests') + filters(true);
  }
  function lessonSession(l, progress = player) {
    let s = progress.sessions[l.id];
    if (!s || typeof s !== 'object' || Array.isArray(s))
      s = progress.sessions[l.id] = {
        step: 0, approach: 0, index: 0, solved: false
      };
    return s;
  }
  function openLesson(id) {
    if (!byId.has(id))
      return;
    const l = byId.get(id);
    save(progress => {
      if (!fractionRail.has(id) && !calculusLessons.has(id) && progress.sessions[id]?.finished)
        delete progress.sessions[id];
      lessonSession(l, progress);
      progress.last = id;
    });
    state.feedback = '';
    state.picked = null;
    go('lesson', id);
  }
  function readButton() {
    return ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window) ? '<button class="text-button read-aloud" data-act="read">' + icon('volume', 15) + 'Read aloud</button>' : '';
  }
  function readLesson(l) {
    const s = lessonSession(l), synth = window.speechSynthesis;
    if (!synth)
      return;
    if (synth.speaking) {
      synth.cancel();
      return;
    }
    const q = l.challenges[s.index], a = l.approaches[s.approach] || l.approaches[0];
    const words = s.step === 2 && q ? [q.q, ...q.options.map((v, i) => String.fromCharCode(65 + i) + '. ' + v), s.solved ? q.why : ''] : [l.concept, a.text];
    const voice = new SpeechSynthesisUtterance(words.join(' '));
    voice.lang = 'en-US';
    voice.rate = ['K', '1', '2'].includes(String(l.grade)) ? .85 : .97;
    synth.speak(voice);
  }
  function learn(l, s) {
    const a = l.approaches[s.approach] || l.approaches[0];
    return '<div class="lesson-section-title"><div class="eyebrow">Field notes</div>' + readButton() + '</div><h2>' + esc(l.concept) + '</h2><div class="approach-choices" aria-label="Explanatory approach">' + l.approaches.map((v, i) => '<button data-approach="' + i + '" aria-pressed="' + (i === s.approach) + '" class="' + (i === s.approach ? 'active' : '') + '">' + ['In the world', 'Picture it', 'Math rule'][i] + '</button>').join('') + '</div><div class="explanation"><h3>' + esc(a.title) + '</h3><p>' + esc(a.text) + '</p></div><div class="lesson-actions"><button class="btn" data-step="1">' + icon('cube', 16) + 'Explore model</button></div>';
  }
  function quiz(l, s) {
    const q = l.challenges[s.index];
    if (!q)
      return '';
    return '<div class="quiz-progress"><span class="tinycap">Challenge ' + (s.index + 1) + ' of ' + l.challenges.length + '</span><span class="progress"><i style="width:' + ((s.index + (s.solved ? 1 : 0)) / l.challenges.length * 100) + '%"></i></span>' + readButton() + '</div><h2 data-quiz-question tabindex="-1">' + esc(q.q) + '</h2><div class="answer-grid">' + q.options.map((o, i) => '<button data-answer="' + i + '" ' + (s.solved ? 'disabled' : '') + ' class="answer ' + (s.solved && i === q.answer ? 'correct' : state.picked === i ? 'wrong' : '') + '"><span>' + String.fromCharCode(65 + i) + '</span>' + esc(o) + '</button>').join('') + '</div>' + (s.solved ? '<div class="feedback"><strong>That’s right.</strong> ' + esc(q.why) + '</div><div class="lesson-actions"><button class="btn" data-act="advance">' + (s.index + 1 === l.challenges.length ? 'Complete quest' : 'Next challenge') + '</button></div>' : state.feedback ? '<div class="feedback retry" tabindex="-1">' + esc(state.feedback) + ' <button class="text-button" data-step="0">Read field notes</button></div>' : '');
  }
  function lessonPage() {
    const l = byId.get(state.id), s = lessonSession(l);
    if (fractionRail.has(l.id))
      return fractionLesson(l);
    const step = s.step;
    const calculusLesson = calculusLessons.has(l.id);
    const challenges = calculusLesson ? 'Guided practice and transfer' : l.challenges.length + ' challenges';
    let content;
    if (step === 0) content = learn(l, s);
    else if (step === 1) {
      const model = calculusLesson ? '<div data-calculus-experiment></div>' : '<h2>Model lab</h2><div id="model"></div>';
      content = '<div class="eyebrow">Exploration</div>' + model + '<div class="lesson-actions"><button class="btn" data-step="2">' + icon('flag', 15) + 'Start challenge</button></div>';
    } else content = calculusLesson ? '<div data-calculus-challenge></div>' : quiz(l, s);
    return '<button class="back" data-realm="' + l.realm + '">' + icon('left', 14) + getRealm(l).name + '</button><div class="lesson-head"><div class="eyebrow">' + gradeName(l.grade) + ' · ' + getRealm(l).name + '</div><h1>' + esc(l.title) + '</h1><div class="group-meta">' + icon('gem', 15) + '50 XP<span>·</span>' + challenges + '<span>·</span><span>' + esc((l.standards || [l.standard]).join(' · ')) + '</span></div></div><div class="steps">' + [['book', 'Learn'], ['cube', 'Explore'], ['flag', 'Challenge']].map(([ic, n], i) => '<button class="' + (step === i ? 'active' : '') + '" data-step="' + i + '" aria-pressed="' + (step === i) + '">' + icon(ic, 17) + n + '</button>').join('') + '</div><section class="lesson-paper">' + content + '</section><div class="link-strip">' + icon('branch', 16) + '<button class="text-button" data-tree="' + esc(l.id) + '">See this concept in the skill tree</button></div>';
  }
  function fractionLesson(l) {
    const realmName = esc(getRealm(l).name);
    const back = state.fromRailWorkshop
      ? '<a class="back" href="#realm/3/relay/workshop">' + icon('left', 14) + 'Return to Neri’s rail</a>'
      : '<a class="back" href="#realm/' + l.realm + '/lessons">' + icon('left', 14) + realmName + ' lessons</a>';
    const sequence = (state.fromRailWorkshop ? relayReviewSkills : fractionSequence).map(id => {
      const quest = byId.get(id);
      const path = '#lesson/' + id + (state.fromRailWorkshop ? '/relay' : '');
      return '<li>' + (id === l.id ? '<span aria-current="step">' + esc(quest.title) + '</span>' : '<a href="' + path + '">' + esc(quest.title) + '</a>') + '</li>';
    }).join('');
    const fullLesson = state.fromRailWorkshop ? '<a class="text-button" href="#lesson/' + l.id + '">Open full lesson</a>' : '';
    return back + '<div class="lesson-head"><div class="eyebrow">' + gradeName(l.grade) + ' · ' + realmName + '</div><h1>' + esc(l.title) +
      '</h1><div class="group-meta">' + icon('gem', 15) + '50 XP<span>·</span>' + esc((l.standards || [l.standard]).join(' · ')) +
      '</div></div><nav class="fraction-sequence' + (state.fromRailWorkshop ? '' : ' fraction-sequence-full') + '" aria-label="Fraction lesson sequence"><ol>' + sequence +
      '</ol></nav><section class="lesson-paper fraction-paper"><div data-fraction-lesson></div></section>' +
      '<div class="link-strip">' + icon('branch', 16) + '<button class="text-button" data-tree="' + esc(l.id) + '">See this concept in the skill tree</button>' + fullLesson + '</div>';
  }
  function markLessonComplete(progress, l) {
    const s = lessonSession(l, progress);
    const fresh = !progress.complete[l.id];
    progress.complete[l.id] ||= Date.now();
    s.finished = true;
    const today = localDay();
    if (!progress.days.includes(today))
      progress.days.push(today);
    s.reward = fresh ? 50 : 0;
    return fresh;
  }
  function finishGuidedLesson(l, message) {
    if (player.complete[l.id]) return;
    const fresh = save(progress => !progress.complete[l.id] && markLessonComplete(progress, l));
    refreshProgress();
    if (fresh) {
      chime();
      notify(message);
    }
  }
  function finishCalculusLesson(lesson) {
    if (player.complete[lesson.id]) return;
    const award = () => finishGuidedLesson(lesson, 'Lesson complete. You earned 50 XP.');
    if (window.navigator?.locks) window.navigator.locks.request(`${key}:completion`, award);
    else award();
  }
  function victoryPage() {
    const l = byId.get(state.id);
    if (!player.complete[l.id])
      return lessonPage();
    const next = lessons.find(v => !player.complete[v.id] && v.prereqs.includes(l.id) && v.prereqs.every(p => player.complete[p])) || nextQuest();
    const realmName = esc(getRealm(l).name);
    const summary = fractionRail.has(l.id) || calculusLessons.has(l.id) ? 'You completed this quest in ' + realmName + '.' : 'You completed all ' + l.challenges.length + ' challenges in ' + realmName + '.';
    return '<section class="lesson-paper victory"><div class="big-medal">' + icon('medal', 42) + '</div><div class="eyebrow">Quest complete</div><h1>' + esc(l.title) + '</h1><p>' + summary + '</p><p><strong>' + ((player.sessions[l.id]?.reward || 0) ? '+50 XP earned' : 'Practice complete') + '</strong></p><div class="lesson-actions"><button class="btn-outline" data-go="map">World Map</button>' + (next ? '<button class="btn" data-lesson="' + esc(next.id) + '">Explore ' + esc(next.title) + '</button>' : '') + '</div></section>';
  }
  function fractionEvidencePanel(selected) {
    if (!fractionRail.has(selected.id)) return '';
    const levels = {
      introduced: ['Introduced', 'Opened the model.'],
      practiced: ['Practiced', 'Solved a guided model or worked through a correction.'],
      'independently-demonstrated': ['Independently demonstrated', 'Solved a fresh problem on the first try without help. The addition and subtraction lessons require one unaided answer for each operation.']
    };
    const records = fractionEvidence.view();
    return '<section class="fraction-evidence" aria-labelledby="fraction-evidence-title">' +
      '<h2 id="fraction-evidence-title">Fraction lesson evidence</h2><ul class="fraction-evidence-path">' +
      fractionSequence.map(id => {
        const status = levels[records[id]];
        return '<li><a href="#tree/' + id + '"' + (id === selected.id ? ' aria-current="page"' : '') + '>' +
          esc(byId.get(id).title) + '</a><span class="fraction-evidence-state" data-evidence="' + (status ? records[id] : 'none') + '">' + (status ? status[0] : 'No evidence yet') + '</span></li>';
      }).join('') + '</ul><dl class="fraction-evidence-key">' +
      Object.values(levels).map(([label, meaning]) => '<div><dt>' + label + '</dt><dd>' + meaning + '</dd></div>').join('') +
      '</dl></section>';
  }
  function treePage() {
    const l = byId.get(state.id) || byId.get(player.last) || lessons[0];
    if (!l)
      return heading('Learning paths', 'Skill Tree', 'Explore the connections between mathematical concepts.');
    const parents = l.prereqs.map(k => byId.get(k)).filter(Boolean), children = lessons.filter(v => v.prereqs.includes(l.id));
    const relatives = [...new Set([...(l.connections || []), ...lessons.filter(v => v.connections?.includes(l.id)).map(v => v.id)])].filter(id => id !== l.id && byId.has(id));
    const link = v => '<button class="tree-link" data-tree="' + esc(v.id) + '"><strong>' + esc(v.title) + '</strong><small>' + gradeName(v.grade) + ' · ' + getRealm(v).name + '</small></button>';
    return heading('Connected learning', 'Skill Tree', 'Trace the ideas that prepare you for a quest and discover where they lead.') + '<div class="tree-controls"><label class="select-shell">' + icon('branch', 16) + '<select aria-label="Choose a concept" data-filter="tree">' + grades.map(g => '<optgroup label="' + gradeName(g) + '">' + lessons.filter(v => String(v.grade) === g).map(v => '<option value="' + esc(v.id) + '" ' + (l.id === v.id ? 'selected' : '') + '>' + esc(v.title) + '</option>').join('') + '</optgroup>').join('') + '</select>' + icon('down', 13) + '</label></div>' + fractionEvidencePanel(l) + '<div class="tree-map"><div class="tree-col"><h3>Builds on</h3>' + (parents.map(link).join('') || '<div class="tree-empty">Starting concept</div>') + '</div><div class="tree-core">' + icon(getRealm(l).icon, 28) + '<h3>' + esc(l.title) + '</h3><p>' + esc(l.concept) + '</p><button class="btn-outline" data-lesson="' + esc(l.id) + '">' + icon('play', 13) + 'Open quest</button></div><div class="tree-col"><h3>Leads to</h3>' + (children.map(link).join('') || '<div class="tree-empty">End of this learning path</div>') + '</div></div><div class="relationship"><h3>Related concepts</h3><div class="chips">' + (relatives.length ? relatives.map(id => '<button class="chip" data-tree="' + esc(id) + '">' + esc(byId.get(id).title) + '</button>').join('') : '<span class="sub">Explore neighboring concepts through the learning path above.</span>') + '</div></div>';
  }
  function badgeCards() {
    const n = earned(), r = new Set(Object.keys(player.complete).map(id => byId.get(id)?.realm).filter(Boolean)).size;
    const cards = [['flag', 'First footsteps', 'Complete your first quest.', n, 1], ['book', 'Field scholar', 'Complete ten mathematics quests.', n, 10], ['map', 'Realm hopper', 'Complete a quest in three different realms.', r, 3], ['compass', 'World explorer', 'Complete a quest in every realm.', r, 6], ['gem', 'Treasure keeper', 'Earn 2,500 experience points.', xp(), 2500], ['stars', 'Atlas keeper', 'Complete every quest in the atlas.', n, Math.max(1, lessons.length)]];
    return cards.map(([i, t, d, v, m]) => '<section class="badge-card"><div class="badge-mark ' + (v >= m ? '' : 'dim') + '">' + icon(i, 25) + '</div><h3>' + t + '</h3><p>' + d + '</p><div class="progress"><i style="width:' + Math.min(v / m * 100, 100) + '%"></i></div><small>' + (v >= m ? 'Earned' : Math.min(v, m) + ' / ' + m) + '</small></section>').join('');
  }
  function badgesPage() {
    return heading('Explorer collection', 'Achievements', 'Earn milestones as you explore and master new concepts.') + '<div class="badge-grid">' + badgeCards() + '</div>';
  }
  function guidePage() {
    return heading('Explorer handbook', 'Field Guide', 'Find your way around the atlas and its learning paths.') + '<div class="guide-grid">' + [['map', 'Choose a realm', 'Use the World Map to explore by topic. The grade filter helps you find quests suited to your stage. Every realm is open to explore.'], ['book', 'Learn three ways', 'Each quest starts with a real situation, a visual explanation, and a mathematical rule. Switch approaches whenever another viewpoint would help.'], ['cube', 'Experiment', 'In the model lab, change quantities, rotate solids, or step through a worked example. Watch what changes and explain why.'], ['flag', 'Finish a quest', 'Solve each challenge to earn 50 XP. A missed answer gives you another attempt. You can return to field notes or the model at any time.'], ['branch', 'Follow connections', 'The Skill Tree shows prerequisites, follow-on quests, and related ideas. Select a concept to explore its neighborhood.'], ['medal', 'Keep your progress', 'Your completed quests, trail victories, current challenges, grade setting, and explorer rank are saved in this browser. Earn one level for every 250 XP.']].map(([i, t, p]) => '<section class="guide-card">' + icon(i, 24) + '<h3>' + t + '</h3><p>' + p + '</p></section>').join('') + '<section class="guide-card wide"><h3>Curriculum guide</h3><p>The atlas follows the major U.S. Common Core K–8 domains and high-school mathematical categories. High-school grade placements form a suggested course sequence. Advanced quests extend into precalculus and introductory calculus.</p><p><a href="https://corestandards.org/wp-content/uploads/2023/09/ADA-Compliant-Math-Standards.pdf" target="_blank" rel="noopener">Common Core State Standards for Mathematics</a></p></section></div>';
  }
  function gamesPage() {
    return heading('Realm expeditions', 'Trail Games', 'Play a three-round expedition in any realm and earn 25 XP for your first victory in each game.') + '<div id="trail-games"></div>';
  }
  function awardExpedition(id, label) {
    const fresh = save(progress => {
      const first = !progress.trailWins[id];
      progress.trailWins[id] ||= Date.now();
      const today = localDay();
      if (!progress.days.includes(today)) progress.days.push(today);
      return first;
    });
    refreshProgress();
    chime();
    notify(label + (fresh ? ' You earned 25 XP.' : ''));
  }
  const relay = window.createStarlightRelay({
    onComplete: realm => awardExpedition('starlight:'+realm, realm===6 ? 'Starlight Relay complete.' : 'Relay discovery recorded.'),
    onStorageError: () => notify('This browser can keep your relay for this session only.')
  });
  const relayStops = ['miller','bench','ferry','forge','yard','dome'];
  function relayReward(view) {
    return view.setup ? {design:view.design,stones:view.evidence.stones,...view.setup} : null;
  }
  function mountFractionLesson(element, lesson) {
    const skillId = lesson.id;
    const review = state.fromRailWorkshop;
    const saved = player.fractionSessions[skillId];
    const complete = () => finishGuidedLesson(lesson, 'Fraction lesson complete. You earned 50 XP.');
    if (!review && fractionRail.createState(skillId, saved).completed)
      complete();
    return fractionRail.mount(element, {
      skillId,
      state: saved,
      mode: review ? 'review' : 'lesson',
      whole: review ? relay.view().evidence.rail : undefined,
      onState(next) {
        if (review) return;
        save(progress => { progress.fractionSessions[skillId] = next; });
      },
      onEvidence(id, status, transfer) {
        if (status === 'independently-demonstrated') {
          if (!review) fractionEvidence.completeTransfer(id, transfer);
        } else {
          fractionEvidence.record(id, status);
        }
      },
      onComplete() {
        if (!review) complete();
      }
    });
  }
  let activeRealm = null, activeRelay = null, activeFraction = null, activeCalculus = null, unbindRelayPage = null, lessonAnnouncement;
  function render() {
    clearTimeout(lessonAnnouncement);
    $('#lesson-result').textContent = '';
    activeFraction?.destroy(); activeFraction = null;
    activeCalculus?.destroy(); activeCalculus = null;
    unbindRelayPage?.(); unbindRelayPage = null;
    activeRelay?.destroy(); activeRelay = null;
    activeRealm?.destroy();
    activeRealm = null;
    window.speechSynthesis?.cancel();
    decodeRoute();
    relay.sync();
    chrome();
    document.body.classList.toggle('reduce-motion', !!player.motion);
    const views = {
      games: gamesPage, map: mapPage, relay: () => window.RelayAtlas.page(relay.view()), journal: journalPage, tree: treePage, achievements: badgesPage, guide: guidePage, realm: realmPage, lesson: lessonPage, victory: victoryPage
    };
    $('#main').innerHTML = views[state.page]();
    if (state.page === 'relay') unbindRelayPage = window.RelayAtlas.bindPage($('#main'),relay);
    const realmRoot = $('[data-exploration]');
    if (realmRoot) {
      const realm = Number(state.id), exploration = explorations[realm];
      activeRealm = exploration.mount(realmRoot, {
        grade: player.grade,
        relayStation: state.relayRoute ? {id:relayStops[realm-1],onArrive:returnFocus=>activeRelay?.open(returnFocus)} : null,
        relayReward: realm===6 ? relayReward(relay.view()) : null,
        reducedMotion: player.motion || matchMedia('(prefers-reduced-motion: reduce)').matches,
        onComplete: id => awardExpedition(exploration.key + ':' + id, exploration.completion),
        notify
      });
      activeRelay = window.RelayAtlas.mountRealm(realmRoot,realm,relay,{
        dedicated:state.relayRoute, visit:returnFocus=>activeRealm?.visitRelay(returnFocus),
        reopen: state.railWorkshop,
        recordPractice: skillId => fractionEvidence.record(skillId, 'practiced'),
        refreshReward:()=>{if(realm===6)activeRealm?.setRelayReward(relayReward(relay.view()));}
      });
    }
    if ($('#results'))
      renderList();
    if ($('#trail-games'))
      window.mountTrailGames($('#trail-games'), { grade: player.grade, onWin: id => awardExpedition(id, 'Expedition complete.') });
    if ($('#model'))
      window.mountModel($('#model'), byId.get(state.id));
    const calculus = calculusLessons.get(state.id);
    const experiment = $('[data-calculus-experiment]');
    const challenge = $('[data-calculus-challenge]');
    if (experiment) activeCalculus = calculus.mountExperiment(experiment, calculus.session);
    else if (challenge) {
      const lesson = byId.get(state.id);
      activeCalculus = calculus.mountChallenge(challenge, calculus.session, () => finishCalculusLesson(lesson));
    }
    const fractionLessonRoot = $('[data-fraction-lesson]');
    if (fractionLessonRoot)
      activeFraction = mountFractionLesson(fractionLessonRoot, byId.get(state.id));
    if ($('.map-frame'))
      applyZoom();
    else {
      state.expanded = false;
      document.body.classList.remove('map-open');
    }
  }
  function settings() {
    const d = $('#dialog');
    d.innerHTML = '<form id="settings-form"><button type="button" class="close" data-act="close-dialog" aria-label="Close settings">' + icon('cross', 18) + '</button><div class="eyebrow">Explorer profile</div><h2>Settings</h2><label class="form-field">Explorer name<input name="name" maxlength="32" required value="' + esc(player.name) + '"></label><label class="form-field">Preferred grade<select name="grade"><option value="all">All grades</option>' + grades.map(g => '<option value="' + g + '" ' + (g === player.grade ? 'selected' : '') + '>' + gradeName(g) + '</option>').join('') + '</select></label><label class="switch-field">Quest completion sounds<input type="checkbox" name="sound" ' + (player.sound ? 'checked' : '') + '></label><label class="switch-field">Reduce animations<input type="checkbox" name="motion" ' + (player.motion ? 'checked' : '') + '></label><div class="lesson-actions"><button class="btn" type="submit">Save settings</button></div></form>';
    d.showModal();
  }
  function clearList() {
    state.search = '';
    state.status = 'all';
    state.realmFilter = 'all';
    state.limit = 24;
  }
  let panX = 0, panY = 0;
  function applyZoom() {
    const frame = $('.map-frame');
    if (!frame)
      return;
    const layer = $('.map-image');
    const maxX = (state.zoom - 1) * frame.clientWidth / 2, maxY = (state.zoom - 1) * frame.clientHeight / 2;
    panX = Math.max(-maxX, Math.min(maxX, panX));
    panY = Math.max(-maxY, Math.min(maxY, panY));
    layer.style.transform = 'translate(' + panX + 'px,' + panY + 'px) scale(' + state.zoom + ')';
    frame.style.touchAction = state.zoom > 1 ? 'none' : '';
    frame.style.cursor = state.zoom > 1 ? 'grab' : '';
    frame.classList.toggle('map-expanded', state.expanded);
    document.body.classList.toggle('map-open', state.expanded);
    $('[data-act="zoom-out"]').disabled = state.zoom <= 1;
    $('[data-act="zoom-in"]').disabled = state.zoom >= 2;
    $('[data-act="expand"]').setAttribute('aria-label', state.expanded ? 'Close expanded map' : 'Expand world map');
    $('[data-act="expand"]').innerHTML = icon(state.expanded ? 'cross' : 'expand', 15);
  }
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const area = e.target.closest('.map-frame');
    if (!area || e.target.closest('button') || state.zoom <= 1)
      return;
    drag = {
      x: e.clientX, y: e.clientY, px: panX, py: panY
    };
    area.setPointerCapture(e.pointerId);
    $('.map-image').style.transition = 'none';
  });
  document.addEventListener('pointermove', e => {
    if (!drag)
      return;
    panX = drag.px + e.clientX - drag.x;
    panY = drag.py + e.clientY - drag.y;
    applyZoom();
  });
  function endDrag() {
    if (drag && $('.map-image'))
      $('.map-image').style.transition = '';
    drag = null;
  }
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);
  document.addEventListener('click', e => {
    if (e.target.closest('.skip')) {
      e.preventDefault();
      $('#main').focus();
      return;
    }
    const b = e.target.closest('button');
    if (e.target.id === 'shade') {
      closeDrawer(true);
      return;
    }
    if (!b || b.disabled)
      return;
    const d = b.dataset;
    if (d.go) {
      clearList();
      closeDrawer();
      go(d.go);
      return;
    }
    if (d.realm) {
      clearList();
      state.expanded = false;
      go('realm', d.realm);
      return;
    }
    if (d.lesson) {
      openLesson(d.lesson);
      return;
    }
    if (d.tree) {
      go('tree', d.tree);
      return;
    }
    if (d.status) {
      state.status = d.status;
      state.limit = 24;
      render();
      return;
    }
    const l = byId.get(state.id);
    if (d.step !== undefined && l) {
      const step = Number(d.step);
      save(progress => { lessonSession(l, progress).step = step; });
      render();
      if (calculusLessons.has(l.id)) ($('[data-calculus-heading]') || $('.steps [data-step="' + step + '"]'))?.focus();
      else if (['1-data', '1-tens', '2-place'].includes(l.id) && e.detail === 0)
        ($('[data-quiz-question]') || $('.steps [aria-pressed="true"]'))?.focus();
      return;
    }
    if (d.approach !== undefined && l) {
      const approach = Number(d.approach);
      save(progress => { lessonSession(l, progress).approach = approach; });
      render();
      if (calculusLessons.has(l.id))
        ($('[data-approach="' + approach + '"]') || $('[data-calculus-heading]') || $('.steps [aria-pressed="true"]'))?.focus();
      return;
    }
    if (d.answer !== undefined && l) {
      const { index, solved } = lessonSession(l);
      const q = l.challenges[index];
      if (solved || !q)
        return;
      state.picked = Number(d.answer);
      if (state.picked === q.answer) {
        state.feedback = '';
        save(progress => {
          const session = lessonSession(l, progress);
          if (session.index === index) session.solved = true;
        });
      }
      else
        state.feedback = 'Try again. You can revisit the explanation or experiment in the model lab.';
      render();
      const current = lessonSession(l);
      const correct = current.index === index && current.solved;
      const result = correct ? 'That’s right. ' + q.why : state.feedback;
      $(correct ? '[data-act="advance"]' : state.feedback ? '.feedback.retry' : '[data-quiz-question]')?.focus();
      lessonAnnouncement = setTimeout(() => {
        $('#lesson-result').textContent = result;
      }, 60);
      return;
    }
    switch (d.act) {
      case 'settings':
        settings();
        break;
      case 'read':
        if (l)
          readLesson(l);
        break;
      case 'menu':
        if (drawerOpen) closeDrawer(true);
        else {
          setDrawer(true);
          if (drawerOpen) $('#sidebar .brand')?.focus({ preventScroll: true });
        }
        break;
      case 'close-dialog':
        $('#dialog').close();
        break;
      case 'zoom-in':
        state.zoom = Math.min(2, state.zoom + .25);
        applyZoom();
        break;
      case 'zoom-out':
        state.zoom = Math.max(1, state.zoom - .25);
        applyZoom();
        break;
      case 'expand':
        state.expanded = !state.expanded;
        applyZoom();
        break;
      case 'more':
        state.limit += 32;
        renderList();
        break;
      case 'clear-filters':
        clearList();
        save(progress => { progress.grade = 'all'; });
        render();
        break;
      case 'advance': {
        if (!l)
          return;
        const { index, solved } = lessonSession(l);
        if (!solved)
          return;
        state.feedback = '';
        state.picked = null;
        const finished = save(progress => {
          const session = lessonSession(l, progress);
          if (session.index !== index || !session.solved) return false;
          if (index + 1 === l.challenges.length) {
            if (!session.finished) markLessonComplete(progress, l);
            return true;
          }
          session.index++;
          session.solved = false;
          return false;
        });
        if (finished) {
          chime();
          go('victory', l.id);
          return;
        }
        render();
        $('[data-quiz-question]')?.focus();
        break;
      }
    }
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'settings-form')
      return;
    e.preventDefault();
    const data = new FormData(e.target);
    save(progress => {
      progress.name = String(data.get('name') || '').trim().slice(0, 32) || 'Explorer';
      progress.grade = String(data.get('grade'));
      progress.sound = data.has('sound');
      progress.motion = data.has('motion');
    });
    $('#dialog').close();
    const restoreMenu = drawerOpen;
    closeDrawer();
    render();
    if (restoreMenu) $('[data-act="menu"]')?.focus({ preventScroll: true });
    notify('Settings saved for ' + player.name + '.');
  });
  document.addEventListener('change', e => {
    const type = e.target.dataset.filter;
    if (type === 'grade') {
      const grade = e.target.value;
      state.limit = 24;
      save(progress => { progress.grade = grade; });
      render();
    }
    if (type === 'realm') {
      state.realmFilter = e.target.value;
      state.limit = 24;
      renderList();
    }
    if (type === 'tree') {
      go('tree', e.target.value);
    }
  });
  document.addEventListener('input', e => {
    if (e.target.dataset.filter === 'search') {
      state.search = e.target.value;
      state.limit = 24;
      renderList();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.defaultPrevented || $('dialog[open]')) return;
    if (drawerOpen) {
      e.preventDefault();
      closeDrawer(true);
    } else if (state.expanded) {
      state.expanded = false;
      applyZoom();
      $('[data-act="expand"]')?.focus();
    }
  });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) syncSharedProgress();
    if ((event.key === fractionEvidence.key || event.key === null) && fractionEvidence.sync() && state.page === 'tree')
      render();
    if ((event.key!==relay.key && event.key!==null) || !relay.sync()) return;
    if (activeRelay) {
      activeRelay.refresh({external:true});
      if (Number(state.id)===6) activeRealm?.setRelayReward(relayReward(relay.view()));
    } else if (['map','journal','relay'].includes(state.page)) render();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncSharedProgress();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) syncSharedProgress();
  });
  window.addEventListener('hashchange', () => {
    state.expanded = false;
    state.feedback = '';
    state.picked = null;
    closeDrawer();
    window.scrollTo(0, 0);
    render();
    if (!$('dialog[open]'))
      $('#main').focus({ preventScroll: true });
  });
  render();
})();
