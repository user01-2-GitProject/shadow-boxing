"use strict";
/* Shadow Boxing — Pawating web edition. Plain JS, no dependencies. */

var DIRS = ["up", "down", "left", "right"];
var ARROW = { up: "▲", down: "▼", left: "◀", right: "▶" };
var POINT_ROT = { right: 0, down: 90, left: 180, up: 270 };
var LOOK_OFF = { up: [0, -5], down: [0, 5], left: [-6, 0], right: [6, 0], none: [0, 0] };

var PERSONAS = [
  {
    id: "captain", name: "Captain Cham", color: "#3b82f6", skin: "#f2c894", acc: "cap",
    tempo: 520, pitch: 1.0,
    chant: { shadow: ["Ready…", "Set…", "POINT!"], cham: ["참!", "참!", "참!"] },
    intro: "By the book. Beat the point, not the man.",
    taunts: ["Textbook catch.", "You read the manual backwards.", "Gotcha."],
    groans: ["Clean dodge. Annoyingly clean.", "Hmph. Again.", "You were ready. Rare."]
  },
  {
    id: "bandi", name: "Bandi the Rookie", color: "#22c55e", skin: "#ffd9ad", acc: "freckles",
    tempo: 380, pitch: 1.5,
    chant: { shadow: ["Go!", "Go!", "GO!"], cham: ["참참!", "참!", "참참참!"] },
    intro: "First week on the job and already UNDEFEATED (in his head).",
    taunts: ["I DID IT! Did you see?! ", "YESSS! Rookie of the year!", "Got you got you got you!"],
    groans: ["Wha— how'd you move so fast?!", "That was luck! Probably!", "Okay okay, rematch in my head…"]
  },
  {
    id: "seo", name: "Madame Seo", color: "#a855f7", skin: "#eec39b", acc: "glasses",
    tempo: 700, pitch: 0.8,
    chant: { shadow: ["One.", "Two.", "There."], cham: ["참.", "참.", "참."] },
    intro: "She has seen ten thousand points. Yours will not surprise her.",
    taunts: ["Predictable.", "As expected.", "You look where I tell you to look."],
    groans: ["…Interesting.", "Adequate reflexes.", "Do not let it go to your head."]
  },
  {
    id: "baek", name: "Grandpa Baek", color: "#f97316", skin: "#e8b184", acc: "mustache",
    tempo: 580, pitch: 0.9,
    chant: { shadow: ["Heh!", "Heh!", "Ho!"], cham: ["참!", "참!", "참! (heh)"] },
    intro: "Forty years of pointing. The mustache has seen things.",
    taunts: ["Ho ho! The old ways still work.", "Caught you, young one.", "Experience: one. Reflexes: also one."],
    groans: ["Quick as your grandmother. She was quick.", "Heh. The knees are gone but the eyes work.", "Well pointed… by you. Rude."]
  }
];

function $(id) { return document.getElementById(id); }
var el = {};
["stage", "bubble", "personaTag", "rivalWrap", "pointArrow", "youEyes", "youLabel",
 "timerFill", "callout", "scoreVal", "bestVal", "streakVal", "heartsVal", "roundVal",
 "overlay", "overlayTitle", "overlaySub", "overlayStats", "pickerLabel", "picker",
 "overlayMainBtn", "overlayResumeBtn", "centerBtn", "floats", "skinBtn", "soundBtn",
 "gameTitle", "homeBtn"].forEach(function (id) { el[id] = $(id); });
var padBtns = Array.prototype.slice.call(document.querySelectorAll(".pad[data-dir]"));

var store = {
  get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

var S = {
  skin: store.get("sb-skin", "shadow"),
  sound: store.get("sb-sound", true),
  best: store.get("sb-best", 0),
  personaIndex: 0,
  shuffle: false,
  phase: "menu",           // menu | chant | look | resolve | point | cpuReveal | gameover
  paused: false,
  score: 0, streak: 0, bestStreak: 0, hearts: 3,
  round: 0, dodges: 0, catches: 0, playerCatches: 0,
  roundsWithRival: 0, pendingPointTurn: false,
  beat: 0, pointDir: null, lookDir: "none", pointChoice: null, cpuLook: null,
  phaseStart: 0, phaseDur: 0, phaseEnd: 0, pausedAt: 0,
  reactionStart: 0, windowMs: 0
};

var audioCtx = null;
function beep(freq, dur, type, vol) {
  if (!S.sound) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    var o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || "square"; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.05, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + (dur || 0.09));
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + (dur || 0.09));
  } catch (e) {}
}
function buzz(ms) { if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} } }

function persona() { return PERSONAS[S.personaIndex]; }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randDir() { return DIRS[Math.floor(Math.random() * DIRS.length)]; }
function speedScale() { return Math.max(0.6, 1 - (S.round - 1) * 0.03); }
function beatMs() { return Math.round(persona().tempo * speedScale()); }
function windowMs() { return Math.round(Math.max(520, 1250 * speedScale())); }

/* ---------------- rendering ---------------- */
var HEART_SVG = '<svg class="heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.9-10-9.3C.3 8.6 2.2 4.5 6.2 4.5c2.2 0 3.7 1.2 4.6 2.7.9-1.5 2.4-2.7 4.6-2.7 4 0 5.9 4.1 4.2 7.2C19.5 16.1 12 21 12 21z"/></svg>';
var HEART_LOST = HEART_SVG.replace('class="heart"', 'class="heart lost"');

function renderHearts(pop) {
  var html = "";
  for (var i = 0; i < 3; i++) html += i < S.hearts ? HEART_SVG : HEART_LOST;
  el.heartsVal.innerHTML = html;
  if (pop && el.heartsVal.children.length) {
    var last = el.heartsVal.children[Math.min(S.hearts, 2)];
    if (last) last.classList.add("pop");
  }
}
function renderStats() {
  el.scoreVal.textContent = S.score;
  el.bestVal.textContent = S.best;
  el.streakVal.textContent = S.streak;
  el.roundVal.textContent = S.round > 0 ? S.round : "–";
}
function bumpScore() { el.scoreVal.classList.remove("bump"); void el.scoreVal.offsetWidth; el.scoreVal.classList.add("bump"); }

function applyPersona() {
  var p = persona();
  el.stage.style.setProperty("--pc", p.color);
  el.stage.style.setProperty("--ps", p.skin);
  el.personaTag.textContent = p.name + (S.shuffle ? " · Shuffle" : "");
  el.personaTag.style.background = p.color;
  $("accCap").style.display = p.acc === "cap" ? "" : "none";
  $("accCapBrim").style.display = p.acc === "cap" ? "" : "none";
  $("accGlasses").style.display = p.acc === "glasses" ? "" : "none";
  $("accFreckles").style.display = p.acc === "freckles" ? "" : "none";
  $("accMustache").style.display = p.acc === "mustache" ? "" : "none";
  $("accBrows").style.display = p.acc === "mustache" ? "" : "none";
  document.querySelectorAll(".pick").forEach(function (b, i) {
    b.classList.toggle("sel", S.shuffle ? i === PERSONAS.length : i === S.personaIndex);
  });
}
function say(text) { el.bubble.textContent = text; }
function callout(text) { el.callout.textContent = text; }

function setLook(dir) {
  S.lookDir = dir;
  var off = LOOK_OFF[dir] || LOOK_OFF.none;
  el.youEyes.setAttribute("transform", "translate(" + off[0] + "," + off[1] + ")");
  el.youLabel.textContent = dir === "none" ? "YOU" : "YOU " + ARROW[dir];
}
function showPoint(dir) {
  if (!dir) { el.pointArrow.classList.remove("show"); padBtns.forEach(function (b) { b.classList.remove("danger"); }); return; }
  el.pointArrow.style.transform = "translate(-50%,-50%) rotate(" + POINT_ROT[dir] + "deg) translateX(86px)";
  el.pointArrow.classList.add("show");
  padBtns.forEach(function (b) { b.classList.toggle("danger", b.getAttribute("data-dir") === dir); });
}
function flash(kind) {
  el.stage.classList.remove("flash-good", "flash-bad"); void el.stage.offsetWidth;
  el.stage.classList.add(kind === "good" ? "flash-good" : "flash-bad");
}
function floatScore(text, bad, xPct) {
  var f = document.createElement("div");
  f.className = "float-score" + (bad ? " bad" : "");
  f.textContent = text;
  f.style.left = (xPct || 58) + "%"; f.style.top = "34%";
  el.floats.appendChild(f);
  setTimeout(function () { f.remove(); }, 950);
}
function confetti() {
  var colors = ["#ffd23f", "#4ade80", "#3b82f6", "#fb4d6d", "#a855f7"];
  for (var i = 0; i < 14; i++) {
    var c = document.createElement("div");
    c.className = "confetti";
    c.style.background = pick(colors);
    c.style.left = (38 + Math.random() * 24) + "%";
    c.style.top = "30%";
    c.style.setProperty("--dx", (Math.random() * 160 - 80) + "px");
    el.floats.appendChild(c);
    (function (n) { setTimeout(function () { n.remove(); }, 900); })(c);
  }
}

function renderCenter() {
  var b = el.centerBtn;
  b.classList.remove("home");
  if (S.phase === "menu") b.textContent = "START";
  else if (S.phase === "gameover") { b.textContent = "HOME"; b.classList.add("home"); }
  else if (S.paused) { b.textContent = "HOME"; b.classList.add("home"); }
  else b.textContent = "PAUSE";
}
function setOverlay(open, mode) {
  el.overlay.classList.toggle("open", open);
  if (!open) { renderCenter(); return; }
  el.overlayResumeBtn.style.display = "none";
  if (mode === "menu") {
    el.overlayTitle.textContent = S.skin === "cham" ? "참참참 Cham Cham Cham" : "Shadow Boxing";
    el.overlaySub.textContent = "He points. You look — anywhere but there. A Pawating tiny game.";
    el.overlayStats.style.display = "none";
    el.pickerLabel.style.display = "";
    el.picker.style.display = "";
    el.overlayMainBtn.textContent = "▶ Start";
    el.overlayMainBtn.style.display = "";
  } else if (mode === "gameover") {
    el.overlayTitle.textContent = "Caught! Game over";
    el.overlaySub.textContent = sayingsForGameOver();
    el.overlayStats.style.display = "";
    el.overlayStats.innerHTML =
      "Score " + S.score + " · Best " + S.best + (S.score >= S.best && S.score > 0 ? " · NEW BEST!" : "") +
      "<br>Rounds " + S.round + " · Dodges " + S.dodges + " · Best streak " + S.bestStreak +
      "<br>You caught him " + S.playerCatches + " time" + (S.playerCatches === 1 ? "" : "s");
    el.pickerLabel.style.display = "";
    el.picker.style.display = "";
    el.overlayMainBtn.textContent = "▶ Play again";
    el.overlayMainBtn.style.display = "";
  } else if (mode === "pause") {
    el.overlayTitle.textContent = "Paused";
    el.overlaySub.textContent = "The point is frozen. So is he.";
    el.overlayStats.style.display = "none";
    el.pickerLabel.style.display = "none";
    el.picker.style.display = "none";
    el.overlayMainBtn.style.display = "none";
    el.overlayResumeBtn.style.display = "";
  }
  renderCenter();
}
function sayingsForGameOver() {
  return persona().name + " sends his regards. The mustache remains undefeated (this time).";
}

/* ---------------- game flow ---------------- */
function setPhase(phase, durMs) {
  S.phase = phase;
  S.phaseStart = performance.now();
  S.phaseDur = durMs;
  S.phaseEnd = S.phaseStart + durMs;
  renderCenter();
}
function startGame() {
  S.score = 0; S.streak = 0; S.bestStreak = 0; S.hearts = 3;
  S.round = 0; S.dodges = 0; S.catches = 0; S.playerCatches = 0;
  S.roundsWithRival = 0; S.pendingPointTurn = false; S.paused = false;
  setLook("none"); showPoint(null);
  renderHearts(false); renderStats();
  setOverlay(false);
  nextRound();
}
function nextRound() {
  S.round++;
  if (S.shuffle) {
    S.roundsWithRival++;
    if (S.roundsWithRival > 3) {
      var n; do { n = Math.floor(Math.random() * PERSONAS.length); } while (n === S.personaIndex);
      S.personaIndex = n; S.roundsWithRival = 1;
      applyPersona();
    }
  }
  S.pointDir = randDir();
  S.beat = 0;
  setLook("none"); showPoint(null);
  el.stage.classList.remove("danger");
  say(persona().chant[S.skin][0]);
  callout("Round " + S.round + " — " + persona().name + " is winding up…");
  renderStats();
  setPhase("chant", beatMs());
  beep(440 * persona().pitch, 0.07);
}
function revealPoint() {
  showPoint(S.pointDir);
  el.rivalWrap.classList.remove("snap"); void el.rivalWrap.offsetWidth; el.rivalWrap.classList.add("snap");
  el.stage.classList.add("danger");
  say(pick(["There!", "That way!", "Look… there!", "👉"]) === "👉" ? "THERE!" : pick(["There!", "That way!", "THERE!"]));
  callout("LOOK — anywhere but " + ARROW[S.pointDir] + "!");
  S.reactionStart = performance.now();
  setPhase("look", windowMs());
  beep(660 * persona().pitch, 0.08);
}
function resolveLook(dir) {
  if (S.phase !== "look" || S.paused) return;
  setLook(dir);
  var remain = Math.max(0, S.phaseEnd - performance.now());
  var frac = S.phaseDur ? remain / S.phaseDur : 0;
  if (dir === S.pointDir) { caught("You looked right at it."); return; }
  var gained = 100, tag = "+100";
  if (frac > 0.62) { gained += 50; tag = "LIGHTNING +150"; }
  else if (frac > 0.36) { gained += 25; tag = "Sharp +125"; }
  S.score += gained; S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak); S.dodges++;
  if (S.dodges % 5 === 0) S.pendingPointTurn = true;
  say(pick(persona().groans));
  callout("Dodged! " + (S.pendingPointTurn ? "Your turn to point next!" : ""));
  floatScore(tag, false);
  flash("good");
  beep(880, 0.07); setTimeout(function () { beep(1174, 0.09); }, 70);
  showPoint(null); el.stage.classList.remove("danger");
  renderStats(); bumpScore();
  setPhase("resolve", 720);
}
function caught(why) {
  S.hearts--; S.streak = 0; S.catches++;
  say(pick(persona().taunts));
  callout("CAUGHT! " + why);
  floatScore("-1 ♥", true, 40);
  flash("bad"); buzz(120);
  beep(196, 0.16, "sawtooth", 0.06);
  showPoint(null); el.stage.classList.remove("danger");
  renderHearts(true); renderStats();
  setPhase("resolve", 900);
}
function startPointTurn() {
  S.pendingPointTurn = false;
  S.pointChoice = null; showPoint(null); setLook("none");
  say("Your point. Make it sneaky.");
  callout("YOUR TURN — tap a direction to point!");
  setPhase("point", 6000);
}
function choosePoint(dir) {
  if (S.phase !== "point" || S.paused) return;
  S.pointChoice = dir;
  S.cpuLook = Math.random() < 0.3 ? dir : randDir();
  showPoint(dir);
  setLook(S.cpuLook);
  if (S.cpuLook === dir) {
    S.score += 250; S.playerCatches++;
    say(pick(persona().groans));
    callout("YOU CAUGHT HIM! +250");
    floatScore("+250", false, 50); confetti(); flash("good");
    beep(784, 0.08); setTimeout(function () { beep(1046, 0.1); }, 80);
  } else {
    say(pick(persona().taunts));
    callout("He dodged it — looked " + ARROW[S.cpuLook] + ".");
    flash("bad");
    beep(330, 0.1);
  }
  renderStats(); bumpScore();
  setPhase("cpuReveal", 950);
}
function endPointTurn() {
  showPoint(null);
  if (S.hearts <= 0) return gameOver();
  nextRound();
}
function gameOver() {
  setPhase("gameover", 0);
  if (S.score > S.best) { S.best = S.score; store.set("sb-best", S.best); }
  renderStats();
  say("…");
  callout("Final score: " + S.score);
  setOverlay(true, "gameover");
}
function afterResolve() {
  if (S.hearts <= 0) return gameOver();
  if (S.pendingPointTurn) return startPointTurn();
  nextRound();
}
function handlePhaseEnd() {
  if (S.phase === "chant") {
    S.beat++;
    if (S.beat < 3) {
      say(persona().chant[S.skin][S.beat]);
      beep(440 * persona().pitch, 0.07);
      setPhase("chant", beatMs());
    } else revealPoint();
  } else if (S.phase === "look") {
    caught("Too slow — you froze.");
  } else if (S.phase === "resolve") {
    afterResolve();
  } else if (S.phase === "point") {
    callout("Chance gone — he got bored.");
    say("Too slow, pointer.");
    setPhase("cpuReveal", 500);
    S.pointChoice = null;
  } else if (S.phase === "cpuReveal") {
    if (S.pointChoice === null && S.hearts > 0) { nextRound(); }
    else endPointTurn();
  }
}

/* timer loop */
setInterval(function () {
  if (S.paused) return;
  var now = performance.now();
  if (S.phase === "look" || S.phase === "point" || S.phase === "chant") {
    var frac = S.phaseDur ? Math.max(0, (S.phaseEnd - now) / S.phaseDur) : 0;
    el.timerFill.style.width = (S.phase === "look" ? frac * 100 : 100) + "%";
    el.timerFill.classList.toggle("hot", S.phase === "look" && frac < 0.35);
  } else el.timerFill.style.width = "0%";
  if ((S.phase === "chant" || S.phase === "look" || S.phase === "resolve" || S.phase === "point" || S.phase === "cpuReveal") && now >= S.phaseEnd) {
    handlePhaseEnd();
  }
}, 30);

/* ---------------- pause / home ---------------- */
function pauseGame() {
  if (S.paused || ["menu", "gameover"].indexOf(S.phase) >= 0) return;
  S.paused = true; S.pausedAt = performance.now();
  setOverlay(true, "pause");
}
function resumeGame() {
  if (!S.paused) return;
  var delta = performance.now() - S.pausedAt;
  S.phaseStart += delta; S.phaseEnd += delta;
  S.paused = false;
  setOverlay(false);
}
function goHome() {
  S.paused = false;
  setPhase("menu", 0);
  showPoint(null); setLook("none");
  el.stage.classList.remove("danger");
  el.timerFill.style.width = "0%";
  say(persona().intro);
  callout("Pick a rival, then hit START.");
  setOverlay(true, "menu");
  renderCenter();
}
function centerAction() {
  if (S.phase === "menu") startGame();
  else if (S.phase === "gameover") goHome();
  else if (S.paused) goHome();
  else pauseGame();
}

/* ---------------- input ---------------- */
function pressDir(dir) {
  padBtns.forEach(function (b) {
    if (b.getAttribute("data-dir") === dir) {
      b.classList.add("pressed"); setTimeout(function () { b.classList.remove("pressed"); }, 120);
    }
  });
  if (S.paused) return;
  if (S.phase === "look") resolveLook(dir);
  else if (S.phase === "point") choosePoint(dir);
}
padBtns.forEach(function (b) {
  b.addEventListener("click", function () { pressDir(b.getAttribute("data-dir")); });
});
el.centerBtn.addEventListener("click", centerAction);
el.homeBtn.addEventListener("click", function () { if (S.phase !== "menu") goHome(); });
el.overlayMainBtn.addEventListener("click", function () {
  if (S.phase === "gameover" || S.phase === "menu") startGame();
});
el.overlayResumeBtn.addEventListener("click", resumeGame);

document.addEventListener("keydown", function (e) {
  var k = e.key.toLowerCase();
  var map = { arrowup: "up", w: "up", arrowdown: "down", s: "down", arrowleft: "left", a: "left", arrowright: "right", d: "right" };
  if (map[k]) { e.preventDefault(); pressDir(map[k]); }
  else if (k === " " || k === "enter") {
    e.preventDefault();
    if (S.paused) resumeGame(); else centerAction();
  } else if (k === "escape" && S.paused) resumeGame();
});

/* swipe on the stage */
var touchX = null, touchY = null;
el.stage.addEventListener("touchstart", function (e) {
  if (e.target.closest(".overlay") || e.target.closest("button")) return;
  touchX = e.changedTouches[0].clientX; touchY = e.changedTouches[0].clientY;
}, { passive: true });
el.stage.addEventListener("touchend", function (e) {
  if (touchX === null) return;
  var dx = e.changedTouches[0].clientX - touchX, dy = e.changedTouches[0].clientY - touchY;
  touchX = touchY = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  pressDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
}, { passive: true });

/* ---------------- picker / settings ---------------- */
function buildPicker() {
  el.picker.innerHTML = "";
  PERSONAS.forEach(function (p, i) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "pick";
    b.innerHTML = '<span class="dot" style="background:' + p.color + '"></span>' + p.name.split(" ")[0] + (p.name.split(" ")[1] ? "<br>" + p.name.split(" ").slice(1).join(" ") : "");
    b.addEventListener("click", function () {
      S.personaIndex = i; S.shuffle = false; S.roundsWithRival = 0;
      applyPersona(); say(p.intro);
    });
    el.picker.appendChild(b);
  });
  var sh = document.createElement("button");
  sh.type = "button"; sh.className = "pick";
  sh.innerHTML = '<span class="dot" style="background:conic-gradient(#3b82f6,#22c55e,#a855f7,#f97316)"></span>Shuffle<br>mode';
  sh.addEventListener("click", function () {
    S.shuffle = true; S.roundsWithRival = 0;
    applyPersona(); say("A new rival every 3 rounds. Nobody is safe.");
  });
  el.picker.appendChild(sh);
}
function applySkin() {
  document.body.setAttribute("data-skin", S.skin);
  el.skinBtn.textContent = "Skin: " + (S.skin === "cham" ? "Cham" : "Shadow");
  el.gameTitle.textContent = S.skin === "cham" ? "참참참 Cham Cham" : "Shadow Boxing";
  store.set("sb-skin", S.skin);
}
el.skinBtn.addEventListener("click", function () {
  S.skin = S.skin === "cham" ? "shadow" : "cham";
  applySkin();
  if (S.phase === "menu") { el.overlayTitle.textContent = S.skin === "cham" ? "참참참 Cham Cham Cham" : "Shadow Boxing"; }
});
el.soundBtn.addEventListener("click", function () {
  S.sound = !S.sound;
  el.soundBtn.textContent = "Sound: " + (S.sound ? "On" : "Off");
  store.set("sb-sound", S.sound);
  if (S.sound) beep(880, 0.06);
});
document.addEventListener("visibilitychange", function () {
  if (document.hidden && !S.paused && ["chant", "look", "point"].indexOf(S.phase) >= 0) pauseGame();
});

/* ---------------- init ---------------- */
buildPicker();
applyPersona();
applySkin();
el.soundBtn.textContent = "Sound: " + (S.sound ? "On" : "Off");
renderHearts(false);
renderStats();
say(persona().intro);
setOverlay(true, "menu");
renderCenter();
