/* Gunsin Online: winter theme (WebGL snowfall, snow on buttons, frost line, opening countdown).
   Settings: */
var WINTER_UNTIL = "2027-01-15T00:00:00+01:00";  /* the theme switches itself off after this date */
var OPEN_AT      = "2026-12-25T00:00:00+01:00";  /* opening countdown target (CET); set the exact hour here */

(function () {
  if (Date.now() > Date.parse(WINTER_UNTIL)) return;
  document.documentElement.classList.add("winter");
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function ready(fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }

  ready(function () {
    /* Thin frost line under the top bar */
    var nav = document.querySelector(".nav");
    if (nav) { var fl = document.createElement("span"); fl.className = "frostline"; fl.setAttribute("aria-hidden", "true"); nav.appendChild(fl); }

    /* Opening countdown under the home title */
    var tag = document.querySelector(".home .tag") || document.querySelector(".home h1");
    var openAt = Date.parse(OPEN_AT), dayEnd = openAt + 86400000;
    if (tag && Date.now() < dayEnd) {
      var box = document.createElement("div"); box.className = "opening";
      box.innerHTML = '<div class="ok" id="open-label">GRAND OPENING · 25 DECEMBER 2026</div>' +
        '<div class="cd" id="open-cd">' +
          '<div class="u"><b id="cd-d">--</b><span>DAYS</span></div>' +
          '<div class="u"><b id="cd-h">--</b><span>HOURS</span></div>' +
          '<div class="u"><b id="cd-m">--</b><span>MIN</span></div>' +
          '<div class="u"><b id="cd-s">--</b><span>SEC</span></div></div>' ;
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

    /* Snow lying on every clickable button */
    var BTN = "a, button";
    function capAll() {
      [].forEach.call(document.querySelectorAll(BTN), function (el) {
        if (el.classList.contains("has-snow") || el.closest(".home .actions, .menu, .logo")) return;
        var cs = getComputedStyle(el), r = el.getBoundingClientRect();
        if (cs.display === "none" || r.width < 34 || r.height < 24) return;
        var visible = cs.borderTopStyle !== "none" && parseFloat(cs.borderTopWidth) > 0 || !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor) || cs.backgroundImage !== "none";
        if (!visible) return;
        if (cs.position === "static") el.style.position = "relative";
        var c = document.createElement("span"); c.className = "snowcap"; c.setAttribute("aria-hidden", "true");
        if (cs.overflow === "hidden") c.classList.add("inside");
        c.style.backgroundPosition = Math.round(Math.random() * 140) + "px 0";
        el.classList.add("has-snow"); el.appendChild(c);
      });
    }
    /* Snow on the menu words and the logo text */
    [].forEach.call(document.querySelectorAll(".menu a, .logo .han, .logo .lat"), function (el) {
      if (el.querySelector(":scope > .snowcap")) return;
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      var c = document.createElement("span"); c.className = "snowcap word"; c.setAttribute("aria-hidden", "true");
      c.style.backgroundPosition = Math.round(Math.random() * 110) + "px 0";
      el.appendChild(c);
    });

    /* Fit the menu snow to the width of each word */
    function fitWords() {
      [].forEach.call(document.querySelectorAll(".menu a > .snowcap.word"), function (c) {
        var a = c.parentNode, tn = a.firstChild; if (!tn || tn.nodeType !== 3) return;
        var rg = document.createRange(); rg.selectNodeContents(tn); var tr = rg.getBoundingClientRect(), ar = a.getBoundingClientRect();
        if (!tr.width) return;
        c.style.left = (tr.left - ar.left - 3) + "px"; c.style.right = "auto"; c.style.width = (tr.width + 6) + "px";
        c.style.top = (tr.top - ar.top - 6) + "px";
      });
    }
    fitWords(); window.addEventListener("resize", fitWords);
    capAll(); setInterval(function () { capAll(); fitWords(); }, 1500);
    var mt = document.getElementById("menu-toggle"); if (mt) mt.addEventListener("click", function () { setTimeout(fitWords, 50); }); window.addEventListener("hashchange", function () { setTimeout(capAll, 300); });
    var capT = null;
    new MutationObserver(function () { clearTimeout(capT); capT = setTimeout(capAll, 250); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class"] });

    /* Falling snow: WebGL, every flake moves on the graphics card */
    if (reduce) return;
    var cv = document.createElement("canvas"); cv.className = "snowfall"; cv.setAttribute("aria-hidden", "true");
    document.body.appendChild(cv);
    var gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false }) || cv.getContext("experimental-webgl");
    if (!gl) { cv.remove(); return; }
    var VS = "attribute vec4 a;uniform float t;uniform float wind;uniform float dpr;uniform float aspect;varying float va;varying float vsoft;" +
      "void main(){float z=a.z;float speed=mix(.03,.15,z);float y=fract(a.y+t*speed);" +
      "float sway=sin(t*(.5+z*.9)+a.w*6.2832)*mix(.003,.018,z);" +
      "float x=fract(a.x+wind*mix(.25,1.,z)+sway);" +
      "vec2 p=vec2(x*1.1-.05,1.04-y*1.08);gl_Position=vec4(p*2.-1.,0.,1.);" +
      "float big=step(.975,z);gl_PointSize=(mix(1.6,4.6,z*z)+big*mix(6.,12.,a.w))*dpr;" +
      "va=mix(.45,.95,z)*mix(1.,.32,big);vsoft=big;}";
    var FS = "precision mediump float;varying float va;varying float vsoft;" +
      "void main(){float d=length(gl_PointCoord-.5)*2.;float al=1.-smoothstep(mix(.45,0.,vsoft),1.,d);gl_FragColor=vec4(al*va);}";
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return; }
    gl.useProgram(pr);
    var N = innerWidth < 700 ? 350 : innerWidth < 1200 ? 800 : 1200;
    var data = new Float32Array(N * 4);
    for (var i = 0; i < N; i++) { var z = Math.random(); data[i * 4] = Math.random(); data[i * 4 + 1] = Math.random(); data[i * 4 + 2] = z * z * .9 + Math.random() * .1; data[i * 4 + 3] = Math.random(); }
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    var la = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 4, gl.FLOAT, false, 0, 0);
    var uT = gl.getUniformLocation(pr, "t"), uW = gl.getUniformLocation(pr, "wind"), uD = gl.getUniformLocation(pr, "dpr");
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    function size() { cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr); gl.viewport(0, 0, cv.width, cv.height); gl.uniform1f(uD, dpr); }
    size(); window.addEventListener("resize", size);
    var t = 0, wind = 0, last = performance.now(), running = true;
    function frame(now) {
      if (!running) return;
      var dt = Math.min(.05, (now - last) / 1000); last = now; t = (t + dt) % 4000;
      wind = (wind + (Math.sin(t * .11) * .010 + Math.sin(t * .37) * .004 + .003) * dt) % 1;
      gl.uniform1f(uT, t); gl.uniform1f(uW, wind);
      gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, N);
      requestAnimationFrame(frame);
    }
    document.addEventListener("visibilitychange", function () { running = !document.hidden; if (running) { last = performance.now(); requestAnimationFrame(frame); } });
    requestAnimationFrame(frame);
  });
})();
