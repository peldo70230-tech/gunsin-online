/* Gunsin Online: winter theme (falling snow, icicles, snow on buttons, opening countdown).
   Settings: */
var WINTER_UNTIL = "2027-01-15T00:00:00+01:00";  /* the theme switches itself off after this date */
var OPEN_AT      = "2026-12-25T00:00:00+01:00";  /* opening countdown target (CET); set the exact hour here */

(function () {
  if (Date.now() > Date.parse(WINTER_UNTIL)) return;
  document.documentElement.classList.add("winter");
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function ready(fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }

  ready(function () {
    /* Icicles under the top bar */
    var nav = document.querySelector(".nav");
    if (nav) { var ic = document.createElement("span"); ic.className = "icicles"; ic.setAttribute("aria-hidden", "true"); nav.appendChild(ic); }

    /* Snow on buttons and boxes */
    var capSel = ".btn.primary, .dl-btn:not(.soon), .login-btn, .vote-float, .event, .dcard, .box .btn.main";
    [].forEach.call(document.querySelectorAll(capSel), function (el) {
      if (el.closest(".home .actions") || el.querySelector(":scope > .snowcap")) return;
      var c = document.createElement("span"); c.className = "snowcap"; c.setAttribute("aria-hidden", "true");
      el.classList.add("has-snow"); el.appendChild(c);
    });

    /* Opening countdown under the home title */
    var tag = document.querySelector(".home .tag") || document.querySelector(".home h1");
    var openAt = Date.parse(OPEN_AT), dayEnd = openAt + 86400000;
    if (tag && Date.now() < dayEnd) {
      var box = document.createElement("div"); box.className = "opening";
      box.innerHTML = '<div class="ok" id="open-label">GRAND OPENING · 25 DECEMBER 2026</div>' +
        '<div class="cd" id="open-cd">' +
          '<div class="u has-snow"><b id="cd-d">--</b><span>DAYS</span></div>' +
          '<div class="u has-snow"><b id="cd-h">--</b><span>HOURS</span></div>' +
          '<div class="u has-snow"><b id="cd-m">--</b><span>MIN</span></div>' +
          '<div class="u has-snow"><b id="cd-s">--</b><span>SEC</span></div></div>' ;
      [].forEach.call(box.querySelectorAll(".u"), function (u) { var c = document.createElement("span"); c.className = "snowcap"; c.setAttribute("aria-hidden", "true"); u.appendChild(c); });
      tag.parentNode.insertBefore(box, tag.nextSibling);
      var p2 = function (n) { return (n < 10 ? "0" : "") + n; };
      var cdTick = function () {
        var left = Math.floor((openAt - Date.now()) / 1000);
        if (left <= 0) {
          document.getElementById("open-cd").hidden = true;
          document.getElementById("open-label").textContent = "WE ARE OPENING TODAY · SEE YOU IN GAME";
          if (Date.now() >= dayEnd) box.remove();
          return;
        }
        document.getElementById("cd-d").textContent = Math.floor(left / 86400);
        document.getElementById("cd-h").textContent = p2(Math.floor(left % 86400 / 3600));
        document.getElementById("cd-m").textContent = p2(Math.floor(left % 3600 / 60));
        document.getElementById("cd-s").textContent = p2(left % 60);
      };
      cdTick(); setInterval(cdTick, 1000);
    }

    /* Falling snow */
    if (reduce) return;
    var cv = document.createElement("canvas"); cv.className = "snowfall"; cv.setAttribute("aria-hidden", "true");
    document.body.appendChild(cv);
    var g = cv.getContext("2d"), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.5), flakes = [], wind = 0, windT = 0;
    function size() {
      W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      var want = W < 700 ? 55 : W < 1200 ? 110 : 150;
      while (flakes.length < want) flakes.push(make(true));
      flakes.length = want;
    }
    function make(anywhere) {
      var z = Math.random(); /* 0 = far, 1 = near */
      return { x: Math.random() * W, y: anywhere ? Math.random() * H : -10, z: z,
        r: .8 + z * z * 3.2, vy: 18 + z * 46, sw: 10 + Math.random() * 24, ph: Math.random() * 6.28, a: .35 + z * .55 };
    }
    var last = performance.now(), running = true;
    function frame(now) {
      if (!running) return;
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      windT += dt; wind = Math.sin(windT * .13) * 14 + Math.sin(windT * .41) * 6;
      g.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy * dt; f.ph += dt * (.6 + f.z);
        f.x += (wind * (.4 + f.z) + Math.sin(f.ph) * f.sw * .6) * dt;
        if (f.y > H + 10) { flakes[i] = make(false); continue; }
        if (f.x > W + 10) f.x = -10; else if (f.x < -10) f.x = W + 10;
        if (f.z > .82) { /* soft, close flakes */
          var gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 1.8);
          gr.addColorStop(0, "rgba(255,255,255," + f.a + ")"); gr.addColorStop(1, "rgba(220,235,255,0)");
          g.fillStyle = gr; g.beginPath(); g.arc(f.x, f.y, f.r * 1.8, 0, 6.283); g.fill();
        } else {
          g.fillStyle = "rgba(240,246,255," + f.a + ")"; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.283); g.fill();
        }
      }
      requestAnimationFrame(frame);
    }
    size(); window.addEventListener("resize", size);
    document.addEventListener("visibilitychange", function () {
      running = !document.hidden;
      if (running) { last = performance.now(); requestAnimationFrame(frame); }
    });
    requestAnimationFrame(frame);
  });
})();
