/* Testy logiki Mile. Uruchomienie: sh tests/run.sh (wymaga jsc z macOS). */
load("core.js");

var passed = 0;
var failed = 0;

function eq(actual, expected, msg) {
  var a = JSON.stringify(actual);
  var e = JSON.stringify(expected);
  if (a === e) {
    passed += 1;
  } else {
    failed += 1;
    print("FAIL: " + msg + "\n  oczekiwano: " + e + "\n  otrzymano:   " + a);
  }
}

function ok(cond, msg) {
  if (cond) passed += 1;
  else {
    failed += 1;
    print("FAIL: " + msg);
  }
}

function makeTask(over) {
  var t = {
    id: "t1",
    name: "Test",
    emoji: "🎯",
    color: "amber",
    unit: "min",
    target: 30,
    perWeek: 7,
    createdAt: "2026-12-28",
    history: {}
  };
  if (over) for (var k in over) t[k] = over[k];
  return t;
}

function mark(t, keys, value) {
  keys.forEach(function (k) {
    t.history[k] = value == null ? {} : { value: value };
  });
  return t;
}

function range(start, count) {
  var out = [];
  for (var i = 0; i < count; i++) out.push(Core.addDays(start, i));
  return out;
}

/* ---------- 1. daty ---------- */

eq(Core.weekdayIndex("2026-12-31"), 3, "31.12.2026 to czwartek (3)");
eq(Core.weekdayIndex("2026-12-28"), 0, "28.12.2026 to poniedziałek (0)");
eq(Core.weekdayIndex("2027-01-03"), 6, "03.01.2027 to niedziela (6)");
eq(Core.startOfWeek("2026-12-31"), "2026-12-28", "początek tygodnia dla czwartku");
eq(Core.startOfWeek("2027-01-03"), "2026-12-28", "początek tygodnia dla niedzieli");
eq(Core.weekDays("2026-12-31"), ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"], "tydzień pon–nd");
eq(Core.addDays("2026-12-31", 1), "2027-01-01", "przejście przez rok");
eq(Core.addDays("2027-01-01", -1), "2026-12-31", "cofnięcie przez rok");
eq(Core.addDays("2026-02-28", 1), "2026-03-01", "koniec lutego 2026");
eq(Core.addDays("2028-02-28", 1), "2028-02-29", "rok przestępny");
eq(Core.addDays("2026-03-28", 2), "2026-03-30", "przez zmianę czasu");
eq(Core.diffDays("2026-12-28", "2027-01-04"), 7, "różnica dni przez rok");
ok(Core.isValidKey("2026-12-31"), "poprawny klucz daty");
ok(!Core.isValidKey("2026-02-30"), "30 lutego to niepoprawna data");
ok(!Core.isValidKey("31.12.2026"), "zły format daty");
eq(Core.daysInMonth(2026, 11), 31, "grudzień ma 31 dni");
eq(Core.daysInMonth(2028, 1), 29, "luty 2028 ma 29 dni");

/* ---------- 2. codziennie (X=7, limit 0) ---------- */

(function () {
  var t = makeTask({ perWeek: 7 });
  mark(t, ["2026-12-28", "2026-12-29", "2026-12-30"]);

  var ev = Core.evaluateTask(t, "2026-12-31");
  eq(ev.streak, 3, "X=7: 3 dni z rzędu, dzisiejszy nieodhaczony nic nie psuje");
  eq(ev.todayDone, false, "X=7: dzisiaj jeszcze nie zrobione");
  eq(ev.weekDone, 3, "X=7: tydzień 3/7");
  eq(ev.passesUsed, 0, "X=7: brak pominiętych dni");
  eq(ev.freeDays, 0, "X=7: zero wolnych dni");
  eq(ev.week.map(function (d) { return d.status; }), ["done", "done", "done", "today", null, null, null], "X=7: statusy tygodnia");

  mark(t, ["2026-12-31"]);
  ev = Core.evaluateTask(t, "2026-12-31");
  eq(ev.streak, 4, "X=7: odhaczenie dzisiaj zwiększa serię");
  eq(ev.weekDone, 4, "X=7: tydzień 4/7");

  // 1 stycznia (dziś) jeszcze nie zrobiony nic nie psuje...
  ev = Core.evaluateTask(t, "2027-01-01");
  eq(ev.streak, 4, "X=7: dzisiejszy 1 stycznia jeszcze nic nie psuje");
  eq(ev.week[4].status, "today", "X=7: piątek jest dzisiejszy");
  // ...ale 2 stycznia pominięty piątek (limit 0) zeruje serię
  ev = Core.evaluateTask(t, "2027-01-02");
  eq(ev.streak, 0, "X=7: pominięty wczorajszy dzień zeruje serię");
  eq(ev.bestStreak, 4, "X=7: najlepsza seria zapamiętana");
  eq(ev.week[4].status, "missed", "X=7: pominięty piątek oznaczony jako missed");
  eq(ev.passesUsed, 1, "X=7: pominięty dzień zużywa wolny dzień (choć limit 0)");
})();

/* ---------- 3. bieżnia X=5 (limit 2) ---------- */

(function () {
  var t = makeTask({ perWeek: 5 });
  mark(t, range("2026-12-28", 5)); // pon–pt

  var ev = Core.evaluateTask(t, "2027-01-02"); // sobota
  eq(ev.streak, 5, "X=5: pon–pt zrobione, sobota nic nie psuje");
  eq(ev.weekDone, 5, "X=5: tydzień 5/5");
  eq(ev.week[5].status, "today", "X=5: sobota to dziś");

  ev = Core.evaluateTask(t, "2027-01-03"); // niedziela, sobota wolna
  eq(ev.streak, 5, "X=5: sobota wolna, seria stoi");
  eq(ev.passesUsed, 1, "X=5: sobota zużyła 1 wolny dzień");
  eq(ev.passesLeft, 1, "X=5: został 1 wolny dzień");
  eq(ev.week[5].status, "free", "X=5: sobota oznaczona jako free");

  ev = Core.evaluateTask(t, "2027-01-04"); // poniedziałek nowego tygodnia
  eq(ev.streak, 5, "X=5: po wolnym weekendzie seria nadal 5");
  eq(ev.week.map(function (d) { return d.status; }), ["today", null, null, null, null, null, null], "X=5: nowy tydzień");
  eq(ev.passesUsed, 0, "X=5: nowy tydzień, zero wykorzystanych wolnych dni");

  mark(t, ["2027-01-04"]);
  ev = Core.evaluateTask(t, "2027-01-04");
  eq(ev.streak, 6, "X=5: poniedziałek po weekendzie -> 6");
  eq(ev.weekDone, 1, "X=5: tydzień 1/5");

  // wt i śr pominięte, czw (dziś) jeszcze nie zrobione
  ev = Core.evaluateTask(t, "2027-01-07");
  eq(ev.streak, 6, "X=5: 2 wolne dni (wt, śr) nie psują serii");
  eq(ev.passesUsed, 2, "X=5: wykorzystane 2 wolne dni");
  eq(ev.passesLeft, 0, "X=5: brak wolnych dni");
  eq(ev.week[1].status, "free", "X=5: wtorek free");
  eq(ev.week[2].status, "free", "X=5: środa free");
  eq(ev.week[3].status, "today", "X=5: czwartek to dziś");

  // czw pominięty (3. dzień) -> seria 0 w piątek
  ev = Core.evaluateTask(t, "2027-01-08");
  eq(ev.streak, 0, "X=5: trzeci pominięty dzień w tygodniu zeruje serię");
  eq(ev.week[3].status, "missed", "X=5: czwartek oznaczony jako missed");
  eq(ev.weekDone, 1, "X=5: tydzień 1/5");
  eq(ev.bestStreak, 6, "X=5: najlepsza seria to 6");

  // piątek i sobota zrobione, niedziela pominięta (4. dzień ponad limit)
  mark(t, ["2027-01-08", "2027-01-09"]);
  ev = Core.evaluateTask(t, "2027-01-09");
  eq(ev.streak, 2, "X=5: po resecie piątek i sobota budują serię od nowa");
  ev = Core.evaluateTask(t, "2027-01-10"); // niedziela — dziś, nie zrobione
  eq(ev.streak, 2, "X=5: dzisiejsza niedziela jeszcze nic nie psuje");
  ev = Core.evaluateTask(t, "2027-01-11"); // poniedziałek — niedziela pominięta
  eq(ev.streak, 0, "X=5: kolejny pominięty dzień ponad limit też zeruje serię");
  eq(ev.weekDone, 0, "X=5: nowy tydzień 0/5");
})();

/* ---------- 4. angielski X=6 (limit 1), wolny poniedziałek ---------- */

(function () {
  var t = makeTask({ perWeek: 6 });
  // tydzień 1: pon wolny, wt–nd zrobione
  mark(t, range("2026-12-29", 6));

  var ev = Core.evaluateTask(t, "2027-01-03"); // niedziela, zrobiona
  eq(ev.streak, 6, "X=6: wt–nd zrobione, pon wolny -> seria 6");
  eq(ev.weekDone, 6, "X=6: tydzień 6/6");
  eq(ev.week[0].status, "free", "X=6: poniedziałek free");
  eq(ev.passesLeft, 0, "X=6: wolny dzień wykorzystany");

  // tydzień 2: pon wolny, wt zrobiony
  mark(t, ["2027-01-05"]);
  ev = Core.evaluateTask(t, "2027-01-05");
  eq(ev.streak, 7, "X=6: po wolnym poniedziałku seria rośnie dalej");
  eq(ev.week[0].status, "free", "X=6: kolejny poniedziałek free");
  eq(ev.weekDone, 1, "X=6: nowy tydzień 1/6");

  // osobny scenariusz: po wolnym poniedziałku pominięty wtorek i środa (limit 1)
  var t2 = makeTask({ id: "t2", perWeek: 6 });
  mark(t2, range("2026-12-29", 6)); // tydzień 1: wt–nd
  ev = Core.evaluateTask(t2, "2027-01-06"); // środa, dziś jeszcze nie zrobione
  eq(ev.week[0].status, "free", "X=6: poniedziałek w nowym tygodniu free");
  eq(ev.week[1].status, "missed", "X=6: drugi pominięty dzień (wtorek) jest missed");
  eq(ev.week[2].status, "today", "X=6: środa jeszcze dziś");
  eq(ev.streak, 0, "X=6: drugi pominięty dzień w tygodniu zeruje serię");
  eq(ev.passesUsed, 2, "X=6: wykorzystane 2 pominięte dni");
  eq(ev.passesLeft, 0, "X=6: brak wolnych dni");
})();

/* ---------- 5. X=1 (limit 6) ---------- */

(function () {
  var t = makeTask({ perWeek: 1 });
  // tydzień 1: tylko niedziela
  mark(t, ["2027-01-03"]);
  var ev = Core.evaluateTask(t, "2027-01-03");
  eq(ev.streak, 1, "X=1: niedziela zrobiona");
  eq(ev.passesUsed, 6, "X=1: pon–sob to 6 wolnych dni");
  eq(ev.passesLeft, 0, "X=1: limit wolnych dni wyczerpany");
  eq(ev.week[0].status, "free", "X=1: poniedziałek free");

  // tydzień 2: cały pominięty -> reset w niedzielę
  ev = Core.evaluateTask(t, "2027-01-10"); // niedziela, dziś jeszcze nie zrobione
  eq(ev.streak, 1, "X=1: w niedzielę wieczorem seria jeszcze trwa");
  eq(ev.passesUsed, 6, "X=1: 6 pominiętych dni w drugim tygodniu");
  ev = Core.evaluateTask(t, "2027-01-11"); // poniedziałek
  eq(ev.streak, 0, "X=1: cały pominięty tydzień zeruje serię");
})();

/* ---------- 6. zadanie dodane w środku tygodnia ---------- */

(function () {
  // dodane w sobotę 02.01, X=5 (limit 2), sob–nd pominięte
  var t = makeTask({ perWeek: 5, createdAt: "2027-01-02" });
  var ev = Core.evaluateTask(t, "2027-01-04"); // poniedziałek
  eq(ev.streak, 0, "start w sobotę: 2 pominięte dni mieszczą się w limicie");
  eq(ev.passesUsed, 0, "start w sobotę: nowy tydzień liczy wolne dni od zera");
  eq(ev.totalDays, 0, "start w sobotę: zero zrobionych dni");
  eq(ev.week.map(function (d) { return d.status; }), ["today", null, null, null, null, null, null], "start w sobotę: nowy tydzień");
  ok(Core.taskDayStatus(t, "2027-01-01", "2027-01-04") === null, "dzień przed dodaniem zadania ma status null");
  ok(Core.taskDayStatus(t, "2027-01-02", "2027-01-04") === "free", "sobota przed dodaniem? nie — to dzień dodania, wolny");

  mark(t, ["2027-01-04"]);
  ev = Core.evaluateTask(t, "2027-01-05");
  eq(ev.streak, 1, "start w sobotę: poniedziałek buduje serię");

  // dodane w sobotę, sobota zrobiona
  var t2 = makeTask({ id: "t2", perWeek: 5, createdAt: "2027-01-02" });
  mark(t2, ["2027-01-02"]);
  ev = Core.evaluateTask(t2, "2027-01-04");
  eq(ev.streak, 1, "start w sobotę: sobota zrobiona daje serię 1");
  eq(ev.bestStreak, 1, "start w sobotę: najlepsza seria 1");

  // dodane w niedzielę, X=1, niedziela zrobiona, pon pominięty, wt zrobiony
  var t3 = makeTask({ id: "t3", perWeek: 1, createdAt: "2027-01-03" });
  mark(t3, ["2027-01-03", "2027-01-05"]);
  ev = Core.evaluateTask(t3, "2027-01-05");
  eq(ev.streak, 2, "start w niedzielę: seria 2 po poniedziałku wolnym");
  eq(ev.week[0].status, "free", "start w niedzielę: poniedziałek free");
  eq(ev.week[6].status, null, "start w niedzielę: poprzednia niedziela poza bieżącym tygodniem");
})();

/* ---------- 7. wspólne dni ---------- */

(function () {
  var a = makeTask({ id: "a", perWeek: 7, createdAt: "2026-12-28" });
  var b = makeTask({ id: "b", perWeek: 5, createdAt: "2026-12-29" });
  mark(a, ["2026-12-28", "2026-12-29", "2026-12-31"]);
  mark(b, ["2026-12-29", "2026-12-30"]);

  var state = { tasks: [a, b], seen: {}, createdAt: "2026-12-28" };
  var ov = Core.overall(state, "2026-12-31");
  eq(ov.totalDays, 4, "wspólne dni: 28, 29, 30, 31 (29 policzony raz)");
  eq(ov.todayCount, 1, "wspólne dni: dzisiaj zrobione 1 zadanie");
  eq(ov.todayIds, ["a"], "wspólne dni: dzisiaj tylko zadanie a");
  eq(ov.byDate["2026-12-29"], ["a", "b"], "wspólne dni: 29 grudnia oba zadania");
  eq(ov.byDate["2026-12-30"], ["b"], "wspólne dni: 30 grudnia tylko b");

  // data z przyszłości i sprzed dodania zadania są ignorowane
  a.history["2027-01-01"] = {};
  b.history["2026-12-28"] = {};
  ov = Core.overall(state, "2026-12-31");
  eq(ov.totalDays, 4, "wspólne dni: przyszłość i dni sprzed dodania ignorowane");
  delete a.history["2027-01-01"];
  delete b.history["2026-12-28"];

  // usunięcie zadania zabiera jego historię
  ov = Core.overall({ tasks: [a], seen: {} }, "2026-12-31");
  eq(ov.totalDays, 3, "wspólne dni po usunięciu zadania b");
  eq(ov.byDate["2026-12-30"], undefined, "30 grudnia znika razem z zadaniem b");
})();

/* ---------- 8. kamienie milowe ---------- */

(function () {
  // seria 3, potem reset, potem znowu 3: osiągnięcie zostaje w bestStreak
  var t = makeTask({ id: "m1", perWeek: 7, createdAt: "2027-01-04" });
  mark(t, ["2027-01-04", "2027-01-05", "2027-01-06"]); // seria 3
  var ev = Core.evaluateTask(t, "2027-01-07");
  eq(ev.streak, 3, "kamienie: seria 3");
  var ach = Core.taskAchievements(t, ev);
  eq(ach.map(function (a) { return a.id; }), ["task:m1:streak:3"], "kamienie: zdobyty próg serii 3");

  // 7 stycznia pominięty, potem 8–10 zrobione -> nowa seria 3, bestStreak nadal 3
  mark(t, ["2027-01-08", "2027-01-09", "2027-01-10"]);
  ev = Core.evaluateTask(t, "2027-01-11");
  eq(ev.streak, 3, "kamienie: po resecie nowa seria 3 (pt–nd)");
  eq(ev.bestStreak, 3, "kamienie: najlepsza seria bez zmian");
  // 11 stycznia (niedziela) pominięty -> 12 stycznia seria 0
  ev = Core.evaluateTask(t, "2027-01-12");
  eq(ev.streak, 0, "kamienie: po pominiętej niedzieli seria 0 (X=7)");
  eq(ev.bestStreak, 3, "kamienie: najlepsza seria nadal 3");
  eq(Core.taskAchievements(t, ev).map(function (a) { return a.id; }), ["task:m1:streak:3"], "kamienie: osiągnięcie nie znika po resecie serii");

  // 10 łącznych dni zadania
  var t2 = makeTask({ id: "m2", perWeek: 5, createdAt: "2026-12-28" });
  mark(t2, ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08"]);
  ev = Core.evaluateTask(t2, "2027-01-08");
  eq(ev.totalDays, 10, "kamienie: 10 łącznych dni zadania");
  var ids = Core.taskAchievements(t2, ev).map(function (a) { return a.id; });
  ok(ids.indexOf("task:m2:streak:3") >= 0, "kamienie: seria 3 wśród osiągnięć");
  ok(ids.indexOf("task:m2:streak:7") >= 0, "kamienie: seria 7 wśród osiągnięć");
  ok(ids.indexOf("task:m2:days:10") >= 0, "kamienie: 10 dni wśród osiągnięć");
  ok(ids.indexOf("task:m2:days:25") < 0, "kamienie: 25 dni jeszcze niezdobyte");

  // wspólne dni: 10 różnych dni
  var state = { tasks: [], seen: {} };
  for (var i = 0; i < 10; i++) {
    var d = Core.addDays("2026-12-28", i);
    var task = makeTask({ id: "s" + i, createdAt: "2026-12-28", history: {} });
    task.history[d] = {};
    state.tasks.push(task);
  }
  var ov = Core.overall(state, "2027-01-10");
  eq(ov.totalDays, 10, "kamienie: 10 wspólnych dni");
  eq(Core.overallAchievements(ov).map(function (a) { return a.id; }), ["shared:days:10"], "kamienie: wspólny próg 10 dni");

  // pickUnseen
  var unseen = Core.pickUnseen(
    [{ id: "a" }, { id: "b" }, { id: "c" }],
    { a: true, c: true }
  );
  eq(unseen.map(function (a) { return a.id; }), ["b"], "pickUnseen zwraca tylko nowe osiągnięcia");
})();

/* ---------- 9. stan początkowy i walidacja ---------- */

(function () {
  var st = Core.createState("2026-12-31");
  eq(st.tasks.length, 3, "stan początkowy: 3 zadania");
  eq(st.tasks.map(function (t) { return [t.name, t.perWeek, t.target, t.unit]; }), [
    ["Trening na bieżni", 5, 30, "min"],
    ["Angielski", 6, 20, "min"],
    ["Post na social media", 5, 1, "post"]
  ], "stan początkowy: domyślne zadania");
  eq(st.tasks.map(function (t) { return t.createdAt; }), ["2026-12-31", "2026-12-31", "2026-12-31"], "stan początkowy: data dodania");
  eq(st.tasks[0].history, {}, "stan początkowy: pusta historia");

  var r = Core.normalizeTaskInput({ name: "  Medytacja  ", perWeek: 4, target: "10,5", unit: " min ", emoji: "🧘", color: "green" });
  ok(r.ok, "walidacja: poprawny formularz");
  eq(r.value, { name: "Medytacja", perWeek: 4, target: 10.5, unit: "min", emoji: "🧘", color: "green" }, "walidacja: normalizacja wartości");

  r = Core.normalizeTaskInput({ name: "   ", perWeek: 5, target: "", unit: "" });
  ok(!r.ok && !!r.errors.name, "walidacja: pusta nazwa");
  eq(r.value.target, null, "walidacja: puste pole celu daje null");
  eq(r.value.unit, "", "walidacja: pusta jednostka bez celu zostaje pusta");

  r = Core.normalizeTaskInput({ name: "X", perWeek: 9, target: "", unit: "" });
  ok(!r.ok && !!r.errors.perWeek, "walidacja: limit spoza 1–7");

  r = Core.normalizeTaskInput({ name: "X", perWeek: 3, target: "abc", unit: "min" });
  ok(!r.ok && !!r.errors.target, "walidacja: nieliczbowy cel");

  r = Core.normalizeTaskInput({ name: "X", perWeek: 3, target: "20", unit: "" });
  ok(r.ok && r.value.unit === "min", "walidacja: pusta jednostka przy celu dostaje domyślne min");

  r = Core.normalizeTaskInput({ name: "X", perWeek: 3, target: 0, unit: "min" });
  ok(!r.ok && !!r.errors.target, "walidacja: zerowy cel jest błędny");

  eq(Core.parseValue("45"), 45, "parseValue: liczba całkowita");
  eq(Core.parseValue("12,5"), 12.5, "parseValue: przecinek dziesiętny");
  eq(Core.parseValue(" 7 "), 7, "parseValue: spacje");
  eq(Core.parseValue(""), null, "parseValue: puste pole to brak wartości");
  eq(Core.parseValue("abc"), undefined, "parseValue: błąd dla tekstu");
  eq(Core.parseValue("-3"), undefined, "parseValue: błąd dla liczby ujemnej");

  eq(Core.freeDaysPerWeek({ perWeek: 5 }), 2, "wolne dni dla X=5");
  eq(Core.freeDaysPerWeek({ perWeek: 7 }), 0, "wolne dni dla X=7");
  eq(Core.freeDaysPerWeek({ perWeek: 1 }), 6, "wolne dni dla X=1");
  eq(Core.freeDaysPerWeek({ perWeek: 99 }), 0, "wolne dni dla X spoza zakresu (clamp do 7)");

  eq(Core.isDone({ history: { "2026-12-31": {} } }, "2026-12-31"), true, "isDone: prawda dla odhaczonego dnia");
  eq(Core.isDone({ history: {} }, "2026-12-31"), false, "isDone: fałsz dla pustej historii");
  eq(Core.todayValue({ history: { "2026-12-31": { value: 45 } } }, "2026-12-31"), 45, "todayValue: zwraca wartość");
  eq(Core.todayValue({ history: { "2026-12-31": {} } }, "2026-12-31"), null, "todayValue: brak wartości to null");
})();

print("\n" + passed + " testów przeszło, " + failed + " nie przeszło.");
if (failed > 0) throw new Error("Testy nie przeszły");
