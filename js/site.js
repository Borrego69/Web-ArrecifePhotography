// Arrecife Photography: menu, photo viewer, analytics choice.
(function () {
  "use strict";
  var doc = document, root = doc.documentElement, ES = root.lang === "es";
  root.classList.add("js");

  /* ---- Google Analytics: on unless the visitor declines ---- */
  var GA = "G-LREED70H9X", KEY = "arrecife-analytics";
  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function allowed() { var c = read(); return c ? c === "on" : navigator.globalPrivacyControl !== true; }
  function live() { return /(^|\.)arrecifephotography\.com$/.test(location.hostname); }   // never counts previews
  function start() {
    window["ga-disable-" + GA] = false;
    if (!live() || window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA, { allow_google_signals: false, allow_ad_personalization_signals: false });
    var s = doc.createElement("script"); s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA;
    doc.head.appendChild(s);
  }
  function stop() {
    window["ga-disable-" + GA] = true;
    doc.cookie.split(";").forEach(function (c) {
      var n = c.split("=")[0].trim();
      if (n.indexOf("_ga") !== 0) return;
      ["", ";domain=" + location.hostname, ";domain=." + location.hostname.replace(/^www\./, "")].forEach(function (d) {
        doc.cookie = n + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/" + d;
      });
    });
  }
  if (allowed()) start(); else stop();

  doc.addEventListener("DOMContentLoaded", function () {
    var bar = doc.querySelector(".cookie"), panel = doc.querySelector("[data-analytics]");
    function paint() {
      if (!panel) return;
      var on = allowed();
      panel.querySelector("[data-set=off]").hidden = !on;
      panel.querySelector("[data-set=on]").hidden = on;
      panel.querySelector("[role=status]").textContent = panel.getAttribute(on ? "data-on" : "data-off");
    }
    function choose(v) { save(v); if (v === "on") start(); else stop(); if (bar) bar.hidden = true; doc.body.style.paddingBottom = ""; paint(); }
    if (bar && !read() && navigator.globalPrivacyControl !== true) {
      bar.hidden = false;
      doc.body.style.paddingBottom = bar.offsetHeight + "px";
    }
    doc.querySelectorAll("[data-set]").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-set"); choose(v);
        var other = panel && panel.contains(b) && panel.querySelector("[data-set=" + (v === "on" ? "off" : "on") + "]");
        if (other) other.focus();
      });
    });
    paint();

    /* ---- soft fade under the sticky menu once the page has scrolled ---- */
    var fade = function () { root.classList.toggle("scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", fade, { passive: true }); fade();

    /* ---- random grid: columns of different widths that end on the same line, no cropping ---- */
    doc.querySelectorAll(".gallery[data-wide]").forEach(function (g) {
      var t = [].slice.call(g.querySelectorAll(".tile")), last = 0;
      var draw = function () {
        var W = g.clientWidth; if (!W || W === last) return; last = W;
        var phone = W < 660, col = g.getAttribute(phone ? "data-phone" : "data-wide").split("").map(Number), gap = phone ? 8 : 16;
        var k = Math.max.apply(0, col) + 1, S = [], n = [], c, r = t.map(function (e) { return parseFloat(e.style.getPropertyValue("--r")); });
        for (c = 0; c < k; c++) { S[c] = 0; n[c] = 0; }
        col.forEach(function (c, i) { S[c] += 1 / r[i]; n[c]++; });
        var a = 0, b = 0; for (c = 0; c < k; c++) { a += 1 / S[c]; b += (n[c] - 1) * gap / S[c]; }
        var H = (W - (k - 1) * gap + b) / a, w = S.map(function (s, c) { return (H - (n[c] - 1) * gap) / s; }), x = [0], y = S.map(function () { return 0; });
        for (c = 1; c < k; c++) x[c] = x[c - 1] + w[c - 1] + gap;
        t.forEach(function (e, i) { var c = col[i], h = w[c] / r[i];
          e.style.left = x[c] + "px"; e.style.top = y[c] + "px"; e.style.width = w[c] + "px"; e.style.height = h + "px"; y[c] += h + gap; });
        g.classList.add("wall"); g.style.height = H + "px";
      };
      draw(); if (window.ResizeObserver) new ResizeObserver(draw).observe(g); else window.addEventListener("resize", draw);
    });

    /* ---- photos that settle once: the About opening and dark band, and every photo on screens without a cursor ---- */
    var calm = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
    var settle = [].slice.call(doc.querySelectorAll(".ab-open,.ab-dark,.tile,.card .frame,.ab-shot,.ab-pile .ab-ph"));
    var seen = function (el) {   // wait for the photo to load, or the movement would be missed
      var im = el.querySelector("img"), go = function () { window.requestAnimationFrame(function () { el.classList.add("seen"); }); };
      if (!im || im.complete) go(); else { im.addEventListener("load", go); im.addEventListener("error", go); }
    };
    if (window.IntersectionObserver && !calm) {
      var eye = new IntersectionObserver(function (list) {
        list.forEach(function (e) { if (e.isIntersecting) { eye.unobserve(e.target); seen(e.target); } });
      }, { threshold: 0.3, rootMargin: "0px 0px -12% 0px" });
      settle.forEach(function (el) { eye.observe(el); });
    } else settle.forEach(function (el) { el.classList.add("seen"); });

    /* ---- About: overlapping photos, the one you point at or tap comes forward ---- */
    var pile = [].slice.call(doc.querySelectorAll(".ab-pile .ab-ph"));
    pile.forEach(function (b) {
      ["mouseenter", "focus", "click"].forEach(function (n) {
        b.addEventListener(n, function () { pile.forEach(function (x) { x.classList.toggle("on", x === b); }); });
      });
    });
    /* ---- About: pause button for the moving strip ---- */
    var pause = doc.querySelector(".ab-pause");
    if (pause) {
      pause.hidden = calm;
      pause.addEventListener("click", function () {
        pause.textContent = pause.getAttribute(doc.querySelector(".ab-drift").classList.toggle("stop") ? "data-play" : "data-pause");
      });
    }
    /* ---- About: the lens follows the cursor, a finger or the arrow keys ---- */
    var lens = doc.querySelector(".ab-lens");
    if (lens) {
      var glass = lens.querySelector(".ab-glass"), pic = lens.querySelector("img"), lx = 0.62, ly = 0.45, Z = 2.6;
      var put = function () {
        lx = Math.min(1, Math.max(0, lx)); ly = Math.min(1, Math.max(0, ly));
        var w = pic.clientWidth, h = pic.clientHeight, r = (glass.offsetWidth - 6) / 2;
        glass.style.left = lx * w + "px"; glass.style.top = ly * h + "px";
        glass.style.backgroundSize = w * Z + "px " + h * Z + "px";
        glass.style.backgroundPosition = (r - lx * w * Z) + "px " + (r - ly * h * Z) + "px";
      };
      var at = function (e) { var b = pic.getBoundingClientRect(); lx = (e.clientX - b.left) / b.width; ly = (e.clientY - b.top) / b.height; put(); };
      var fill = function () { glass.style.backgroundImage = "url('" + lens.getAttribute("data-full") + "')"; put(); };
      if (pic.complete) fill(); else pic.addEventListener("load", fill);
      lens.addEventListener("pointermove", at); lens.addEventListener("pointerdown", at);
      lens.addEventListener("keydown", function (e) {
        var k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (k) { e.preventDefault(); lx += k[0] * 0.04; ly += k[1] * 0.05; put(); }
      });
      window.addEventListener("resize", put); put();
    }

    /* ---- 360 tours: nothing loads from Kuula until someone opens one ---- */
    doc.querySelectorAll("a.tour").forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        var box = doc.createElement("div"), f = doc.createElement("iframe");
        box.className = "tour-live"; f.title = a.getAttribute("data-title");
        f.allow = "xr-spatial-tracking; gyroscope; accelerometer; fullscreen"; f.allowFullscreen = true;
        f.src = a.href;
        box.appendChild(f); a.parentNode.replaceChild(box, a);
        f.focus({ preventScroll: true });
        var top = box.getBoundingClientRect().top;
        if (top < 100 || top > window.innerHeight * 0.4) window.scrollTo(0, window.scrollY + top - 120);
      });
    });

    /* ---- phone menu ---- */
    var t = doc.querySelector(".menu-toggle"), nav = doc.getElementById("site-nav");
    if (t && nav) {
      t.addEventListener("click", function () { t.setAttribute("aria-expanded", nav.classList.toggle("open") ? "true" : "false"); });
      doc.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && nav.classList.contains("open")) { nav.classList.remove("open"); t.setAttribute("aria-expanded", "false"); t.focus(); }
      });
    }

    /* ---- discourage saving photos ---- */
    ["contextmenu", "dragstart"].forEach(function (n) {
      doc.addEventListener(n, function (e) { if (e.target.tagName === "IMG" || (e.target.closest && e.target.closest("a.lb"))) e.preventDefault(); });
    });

    /* ---- quote form ---- */
    var form = doc.querySelector("form.qf");
    if (form) {
      form.noValidate = true;
      // Spam protection: the address and key are not in the page for simple bots to collect, the button works only
      // with this script, a hidden box traps bots that fill in everything, and nobody fills this form in 5 seconds.
      var TO = "https://api.web3" + "forms.com/submit", KEYS = ["40b989de", "15cb", "436b", "984f", "022b8bfcc599"].join("-"), opened = Date.now(), trap = form.querySelector("[name=botcheck]");
      form.querySelector("[type=submit]").disabled = false;
      var all = function (sel, el) { return [].slice.call((el || form).querySelectorAll(sel)); };
      var picked = function (name) {
        return all("input:checked").filter(function (i) { return i.name === name && !i.disabled; }).map(function (i) { return i.value; });
      };
      // show only the questions that fit the answers so far; hidden questions are switched off and never sent
      var sync = function () {
        all("[data-show]").forEach(function (el) {
          var k = el.getAttribute("data-show"), n = k.indexOf("="), want = k.slice(n + 1).split("|"), up = el.parentNode.closest("[data-show]");
          var on = !(up && up.hidden) && picked(k.slice(0, n)).some(function (v) { return want.indexOf(v) > -1; });
          el.hidden = !on;
          all("input,textarea", el).forEach(function (f) { f.disabled = !on; });
        });
        form.querySelector("[data-details]").hidden = !picked("Project type").length;
      };
      var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
      all("input[type=date]").forEach(function (d) { d.min = today.toISOString().slice(0, 10); });

      var bad = function (f) {   // true when this question still needs an answer
        var c = f.querySelector("input[type=radio],input[type=checkbox]");
        if (c) return f.hasAttribute("data-req") && !f.querySelector("input:checked");
        var i = f.querySelector("input,textarea"), v = i.value.trim(), kind = f.getAttribute("data-kind");
        if (!v) return f.hasAttribute("data-req") || i.validity.badInput;
        if (kind === "email") return !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
        if (kind === "phone") return v.replace(/\D/g, "").length < 10;
        return i.type === "date" && i.validity.rangeUnderflow;
      };
      var mark = function (f, on) {
        f.classList.toggle("err", on);
        f.querySelector(".msg").hidden = !on;
        all("input:not([type=radio]),textarea,[role=radiogroup]", f).forEach(function (i) {
          if (on) i.setAttribute("aria-invalid", "true"); else i.removeAttribute("aria-invalid");
        });
      };
      var recheck = function (e) {
        var f = e.target.closest(".field");
        if (f && f.classList.contains("err") && !bad(f)) mark(f, false);
      };
      form.addEventListener("change", function (e) { sync(); recheck(e); });
      form.addEventListener("input", recheck);
      // an optional single choice can be cleared by clicking it again
      all(".field:not([data-req]) input[type=radio]").forEach(function (i) {
        i.parentNode.addEventListener("pointerdown", function () { i.wasOn = i.checked; });
        i.addEventListener("click", function () { if (i.wasOn) { i.checked = false; i.wasOn = false; sync(); } });
      });
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (form.classList.contains("sending")) return;
        var wrong = all(".field").filter(function (f) { return !f.closest("[hidden]"); }).filter(function (f) { var b = bad(f); mark(f, b); return b; });
        var fail = form.querySelector(".send-error"); fail.hidden = true;
        if (wrong.length) { wrong[0].querySelector("input,textarea").focus(); wrong[0].scrollIntoView({ block: "center" }); return; }
        var data = {};
        new FormData(form).forEach(function (v, k) {
          v = String(v).trim();
          if (!v) return;
          data[k] = data[k] ? data[k] + ", " + v : v;
        });
        data.subject = "Quote request: " + data["Project type"] + ", " + data.name + (ES ? " (Spanish form)" : "");
        form.classList.add("sending");
        var done = function (ok) {
          form.classList.remove("sending");
          if (ok) location.href = form.getAttribute("data-thanks"); else fail.hidden = false;
        };
        if (trap.checked || Date.now() - opened < 5000) { done(false); return; }
        data.access_key = KEYS;
        fetch(TO, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) })
          .then(function (r) { return r.json().then(function (j) { done(r.ok && j.success === true); }); })
          .catch(function () { done(false); });
      });
      window.addEventListener("pageshow", sync);
      sync();
    }

    /* ---- photo viewer: shows the photo number only, the description stays in the alt text ---- */
    var tiles = [].slice.call(doc.querySelectorAll("a.lb"));
    if (!tiles.length || !window.HTMLDialogElement) return;
    var L = ES ? ["Visor de fotos", "Cerrar", "Foto anterior", "Foto siguiente"] : ["Photo viewer", "Close", "Previous photo", "Next photo"];
    var d = doc.createElement("dialog"), i = 0, x0 = null;
    d.className = "lightbox"; d.setAttribute("aria-label", L[0]); d.tabIndex = -1;
    d.innerHTML = '<span class="lb-count" role="status"></span><figure><img alt=""><figcaption><span class="sheet"></span></figcaption></figure>' +
      '<button class="lb-close" type="button" aria-label="' + L[1] + '">&times;</button>' +
      '<button class="lb-prev" type="button" aria-label="' + L[2] + '">&lsaquo;</button>' +
      '<button class="lb-next" type="button" aria-label="' + L[3] + '">&rsaquo;</button>';
    doc.body.appendChild(d);
    var img = d.querySelector("img");
    function show(n) {
      i = (n + tiles.length) % tiles.length;
      var a = tiles[i];
      img.src = a.getAttribute("href"); img.alt = a.querySelector("img").alt;
      d.querySelector(".sheet").textContent = a.getAttribute("data-sheet");
      d.querySelector(".lb-count").textContent = (i + 1) + " / " + tiles.length;
    }
    tiles.forEach(function (a, n) { a.addEventListener("click", function (e) { e.preventDefault(); show(n); d.showModal(); d.focus(); }); });
    d.addEventListener("close", function () { tiles[i].focus(); });
    d.querySelector(".lb-close").onclick = function () { d.close(); };
    d.querySelector(".lb-prev").onclick = function () { show(i - 1); };
    d.querySelector(".lb-next").onclick = function () { show(i + 1); };
    d.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") show(i - 1); if (e.key === "ArrowRight") show(i + 1); });
    d.addEventListener("touchstart", function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    d.addEventListener("touchend", function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) show(dx < 0 ? i + 1 : i - 1); x0 = null; });
  });
})();
