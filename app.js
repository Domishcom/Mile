/* Mile — interfejs aplikacji (widoki, arkusze, interakcje). */
(function () {
  "use strict";
  if (typeof window === "undefined" || typeof document === "undefined") return;

  var Core = window.Core;
  var STORAGE_KEY = "mile.state.v1";

  var PALETTE = {
    amber: { name: "Bursztyn", main: "#fbbf24", light: "#fde68a", rgb: "251,191,36" },
    violet: { name: "Fiolet", main: "#a78bfa", light: "#c4b5fd", rgb: "167,139,250" },
    pink: { name: "Róż", main: "#f472b6", light: "#f9a8d4", rgb: "244,114,182" },
    blue: { name: "Błękit", main: "#60a5fa", light: "#93c5fd", rgb: "96,165,250" },
    green: { name: "Zieleń", main: "#34d399", light: "#6ee7b7", rgb: "52,211,153" },
    cyan: { name: "Turkus", main: "#22d3ee", light: "#67e8f9", rgb: "34,211,238" },
    orange: { name: "Pomarańcz", main: "#fb923c", light: "#fdba74", rgb: "251,146,60" },
    red: { name: "Czerwień", main: "#f87171", light: "#fca5a5", rgb: "248,113,113" }
  };
  var COLOR_KEYS = ["amber", "violet", "pink", "blue", "green", "cyan", "orange", "red"];
  var EMOJIS = ["🏃", "🇬🇧", "📱", "📚", "💪", "🧘", "💧", "🥗", "😴", "✍️", "🎯", "🎸", "🚴", "🏊", "🧠", "💊", "🧹", "💰", "🔥", "⭐"];

  var MONTHS = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];
  var MONTHS_GEN = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
  var WEEKDAYS_LONG = ["poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota", "niedziela"];
  var WEEKDAYS_SHORT = ["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"];

  var SVG_OPEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var ICONS = {
    check: SVG_OPEN + '<path d="M5 12.6l4.3 4.3L19 7.4" stroke-width="2.8"/></svg>',
    plus: SVG_OPEN + '<path d="M12 5v14M5 12h14" stroke-width="2.2"/></svg>',
    close: SVG_OPEN + '<path d="M6 6l12 12M18 6L6 18" stroke-width="2.2"/></svg>',
    chevronRight: SVG_OPEN + '<path d="M9 5l7 7-7 7" stroke-width="2.2"/></svg>',
    chevronLeft: SVG_OPEN + '<path d="M15 5l-7 7 7 7" stroke-width="2.2"/></svg>',
    edit: SVG_OPEN + '<g stroke-width="1.9"><path d="M4.5 19.5l4.3-.9L19.3 8.1a1.9 1.9 0 0 0-2.7-2.7L6.1 15.9l-1.6 3.6z"/><path d="M14.3 7.7l2.7 2.7"/></g></svg>',
    trash: SVG_OPEN + '<path d="M4 7h16M9.5 7V4.6h5V7M6.6 7l.9 12.4h9l.9-12.4M10 11v5M14 11v5" stroke-width="1.9"/></svg>',
    today: SVG_OPEN + '<g stroke-width="1.9"><circle cx="12" cy="12" r="8.6"/><path d="M8.2 12.4l2.6 2.6 5.1-5.5"/></g></svg>',
    calendar: SVG_OPEN + '<g stroke-width="1.9"><rect x="3.6" y="5.2" width="16.8" height="15.2" rx="3.2"/><path d="M3.6 9.8h16.8M8.2 3.2v3.8M15.8 3.2v3.8"/><path d="M8 13.6h.01M12 13.6h.01M16 13.6h.01M8 17h.01M12 17h.01" stroke-width="2.4"/></g></svg>',
    tasks: SVG_OPEN + '<path d="M8.5 6.5h11M8.5 12h11M8.5 17.5h11M4.3 6.5h.01M4.3 12h.01M4.3 17.5h.01" stroke-width="2"/></svg>',
    info: SVG_OPEN + '<circle cx="12" cy="12" r="8.6" stroke-width="2"/><path d="M12 11v5.2" stroke-width="2"/><path d="M12 7.6h.01" stroke-width="2.8"/></svg>'
  };

  /* ---------- pomocnicze ---------- */

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  // 1 dzień, 2 dni, 5 dni, 21 dni...
  function daysWord(n) {
    return n === 1 ? "dzień" : "dni";
  }

  function formatNum(n) {
    if (typeof n !== "number" || !isFinite(n)) return "";
    return (Math.round(n * 100) / 100).toString().replace(".", ",");
  }

  function colorVars(task) {
    var c = PALETTE[task.color] || PALETTE.blue;
    return "--c:" + c.main + ";--c-light:" + c.light + ";--c-rgb:" + c.rgb + ";";
  }

  function targetText(task) {
    if (task.target == null) return "";
    return formatNum(task.target) + (task.unit ? " " + task.unit : "");
  }

  function valueText(task, value) {
    if (value == null) return "";
    return formatNum(value) + (task.unit ? " " + task.unit : "");
  }

  function dateTitle(key) {
    var d = Core.fromKey(key);
    return WEEKDAYS_LONG[Core.weekdayIndex(key)] + ", " + d.getDate() + " " + MONTHS_GEN[d.getMonth()] + " " + d.getFullYear();
  }

  /* ---------- stan ---------- */

  function sanitizeHistory(history, createdAt, today) {
    var out = {};
    if (!history || typeof history !== "object") return out;
    Object.keys(history).forEach(function (k) {
      if (!Core.isValidKey(k) || k > today || (createdAt && k < createdAt)) return;
      var rec = history[k];
      var clean = {};
      if (rec && typeof rec === "object" && typeof rec.value === "number" && isFinite(rec.value) && rec.value >= 0) {
        clean.value = Math.round(rec.value * 100) / 100;
      }
      out[k] = clean;
    });
    return out;
  }

  function loadState() {
    var today = Core.todayKey();
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return Core.createState(today);
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.tasks)) return Core.createState(today);
      var tasks = parsed.tasks.filter(function (t) {
        return t && typeof t.id === "string" && t.id && typeof t.name === "string" && t.name.trim();
      }).map(function (t) {
        var createdAt = Core.isValidKey(t.createdAt) && t.createdAt <= today ? t.createdAt : today;
        return {
          id: t.id,
          name: String(t.name).slice(0, 40),
          emoji: typeof t.emoji === "string" && t.emoji.trim() ? t.emoji.trim() : "🎯",
          color: PALETTE[t.color] ? t.color : "blue",
          unit: typeof t.unit === "string" ? t.unit.slice(0, 12) : "",
          target: typeof t.target === "number" && isFinite(t.target) && t.target > 0 ? t.target : null,
          perWeek: Core.clampPerWeek(t.perWeek),
          createdAt: createdAt,
          history: sanitizeHistory(t.history, createdAt, today)
        };
      });
      var seen = {};
      if (parsed.seen && typeof parsed.seen === "object") {
        Object.keys(parsed.seen).forEach(function (k) {
          if (parsed.seen[k]) seen[k] = true;
        });
      }
      return { version: 1, tasks: tasks, seen: seen, createdAt: Core.isValidKey(parsed.createdAt) ? parsed.createdAt : today };
    } catch (e) {
      return Core.createState(today);
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      toast("Nie udało się zapisać danych");
    }
  }

  function getTask(id) {
    for (var i = 0; i < state.tasks.length; i++) if (state.tasks[i].id === id) return state.tasks[i];
    return null;
  }

  var state = loadState();
  var ui = {
    tab: "today",
    calYear: null,
    calMonth: null,
    calFilter: "all",
    overlay: null,
    form: null,
    lastToday: Core.todayKey()
  };
  var toastTimer = null;

  /* ---------- komunikaty ---------- */

  function toast(msg) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("is-show");
    }, 1900);
  }

  /* ---------- widok: Dziś ---------- */

  function viewToday(today) {
    var ov = Core.overall(state, today);
    var total = state.tasks.length;
    var ringR = 34;
    var ringC = 2 * Math.PI * ringR;
    var pct = total > 0 ? Math.min(1, ov.todayCount / total) : 0;
    var html = "";
    html += '<header class="top">'
      + '<div><div class="brand"><span class="brand-mark">' + ICONS.check + '</span><span class="brand-name">Mile</span></div>'
      + '<div class="today-date">' + esc(dateTitle(today)) + '</div></div>'
      + '<button type="button" class="icon-btn" data-action="open-help" aria-label="Jak liczę dni i serie?">?</button>'
      + '</header>';
    html += '<section class="hero">'
      + '<div class="hero-copy"><div class="hero-kicker">Wspólny licznik</div>'
      + '<div class="hero-num">' + ov.totalDays + '</div>'
      + '<div class="hero-label">' + daysWord(ov.totalDays) + ' z aktywnością</div></div>'
      + '<div class="hero-ring" role="img" aria-label="Dziś zrobione ' + ov.todayCount + ' z ' + total + ' zadań">'
      + '<svg class="ring-svg" viewBox="0 0 84 84" aria-hidden="true">'
      + '<defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a78bfa"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs>'
      + '<circle class="ring-bg" cx="42" cy="42" r="' + ringR + '"/>'
      + (pct > 0 ? '<circle class="ring-fg" cx="42" cy="42" r="' + ringR + '" stroke-dasharray="' + ringC.toFixed(1) + '" stroke-dashoffset="' + (ringC * (1 - pct)).toFixed(1) + '" transform="rotate(-90 42 42)"/>' : '')
      + '</svg><div class="ring-center"><div class="ring-num">' + ov.todayCount + '/' + total + '</div><div class="ring-cap">dziś</div></div></div>'
      + '</section>';
    html += '<div class="section-head"><h2>Twoje zadania</h2>'
      + '<button type="button" class="add-btn" data-action="open-add">' + ICONS.plus + '<span>Dodaj</span></button></div>';
    if (total === 0) {
      html += '<div class="empty"><div class="empty-emoji">🌱</div><div class="empty-title">Brak zadań</div>'
        + '<p>Dodaj pierwsze zadanie, a Mile zacznie liczyć Twoje dni i serie.</p>'
        + '<button type="button" class="btn btn-primary" data-action="open-add">Dodaj zadanie</button></div>';
    } else {
      html += '<div class="task-list">' + state.tasks.map(function (t) {
        return taskCard(t, today);
      }).join("") + '</div>';
    }
    return html;
  }

  function taskCard(task, today) {
    var ev = Core.evaluateTask(task, today);
    var target = targetText(task);
    var vText = ev.todayDone ? valueText(task, ev.todayValue) : "";
    var todayIdx = Core.weekdayIndex(today);
    var strip = ev.week.map(function (d, i) {
      var s = d.status || "future";
      return '<div class="wd wd-' + s + (i === todayIdx ? " is-today" : "") + '"><span class="wd-lbl">' + WEEKDAYS_SHORT[i] + '</span><span class="wd-dot"></span></div>';
    }).join("");
    var meta = '<span class="meta-item meta-week">Ten tydzień: <b>' + ev.weekDone + "/" + task.perWeek + '</b></span>';
    if (target) meta += '<span class="meta-sep">•</span><span class="meta-item">Cel: ' + esc(target) + '</span>';
    if (vText) meta += '<span class="meta-sep">•</span><span class="meta-item meta-value">' + esc(vText) + '</span>';
    return '<article class="task-card' + (ev.todayDone ? " is-done" : "") + '" style="' + colorVars(task) + '">'
      + '<button type="button" class="check" data-action="toggle" data-id="' + esc(task.id) + '" aria-pressed="' + (ev.todayDone ? "true" : "false") + '" aria-label="' + (ev.todayDone ? "Cofnij: " : "Odhacz: ") + esc(task.name) + '">' + ICONS.check + '</button>'
      + '<div class="task-main" role="button" tabindex="0" data-action="open-task" data-id="' + esc(task.id) + '" aria-label="Szczegóły zadania: ' + esc(task.name) + '">'
      + '<div class="task-top"><div class="task-name"><span class="task-emoji" aria-hidden="true">' + esc(task.emoji) + '</span><span>' + esc(task.name) + '</span></div>'
      + '<div class="streak' + (ev.streak > 0 ? " is-on" : "") + '"><span class="streak-flame" aria-hidden="true">🔥</span><span>' + ev.streak + '</span></div></div>'
      + '<div class="week" aria-hidden="true">' + strip + '</div>'
      + '<div class="task-meta">' + meta + '</div>'
      + '</div></article>';
  }

  /* ---------- widok: Zadania ---------- */

  function viewTasks(today) {
    var ov = Core.overall(state, today);
    var html = '<header class="page-head"><h1>Zadania</h1><p class="page-sub">Dodawaj, edytuj i usuwaj — to Ty ustalasz zasady.</p></header>';
    if (state.tasks.length === 0) {
      html += '<div class="empty"><div class="empty-emoji">🌱</div><div class="empty-title">Brak zadań</div>'
        + '<p>Dodaj pierwsze zadanie, żeby zacząć liczyć dni.</p>'
        + '<button type="button" class="btn btn-primary" data-action="open-add">Dodaj zadanie</button></div>';
    } else {
      html += '<div class="manage-list">' + state.tasks.map(function (t) {
        var ev = Core.evaluateTask(t, today);
        var target = targetText(t);
        return '<button type="button" class="manage-row" data-action="open-task" data-id="' + esc(t.id) + '" style="' + colorVars(t) + '">'
          + '<span class="manage-emoji">' + esc(t.emoji) + '</span>'
          + '<span class="manage-text"><span class="manage-name">' + esc(t.name) + '</span><span class="manage-sub">' + t.perWeek + " " + daysWord(t.perWeek) + ' w tygodniu' + (target ? " • cel: " + esc(target) : "") + '</span></span>'
          + '<span class="manage-streak">🔥 ' + ev.streak + '</span><span class="manage-chev">' + ICONS.chevronRight + '</span></button>';
      }).join("") + '</div>'
        + '<button type="button" class="btn btn-dashed" data-action="open-add">' + ICONS.plus + ' Dodaj zadanie</button>';
    }
    var shared = Core.SHARED_DAY_MILESTONES.map(function (n) {
      var on = ov.totalDays >= n;
      return '<span class="badge' + (on ? " is-on" : "") + '" title="' + n + ' wspólnych dni">' + (on ? "🎉 " : "") + n + " " + daysWord(n) + '</span>';
    }).join("");
    html += '<section class="panel" style="--c-rgb:139,124,255"><div class="label">🎉 Wspólne dni — osiągnięcia</div><div class="badge-list">' + shared + '</div></section>';
    html += '<div class="about-card"><div class="about-title">Twoje dane zostają na tym telefonie</div>'
      + '<p>Mile nie ma konta ani chmury — wszystko zapisuje się tylko w tej przeglądarce. Wyczyszczenie danych witryny lub usunięcie aplikacji skasuje historię.</p></div>';
    html += '<button type="button" class="btn btn-danger-ghost" data-action="ask-reset">Reset danych</button>';
    return html;
  }

  function viewTabbar() {
    var tabs = [
      { id: "today", label: "Dziś", icon: ICONS.today },
      { id: "calendar", label: "Kalendarz", icon: ICONS.calendar },
      { id: "tasks", label: "Zadania", icon: ICONS.tasks }
    ];
    return tabs.map(function (t) {
      var active = ui.tab === t.id;
      return '<button type="button" class="tab' + (active ? " is-active" : "") + '" data-action="tab" data-tab="' + t.id + '" aria-current="' + (active ? "page" : "false") + '">' + t.icon + '<span>' + t.label + '</span></button>';
    }).join("");
  }

  function render() {
    var today = Core.todayKey();
    var html;
    if (ui.tab === "calendar") html = viewCalendar(today);
    else if (ui.tab === "tasks") html = viewTasks(today);
    else html = viewToday(today);
    document.getElementById("view").innerHTML = html;
    document.getElementById("tabbar").innerHTML = viewTabbar();
  }

  /* ---------- widok: Kalendarz ---------- */

  function calendarFilterTask() {
    if (ui.calFilter === "all") return null;
    var t = getTask(ui.calFilter);
    if (!t) ui.calFilter = "all";
    return t || null;
  }

  function calChip(filter, label, task, active) {
    var style = task ? colorVars(task) : "--c:#8b7cff;--c-light:#c4b5fd;--c-rgb:139,124,255;";
    return '<button type="button" class="chip' + (active ? " is-active" : "") + '" data-action="cal-filter" data-filter="' + esc(filter) + '" style="' + style + '" aria-pressed="' + (active ? "true" : "false") + '">' + esc(label) + '</button>';
  }

  function viewCalendar(today) {
    var t0 = Core.fromKey(today);
    if (ui.calYear == null) {
      ui.calYear = t0.getFullYear();
      ui.calMonth = t0.getMonth();
    }
    var y = ui.calYear, m = ui.calMonth;
    var isCur = y === t0.getFullYear() && m === t0.getMonth();
    var filterTask = calendarFilterTask();
    var ov = Core.overall(state, today);
    var html = '<header class="page-head"><h1>Kalendarz</h1><p class="page-sub">Historia jest tylko do wglądu — przeszłych dni nie można zmieniać.</p></header>';
    html += '<div class="chips-row" aria-label="Filtr zadań">'
      + calChip("all", "Wszystkie", null, !filterTask)
      + state.tasks.map(function (t) {
        return calChip(t.id, t.emoji + " " + t.name, t, !!filterTask && filterTask.id === t.id);
      }).join("")
      + '</div>';
    html += '<div class="cal-nav"><button type="button" class="icon-btn" data-action="cal-prev" aria-label="Poprzedni miesiąc">' + ICONS.chevronLeft + '</button>'
      + '<div class="cal-title">' + MONTHS[m] + " " + y + '</div>'
      + '<button type="button" class="icon-btn" data-action="cal-next" aria-label="Następny miesiąc"' + (isCur ? " disabled" : "") + '>' + ICONS.chevronRight + '</button></div>';
    html += '<div class="cal-grid cal-head" aria-hidden="true">' + WEEKDAYS_SHORT.map(function (w) {
      return '<div class="cal-wd">' + w + '</div>';
    }).join("") + '</div>';
    var firstKey = y + "-" + Core.pad2(m + 1) + "-01";
    var firstWd = Core.weekdayIndex(firstKey);
    var dim = Core.daysInMonth(y, m);
    var cells = [];
    for (var i = 0; i < firstWd; i++) cells.push('<div class="cal-cell is-empty" aria-hidden="true"></div>');
    for (var day = 1; day <= dim; day++) {
      var key = y + "-" + Core.pad2(m + 1) + "-" + Core.pad2(day);
      cells.push(calCell(key, day, today, filterTask, ov));
    }
    html += '<div class="cal-grid' + (filterTask ? " is-task" : "") + '"' + (filterTask ? ' style="' + colorVars(filterTask) + '"' : '') + '>' + cells.join("") + '</div>';
    if (filterTask) {
      html += '<div class="cal-legend"><span><i class="lg lg-done"></i>zrobione</span><span><i class="lg lg-free"></i>wolne</span><span><i class="lg lg-missed"></i>pominięte</span><span><i class="lg lg-none"></i>poza grą</span></div>';
    } else {
      var prefix = y + "-" + Core.pad2(m + 1);
      var active = Object.keys(ov.byDate).filter(function (k) {
        return k.indexOf(prefix) === 0;
      }).length;
      html += '<div class="cal-summary">Dni z aktywnością w tym miesiącu: <b>' + active + '</b></div>';
    }
    html += '<div class="cal-tip">Dotknij dnia, żeby zobaczyć szczegóły.</div>';
    return html;
  }

  function calCell(key, day, today, filterTask, ov) {
    var cls = "cal-cell";
    var inner = '<span class="cal-num">' + day + '</span>';
    var label = day + " " + MONTHS_GEN[Core.fromKey(key).getMonth()];
    if (filterTask) {
      var status = Core.taskDayStatus(filterTask, key, today);
      cls += status ? " s-" + status : " is-dim";
      if (key === today) cls += " is-today";
      return '<button type="button" class="' + cls + '"' + (status ? ' data-action="open-day" data-date="' + key + '"' : ' disabled') + ' aria-label="' + label + '">' + inner + '</button>';
    }
    var ids = ov.byDate[key] || [];
    var dots = "";
    if (ids.length) {
      cls += " has-done";
      for (var i = 0; i < Math.min(3, ids.length); i++) {
        var t = getTask(ids[i]);
        if (t) dots += '<i class="dot" style="background:' + (PALETTE[t.color] || PALETTE.blue).main + '"></i>';
      }
      if (ids.length > 3) dots += '<i class="dot dot-more"></i>';
    }
    if (key === today) cls += " is-today";
    var clickable = key <= today && state.tasks.some(function (t) {
      return key >= t.createdAt;
    });
    if (!clickable) cls += " is-dim";
    return '<button type="button" class="' + cls + '"' + (clickable ? ' data-action="open-day" data-date="' + key + '"' : ' disabled') + ' aria-label="' + label + '">' + inner + (dots ? '<span class="cal-dots">' + dots + '</span>' : '') + '</button>';
  }

  /* ---------- nakładki (arkusze) ---------- */

  function renderOverlay() {
    var root = document.getElementById("overlay");
    if (!root) return;
    var ov = ui.overlay;
    if (!ov) {
      root.innerHTML = "";
      document.documentElement.classList.remove("locked");
      return;
    }
    var today = Core.todayKey();
    var html = "";
    if (ov.type === "task") html = overlayTask(ov.taskId, today);
    else if (ov.type === "day") html = overlayDay(today);
    else if (ov.type === "form") html = overlayForm();
    else if (ov.type === "confirm-delete" || ov.type === "confirm-reset") html = overlayConfirm();
    else if (ov.type === "help") html = overlayHelp();
    else if (ov.type === "celebrate") html = overlayCelebrate();
    root.innerHTML = html;
    document.documentElement.classList.add("locked");
  }

  function closeOverlay() {
    ui.overlay = null;
    ui.form = null;
    renderOverlay();
  }

  function sheetOpen(inner, label, style) {
    return '<div class="overlay" data-action="backdrop"><section class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(label) + '"' + (style ? ' style="' + style + '"' : "") + '>' + inner + '</section></div>';
  }

  function overlayTask(taskId, today) {
    var task = getTask(taskId);
    if (!task) return "";
    var ev = Core.evaluateTask(task, today);
    var target = targetText(task);
    var val = ev.todayValue != null ? formatNum(ev.todayValue) : "";
    var html = '<div class="sheet-handle"></div>'
      + '<div class="sheet-head"><div class="sheet-emoji">' + esc(task.emoji) + '</div>'
      + '<div class="sheet-head-text"><h2>' + esc(task.name) + '</h2><div class="sheet-sub">' + task.perWeek + " " + daysWord(task.perWeek) + ' w tygodniu' + (target ? " • cel: " + esc(target) : "") + '</div></div>'
      + '<button type="button" class="icon-btn" data-action="close-overlay" aria-label="Zamknij">' + ICONS.close + '</button></div>'
      + '<div class="stat-row">'
      + '<div class="stat"><div class="stat-num">🔥 ' + ev.streak + '</div><div class="stat-lbl">Seria dni</div></div>'
      + '<div class="stat"><div class="stat-num">' + ev.totalDays + '</div><div class="stat-lbl">Dni z zadaniem</div></div>'
      + '<div class="stat"><div class="stat-num">' + ev.weekDone + "/" + task.perWeek + '</div><div class="stat-lbl">Ten tydzień</div></div>'
      + '</div>';

    html += '<div class="block"><div class="label">Wartość na dziś <span class="label-opt">(opcjonalnie)</span></div>';
    if (ev.todayDone) {
      html += '<div class="value-row"><input id="value-input" class="input" type="text" inputmode="decimal" autocomplete="off" placeholder="np. ' + (task.target != null ? esc(formatNum(task.target)) : "45") + '" value="' + esc(val) + '" aria-label="Wartość na dziś">'
        + '<span class="value-unit">' + esc(task.unit || "") + '</span>'
        + '<button type="button" class="btn btn-small" data-action="save-value" data-id="' + esc(task.id) + '">Zapisz</button></div>'
        + '<div class="hint">' + (target ? "Cel to " + esc(target) + " — tylko podpowiedź. " : "") + 'Liczy się samo odhaczenie.</div>';
    } else {
      html += '<div class="hint">Odhacz zadanie w zakładce „Dziś”, żeby móc dopisać wartość.</div>';
    }
    html += '</div>';

    var earned = {};
    Core.taskAchievements(task, ev).forEach(function (a) {
      earned[a.id] = true;
    });
    function chipList(list, type, prefix) {
      return list.map(function (n) {
        var on = !!earned["task:" + task.id + ":" + type + ":" + n];
        return '<span class="badge' + (on ? " is-on" : "") + '">' + (on ? prefix : "") + n + '</span>';
      }).join("");
    }
    html += '<div class="block"><div class="label">Osiągnięcia</div>'
      + '<div class="badge-row"><span class="badge-cap">🔥 Seria dni z rzędu</span><div class="badge-list">' + chipList(Core.STREAK_MILESTONES, "streak", "🔥 ") + '</div></div>'
      + '<div class="badge-row"><span class="badge-cap">🏅 Dni z zadaniem łącznie</span><div class="badge-list">' + chipList(Core.TASK_DAY_MILESTONES, "days", "🏅 ") + '</div></div></div>';

    html += '<div class="sheet-actions"><button type="button" class="btn btn-secondary" data-action="open-edit" data-id="' + esc(task.id) + '">' + ICONS.edit + ' Edytuj</button>'
      + '<button type="button" class="btn btn-danger-ghost" data-action="ask-delete" data-id="' + esc(task.id) + '">' + ICONS.trash + ' Usuń</button></div>';
    return sheetOpen(html, task.name, colorVars(task));
  }

  function overlayDay(today) {
    var key = ui.overlay.date;
    var dt = Core.fromKey(key);
    var title = WEEKDAYS_LONG[Core.weekdayIndex(key)] + ", " + dt.getDate() + " " + MONTHS_GEN[dt.getMonth()] + " " + dt.getFullYear();
    var filterTask = calendarFilterTask();
    var body;
    if (filterTask) {
      var status = Core.taskDayStatus(filterTask, key, today);
      var labels = { done: "Zrobione", free: "Wolny dzień (w limicie)", missed: "Pominięte — ponad limit wolnych dni", today: "Dziś — jeszcze nie zrobione" };
      var fv = status === "done" ? Core.valueOn(filterTask, key) : null;
      body = '<div class="day-task" style="' + colorVars(filterTask) + '"><span class="day-emoji">' + esc(filterTask.emoji) + '</span>'
        + '<div class="day-task-text"><div class="day-task-name">' + esc(filterTask.name) + '</div>'
        + '<div class="day-status s-' + status + '">' + (labels[status] || "—") + '</div>'
        + (fv != null ? '<div class="day-value">Wartość: ' + esc(valueText(filterTask, fv)) + '</div>' : '')
        + '</div></div>';
    } else {
      var rows = state.tasks.filter(function (t) {
        return Core.isDone(t, key);
      }).map(function (t) {
        var v = Core.valueOn(t, key);
        return '<div class="day-task" style="' + colorVars(t) + '"><span class="day-emoji">' + esc(t.emoji) + '</span>'
          + '<div class="day-task-text"><div class="day-task-name">' + esc(t.name) + '</div>'
          + (v != null ? '<div class="day-value">' + esc(valueText(t, v)) + '</div>' : '')
          + '</div><span class="day-ok" aria-hidden="true">✓</span></div>';
      }).join("");
      body = rows || '<div class="day-empty">Brak zrobionych zadań tego dnia.</div>';
    }
    var html = '<div class="sheet-handle"></div>'
      + '<div class="sheet-head"><div class="sheet-head-text"><h2>' + esc(title) + '</h2><div class="sheet-sub">' + (filterTask ? esc(filterTask.emoji + " " + filterTask.name) : "Wszystkie zadania") + '</div></div>'
      + '<button type="button" class="icon-btn" data-action="close-overlay" aria-label="Zamknij">' + ICONS.close + '</button></div>'
      + body
      + '<div class="hint center">Kalendarz jest tylko do wglądu — przeszłych dni nie można zmieniać.</div>'
      + '<div class="sheet-actions"><button type="button" class="btn btn-secondary" data-action="close-overlay">Zamknij</button></div>';
    return sheetOpen(html, "Szczegóły dnia", filterTask ? colorVars(filterTask) : "");
  }

  function overlayConfirm() {
    var ov = ui.overlay;
    if (ov.type === "confirm-delete") {
      var task = getTask(ov.taskId);
      if (!task) return "";
      return '<div class="overlay is-center" data-action="backdrop"><div class="dialog" role="alertdialog" aria-modal="true" aria-label="Usunąć zadanie?">'
        + '<div class="dialog-emoji">' + esc(task.emoji) + '</div><h3>Usunąć zadanie?</h3>'
        + '<p>„' + esc(task.name) + '” zniknie razem z całą swoją historią. Tego nie da się cofnąć.</p>'
        + '<div class="dialog-actions"><button type="button" class="btn btn-secondary" data-action="close-overlay">Anuluj</button>'
        + '<button type="button" class="btn btn-danger" data-action="confirm-delete" data-id="' + esc(task.id) + '">Usuń</button></div></div></div>';
    }
    return '<div class="overlay is-center" data-action="backdrop"><div class="dialog" role="alertdialog" aria-modal="true" aria-label="Zresetować dane?">'
      + '<div class="dialog-emoji">🧹</div><h3>Zresetować wszystkie dane?</h3>'
      + '<p>Wszystkie zadania i cała historia zostaną usunięte, a aplikacja wróci do trzech zadań startowych. Tego nie da się cofnąć.</p>'
      + '<div class="dialog-actions"><button type="button" class="btn btn-secondary" data-action="close-overlay">Anuluj</button>'
      + '<button type="button" class="btn btn-danger" data-action="confirm-reset">Resetuj</button></div></div></div>';
  }

  function overlayHelp() {
    var items = [
      ["📅", "Tydzień liczy się od poniedziałku do niedzieli."],
      ["🎯", "Każde zadanie ma limit dni w tygodniu (X). W tygodniu możesz je opuścić w maks. <b>7 − X</b> dniach — to <b>dni wolne</b>: seria stoi, ale się nie zeruje."],
      ["🔥", "Każdy kolejny pominięty dzień w tym samym tygodniu <b>zeruje serię</b> zadania. Kolejne zrobione dni budują ją od nowa."],
      ["✅", "Zrobiony dzień to seria +1. Dni wolne nie zwiększają serii."],
      ["🌙", "Dzisiejszy dzień nic nie psuje, dopóki nie minie północ."],
      ["💡", "Cel dzienny to tylko podpowiedź. Dzień liczy się po odhaczeniu, a wartość możesz dopisać opcjonalnie."],
      ["🔒", "Przeszłych dni nie można zmieniać — kalendarz służy tylko do wglądu."],
      ["📱", "Dane zapisują się wyłącznie na tym telefonie, bez konta i chmury."]
    ];
    var html = '<div class="sheet-handle"></div>'
      + '<div class="sheet-head"><div class="sheet-head-text"><h2>Jak liczę dni i serie?</h2><div class="sheet-sub">Krótko i konkretnie — bez niespodzianek.</div></div>'
      + '<button type="button" class="icon-btn" data-action="close-overlay" aria-label="Zamknij">' + ICONS.close + '</button></div>'
      + '<ul class="help-list">' + items.map(function (it) {
        return '<li><span class="help-ico" aria-hidden="true">' + it[0] + '</span><span>' + it[1] + '</span></li>';
      }).join("") + '</ul>'
      + '<div class="sheet-actions"><button type="button" class="btn btn-secondary" data-action="close-overlay">Rozumiem</button></div>';
    return sheetOpen(html, "Jak liczę dni i serie?");
  }

  /* ---------- formularz zadania ---------- */

  function overlayForm() {
    var f = ui.form;
    if (!f) return "";
    var errs = f.errors || {};
    var isEdit = !!f.taskId;
    var free = 7 - f.perWeek;
    var quotaHint = free === 0
      ? "Zadanie <b>codzienne</b> — każdy pominięty dzień zeruje serię."
      : "W tygodniu możesz opuścić je w maks. <b>" + free + " " + daysWord(free) + "</b> — to dni wolne. Każdy kolejny pominięty dzień zeruje serię.";
    var emojis = EMOJIS.map(function (e) {
      var sel = f.emoji === e;
      return '<button type="button" class="emoji-btn' + (sel ? " is-sel" : "") + '" data-action="form-emoji" data-emoji="' + e + '" aria-label="Emotka ' + e + '" aria-pressed="' + sel + '">' + e + '</button>';
    }).join("");
    var swatches = COLOR_KEYS.map(function (k) {
      var c = PALETTE[k];
      var sel = f.color === k;
      return '<button type="button" class="swatch' + (sel ? " is-sel" : "") + '" data-action="form-color" data-color="' + k + '" aria-label="Kolor: ' + c.name + '" aria-pressed="' + sel + '" style="background:linear-gradient(135deg,' + c.light + ',' + c.main + ')"></button>';
    }).join("");
    var quotas = "";
    for (var q = 1; q <= 7; q++) {
      var qs = f.perWeek === q;
      quotas += '<button type="button" class="quota-btn' + (qs ? " is-sel" : "") + '" data-action="form-quota" data-quota="' + q + '" aria-pressed="' + qs + '">' + q + '</button>';
    }
    var html = '<div class="sheet-handle"></div>'
      + '<div class="sheet-head"><div class="sheet-head-text"><h2>' + (isEdit ? "Edytuj zadanie" : "Nowe zadanie") + '</h2><div class="sheet-sub">' + (isEdit ? "Zmiany obejmą też historię tego zadania." : "Ustal, co i jak często chcesz robić.") + '</div></div>'
      + '<button type="button" class="icon-btn" data-action="cancel-form" aria-label="Zamknij">' + ICONS.close + '</button></div>'
      + '<form id="task-form" novalidate>'
      + '<div class="field"><div class="label">Nazwa</div><input id="f-name" class="input" type="text" maxlength="40" autocomplete="off" placeholder="np. Trening na bieżni" value="' + esc(f.name) + '">'
      + (errs.name ? '<div class="field-err">' + esc(errs.name) + '</div>' : "") + '</div>'
      + '<div class="field"><div class="label">Emotka</div><div class="emoji-grid">' + emojis + '</div></div>'
      + '<div class="field"><div class="label">Kolor</div><div class="swatches">' + swatches + '</div></div>'
      + '<div class="field"><div class="label">Limit dni w tygodniu</div><div class="quota-row">' + quotas + '</div><div class="quota-hint">' + quotaHint + '</div>'
      + (errs.perWeek ? '<div class="field-err">' + esc(errs.perWeek) + '</div>' : "") + '</div>'
      + '<div class="field"><div class="label">Cel dzienny — podpowiedź <span class="label-opt">(opcjonalnie)</span></div>'
      + '<div class="field-row"><div class="field"><input id="f-target" class="input" type="text" inputmode="decimal" autocomplete="off" placeholder="np. 30" value="' + esc(f.target == null ? "" : f.target) + '" aria-label="Cel dzienny">'
      + (errs.target ? '<div class="field-err">' + esc(errs.target) + '</div>' : "") + '</div>'
      + '<div class="field" style="flex:0 0 104px"><input id="f-unit" class="input" type="text" maxlength="12" autocomplete="off" placeholder="np. min" value="' + esc(f.unit) + '" aria-label="Jednostka celu"></div></div>'
      + '<div class="hint">Cel jest tylko podpowiedzią — dzień liczy się po odhaczeniu, niezależnie od wpisanej wartości.</div></div>'
      + '<div class="form-actions"><button type="button" class="btn btn-secondary" data-action="cancel-form">Anuluj</button>'
      + '<button type="submit" class="btn btn-primary">' + (isEdit ? "Zapisz zmiany" : "Dodaj zadanie") + '</button></div>'
      + '</form>';
    return sheetOpen(html, isEdit ? "Edytuj zadanie" : "Nowe zadanie");
  }

  /* ---------- celebracja kamienia milowego ---------- */

  function sparkles() {
    var pts = [[8, 10, 0], [86, 14, 0.5], [4, 54, 1], [91, 50, 1.4], [11, 76, 0.8], [89, 74, 0.3]];
    return pts.map(function (p) {
      return '<span class="spark" style="left:' + p[0] + "%;top:" + p[1] + "%;animation-delay:" + p[2] + 's">✨</span>';
    }).join("");
  }

  function overlayCelebrate() {
    var ov = ui.overlay;
    var item = ov.queue[ov.index];
    if (!item) return "";
    var btnLabel = ov.index < ov.queue.length - 1 ? "Dalej" : "Super!";
    return '<div class="celebrate" role="dialog" aria-modal="true" aria-label="Nowy kamień milowy">'
      + '<div class="celebrate-card">' + sparkles()
      + '<div class="celebrate-badge" aria-hidden="true">' + item.emoji + '</div>'
      + '<div class="celebrate-kicker">Nowy kamień milowy</div>'
      + '<div class="celebrate-title">' + esc(item.title) + '</div>'
      + '<div class="celebrate-sub">' + esc(item.subtitle) + '</div>'
      + '<button type="button" class="btn btn-primary" data-action="celebrate-next">' + btnLabel + '</button>'
      + '</div></div>';
  }

  /* ---------- akcje ---------- */

  function openTask(id) {
    if (!getTask(id)) return;
    ui.form = null;
    ui.overlay = { type: "task", taskId: id };
    renderOverlay();
  }

  function decorate(a, task) {
    if (a.scope === "shared") {
      return { emoji: "🎉", title: a.threshold + " " + daysWord(a.threshold) + " z aktywnością", subtitle: "Wspólny licznik Mile rośnie!" };
    }
    if (a.type === "streak") {
      return { emoji: "🔥", title: a.threshold + " " + daysWord(a.threshold) + " z rzędu", subtitle: task.emoji + " " + task.name + " — tak trzymaj!" };
    }
    return { emoji: "🏅", title: a.threshold + " " + daysWord(a.threshold) + " z zadaniem", subtitle: task.emoji + " " + task.name + " — ładna robota!" };
  }

  function toggleTask(id) {
    var task = getTask(id);
    if (!task) return;
    var today = Core.todayKey();
    if (Core.isDone(task, today)) {
      delete task.history[today];
      save();
      render();
      return;
    }
    task.history[today] = {};
    var ev = Core.evaluateTask(task, today);
    var ov = Core.overall(state, today);
    var fresh = Core.pickUnseen(Core.taskAchievements(task, ev).concat(Core.overallAchievements(ov)), state.seen);
    fresh.forEach(function (a) {
      state.seen[a.id] = true;
    });
    save();
    render();
    var circle = document.querySelector('[data-action="toggle"][data-id="' + id + '"]');
    if (circle) {
      circle.classList.add("pop");
      setTimeout(function () {
        circle.classList.remove("pop");
      }, 460);
    }
    if (fresh.length) {
      ui.overlay = {
        type: "celebrate",
        queue: fresh.map(function (a) {
          return decorate(a, task);
        }),
        index: 0
      };
      renderOverlay();
    }
  }

  function nextCelebration() {
    var ov = ui.overlay;
    if (!ov || ov.type !== "celebrate") return;
    ov.index += 1;
    if (ov.index >= ov.queue.length) closeOverlay();
    else renderOverlay();
  }

  function openAddForm() {
    var used = {};
    state.tasks.forEach(function (t) {
      used[t.color] = true;
    });
    var color = null;
    for (var i = 0; i < COLOR_KEYS.length; i++) {
      if (!used[COLOR_KEYS[i]]) {
        color = COLOR_KEYS[i];
        break;
      }
    }
    if (!color) color = COLOR_KEYS[state.tasks.length % COLOR_KEYS.length];
    ui.form = { taskId: null, name: "", emoji: "🎯", color: color, perWeek: 5, target: "", unit: "", errors: {} };
    ui.overlay = { type: "form" };
    renderOverlay();
  }

  function openEditForm(id) {
    var task = getTask(id);
    if (!task) return;
    ui.form = {
      taskId: task.id,
      name: task.name,
      emoji: task.emoji,
      color: task.color,
      perWeek: task.perWeek,
      target: task.target != null ? formatNum(task.target) : "",
      unit: task.unit || "",
      errors: {}
    };
    ui.overlay = { type: "form" };
    renderOverlay();
  }

  function syncForm() {
    var f = ui.form;
    if (!f) return;
    var n = document.getElementById("f-name");
    var t = document.getElementById("f-target");
    var u = document.getElementById("f-unit");
    if (n) f.name = n.value;
    if (t) f.target = t.value;
    if (u) f.unit = u.value;
  }

  function saveForm() {
    var f = ui.form;
    if (!f) return;
    syncForm();
    var res = Core.normalizeTaskInput({ name: f.name, perWeek: f.perWeek, target: f.target, unit: f.unit, emoji: f.emoji, color: f.color });
    if (!res.ok) {
      f.errors = res.errors;
      renderOverlay();
      var first = res.errors.name ? "f-name" : (res.errors.target ? "f-target" : null);
      var el = first ? document.getElementById(first) : null;
      if (el && el.focus) el.focus();
      return;
    }
    if (f.taskId) {
      var task = getTask(f.taskId);
      if (!task) {
        closeOverlay();
        return;
      }
      task.name = res.value.name;
      task.emoji = res.value.emoji;
      task.color = res.value.color;
      task.perWeek = res.value.perWeek;
      task.target = res.value.target;
      task.unit = res.value.unit;
      ui.form = null;
      ui.overlay = { type: "task", taskId: task.id };
      save();
      render();
      renderOverlay();
      toast("Zapisano zmiany");
      return;
    }
    var id = Core.newTaskId(state.tasks);
    state.tasks.push({
      id: id,
      name: res.value.name,
      emoji: res.value.emoji,
      color: res.value.color,
      unit: res.value.unit,
      target: res.value.target,
      perWeek: res.value.perWeek,
      createdAt: Core.todayKey(),
      history: {}
    });
    save();
    closeOverlay();
    render();
    toast("Dodano zadanie");
  }

  function cancelForm() {
    var f = ui.form;
    ui.form = null;
    if (f && f.taskId && getTask(f.taskId)) {
      ui.overlay = { type: "task", taskId: f.taskId };
      renderOverlay();
    } else {
      closeOverlay();
    }
  }

  function saveValue(id) {
    var task = getTask(id);
    if (!task) return;
    var today = Core.todayKey();
    if (!task.history[today]) {
      toast("Najpierw odhacz zadanie");
      return;
    }
    var input = document.getElementById("value-input");
    var v = Core.parseValue(input ? input.value : "");
    if (v === undefined) {
      toast("Podaj poprawną liczbę, np. 45");
      return;
    }
    if (v === null) delete task.history[today].value;
    else task.history[today].value = v;
    save();
    render();
    renderOverlay();
    toast(v === null ? "Usunięto wartość" : "Zapisano wartość");
  }

  function deleteTask(id) {
    var task = getTask(id);
    if (!task) {
      closeOverlay();
      return;
    }
    state.tasks = state.tasks.filter(function (t) {
      return t.id !== id;
    });
    Object.keys(state.seen).forEach(function (k) {
      if (k.indexOf("task:" + id + ":") === 0) delete state.seen[k];
    });
    if (ui.calFilter === id) ui.calFilter = "all";
    save();
    closeOverlay();
    render();
    toast("Usunięto zadanie");
  }

  function resetData() {
    state = Core.createState(Core.todayKey());
    ui.calFilter = "all";
    ui.calYear = null;
    ui.calMonth = null;
    save();
    closeOverlay();
    render();
    toast("Przywrócono stan początkowy");
  }

  function shiftMonth(delta) {
    var m = ui.calMonth + delta;
    var y = ui.calYear;
    if (m < 0) {
      m = 11;
      y -= 1;
    }
    if (m > 11) {
      m = 0;
      y += 1;
    }
    var t0 = Core.fromKey(Core.todayKey());
    if (y > t0.getFullYear() || (y === t0.getFullYear() && m > t0.getMonth())) return;
    ui.calYear = y;
    ui.calMonth = m;
    render();
  }

  /* ---------- zdarzenia ---------- */

  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest ? e.target.closest("[data-action]") : null;
    if (!el) return;
    var action = el.getAttribute("data-action");
    var id = el.getAttribute("data-id");
    switch (action) {
      case "tab":
        ui.tab = el.getAttribute("data-tab");
        render();
        window.scrollTo(0, 0);
        break;
      case "toggle": toggleTask(id); break;
      case "open-task": openTask(id); break;
      case "open-add": openAddForm(); break;
      case "open-edit": openEditForm(id); break;
      case "ask-delete":
        ui.overlay = { type: "confirm-delete", taskId: id };
        renderOverlay();
        break;
      case "confirm-delete": deleteTask(id); break;
      case "ask-reset":
        ui.overlay = { type: "confirm-reset" };
        renderOverlay();
        break;
      case "confirm-reset": resetData(); break;
      case "close-overlay": closeOverlay(); break;
      case "backdrop":
        if (e.target === el) closeOverlay();
        break;
      case "cancel-form": cancelForm(); break;
      case "form-emoji":
        syncForm();
        ui.form.emoji = el.getAttribute("data-emoji");
        ui.form.errors = {};
        renderOverlay();
        break;
      case "form-color":
        syncForm();
        ui.form.color = el.getAttribute("data-color");
        ui.form.errors = {};
        renderOverlay();
        break;
      case "form-quota":
        syncForm();
        ui.form.perWeek = Number(el.getAttribute("data-quota"));
        ui.form.errors = {};
        renderOverlay();
        break;
      case "save-value": saveValue(id); break;
      case "cal-prev": shiftMonth(-1); break;
      case "cal-next": shiftMonth(1); break;
      case "cal-filter":
        ui.calFilter = el.getAttribute("data-filter");
        render();
        break;
      case "open-day":
        ui.overlay = { type: "day", date: el.getAttribute("data-date") };
        renderOverlay();
        break;
      case "open-help":
        ui.overlay = { type: "help" };
        renderOverlay();
        break;
      case "celebrate-next": nextCelebration(); break;
    }
  });

  document.addEventListener("keydown", function (e) {
    var t = e.target;
    if (e.key === "Escape" && ui.overlay) {
      if (ui.overlay.type === "celebrate") return;
      closeOverlay();
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && t && t.getAttribute && t.getAttribute("role") === "button") {
      e.preventDefault();
      t.click();
      return;
    }
    if (e.key === "Enter" && t && t.id === "value-input" && ui.overlay && ui.overlay.type === "task") {
      e.preventDefault();
      saveValue(ui.overlay.taskId);
    }
  });

  document.addEventListener("submit", function (e) {
    if (e.target && e.target.id === "task-form") {
      e.preventDefault();
      saveForm();
    }
  });

  document.addEventListener("input", function (e) {
    var f = ui.form;
    if (!f || !e.target) return;
    if (e.target.id === "f-name") f.name = e.target.value;
    else if (e.target.id === "f-target") f.target = e.target.value;
    else if (e.target.id === "f-unit") f.unit = e.target.value;
  });

  /* ---------- start ---------- */

  function checkDayChange() {
    var today = Core.todayKey();
    if (today === ui.lastToday) return;
    ui.lastToday = today;
    if (ui.overlay && ui.overlay.type === "task") renderOverlay();
    render();
  }

  function init() {
    render();
    ui.lastToday = Core.todayKey();
    setInterval(checkDayChange, 30000);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) checkDayChange();
    });
    window.addEventListener("focus", checkDayChange);
    window.addEventListener("pageshow", checkDayChange);
    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").catch(function () {});
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
