/* =========================================================
   Habits – App-Logik (Vanilla JS, kein Framework)
   Alle Datumsangaben werden in LOKALER Zeit berechnet.
   ========================================================= */
'use strict';

(() => {
  const STORAGE_KEY = 'habit-tracker:v1';
  const META_KEY = 'habit-tracker:meta';
  const APP_VERSION = '1.1.0';
  const WEEKS = 8;
  const LONG_PRESS_MS = 480;
  const QUICK_EMOJIS = ['💧', '🏃', '📚', '🧘', '🥗', '😴', '🦷', '💊', '✍️', '🚶', '💪', '🧹', '📵', '🎸', '🌱', '🙏'];
  const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

  /* ---------- Datum (immer lokale Zeit, nie UTC) ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  /** Date -> "YYYY-MM-DD" in lokaler Zeit */
  const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  /** "YYYY-MM-DD" -> Date (lokale Mitternacht) */
  const fromKey = (k) => {
    const [y, m, d] = k.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  /** Tage addieren über Kalenderfelder – robust bei Sommer-/Winterzeit */
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const todayDate = () => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  };
  const todayKey = () => toKey(new Date());
  /** Montag der Woche, in der d liegt (Woche beginnt am Montag) */
  const startOfWeek = (d) => addDays(d, -((d.getDay() + 6) % 7));
  const isValidKey = (k) => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k) && toKey(fromKey(k)) === k;

  const fmtLong = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtCell = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: 'numeric', month: 'long' });
  const fmtWeek = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit' });
  const fmtDateTime = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' });

  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  /* ---------- Icons (statisch) ---------- */
  const svg = (inner, sw = 2) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  const ICON = {
    plus: svg('<path d="M12 5v14M5 12h14"/>', 2.4),
    settings: svg('<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>'),
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="M6 12.5l4 4 8-9"/></svg>',
    today: svg('<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>', 1.9),
    history: svg('<rect x="3.5" y="4.5" width="17" height="16" rx="3"/><path d="M3.5 9.5h17M8 3v3M16 3v3"/><path d="M8 13.5h.01M12 13.5h.01M16 13.5h.01M8 17h.01M12 17h.01" stroke-width="2.6"/>', 1.9),
    edit: svg('<path d="M4 20h4L19 9a2.83 2.83 0 0 0-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/>'),
    trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>'),
    up: svg('<path d="M12 19V5M6 11l6-6 6 6"/>'),
    down: svg('<path d="M12 5v14M6 13l6 6 6-6"/>'),
    download: svg('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
    upload: svg('<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>'),
    todos: svg('<path d="M11 6.5h9M11 12h9M11 17.5h9"/><path d="m3.8 6.6 1.6 1.6 2.8-3.2M3.8 12.1l1.6 1.6 2.8-3.2"/><circle cx="5.8" cy="17.5" r="1.6"/>', 1.9),
  };

  /* ---------- Kleine DOM-Hilfe (Nutzertext nur via textContent) ---------- */
  function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v; // nur für statische Icons
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat()) if (c != null && c !== false) el.append(c);
    return el;
  }

  const uid = () =>
    (self.crypto && crypto.randomUUID)
      ? crypto.randomUUID()
      : Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

  /** Letztes „Zeichen“ inkl. zusammengesetzter Emojis (👨‍👩‍👧, 👍🏽 …) */
  function lastGrapheme(str) {
    const s = String(str || '').trim();
    if (!s) return '';
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      const parts = [...new Intl.Segmenter('de', { granularity: 'grapheme' }).segment(s)];
      return parts[parts.length - 1].segment;
    }
    const chars = Array.from(s);
    return chars[chars.length - 1];
  }

  /* ---------- Daten ---------- */
  // Habit im Speicher: { id, name, emoji, createdAt: "YYYY-MM-DD", done: Set<"YYYY-MM-DD"> }
  // To-do: { id, text, done: boolean, createdAt: Zeitstempel, doneAt: Zeitstempel | null }
  let state = { habits: [], todos: [] };

  function serialize() {
    return {
      app: 'habit-tracker',
      version: 1,
      habits: state.habits.map((hb) => ({
        id: hb.id,
        name: hb.name,
        emoji: hb.emoji,
        createdAt: hb.createdAt,
        done: [...hb.done].sort(),
      })),
      todos: state.todos.map((t) => ({ id: t.id, text: t.text, done: t.done, createdAt: t.createdAt, doneAt: t.doneAt })),
    };
  }

  /** Prüft und bereinigt Daten (aus localStorage oder Import). Wirft bei ungültigem Format. */
  function normalizeData(obj) {
    if (!obj || typeof obj !== 'object' || !Array.isArray(obj.habits)) {
      throw new Error('Ungültiges Format');
    }
    const seen = new Set();
    const habits = obj.habits
      .map((raw) => {
        if (!raw || typeof raw !== 'object') return null;
        const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 60) : '';
        if (!name) return null;
        let id = typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 64) : uid();
        while (seen.has(id)) id = uid();
        seen.add(id);
        const done = new Set(Array.isArray(raw.done) ? raw.done.filter(isValidKey) : []);
        let createdAt = raw.createdAt;
        if (!isValidKey(createdAt)) {
          createdAt = done.size ? [...done].sort()[0] : todayKey();
        }
        const emoji = typeof raw.emoji === 'string' ? lastGrapheme(raw.emoji) : '';
        return { id, name, emoji, createdAt, done };
      })
      .filter(Boolean);

    const hasTodos = Array.isArray(obj.todos);
    const seenTodo = new Set();
    const todos = (hasTodos ? obj.todos : [])
      .map((raw) => {
        if (!raw || typeof raw !== 'object') return null;
        const text = typeof raw.text === 'string' ? raw.text.trim().slice(0, 200) : '';
        if (!text) return null;
        let id = typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 64) : uid();
        while (seenTodo.has(id)) id = uid();
        seenTodo.add(id);
        const done = raw.done === true;
        const createdAt = Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now();
        const doneAt = done && Number.isFinite(raw.doneAt) ? raw.doneAt : (done ? createdAt : null);
        return { id, text, done, createdAt, doneAt };
      })
      .filter(Boolean);
    return { habits, todos, hasTodos };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      state = raw ? normalizeData(JSON.parse(raw)) : { habits: [], todos: [] };
    } catch (err) {
      console.error('Daten konnten nicht geladen werden', err);
      state = { habits: [], todos: [] };
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serialize()));
    } catch (err) {
      console.error(err);
      toast('Speichern fehlgeschlagen – Speicher voll?');
    }
  }

  function readMeta() {
    try { return JSON.parse(localStorage.getItem(META_KEY)) || {}; } catch { return {}; }
  }
  function writeMeta(patch) {
    try { localStorage.setItem(META_KEY, JSON.stringify({ ...readMeta(), ...patch })); } catch { /* egal */ }
  }

  function setDone(habit, key, value) {
    if (value) habit.done.add(key);
    else habit.done.delete(key);
    save();
  }

  /* ---------- Statistik ---------- */
  /**
   * Aktueller Streak: Tage in Folge bis heute.
   * Ist heute noch nicht abgehakt, zählt der Streak bis gestern (er „lebt“ noch bis Mitternacht).
   */
  function currentStreak(habit, tk = todayKey()) {
    let d = fromKey(tk);
    if (!habit.done.has(tk)) d = addDays(d, -1);
    let n = 0;
    while (habit.done.has(toKey(d))) {
      n++;
      d = addDays(d, -1);
    }
    return n;
  }

  /**
   * Erfolgsquote im angezeigten Zeitraum (ab Erstellungsdatum).
   * Heute zählt nur mit, wenn schon erledigt – sonst sinkt die Quote morgens unfair.
   */
  function successRate(habit, windowStart, today) {
    const tk = toKey(today);
    let d = windowStart;
    const created = fromKey(habit.createdAt);
    if (created > d) d = created;
    let eligible = 0;
    let done = 0;
    for (; d <= today; d = addDays(d, 1)) {
      const k = toKey(d);
      const isDone = habit.done.has(k);
      if (k === tk && !isDone) continue;
      eligible++;
      if (isDone) done++;
    }
    return eligible ? Math.round((done / eligible) * 100) : null;
  }

  /* ---------- Feedback ---------- */
  function haptic(pattern) {
    try {
      if (typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
    } catch { /* Gerät unterstützt keine Vibration */ }
  }

  let toastTimer;
  function toast(text, action) {
    const el = els.toast;
    el.replaceChildren(h('span', { text }));
    if (action) {
      el.append(h('button', {
        class: 'toast-action', type: 'button', text: action.label,
        onclick: () => { el.classList.remove('show'); action.onClick(); },
      }));
    }
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), action ? 4500 : 2600);
  }

  function restartAnimation(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth; // Reflow erzwingen, damit die Animation neu startet
    el.classList.add(cls);
    el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
  }

  function avatar(habit, small = false) {
    const cls = `avatar${small ? ' small' : ''}`;
    if (habit.emoji) return h('span', { class: cls, 'aria-hidden': 'true', text: habit.emoji });
    return h('span', { class: `${cls} letter`, 'aria-hidden': 'true', text: Array.from(habit.name)[0].toUpperCase() });
  }

  /* ---------- Langes Drücken ---------- */
  function attachLongPress(el, onLongPress) {
    let timer = null;
    let startX = 0;
    let startY = 0;
    let fired = false;

    const cancel = () => {
      clearTimeout(timer);
      timer = null;
      el.classList.remove('pressing');
    };
    const fire = () => {
      cancel();
      fired = true;
      haptic(20);
      onLongPress();
    };

    el.addEventListener('pointerdown', (e) => {
      fired = false;
      if (e.pointerType === 'mouse' && e.button !== 0) return; // Rechtsklick → contextmenu
      startX = e.clientX;
      startY = e.clientY;
      el.classList.add('pressing');
      timer = setTimeout(fire, LONG_PRESS_MS);
    });
    el.addEventListener('pointermove', (e) => {
      if (timer && Math.hypot(e.clientX - startX, e.clientY - startY) > 10) cancel();
    });
    el.addEventListener('pointerup', cancel);
    el.addEventListener('pointercancel', cancel);
    el.addEventListener('pointerleave', cancel);
    // Rechtsklick am Computer bzw. Android-Langdruck
    el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (!fired) fire();
    });
    // Klick nach einem Langdruck verschlucken (sonst würde zusätzlich abgehakt)
    el.addEventListener('click', (e) => {
      if (fired) {
        fired = false;
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true);
  }

  /* ---------- Bildschirm „Heute“ ---------- */
  function renderToday() {
    const tk = todayKey();
    els.todayDate.textContent = fmtLong.format(new Date());
    const hasHabits = state.habits.length > 0;

    const items = state.habits.map((habit) => h('li', {}, buildHabitCard(habit, tk)));
    if (hasHabits) {
      items.push(h('li', {}, h('button', {
        class: 'add-row', type: 'button', onclick: () => openHabitForm(),
      }, h('span', { html: ICON.plus }), 'Habit hinzufügen')));
    }
    els.habitList.replaceChildren(...items);
    els.todayEmpty.hidden = hasHabits;
    els.todayHint.hidden = !hasHabits;
    updateProgress();
  }

  function buildHabitCard(habit, tk) {
    const card = h('button', { class: 'habit', type: 'button', role: 'checkbox', dataset: { id: habit.id } },
      avatar(habit),
      h('span', { class: 'habit-text' },
        h('span', { class: 'habit-name', text: habit.name }),
        h('span', { class: 'habit-streak' })),
      h('span', { class: 'check', 'aria-hidden': 'true', html: ICON.check }));
    updateHabitCard(card, habit, tk);
    card.addEventListener('click', () => toggleToday(habit, card));
    attachLongPress(card, () => openHabitActions(habit));
    return card;
  }

  function updateHabitCard(card, habit, tk) {
    const done = habit.done.has(tk);
    const n = currentStreak(habit, tk);
    card.classList.toggle('done', done);
    card.setAttribute('aria-checked', String(done));
    card.setAttribute('aria-label',
      `${habit.name}, heute ${done ? 'erledigt' : 'offen'}, Streak ${plural(n, 'Tag', 'Tage')}`);

    const streak = card.querySelector('.habit-streak');
    if (n === 0) streak.textContent = 'Noch kein Streak – leg los!';
    else if (done) streak.textContent = `🔥 ${plural(n, 'Tag', 'Tage')} in Folge`;
    else streak.textContent = `🔥 ${plural(n, 'Tag', 'Tage')} · heute noch offen`;
    streak.classList.toggle('hot', n > 0 && done);
    streak.classList.toggle('risk', n > 0 && !done);
  }

  function toggleToday(habit, card) {
    checkDayChange();
    const tk = todayKey();
    const nowDone = !habit.done.has(tk);
    setDone(habit, tk, nowDone);
    updateHabitCard(card, habit, tk);
    updateProgress();
    if (nowDone) {
      restartAnimation(card, 'pop');
      const allDone = state.habits.every((hb) => hb.done.has(tk));
      if (allDone && state.habits.length > 1) {
        haptic([15, 60, 25]);
        toast('Alles erledigt für heute 🎉');
      } else {
        haptic(12);
      }
    }
  }

  function updateProgress() {
    const tk = todayKey();
    const total = state.habits.length;
    const done = state.habits.filter((hb) => hb.done.has(tk)).length;
    els.progress.hidden = total === 0;
    els.progressFill.style.width = total ? `${(done / total) * 100}%` : '0%';
    els.progressText.textContent = total && done === total
      ? 'Alles erledigt – stark! 🎉'
      : `${done} von ${total} erledigt`;
  }

  /* ---------- Bildschirm „Verlauf“ ---------- */
  function renderHistory() {
    const today = todayDate();
    const firstMonday = addDays(startOfWeek(today), -7 * (WEEKS - 1));
    const hasHabits = state.habits.length > 0;
    els.historyList.replaceChildren(...state.habits.map((habit) => buildHistoryCard(habit, firstMonday, today)));
    els.historyEmpty.hidden = hasHabits;
    els.historyLegend.hidden = !hasHabits;
    els.historyHint.hidden = !hasHabits;
  }

  function buildHistoryCard(habit, firstMonday, today) {
    const tk = toKey(today);
    const todayIdx = (today.getDay() + 6) % 7;
    const rateValue = h('span', { class: 'rate-value' });
    const sub = h('span', { class: 'hcard-sub' });

    const refreshStats = () => {
      const r = successRate(habit, firstMonday, today);
      rateValue.textContent = r == null ? '–' : `${r} %`;
      const n = currentStreak(habit, tk);
      sub.textContent = n ? `🔥 ${plural(n, 'Tag', 'Tage')} in Folge` : 'Kein aktiver Streak';
    };

    const grid = h('div', { class: 'grid' }, h('span'));
    WEEKDAYS.forEach((d, i) => grid.append(h('span', { class: `dow${i === todayIdx ? ' is-today' : ''}`, text: d })));

    for (let w = 0; w < WEEKS; w++) {
      const monday = addDays(firstMonday, 7 * w);
      grid.append(h('span', { class: 'wk', text: fmtWeek.format(monday) }));
      for (let i = 0; i < 7; i++) {
        const date = addDays(monday, i);
        const k = toKey(date);
        const cell = h('button', { class: 'cell', type: 'button', dataset: { date: k } });
        if (k === tk) cell.classList.add('is-today');

        // Strings im Format YYYY-MM-DD lassen sich direkt vergleichen
        if (k < habit.createdAt || k > tk) {
          cell.disabled = true;
          cell.classList.add('neutral');
          cell.setAttribute('aria-label', `${fmtCell.format(date)}: ${k > tk ? 'in der Zukunft' : 'vor dem Start'}`);
        } else {
          paintCell(cell, habit, k, date, tk);
          cell.addEventListener('click', () => {
            const value = !habit.done.has(k);
            setDone(habit, k, value);
            paintCell(cell, habit, k, date, tk);
            restartAnimation(cell, 'flash');
            if (value) haptic(10);
            refreshStats();
          });
        }
        grid.append(cell);
      }
    }

    refreshStats();
    return h('article', { class: 'hcard', dataset: { id: habit.id } },
      h('div', { class: 'hcard-head' },
        avatar(habit, true),
        h('div', { class: 'hcard-title' },
          h('span', { class: 'hcard-name', text: habit.name }),
          sub),
        h('div', { class: 'rate' }, rateValue, h('span', { class: 'rate-label', text: 'Erfolgsquote' }))),
      grid);
  }

  function paintCell(cell, habit, k, date, tk) {
    const done = habit.done.has(k);
    cell.classList.toggle('done', done);
    cell.classList.toggle('pending', !done && k === tk);
    cell.classList.toggle('missed', !done && k !== tk);
    cell.setAttribute('aria-pressed', String(done));
    cell.setAttribute('aria-label',
      `${habit.name}, ${fmtCell.format(date)}: ${done ? 'erledigt' : k === tk ? 'offen' : 'verpasst'}`);
  }

  /* ---------- Bildschirm „To-dos“ ---------- */
  let todoRenderTimer;

  function renderTodos() {
    clearTimeout(todoRenderTimer);
    const open = state.todos.filter((t) => !t.done);
    const done = state.todos.filter((t) => t.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
    const showDone = readMeta().showDone !== false;

    els.todoCount.textContent = open.length
      ? `${open.length} offen`
      : state.todos.length ? 'Alles erledigt' : 'Deine Aufgaben';
    els.todoList.replaceChildren(...open.map((t) => h('li', {}, buildTodoItem(t))));

    els.todoEmpty.hidden = open.length > 0;
    if (!open.length) {
      const allDone = done.length > 0;
      els.todoEmptyEmoji.textContent = allDone ? '🎉' : '📝';
      els.todoEmptyTitle.textContent = allDone ? 'Alles erledigt' : 'Noch keine To-dos';
      els.todoEmptyText.textContent = allDone ? 'Gönn dir eine Pause.' : 'Tippe oben ein, was du erledigen musst.';
    }

    els.todoDoneSection.hidden = done.length === 0;
    els.todoDoneTitle.textContent = `Erledigt (${done.length})`;
    els.todoDoneToggle.setAttribute('aria-expanded', String(showDone));
    els.todoDoneList.replaceChildren(...(showDone ? done.map((t) => h('li', {}, buildTodoItem(t))) : []));
    els.todoHint.hidden = state.todos.length === 0;
  }

  function buildTodoItem(todo) {
    const item = h('button', { class: `todo${todo.done ? ' done' : ''}`, type: 'button', role: 'checkbox', dataset: { id: todo.id } },
      h('span', { class: 'check', 'aria-hidden': 'true', html: ICON.check }),
      h('span', { class: 'todo-text', text: todo.text }));
    item.setAttribute('aria-checked', String(todo.done));
    item.addEventListener('click', () => toggleTodo(todo, item));
    attachLongPress(item, () => openTodoActions(todo));
    return item;
  }

  function saveTodos() {
    save();
    updateBadge();
  }

  function addTodo(text) {
    const clean = String(text || '').trim().slice(0, 200);
    if (!clean) return false;
    state.todos.push({ id: uid(), text: clean, done: false, createdAt: Date.now(), doneAt: null });
    saveTodos();
    renderTodos();
    return true;
  }

  function toggleTodo(todo, item) {
    todo.done = !todo.done;
    todo.doneAt = todo.done ? Date.now() : null;
    saveTodos();
    item.classList.toggle('done', todo.done);
    item.setAttribute('aria-checked', String(todo.done));
    if (todo.done) {
      restartAnimation(item, 'pop');
      haptic(12);
    }
    // Kurz warten, damit die Animation sichtbar ist, dann in die richtige Liste verschieben
    clearTimeout(todoRenderTimer);
    todoRenderTimer = setTimeout(renderTodos, todo.done ? 650 : 250);
  }

  function openTodoActions(todo) {
    openSheet((close) => h('div', {},
      h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: todo.text })),
      h('div', { class: 'action-group' },
        h('button', { class: 'action', type: 'button', onclick: () => openTodoForm(todo) },
          h('span', { html: ICON.edit }), 'Bearbeiten'),
        h('button', { class: 'action danger', type: 'button', onclick: () => { close(); deleteTodo(todo); } },
          h('span', { html: ICON.trash }), 'Löschen')),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn secondary', type: 'button', text: 'Abbrechen', onclick: close }))),
    { label: 'To-do-Aktionen' });
  }

  function openTodoForm(todo) {
    openSheet((close) => {
      const input = h('input', {
        class: 'field', id: 'todo-edit', type: 'text', maxlength: '200', autocomplete: 'off',
        autocapitalize: 'sentences', enterkeyhint: 'done',
      });
      input.value = todo.text;
      input.addEventListener('input', () => input.classList.remove('invalid'));
      const form = h('form', { novalidate: true },
        h('h2', { class: 'sheet-title', text: 'To-do bearbeiten' }),
        h('label', { class: 'label', for: 'todo-edit', text: 'Was musst du erledigen?' }),
        input,
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn primary', type: 'submit', text: 'Speichern' }),
          h('button', { class: 'btn secondary', type: 'button', text: 'Abbrechen', onclick: close })));
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = input.value.trim().slice(0, 200);
        if (!text) {
          input.classList.add('invalid');
          input.focus();
          return;
        }
        todo.text = text;
        saveTodos();
        close();
        renderTodos();
      });
      return form;
    }, { label: 'To-do bearbeiten' });
  }

  function deleteTodo(todo) {
    const index = state.todos.indexOf(todo);
    if (index < 0) return;
    state.todos.splice(index, 1);
    saveTodos();
    renderTodos();
    toast('To-do gelöscht', {
      label: 'Rückgängig',
      onClick: () => {
        state.todos.splice(Math.min(index, state.todos.length), 0, todo);
        saveTodos();
        renderCurrent();
      },
    });
  }

  function clearDoneTodos() {
    const n = state.todos.filter((t) => t.done).length;
    if (!n) return;
    confirmSheet({
      title: `${plural(n, 'erledigtes To-do', 'erledigte To-dos')} löschen?`,
      message: 'Offene To-dos bleiben erhalten.',
      confirmText: 'Löschen',
      danger: true,
      onConfirm: () => {
        state.todos = state.todos.filter((t) => !t.done);
        saveTodos();
        renderTodos();
        toast('Erledigte gelöscht');
      },
    });
  }

  /* ---------- Zahl am App-Icon (Badging API) ---------- */
  const canBadge = () => 'setAppBadge' in navigator;

  function updateBadge() {
    if (!canBadge()) return;
    const n = state.todos.filter((t) => !t.done).length;
    const p = readMeta().badge && n ? navigator.setAppBadge(n) : navigator.clearAppBadge();
    if (p && p.catch) p.catch(() => {});
  }

  async function setBadgeEnabled(enabled, checkbox) {
    if (enabled && 'Notification' in window && Notification.permission !== 'granted') {
      let perm = 'denied';
      try { perm = await Notification.requestPermission(); } catch { /* nicht unterstützt */ }
      if (perm !== 'granted') {
        checkbox.checked = false;
        toast('Dafür braucht die App die Erlaubnis für Mitteilungen');
        return;
      }
    }
    writeMeta({ badge: enabled });
    updateBadge();
    toast(enabled ? 'Zahl am App-Icon ist an' : 'Zahl am App-Icon ist aus');
  }

  /* ---------- Bottom Sheets ---------- */
  let activeSheet = null;

  function openSheet(build, { label } = {}) {
    if (activeSheet) activeSheet.close();
    const prevFocus = document.activeElement;
    let closed = false;
    const panel = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': label || 'Dialog' });
    const backdrop = h('div', { class: 'sheet-backdrop' });
    const layer = h('div', { class: 'sheet-layer' }, backdrop, panel);

    const api = {
      close() {
        if (closed) return;
        closed = true;
        if (activeSheet === api) {
          activeSheet = null;
          document.body.classList.remove('sheet-open');
        }
        layer.classList.remove('open');
        const remove = () => layer.remove();
        layer.addEventListener('transitionend', remove, { once: true });
        setTimeout(remove, 450);
        if (prevFocus && document.contains(prevFocus) && !activeSheet) prevFocus.focus({ preventScroll: true });
      },
    };

    panel.append(h('div', { class: 'sheet-handle', 'aria-hidden': 'true' }), build(api.close));
    backdrop.addEventListener('click', api.close);

    // Nach einem Langdruck erzeugt das Loslassen des Fingers noch einen Klick.
    // Der darf weder das Sheet schließen noch einen Button darin auslösen:
    // Klicks zählen nur, wenn die Berührung auch im Sheet begonnen hat.
    let armed = false;
    layer.addEventListener('pointerdown', () => { armed = true; }, true);
    layer.addEventListener('click', (e) => {
      if (!armed && e.detail !== 0) { // detail 0 = per Tastatur ausgelöst
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
    document.body.append(layer);
    document.body.classList.add('sheet-open');
    activeSheet = api;
    layer.getBoundingClientRect(); // Reflow, damit die Einblend-Animation startet
    layer.classList.add('open');

    const auto = panel.querySelector('[data-autofocus]');
    if (auto) auto.focus({ preventScroll: true });
    else panel.setAttribute('tabindex', '-1');
    return api;
  }

  function confirmSheet({ title, message, confirmText, danger = false, onConfirm }) {
    openSheet((close) => h('div', {},
      h('h2', { class: 'sheet-title', text: title }),
      message ? h('p', { class: 'sheet-text', text: message }) : null,
      h('div', { class: 'btn-row' },
        h('button', {
          class: `btn ${danger ? 'danger' : 'primary'}`, type: 'button', text: confirmText,
          onclick: () => { close(); onConfirm(); },
        }),
        h('button', { class: 'btn secondary', type: 'button', text: 'Abbrechen', onclick: close }))),
    { label: title });
  }

  /* ---------- Habit anlegen / bearbeiten ---------- */
  function openHabitForm(habit = null) {
    const isEdit = Boolean(habit);
    openSheet((close) => {
      const nameInput = h('input', {
        class: 'field', id: 'habit-name', type: 'text', maxlength: '60', autocomplete: 'off',
        autocapitalize: 'sentences', enterkeyhint: 'done', placeholder: 'z. B. 10 Minuten lesen',
        'data-autofocus': isEdit ? null : true,
      });
      nameInput.value = habit ? habit.name : '';
      nameInput.addEventListener('input', () => nameInput.classList.remove('invalid'));

      const emojiInput = h('input', {
        class: 'field emoji-field', id: 'habit-emoji', type: 'text', autocomplete: 'off',
        placeholder: '🙂', 'aria-label': 'Eigenes Emoji eingeben',
      });
      emojiInput.value = habit ? habit.emoji : '';

      const picks = h('div', { class: 'emoji-picks', role: 'group', 'aria-label': 'Emoji auswählen' },
        h('button', { class: 'emoji-pick none', type: 'button', text: 'Keins', dataset: { emoji: '' } }),
        QUICK_EMOJIS.map((e) => h('button', { class: 'emoji-pick', type: 'button', text: e, dataset: { emoji: e } })));

      const sync = () => {
        for (const b of picks.children) {
          const sel = b.dataset.emoji === emojiInput.value;
          b.classList.toggle('selected', sel);
          b.setAttribute('aria-pressed', String(sel));
        }
      };
      picks.addEventListener('click', (e) => {
        const b = e.target.closest('.emoji-pick');
        if (!b) return;
        emojiInput.value = b.dataset.emoji;
        sync();
      });
      emojiInput.addEventListener('input', (e) => {
        if (e.isComposing) return;
        emojiInput.value = lastGrapheme(emojiInput.value);
        sync();
      });
      sync();

      const form = h('form', { novalidate: true },
        h('h2', { class: 'sheet-title', text: isEdit ? 'Habit bearbeiten' : 'Neuer Habit' }),
        h('label', { class: 'label', for: 'habit-name', text: 'Name' }),
        nameInput,
        h('label', { class: 'label', for: 'habit-emoji', text: 'Emoji (optional)' }),
        h('div', { class: 'emoji-row' }, emojiInput, picks),
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn primary', type: 'submit', text: isEdit ? 'Speichern' : 'Hinzufügen' }),
          h('button', { class: 'btn secondary', type: 'button', text: 'Abbrechen', onclick: close })));

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = nameInput.value.trim().slice(0, 60);
        if (!name) {
          nameInput.classList.add('invalid');
          nameInput.focus();
          return;
        }
        const emoji = lastGrapheme(emojiInput.value);
        if (isEdit) {
          habit.name = name;
          habit.emoji = emoji;
          save();
          toast('Gespeichert');
        } else {
          state.habits.push({ id: uid(), name, emoji, createdAt: todayKey(), done: new Set() });
          save();
          requestPersistentStorage();
          toast('Habit hinzugefügt');
        }
        close();
        renderCurrent();
      });
      return form;
    }, { label: isEdit ? 'Habit bearbeiten' : 'Neuer Habit' });
  }

  function openHabitActions(habit) {
    const idx = state.habits.indexOf(habit);
    if (idx < 0) return;
    openSheet((close) => h('div', {},
      h('div', { class: 'sheet-head' }, avatar(habit, true), h('h2', { class: 'sheet-title', text: habit.name })),
      h('div', { class: 'action-group' },
        h('button', { class: 'action', type: 'button', onclick: () => openHabitForm(habit) },
          h('span', { html: ICON.edit }), 'Bearbeiten'),
        h('button', { class: 'action', type: 'button', disabled: idx === 0, onclick: () => { close(); moveHabit(habit, -1); } },
          h('span', { html: ICON.up }), 'Nach oben'),
        h('button', { class: 'action', type: 'button', disabled: idx === state.habits.length - 1, onclick: () => { close(); moveHabit(habit, 1); } },
          h('span', { html: ICON.down }), 'Nach unten'),
        h('button', { class: 'action danger', type: 'button', onclick: () => confirmDelete(habit) },
          h('span', { html: ICON.trash }), 'Löschen')),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn secondary', type: 'button', text: 'Abbrechen', onclick: close }))),
    { label: `Aktionen für ${habit.name}` });
  }

  function moveHabit(habit, dir) {
    const i = state.habits.indexOf(habit);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= state.habits.length) return;
    [state.habits[i], state.habits[j]] = [state.habits[j], state.habits[i]];
    save();
    renderCurrent();
  }

  function confirmDelete(habit) {
    confirmSheet({
      title: `„${habit.name}“ löschen?`,
      message: 'Der Habit und sein gesamter Verlauf werden dauerhaft gelöscht. Das kann nicht rückgängig gemacht werden.',
      confirmText: 'Löschen',
      danger: true,
      onConfirm: () => {
        state.habits = state.habits.filter((hb) => hb !== habit);
        save();
        renderCurrent();
        haptic(20);
        toast('Habit gelöscht');
      },
    });
  }

  /* ---------- Einstellungen & Backup ---------- */
  function lastExportText() {
    const { lastExport } = readMeta();
    return `Letztes Backup: ${lastExport ? fmtDateTime.format(new Date(lastExport)) : 'noch keins'}`;
  }

  function openSettings() {
    openSheet((close) => {
      const lastExport = h('p', { class: 'small muted note', text: lastExportText() });
      return h('div', {},
        h('h2', { class: 'sheet-title', text: 'Einstellungen' }),
        h('h3', { class: 'section-title', text: 'Backup' }),
        h('p', { class: 'small muted note', text: 'Deine Daten liegen nur auf diesem Gerät. Wenn du die App löschst oder Browserdaten entfernst, sind sie weg – sichere sie deshalb ab und zu als Datei.' }),
        h('div', { class: 'action-group', style: 'margin-top:12px' },
          h('button', { class: 'action', type: 'button', onclick: () => exportData().then(() => { lastExport.textContent = lastExportText(); }) },
            h('span', { html: ICON.download }), 'Daten exportieren (JSON)'),
          h('button', { class: 'action', type: 'button', onclick: () => els.importInput.click() },
            h('span', { html: ICON.upload }), 'Daten importieren')),
        lastExport,
        canBadge() ? badgeSettings() : null,
        h('h3', { class: 'section-title', text: 'Über' }),
        h('p', { class: 'small muted note', text: `Habits ${APP_VERSION} · ${plural(state.habits.length, 'Habit', 'Habits')} · ${plural(state.todos.length, 'To-do', 'To-dos')} · kein Konto, kein Server, funktioniert offline.` }),
        h('div', { class: 'btn-row' }, h('button', { class: 'btn secondary', type: 'button', text: 'Fertig', onclick: close })));
    }, { label: 'Einstellungen' });
  }

  function badgeSettings() {
    const checkbox = h('input', { class: 'switch', type: 'checkbox', role: 'switch', id: 'badge-switch' });
    checkbox.checked = Boolean(readMeta().badge);
    checkbox.addEventListener('change', () => setBadgeEnabled(checkbox.checked, checkbox));
    return h('div', {},
      h('h3', { class: 'section-title', text: 'App-Icon' }),
      h('div', { class: 'action-group' },
        h('label', { class: 'switch-row', for: 'badge-switch' },
          h('span', { text: 'Offene To-dos als Zahl am App-Icon' }), checkbox)),
      h('p', { class: 'small muted note', text: 'Auf dem iPhone fragt iOS dafür nach der Erlaubnis für Mitteilungen. Die App schickt dir trotzdem keine Mitteilungen.' }));
  }

  const isIOS = () =>
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  async function exportData() {
    const data = { ...serialize(), exportedAt: new Date().toISOString() };
    const json = JSON.stringify(data, null, 2);
    const filename = `habits-backup-${todayKey()}.json`;
    const file = new File([json], filename, { type: 'application/json' });

    // iPhone/iPad: Teilen-Menü („In Dateien sichern“) funktioniert in der Homebildschirm-App zuverlässiger
    if (isIOS() && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Habits-Backup' });
        writeMeta({ lastExport: Date.now() });
        toast('Backup exportiert');
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return; // Nutzer hat abgebrochen
        // sonst: normaler Download als Fallback
      }
    }

    const url = URL.createObjectURL(file);
    const a = h('a', { href: url, download: filename, style: 'display:none' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    writeMeta({ lastExport: Date.now() });
    toast('Backup gespeichert');
  }

  async function handleImportFile() {
    const file = els.importInput.files && els.importInput.files[0];
    els.importInput.value = '';
    if (!file) return;
    let imported;
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error('zu groß');
      imported = normalizeData(JSON.parse(await file.text()));
    } catch (err) {
      console.warn(err);
      toast('Die Datei ist kein gültiges Habits-Backup');
      return;
    }
    const days = imported.habits.reduce((sum, hb) => sum + hb.done.size, 0);
    // Ältere Backups ohne To-dos: vorhandene To-dos behalten
    const todoText = imported.hasTodos
      ? ` und ${plural(imported.todos.length, 'To-do', 'To-dos')}`
      : '';
    const keepText = imported.hasTodos ? '' : ' Deine To-dos bleiben erhalten (die Datei enthält keine).';
    confirmSheet({
      title: 'Backup importieren?',
      message: `Die Datei enthält ${plural(imported.habits.length, 'Habit', 'Habits')} mit ${plural(days, 'erledigten Tag', 'erledigten Tagen')}${todoText}. ` +
        `Deine aktuellen Daten werden dabei ersetzt.${keepText}`,
      confirmText: 'Importieren & ersetzen',
      onConfirm: () => {
        state = { habits: imported.habits, todos: imported.hasTodos ? imported.todos : state.todos };
        save();
        updateBadge();
        renderCurrent();
        toast('Backup importiert');
      },
    });
  }

  function requestPersistentStorage() {
    // Bittet den Browser, die Daten nicht automatisch zu löschen (wo unterstützt)
    try {
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    } catch { /* nicht unterstützt */ }
  }

  /* ---------- Tabs ---------- */
  let currentTab = 'today';
  const scrollPos = { today: 0, history: 0, todos: 0 };

  function showTab(name) {
    if (name !== currentTab) scrollPos[currentTab] = window.scrollY;
    currentTab = name;
    els.viewToday.hidden = name !== 'today';
    els.viewHistory.hidden = name !== 'history';
    els.viewTodos.hidden = name !== 'todos';
    for (const t of els.tabs) t.setAttribute('aria-selected', String(t.dataset.tab === name));
    renderCurrent();
    window.scrollTo(0, scrollPos[name] || 0);
  }

  function renderCurrent() {
    if (currentTab === 'history') renderHistory();
    else if (currentTab === 'todos') renderTodos();
    else renderToday();
  }

  /* ---------- Tageswechsel um Mitternacht (lokale Zeit) ---------- */
  let currentDay = todayKey();

  function checkDayChange() {
    const k = todayKey();
    if (k !== currentDay) {
      currentDay = k;
      renderCurrent(); // neuer Tag → alle Häkchen für „heute“ sind wieder leer
    }
  }

  function scheduleMidnight() {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
    setTimeout(() => {
      checkDayChange();
      scheduleMidnight();
    }, Math.max(1000, next - now));
  }

  /* ---------- Tastatur auf dem Handy: Sheet darüber halten ---------- */
  function trackKeyboard() {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => {
      const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      document.documentElement.style.setProperty('--kb', `${Math.round(kb)}px`);
    };
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
  }

  /* ---------- Service Worker (Offline & Installation) ---------- */
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('Service Worker nicht registriert:', err));
    });
  }

  /* ---------- Start ---------- */
  let els;

  function init() {
    els = {
      todayDate: document.getElementById('today-date'),
      habitList: document.getElementById('habit-list'),
      todayEmpty: document.getElementById('today-empty'),
      todayHint: document.getElementById('today-hint'),
      progress: document.getElementById('today-progress'),
      progressFill: document.getElementById('progress-fill'),
      progressText: document.getElementById('progress-text'),
      historyList: document.getElementById('history-list'),
      historyEmpty: document.getElementById('history-empty'),
      historyLegend: document.getElementById('history-legend'),
      historyHint: document.getElementById('history-hint'),
      viewToday: document.getElementById('view-today'),
      viewHistory: document.getElementById('view-history'),
      viewTodos: document.getElementById('view-todos'),
      todoCount: document.getElementById('todo-count'),
      todoForm: document.getElementById('todo-add-form'),
      todoInput: document.getElementById('todo-input'),
      todoList: document.getElementById('todo-list'),
      todoEmpty: document.getElementById('todo-empty'),
      todoEmptyEmoji: document.getElementById('todo-empty-emoji'),
      todoEmptyTitle: document.getElementById('todo-empty-title'),
      todoEmptyText: document.getElementById('todo-empty-text'),
      todoDoneSection: document.getElementById('todo-done-section'),
      todoDoneToggle: document.getElementById('todo-done-toggle'),
      todoDoneTitle: document.getElementById('todo-done-title'),
      todoDoneList: document.getElementById('todo-done-list'),
      todoClearDone: document.getElementById('todo-clear-done'),
      todoHint: document.getElementById('todo-hint'),
      tabs: document.querySelectorAll('.tab'),
      toast: document.getElementById('toast'),
      importInput: document.getElementById('import-file'),
    };

    // Statische Icons einsetzen
    document.querySelectorAll('[data-action="settings"]').forEach((b) => { b.innerHTML = ICON.settings; });
    document.querySelectorAll('.icon-btn[data-action="add"]').forEach((b) => { b.innerHTML = ICON.plus; });
    document.querySelectorAll('[data-icon]').forEach((s) => { s.innerHTML = ICON[s.dataset.icon]; });

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      if (btn.dataset.action === 'add') openHabitForm();
      else if (btn.dataset.action === 'settings') openSettings();
    });
    for (const t of els.tabs) t.addEventListener('click', () => showTab(t.dataset.tab));
    els.importInput.addEventListener('change', handleImportFile);

    els.todoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (addTodo(els.todoInput.value)) haptic(8);
      els.todoInput.value = '';
      els.todoInput.focus(); // Tastatur offen lassen für das nächste To-do
    });
    els.todoDoneToggle.addEventListener('click', () => {
      writeMeta({ showDone: readMeta().showDone === false });
      renderTodos();
    });
    els.todoClearDone.addEventListener('click', clearDoneTodos);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && activeSheet) activeSheet.close();
    });
    // Aktiviert :active-Styles in iOS-Safari
    document.addEventListener('touchstart', () => {}, { passive: true });

    // Tageswechsel erkennen – auch wenn die App im Hintergrund war
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDayChange(); });
    window.addEventListener('focus', checkDayChange);
    window.addEventListener('pageshow', checkDayChange);
    setInterval(checkDayChange, 30 * 1000);
    scheduleMidnight();

    // Änderungen aus einem anderen Tab übernehmen
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) {
        load();
        renderCurrent();
      }
    });

    trackKeyboard();
    load();

    // Direktlinks, z. B. aus dem App-Icon-Menü auf Android: ?add=todo oder ?tab=history
    const params = new URLSearchParams(location.search);
    const startTab = params.get('add') === 'todo' ? 'todos' : params.get('tab');
    if (startTab === 'todos' || startTab === 'history') showTab(startTab);
    else renderToday();
    if (params.get('add') === 'todo') els.todoInput.focus();
    if (location.search) history.replaceState(null, '', location.pathname);

    updateBadge();
    registerServiceWorker();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
