/* Mile — logika liczenia dni, serii i kamieni milowych.
   Czysty JavaScript bez DOM: działa w przeglądarce (window.Core)
   oraz w jsc (globalThis.Core) podczas testów. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Core = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var STREAK_MILESTONES = [3, 7, 14, 21, 30, 60, 100, 200, 365];
  var TASK_DAY_MILESTONES = [10, 25, 50, 100, 200, 365];
  var SHARED_DAY_MILESTONES = [10, 25, 50, 100, 200, 365];

  /* ---------- daty (lokalny czas, klucze "YYYY-MM-DD") ---------- */

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function toKey(date) {
    return date.getFullYear() + "-" + pad2(date.getMonth() + 1) + "-" + pad2(date.getDate());
  }

  function fromKey(key) {
    var p = String(key).split("-");
    // godzina 12:00 chroni przed przestawieniem czasu letniego/zimowego
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 12, 0, 0, 0);
  }

  function isValidKey(key) {
    if (typeof key !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
    return toKey(fromKey(key)) === key;
  }

  function addDays(key, n) {
    var d = fromKey(key);
    d.setDate(d.getDate() + n);
    return toKey(d);
  }

  function diffDays(a, b) {
    return Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86400000);
  }

  // 0 = poniedziałek ... 6 = niedziela
  function weekdayIndex(key) {
    return (fromKey(key).getDay() + 6) % 7;
  }

  function startOfWeek(key) {
    return addDays(key, -weekdayIndex(key));
  }

  function weekDays(key) {
    var mon = startOfWeek(key);
    var out = [];
    for (var i = 0; i < 7; i++) out.push(addDays(mon, i));
    return out;
  }

  function todayKey(now) {
    return toKey(now || new Date());
  }

  function daysInMonth(year, monthIndex) {
    return new Date(year, monthIndex + 1, 0, 12, 0, 0, 0).getDate();
  }

  /* ---------- zadania i zasady ---------- */

  function clampPerWeek(x) {
    var n = Math.round(Number(x));
    if (!isFinite(n)) n = 7;
    return Math.min(7, Math.max(1, n));
  }

  // Ile dni w tygodniu można opuścić bez zerwania serii.
  function freeDaysPerWeek(task) {
    return 7 - clampPerWeek(task.perWeek);
  }

  function isDone(task, key) {
    return !!(task && task.history && Object.prototype.hasOwnProperty.call(task.history, key));
  }

  function todayValue(task, today) {
    var rec = task && task.history && task.history[today];
    if (!rec) return null;
    return typeof rec.value === "number" && isFinite(rec.value) ? rec.value : null;
  }

  /* Status zadania w danym dniu:
     "done"   – zrobione,
     "free"   – pominięte, ale w limicie wolnych dni tygodnia,
     "missed" – pominięte ponad limit (zeruje serię),
     "today"  – dzisiaj, jeszcze nie zrobione (neutralne),
     null     – przyszłość albo dzień przed dodaniem zadania. */
  function taskDayStatus(task, key, today) {
    var start = task.createdAt || today;
    if (!isValidKey(key) || key < start || key > today) return null;
    if (isDone(task, key)) return "done";
    if (key === today) return "today";
    var ws = startOfWeek(key);
    var limit = freeDaysPerWeek(task);
    var used = 0;
    for (var d = ws < start ? start : ws; d <= key; d = addDays(d, 1)) {
      if (!isDone(task, d)) used += 1;
    }
    return used > limit ? "missed" : "free";
  }

  /* Pełna ocena zadania na dzień `today`:
     - seria liczona od createdAt do today; dzisiejszy nieodhaczony dzień nic nie psuje,
     - każdy pominięty dzień (poza dzisiejszym) zużywa jeden wolny dzień tygodnia,
     - pominięty dzień ponad limit (7 - perWeek) zeruje serię. */
  function evaluateTask(task, today) {
    var start = task.createdAt || today;
    if (start > today) start = today;
    var limit = freeDaysPerWeek(task);
    var streak = 0;
    var bestStreak = 0;
    var totalDays = 0;
    var passesByWeek = Object.create(null);
    var curWeek = startOfWeek(today);
    var passesThisWeek = 0;

    for (var d = start; d <= today; d = addDays(d, 1)) {
      if (isDone(task, d)) {
        streak += 1;
        totalDays += 1;
        if (streak > bestStreak) bestStreak = streak;
      } else if (d < today) {
        var w = startOfWeek(d);
        passesByWeek[w] = (passesByWeek[w] || 0) + 1;
        if (w === curWeek) passesThisWeek = passesByWeek[w];
        if (passesByWeek[w] > limit) streak = 0;
      }
    }

    var week = weekDays(today).map(function (k) {
      return { key: k, status: taskDayStatus(task, k, today) };
    });
    var weekDone = 0;
    for (var i = 0; i < week.length; i++) {
      if (week[i].status === "done") weekDone += 1;
    }

    return {
      streak: streak,
      bestStreak: bestStreak,
      totalDays: totalDays,
      todayDone: isDone(task, today),
      todayValue: todayValue(task, today),
      weekDone: weekDone,
      passesUsed: passesThisWeek,
      passesLeft: Math.max(0, limit - passesThisWeek),
      freeDays: limit,
      week: week
    };
  }

  /* Wspólne dni: liczba różnych dni (do today), w których zrobiono choć jedno zadanie. */
  function overall(state, today) {
    var tasks = (state && state.tasks) || [];
    var byDate = Object.create(null);
    var set = Object.create(null);

    tasks.forEach(function (task) {
      var h = task.history || {};
      Object.keys(h).forEach(function (k) {
        if (!isValidKey(k) || k > today) return;
        if (task.createdAt && k < task.createdAt) return;
        set[k] = true;
        (byDate[k] || (byDate[k] = [])).push(task.id);
      });
    });

    var byDatePublic = {};
    Object.keys(byDate).sort().forEach(function (k) {
      byDatePublic[k] = byDate[k];
    });

    return {
      totalDays: Object.keys(set).length,
      todayCount: byDate[today] ? byDate[today].length : 0,
      todayIds: byDate[today] ? byDate[today].slice() : [],
      byDate: byDatePublic
    };
  }

  /* ---------- kamienie milowe ---------- */

  function taskAchievements(task, ev) {
    var out = [];
    STREAK_MILESTONES.forEach(function (n) {
      if (ev.bestStreak >= n) {
        out.push({ id: "task:" + task.id + ":streak:" + n, scope: "task", type: "streak", threshold: n, taskId: task.id });
      }
    });
    TASK_DAY_MILESTONES.forEach(function (n) {
      if (ev.totalDays >= n) {
        out.push({ id: "task:" + task.id + ":days:" + n, scope: "task", type: "days", threshold: n, taskId: task.id });
      }
    });
    return out;
  }

  function overallAchievements(ov) {
    var out = [];
    SHARED_DAY_MILESTONES.forEach(function (n) {
      if (ov.totalDays >= n) {
        out.push({ id: "shared:days:" + n, scope: "shared", type: "shared", threshold: n });
      }
    });
    return out;
  }

  function pickUnseen(achievements, seen) {
    seen = seen || {};
    return achievements.filter(function (a) {
      return !seen[a.id];
    });
  }

  /* ---------- stan początkowy i walidacja ---------- */

  var DEFAULT_TASKS = [
    { id: "treadmill", name: "Trening na bieżni", emoji: "🏃", color: "amber", unit: "min", target: 30, perWeek: 5 },
    { id: "english", name: "Angielski", emoji: "🇬🇧", color: "violet", unit: "min", target: 20, perWeek: 6 },
    { id: "social", name: "Post na social media", emoji: "📱", color: "pink", unit: "post", target: 1, perWeek: 5 }
  ];

  function defaultTasks(today) {
    return DEFAULT_TASKS.map(function (t) {
      return {
        id: t.id,
        name: t.name,
        emoji: t.emoji,
        color: t.color,
        unit: t.unit,
        target: t.target,
        perWeek: t.perWeek,
        createdAt: today,
        history: {}
      };
    });
  }

  function createState(today) {
    return { version: 1, tasks: defaultTasks(today), seen: {}, createdAt: today };
  }

  function newTaskId(tasks) {
    var used = {};
    (tasks || []).forEach(function (t) {
      used[t.id] = true;
    });
    var id;
    do {
      id = "t" + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36);
    } while (used[id]);
    return id;
  }

  /* Sprawdza dane formularza zadania. Zwraca { ok, errors, value }. */
  function normalizeTaskInput(input) {
    input = input || {};
    var errors = {};

    var name = String(input.name == null ? "" : input.name).replace(/\s+/g, " ").trim();
    if (!name) errors.name = "Podaj nazwę zadania.";
    else if (name.length > 40) errors.name = "Nazwa może mieć maksymalnie 40 znaków.";

    var perWeek = Math.round(Number(input.perWeek));
    if (!isFinite(perWeek) || perWeek < 1 || perWeek > 7) errors.perWeek = "Wybierz od 1 do 7 dni.";

    var target = null;
    if (input.target !== "" && input.target != null) {
      var t = Number(String(input.target).replace(",", "."));
      if (!isFinite(t) || t <= 0) errors.target = "Cel musi być liczbą większą od zera (albo zostaw puste pole).";
      else target = Math.round(t * 100) / 100;
    }

    var unit = String(input.unit == null ? "" : input.unit).trim().slice(0, 12);
    if (target != null && !unit) unit = "min";

    var emoji = String(input.emoji == null ? "" : input.emoji).trim() || "🎯";
    var color = String(input.color == null ? "" : input.color).trim() || "blue";

    return {
      ok: Object.keys(errors).length === 0,
      errors: errors,
      value: { name: name, perWeek: perWeek, target: target, unit: unit, emoji: emoji, color: color }
    };
  }

  /* Wartość wpisywana ręcznie (np. "45" lub "12,5"). Zwraca liczbę albo null. */
  function parseValue(raw) {
    if (raw === "" || raw == null) return null;
    var v = Number(String(raw).replace(",", ".").trim());
    if (!isFinite(v) || v < 0) return undefined; // undefined = błędna wartość
    return Math.round(v * 100) / 100;
  }

  return {
    STREAK_MILESTONES: STREAK_MILESTONES,
    TASK_DAY_MILESTONES: TASK_DAY_MILESTONES,
    SHARED_DAY_MILESTONES: SHARED_DAY_MILESTONES,

    pad2: pad2,
    toKey: toKey,
    fromKey: fromKey,
    isValidKey: isValidKey,
    addDays: addDays,
    diffDays: diffDays,
    weekdayIndex: weekdayIndex,
    startOfWeek: startOfWeek,
    weekDays: weekDays,
    todayKey: todayKey,
    daysInMonth: daysInMonth,

    clampPerWeek: clampPerWeek,
    freeDaysPerWeek: freeDaysPerWeek,
    isDone: isDone,
    todayValue: todayValue,
    valueOn: todayValue,
    taskDayStatus: taskDayStatus,
    evaluateTask: evaluateTask,
    overall: overall,
    taskAchievements: taskAchievements,
    overallAchievements: overallAchievements,
    pickUnseen: pickUnseen,
    defaultTasks: defaultTasks,
    createState: createState,
    newTaskId: newTaskId,
    normalizeTaskInput: normalizeTaskInput,
    parseValue: parseValue
  };
});
