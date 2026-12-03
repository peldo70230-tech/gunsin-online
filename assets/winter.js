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
        var c = document.createElement("span"); c.className = "snowcap v" + Math.floor(Math.random() * 4); c.setAttribute("aria-hidden", "true");
        if (cs.overflow === "hidden") { if (el.closest(".nav")) el.style.overflow = "visible"; else c.classList.add("inside"); }
        var hh = Math.round(Math.min(17, 10 + r.width / 45)); c.style.height = hh + "px"; c.style.top = -(hh - 4) + "px";
        el.classList.add("has-snow");
        if (cs.clipPath && cs.clipPath !== "none") {  /* cut corners would hide the snow: hold it in a wrapper instead */
          var w = document.createElement("span"); w.className = "snow-wrap"; el.parentNode.insertBefore(w, el); w.appendChild(el); w.appendChild(c); c.style.top = (el.offsetTop - hh + 6) + "px";
        } else el.appendChild(c);
      });
    }
    /* Snow on the menu words */
    [].forEach.call(document.querySelectorAll(".menu a"), function (el) {
      if (el.querySelector(":scope > .snowcap")) return;
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      var c = document.createElement("span"); c.className = "snowcap word v" + Math.floor(Math.random() * 4); c.setAttribute("aria-hidden", "true");
      el.appendChild(c);
    });

    /* Fit the menu snow to the width of each word */
    function fitWords() {
      [].forEach.call(document.querySelectorAll(".menu a > .snowcap.word"), function (c) {
        var a = c.parentNode, tn = a.firstChild; if (!tn || tn.nodeType !== 3) return;
        var rg = document.createRange(); rg.selectNodeContents(tn); var tr = rg.getBoundingClientRect(), ar = a.getBoundingClientRect();
        if (!tr.width) return;
        c.style.left = (tr.left - ar.left - 4) + "px"; c.style.right = "auto"; c.style.width = (tr.width + 8) + "px";
        c.style.top = (tr.top - ar.top - 8) + "px";
      });
    }
    fitWords(); window.addEventListener("resize", fitWords);
    capAll(); setInterval(function () { capAll(); fitWords(); }, 1500);
    var mt = document.getElementById("menu-toggle"); if (mt) mt.addEventListener("click", function () { setTimeout(fitWords, 50); }); window.addEventListener("hashchange", function () { setTimeout(capAll, 300); });
    var capT = null;
    new MutationObserver(function () { clearTimeout(capT); capT = setTimeout(capAll, 250); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class"] });

    /* Falling snow: WebGL, every flake moves on the graphics card.
       Shown even when Windows animations are off, just calmer (fewer and slower flakes). */
    var cv = document.createElement("canvas"); cv.className = "snowfall"; cv.setAttribute("aria-hidden", "true");
    document.body.appendChild(cv);
    var gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false }) || cv.getContext("experimental-webgl");
    if (!gl) { cv.remove(); return; }
    /* Crystal snowflake drawn once into a texture: six arms with side branches */
    var tc = document.createElement("canvas"); tc.width = tc.height = 128;
    var x2 = tc.getContext("2d"); x2.translate(64, 64); x2.strokeStyle = "#fff"; x2.lineCap = "round";
    x2.shadowColor = "rgba(255,255,255,.9)"; x2.shadowBlur = 6;
    for (var k = 0; k < 6; k++) {
      x2.save(); x2.rotate(k * Math.PI / 3);
      x2.lineWidth = 6; x2.beginPath(); x2.moveTo(0, 0); x2.lineTo(0, -54); x2.stroke();
      x2.lineWidth = 4.5;
      [[-20, 15], [-34, 12], [-46, 8]].forEach(function (b) { x2.beginPath(); x2.moveTo(0, b[0]); x2.lineTo(-b[1], b[0] - b[1]); x2.moveTo(0, b[0]); x2.lineTo(b[1], b[0] - b[1]); x2.stroke(); });
      x2.restore();
    }
    x2.beginPath(); x2.fillStyle = "#fff"; x2.arc(0, 0, 7, 0, 6.283); x2.fill();

    var VS = "attribute vec4 a;uniform float t;uniform float wind;uniform float dpr;varying float va;varying float vrot;" +
      "void main(){float z=a.z;float speed=mix(.035,.09,z);float y=fract(a.y+t*speed);" +
      "float sway=sin(t*(.4+z*.6)+a.w*6.2832)*mix(.006,.02,z);" +
      "float x=fract(a.x+wind*mix(.3,1.,z)+sway);" +
      "vec2 p=vec2(x*1.1-.05,1.05-y*1.1);gl_Position=vec4(p*2.-1.,0.,1.);" +
      "gl_PointSize=mix(9.,26.,z)*dpr;va=mix(.55,.95,z);vrot=a.w*6.2832+t*(a.w-.5)*1.6;}";
    var FS = "precision mediump float;uniform sampler2D tex;varying float va;varying float vrot;" +
      "void main(){vec2 c=gl_PointCoord-.5;float s=sin(vrot),co=cos(vrot);c=vec2(co*c.x-s*c.y,s*c.x+co*c.y);" +
      "if(abs(c.x)>.5||abs(c.y)>.5)discard;gl_FragColor=texture2D(tex,c+.5)*va;}";
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return; }
    gl.useProgram(pr);
    var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    var N = innerWidth < 700 ? 35 : innerWidth < 1200 ? 60 : 85; if (reduce) N = Math.round(N * .5);
    var data = new Float32Array(N * 4);
    for (var i = 0; i < N; i++) { data[i * 4] = Math.random(); data[i * 4 + 1] = Math.random(); data[i * 4 + 2] = Math.random(); data[i * 4 + 3] = Math.random(); }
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
      var dt = Math.min(.05, (now - last) / 1000); last = now; t = (t + dt * (reduce ? .5 : 1)) % 4000;
      wind = (wind + (Math.sin(t * .11) * .010 + Math.sin(t * .37) * .004 + .003) * dt) % 1;
      gl.uniform1f(uT, t); gl.uniform1f(uW, wind);
      gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, N);
      requestAnimationFrame(frame);
    }
    document.addEventListener("visibilitychange", function () { running = !document.hidden; if (running) { last = performance.now(); requestAnimationFrame(frame); } });
    requestAnimationFrame(frame);
  });
})();
