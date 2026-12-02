(function () {
  "use strict";

  document.documentElement.classList.add("js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (id) { return document.getElementById(id); };

  function store(key, value) {
    try {
      if (value === undefined) return JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) { return null; }
  }

  /* ---------- Confetti ---------- */
  var confettiCanvas = $("confetti");
  var cctx = confettiCanvas.getContext("2d");
  var pieces = [];
  var confettiRunning = false;
  var COLORS = ["#ffd23f", "#ff5d8f", "#2ec4b6", "#6c4ab6", "#ff9f1c", "#ffffff"];

  function sizeConfetti() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  sizeConfetti();
  window.addEventListener("resize", sizeConfetti);

  function confetti(count, originX, originY) {
    if (reduceMotion) return;
    var w = confettiCanvas.width;
    for (var i = 0; i < count; i++) {
      pieces.push({
        x: originX !== undefined ? originX : Math.random() * w,
        y: originY !== undefined ? originY : -20,
        vx: (Math.random() - 0.5) * (originX !== undefined ? 14 : 4),
        vy: originY !== undefined ? -Math.random() * 12 - 4 : Math.random() * 3 + 2,
        size: Math.random() * 8 + 6,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        shape: Math.random() < 0.3 ? "heart" : "rect"
      });
    }
    if (!confettiRunning) { confettiRunning = true; requestAnimationFrame(drawConfetti); }
  }

  function drawHeart(ctx, s) {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.3);
    ctx.bezierCurveTo(-s, -s * 0.4, -s * 0.4, -s, 0, -s * 0.4);
    ctx.bezierCurveTo(s * 0.4, -s, s, -s * 0.4, 0, s * 0.3);
    ctx.fill();
  }

  function drawConfetti() {
    cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    for (var i = pieces.length - 1; i >= 0; i--) {
      var p = pieces[i];
      p.vy += 0.25; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      if (p.y > confettiCanvas.height + 30) { pieces.splice(i, 1); continue; }
      cctx.save();
      cctx.translate(p.x, p.y);
      cctx.rotate(p.rot);
      cctx.fillStyle = p.color;
      if (p.shape === "heart") drawHeart(cctx, p.size * 0.8);
      else cctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      cctx.restore();
    }
    if (pieces.length) requestAnimationFrame(drawConfetti);
    else { confettiRunning = false; cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height); }
  }

  /* ---------- Curtain intro ---------- */
  var intro = $("curtainIntro");
  var curtainOpened = false;
  var behindCurtain = document.querySelectorAll(".site-header, main, .site-footer");
  function setInert(on) {
    behindCurtain.forEach(function (el) { el.inert = on; });
  }

  function openCurtain() {
    if (curtainOpened) return;
    curtainOpened = true;
    intro.classList.add("is-open");
    document.body.classList.remove("is-locked");
    setInert(false);
    setTimeout(function () {
      intro.classList.add("is-gone");
      intro.dispatchEvent(new Event("curtain:gone"));
      confetti(140);
    }, reduceMotion ? 0 : 1300);
  }

  $("openCurtain").addEventListener("click", openCurtain);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") openCurtain(); });
  // Deep links skip the show.
  if (location.hash) {
    intro.classList.add("is-open", "is-gone");
    document.body.classList.remove("is-locked");
    curtainOpened = true;
  } else {
    setInert(true);
    $("openCurtain").focus();
    setTimeout(openCurtain, 6000);
  }

  /* ---------- Finished countdown: rolls down to zero once, then stays at 0 ---------- */
  var cd = { d: $("cdDays"), h: $("cdHours"), m: $("cdMins"), s: $("cdSecs") };
  var cdDone = $("cdDone");
  function pad(n, len) { n = String(n); while (n.length < len) n = "0" + n; return n; }
  function show(totalSecs) {
    var s = Math.max(0, Math.round(totalSecs));
    cd.d.textContent = pad(Math.floor(s / 86400), 3);
    cd.h.textContent = pad(Math.floor((s % 86400) / 3600), 2);
    cd.m.textContent = pad(Math.floor((s % 3600) / 60), 2);
    cd.s.textContent = pad(s % 60, 2);
  }
  function finishCountdown() {
    show(0);
    cdDone.classList.add("is-shown");
  }
  function runCountdown() {
    if (reduceMotion) { finishCountdown(); return; }
    var start = 7 * 86400 + 5 * 3600 + 42 * 60 + 9;
    var duration = 2200, t0 = performance.now();
    cdDone.classList.remove("is-shown");
    (function frame(now) {
      var p = Math.min(1, (now - t0) / duration);
      show(start * Math.pow(1 - p, 3));
      if (p < 1) requestAnimationFrame(frame);
      else {
        finishCountdown();
        var r = $("countdown").getBoundingClientRect();
        confetti(80, r.left + r.width / 2, r.top);
      }
    })(t0);
  }
  show(0);
  function watchCountdown() {
    if (!("IntersectionObserver" in window)) { finishCountdown(); return; }
    var cdIO = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { cdIO.disconnect(); runCountdown(); }
    }, { threshold: 0.6 });
    cdIO.observe($("countdown"));
  }
  if (intro.classList.contains("is-gone")) watchCountdown();
  else intro.addEventListener("curtain:gone", watchCountdown, { once: true });

  /* ---------- The inflatable horse ---------- */
  var horse = $("horse");
  var horseBubble = $("horseBubble");
  var horseLines = ["Wheee!", "Nomoshkar-neigh!", "Annyeong-neigh!", "I'm full of hot air!", "Save me a dance!", "Matcha or chai?", "Boop accepted."];
  var horseIdx = 0;
  horse.addEventListener("click", function () {
    horse.classList.remove("is-booped");
    void horse.offsetWidth; // restart the animation
    horse.classList.add("is-booped");
    horseBubble.textContent = horseLines[horseIdx++ % horseLines.length];
    var r = horse.getBoundingClientRect();
    confetti(40, r.left + r.width / 2, r.top + r.height / 3);
  });
  horse.addEventListener("animationend", function (e) {
    if (e.animationName === "boop") horse.classList.remove("is-booped");
  });

  /* ---------- Invitation envelope ---------- */
  var envelope = $("envelope");
  var inviteCard = $("inviteCard");
  var envBtn = $("openEnvelope");
  var CARD_LIFT = 200; // matches translateY in .envelope.is-open .invite-card

  function sizeEnvelope() {
    if (!envelope.classList.contains("is-open")) {
      inviteCard.style.height = "";
      envelope.style.marginTop = "";
      return;
    }
    inviteCard.style.height = "auto";
    var h = inviteCard.scrollHeight;
    inviteCard.style.height = h + "px";
    var inside = envelope.offsetHeight - 14;
    envelope.style.marginTop = Math.max(140, h - inside + CARD_LIFT + 40) + "px";
  }

  envBtn.addEventListener("click", function () {
    var open = envelope.classList.toggle("is-open");
    envBtn.setAttribute("aria-expanded", open);
    envBtn.textContent = open ? "✉️ Tuck it back in" : "💌 Open the envelope";
    if (open) {
      inviteCard.style.height = inviteCard.offsetHeight + "px";
      requestAnimationFrame(sizeEnvelope);
      setTimeout(function () {
        var r = envelope.getBoundingClientRect();
        confetti(90, r.left + r.width / 2, r.top);
      }, reduceMotion ? 0 : 900);
    } else {
      sizeEnvelope();
    }
  });
  window.addEventListener("resize", sizeEnvelope);

  /* ---------- Ticket flip ---------- */
  document.querySelectorAll(".ticket").forEach(function (t) {
    t.addEventListener("click", function () {
      var flipped = t.classList.toggle("is-flipped");
      t.setAttribute("aria-pressed", flipped);
    });
  });

  /* ---------- Traditions lightbox ---------- */
  var lightbox = $("lightbox");
  var lbImg = $("lightboxImg"), lbCap = $("lightboxCaption");
  document.querySelectorAll(".moment").forEach(function (m) {
    m.addEventListener("click", function () {
      var thumb = m.querySelector("img");
      lbImg.src = m.getAttribute("data-full");
      lbImg.alt = thumb.alt;
      lbCap.textContent = m.getAttribute("data-caption");
      if (typeof lightbox.showModal === "function") lightbox.showModal();
      else window.open(lbImg.src, "_blank");
    });
  });
  $("lightboxClose").addEventListener("click", function () { lightbox.close(); });
  lightbox.addEventListener("click", function (e) { if (e.target === lightbox) lightbox.close(); });

  /* ---------- Scroll reveal ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); io.unobserve(entry.target); }
      });
    }, { threshold: 0.15 });
    reveals.forEach(function (el, i) {
      el.style.transitionDelay = (i % 4) * 0.12 + "s";
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- Chestnut catching game ---------- */
  var canvas = $("gameCanvas");
  var ctx = canvas.getContext("2d");
  var W = canvas.width, H = canvas.height;
  var overlay = $("gameOverlay"), gameMsg = $("gameMsg"), startBtn = $("gameStart");
  var scoreEl = $("gameScore"), timeEl = $("gameTime"), bestEl = $("gameBest"), liveEl = $("gameLive");
  var GAME_SECONDS = 25;
  var best = store("mj-best") || 0;
  bestEl.textContent = best;

  var game = {
    running: false, score: 0, timeLeft: GAME_SECONDS,
    clothX: W / 2, clothW: 120, clothY: H - 46,
    items: [], pops: [], spawnTimer: 0, grandmaX: W / 2, grandmaDir: 1, keys: {}, last: 0
  };

  var ITEM_TYPES = [
    { kind: "chestnut", points: 1, weight: 50 },
    { kind: "date", points: 1, weight: 30 },
    { kind: "golden", points: 5, weight: 6 },
    { kind: "sock", points: -2, weight: 14 }
  ];
  var totalWeight = ITEM_TYPES.reduce(function (a, t) { return a + t.weight; }, 0);
  function pickType() {
    var r = Math.random() * totalWeight;
    for (var i = 0; i < ITEM_TYPES.length; i++) { r -= ITEM_TYPES[i].weight; if (r <= 0) return ITEM_TYPES[i]; }
    return ITEM_TYPES[0];
  }

  function spawn() {
    var t = pickType();
    var progress = 1 - game.timeLeft / GAME_SECONDS;
    game.items.push({
      type: t,
      x: game.grandmaX + (Math.random() - 0.5) * 40,
      y: 70,
      vx: (Math.random() - 0.5) * 160,
      vy: 40 + Math.random() * 40,
      g: 260 + progress * 200,
      r: t.kind === "sock" ? 18 : 14,
      rot: 0, vr: (Math.random() - 0.5) * 8
    });
  }

  function drawItem(it) {
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.rotate(it.rot);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#2b1d3a";
    if (it.type.kind === "chestnut" || it.type.kind === "golden") {
      var golden = it.type.kind === "golden";
      ctx.fillStyle = golden ? "#ffd23f" : "#8b4a1c";
      ctx.beginPath();
      ctx.moveTo(0, -it.r);
      ctx.quadraticCurveTo(it.r * 1.2, -it.r * 0.2, it.r * 0.8, it.r * 0.7);
      ctx.quadraticCurveTo(0, it.r * 1.1, -it.r * 0.8, it.r * 0.7);
      ctx.quadraticCurveTo(-it.r * 1.2, -it.r * 0.2, 0, -it.r);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = golden ? "#fff3b0" : "#d9a06b";
      ctx.beginPath(); ctx.ellipse(0, it.r * 0.55, it.r * 0.6, it.r * 0.25, 0, 0, Math.PI * 2); ctx.fill();
      if (golden) {
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(-it.r * 0.3, -it.r * 0.3, 3, 0, Math.PI * 2); ctx.fill();
      }
    } else if (it.type.kind === "date") {
      ctx.fillStyle = "#a2302a";
      ctx.beginPath(); ctx.ellipse(0, 0, it.r * 0.7, it.r * 1.1, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.35)";
      ctx.beginPath(); ctx.moveTo(-3, -it.r * 0.6); ctx.quadraticCurveTo(-6, 0, -3, it.r * 0.6); ctx.stroke();
    } else {
      // Uncle's sock
      ctx.fillStyle = "#7bd389";
      ctx.beginPath();
      ctx.moveTo(-8, -it.r); ctx.lineTo(6, -it.r); ctx.lineTo(6, 4);
      ctx.quadraticCurveTo(20, 6, 18, 16); ctx.lineTo(-6, 16);
      ctx.quadraticCurveTo(-12, 14, -8, 4); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#ff5d8f"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-7, -it.r + 6); ctx.lineTo(5, -it.r + 6); ctx.stroke();
    }
    ctx.restore();
  }

  function drawGrandma() {
    ctx.font = "44px 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("👵", game.grandmaX, 36);
  }

  function drawCloth() {
    var x = game.clothX, y = game.clothY, w = game.clothW;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#2b1d3a";
    ctx.fillStyle = "#ff5d8f";
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.quadraticCurveTo(x, y + 44, x + w / 2, y);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x - w / 2 + 6, y + 2); ctx.quadraticCurveTo(x, y + 36, x + w / 2 - 6, y + 2); ctx.stroke();
    ctx.fillStyle = "#f2c39b"; ctx.strokeStyle = "#2b1d3a"; ctx.lineWidth = 3;
    [x - w / 2, x + w / 2].forEach(function (hx) {
      ctx.beginPath(); ctx.arc(hx, y, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
  }

  function drawScene() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "rgba(43,29,58,.08)";
    ctx.fillRect(0, H - 14, W, 14);
    drawGrandma();
    game.items.forEach(drawItem);
    drawCloth();
    game.pops.forEach(function (p) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.font = "bold 26px Fredoka, sans-serif";
      ctx.fillStyle = p.color;
      ctx.strokeStyle = "#2b1d3a"; ctx.lineWidth = 4;
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillText(p.text, p.x, p.y);
      ctx.globalAlpha = 1;
    });
  }

  function update(dt) {
    var speed = 520;
    if (game.keys.ArrowLeft) game.clothX -= speed * dt;
    if (game.keys.ArrowRight) game.clothX += speed * dt;
    game.clothX = Math.max(game.clothW / 2, Math.min(W - game.clothW / 2, game.clothX));

    game.grandmaX += game.grandmaDir * 140 * dt;
    if (game.grandmaX > W - 60 || game.grandmaX < 60) game.grandmaDir *= -1;

    game.spawnTimer -= dt;
    if (game.spawnTimer <= 0) {
      spawn();
      var progress = 1 - game.timeLeft / GAME_SECONDS;
      game.spawnTimer = 0.75 - progress * 0.4;
    }

    for (var i = game.items.length - 1; i >= 0; i--) {
      var it = game.items[i];
      it.vy += it.g * dt;
      it.x += it.vx * dt; it.y += it.vy * dt; it.rot += it.vr * dt;
      if (it.x < it.r || it.x > W - it.r) { it.vx *= -1; it.x = Math.max(it.r, Math.min(W - it.r, it.x)); }

      var caught = it.y + it.r >= game.clothY && it.y - it.r <= game.clothY + 24 &&
        Math.abs(it.x - game.clothX) <= game.clothW / 2;
      if (caught) {
        game.score = Math.max(0, game.score + it.type.points);
        scoreEl.textContent = game.score;
        game.pops.push({
          text: (it.type.points > 0 ? "+" : "") + it.type.points + (it.type.kind === "sock" ? " ew!" : ""),
          x: it.x, y: game.clothY - 20, life: 1,
          color: it.type.points > 0 ? "#ffd23f" : "#7bd389"
        });
        game.items.splice(i, 1);
      } else if (it.y > H + 30) {
        game.items.splice(i, 1);
      }
    }
    for (var j = game.pops.length - 1; j >= 0; j--) {
      game.pops[j].y -= 50 * dt; game.pops[j].life -= dt * 1.2;
      if (game.pops[j].life <= 0) game.pops.splice(j, 1);
    }

    game.timeLeft -= dt;
    timeEl.textContent = Math.max(0, Math.ceil(game.timeLeft));
    if (game.timeLeft <= 0) endGame();
  }

  function loop(ts) {
    if (!game.running) return;
    var dt = Math.min(0.05, (ts - game.last) / 1000 || 0);
    game.last = ts;
    update(dt);
    drawScene();
    if (game.running) requestAnimationFrame(loop);
  }

  function startGame() {
    game.running = true;
    game.score = 0; game.timeLeft = GAME_SECONDS;
    game.items = []; game.pops = []; game.spawnTimer = 0.3;
    scoreEl.textContent = "0"; timeEl.textContent = GAME_SECONDS;
    overlay.hidden = true;
    liveEl.textContent = "Game started. Catch the chestnuts!";
    game.last = performance.now();
    requestAnimationFrame(loop);
  }

  function verdict(n) {
    if (n === 0) return "Zero?! The elders are… concerned.";
    if (n === 1) return "1 grandchild. Tradition is satisfied. Barely.";
    if (n <= 6) return n + " grandchildren! A cosy, happy household.";
    if (n <= 15) return n + " grandchildren! Both grandmothers are already knitting.";
    return n + " grandchildren?! You'll need a bigger house. And a bus.";
  }

  function endGame() {
    game.running = false;
    game.items = [];
    drawScene();
    var isBest = game.score > best;
    if (isBest) { best = game.score; store("mj-best", best); bestEl.textContent = best; }
    gameMsg.textContent = verdict(game.score) + (isBest && game.score > 0 ? " 🏆 New best!" : "");
    startBtn.textContent = "↻ Play again";
    overlay.hidden = false;
    liveEl.textContent = "Time's up. You scored " + game.score + ". " + verdict(game.score);
    startBtn.focus();
    if (game.score > 5) {
      var r = canvas.getBoundingClientRect();
      confetti(80, r.left + r.width / 2, r.top + r.height / 2);
    }
  }

  function pointerToCloth(clientX) {
    var r = canvas.getBoundingClientRect();
    game.clothX = ((clientX - r.left) / r.width) * W;
  }
  canvas.addEventListener("pointermove", function (e) { if (game.running) pointerToCloth(e.clientX); });
  canvas.addEventListener("pointerdown", function (e) { if (game.running) pointerToCloth(e.clientX); });
  window.addEventListener("keydown", function (e) {
    if (!game.running || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    game.keys[e.key] = true;
    e.preventDefault();
  });
  window.addEventListener("keyup", function (e) { game.keys[e.key] = false; });
  startBtn.addEventListener("click", startGame);
  drawScene();

  /* ---------- Great debates (polls) ---------- */
  document.querySelectorAll(".poll").forEach(function (poll) {
    var id = poll.getAttribute("data-poll");
    var base = { a: +poll.getAttribute("data-a"), b: +poll.getAttribute("data-b") };
    var storeKey = "hi-poll-" + id;
    var myVote = store(storeKey);
    var btns = { a: poll.querySelector('[data-choice="a"]'), b: poll.querySelector('[data-choice="b"]') };
    var result = poll.querySelector(".vs__result");
    var fill = poll.querySelector(".meter__fill");

    function render(popTeam) {
      var a = base.a + (myVote === "a" ? 1 : 0);
      var b = base.b + (myVote === "b" ? 1 : 0);
      poll.querySelector('[data-count="a"]').textContent = a;
      poll.querySelector('[data-count="b"]').textContent = b;
      fill.style.width = (a / (a + b)) * 100 + "%";
      ["a", "b"].forEach(function (k) {
        btns[k].classList.toggle("is-picked", myVote === k);
        btns[k].setAttribute("aria-pressed", myVote === k);
      });
      var msg = result.getAttribute("data-neutral");
      if (myVote === "a") msg = result.getAttribute(a > b ? "data-a-win" : "data-a-lose");
      if (myVote === "b") msg = result.getAttribute(b > a ? "data-b-win" : "data-b-lose");
      result.textContent = msg;
      if (popTeam) {
        var btn = btns[popTeam];
        btn.classList.remove("is-pop"); void btn.offsetWidth; btn.classList.add("is-pop");
      }
    }
    ["a", "b"].forEach(function (k) {
      btns[k].addEventListener("click", function () {
        myVote = k;
        store(storeKey, k);
        render(k);
        var r = btns[k].getBoundingClientRect();
        confetti(30, r.left + r.width / 2, r.top + r.height / 2);
      });
    });
    render();
  });

  /* ---------- RSVP ---------- */
  var form = $("rsvpForm");
  var thanks = $("rsvpThanks");
  var guestsField = $("guestsField"), eventsField = $("eventsField");

  form.addEventListener("change", function (e) {
    if (e.target.name !== "attend") return;
    var coming = e.target.value === "yes";
    guestsField.hidden = !coming;
    eventsField.hidden = !coming;
  });

  function setError(input, errEl, msg) {
    errEl.textContent = msg;
    if (msg) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
    return !msg;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("name"), email = $("email");
    var okName = setError(name, $("nameError"), name.value.trim() ? "" : "Even puppets have names! Please add yours.");
    var okEmail = setError(email, $("emailError"),
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? "" : "That email looks a bit tangled. Try again?");
    if (!okName) { name.focus(); return; }
    if (!okEmail) { email.focus(); return; }

    var data = new FormData(form);
    var first = name.value.trim().split(/\s+/)[0];
    var coming = data.get("attend") === "yes";
    var song = (data.get("song") || "").trim();
    var teaLine = { matcha: "A matcha will be waiting 🍵", chai: "A chai will be waiting ☕", both: "Both bars have been warned 🍵☕" }[data.get("tea")] || "";

    $("ticketCount").textContent = coming ? data.get("guests") : "0 (+1 puppet)";
    $("thanksTitle").textContent = coming ? "See you in Seattle, " + first + "!" : "We'll miss you, " + first + "!";
    $("thanksMsg").textContent = coming
      ? teaLine + (song ? " · The DJ has been warned about “" + song + "”." : " · The puppets are bowing in your honour.")
      : "Thank you for your love and blessings — we'll save you a slice of cake.";

    form.hidden = true;
    thanks.hidden = false;
    thanks.focus();
    if (coming) confetti(160);
  });

  $("rsvpAgain").addEventListener("click", function () {
    thanks.hidden = true;
    form.hidden = false;
    $("name").focus();
  });
})();
