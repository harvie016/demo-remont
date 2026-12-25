/* Многостраничный шаблон: меню, формы → WhatsApp, PWA, фишки (смета в hero, разрез стены, до/после). Без внешних зависимостей. */
(function () {
  "use strict";

  var doc = document;
  var html = doc.documentElement;
  html.classList.add("js");
  var body = doc.body;
  var wa = (body.getAttribute("data-wa") || "").replace(/\D/g, "");
  var brand = body.getAttribute("data-brand") || doc.title;
  var city = body.getAttribute("data-city") || "";
  var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  var scrollFns = [];
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      for (var i = 0; i < scrollFns.length; i++) {
        try { scrollFns[i](); } catch (err) { /* не ломаем страницу из-за одной сцены */ }
      }
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

  function digits(value) { return String(value || "").replace(/\D/g, ""); }
  function esc(text) {
    return String(text == null ? "" : text)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function waUrl(text) { return "https://wa.me/" + wa + "?text=" + encodeURIComponent(text); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function formatNum(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  }
  function findOpt(list, id) {
    for (var i = 0; i < (list || []).length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  /* ── Шапка: тень при скролле, скрытие при движении вниз ── */
  var hdr = doc.querySelector("[data-hdr]");
  var menuBtn = doc.querySelector("[data-menu-btn]");
  var menu = doc.querySelector("[data-menu]");
  var lastY = window.pageYOffset || 0;
  if (hdr) {
    scrollFns.push(function () {
      var y = window.pageYOffset || 0;
      hdr.classList.toggle("is-scrolled", y > 8);
      var menuOpen = menu && menu.classList.contains("is-open");
      if (menuOpen) {
        hdr.classList.remove("is-hidden");
      } else if (Math.abs(y - lastY) > 6) {
        if (y > lastY && y > 260) hdr.classList.add("is-hidden");
        else if (y < lastY) hdr.classList.remove("is-hidden");
        lastY = y;
      }
    });
  }

  /* ── Мобильное меню ── */
  if (menuBtn && menu) {
    menuBtn.addEventListener("click", function () {
      var open = menu.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open && hdr) hdr.classList.remove("is-hidden");
    });
    menu.addEventListener("click", function (event) {
      if (event.target && event.target.tagName === "A") {
        menu.classList.remove("is-open");
        menuBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ── Формы: собираем текст и открываем чат WhatsApp ── */
  function showError(box, text, field) {
    if (!box) return;
    box.className = "form-msg is-err";
    box.textContent = text;
    if (field) field.focus();
  }
  Array.prototype.forEach.call(doc.querySelectorAll("[data-lead-form]"), function (form) {
    var box = form.querySelector("[data-form-msg]");
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!wa) {
        showError(box, "На сайте не указан номер WhatsApp — позвоните по телефону.", null);
        return;
      }
      var nameField = form.elements["name"];
      var phoneField = form.elements["phone"];
      var serviceField = form.elements["service"];
      var commentField = form.elements["comment"];
      var name = nameField ? nameField.value.trim() : "";
      var phone = phoneField ? phoneField.value.trim() : "";
      var service = serviceField ? serviceField.value.trim() : "";
      var comment = commentField ? commentField.value.trim() : "";
      var source = form.getAttribute("data-source") || doc.title;

      if (name.length < 2) {
        showError(box, "Напишите, как к вам обращаться (минимум 2 символа).", nameField);
        return;
      }
      if (digits(phone).length < 10) {
        showError(box, "Укажите телефон в формате +7 900 000-00-00.", phoneField);
        return;
      }

      var lines = ["Здравствуйте! Заявка с сайта «" + brand + "» (" + source + ")"];
      lines.push("Имя: " + name);
      lines.push("Телефон: " + phone);
      if (service) lines.push("Услуга: " + service);
      if (comment) lines.push("Комментарий: " + comment);

      var url = waUrl(lines.join("\n"));
      var opened = null;
      try { opened = window.open(url, "_blank"); } catch (err) { opened = null; }
      if (box) {
        box.className = "form-msg is-ok";
        box.textContent = opened
          ? "Открыли WhatsApp с готовым сообщением — осталось нажать «Отправить»."
          : "Не удалось открыть WhatsApp автоматически. ";
        if (!opened) {
          var link = doc.createElement("a");
          link.href = url;
          link.target = "_blank";
          link.rel = "noopener";
          link.textContent = "Открыть чат вручную";
          box.appendChild(link);
        }
      }
    });
  });

  /* ── Установка приложения (PWA) ── */
  var installBtn = doc.querySelector("[data-install]");
  var deferredPrompt = null;
  if (installBtn) {
    if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) {
      installBtn.hidden = true;
    }
    window.addEventListener("beforeinstallprompt", function (event) {
      event.preventDefault();
      deferredPrompt = event;
      installBtn.hidden = false;
    });
    installBtn.addEventListener("click", function () {
      if (!deferredPrompt) { installBtn.hidden = true; return; }
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () {
        deferredPrompt = null;
        installBtn.hidden = true;
      });
    });
    window.addEventListener("appinstalled", function () { installBtn.hidden = true; });
  }

  /* ── Слайдер «до/после» ── */
  Array.prototype.forEach.call(doc.querySelectorAll("[data-ba]"), function (box) {
    var range = box.querySelector(".ba-range");
    if (!range) return;
    function upd() {
      var v = parseInt(range.value, 10);
      if (isNaN(v)) v = 50;
      box.style.setProperty("--pos", v + "%");
    }
    range.addEventListener("input", upd);
    range.addEventListener("change", upd);
    upd();
  });

  /* ── Reveal-анимации (IntersectionObserver) ── */
  var revealEls = doc.querySelectorAll("[data-reveal]");
  if (revealEls.length) {
    if (reduce || !("IntersectionObserver" in window)) {
      Array.prototype.forEach.call(revealEls, function (el) { el.classList.add("is-in"); });
    } else {
      var revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            revealIO.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
      Array.prototype.forEach.call(revealEls, function (el) { revealIO.observe(el); });
    }
  }

  /* ── Count-up метрик ── */
  var counters = doc.querySelectorAll("[data-count]");
  function animateCounter(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var suffix = el.getAttribute("data-suffix") || "";
    var prefix = el.getAttribute("data-prefix") || "";
    if (isNaN(target)) return;
    if (reduce) { el.textContent = prefix + formatNum(target) + suffix; return; }
    var start = null;
    var dur = 900;
    function step(ts) {
      if (!start) start = ts;
      var p = clamp((ts - start) / dur, 0, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + formatNum(target * eased) + suffix;
      if (p < 1) window.requestAnimationFrame(step);
      else el.textContent = prefix + formatNum(target) + suffix;
    }
    window.requestAnimationFrame(step);
  }
  if (counters.length) {
    if (reduce || !("IntersectionObserver" in window)) {
      /* уже показывают итог — ничего не трогаем */
    } else {
      var countIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            countIO.unobserve(entry.target);
          }
        });
      }, { threshold: 0.4 });
      Array.prototype.forEach.call(counters, function (el) { countIO.observe(el); });
    }
  }

  /* ── Фишка 2: «Живая смета» в hero ── */
  var calc = doc.querySelector("[data-hero-calc]");
  var cfgEl = doc.getElementById("quiz-config");
  var quizCfg = null;
  if (cfgEl) {
    try { quizCfg = JSON.parse(cfgEl.textContent || "{}"); } catch (err) { quizCfg = null; }
  }
  if (calc && quizCfg && quizCfg.types && quizCfg.types.length) {
    var cfg = quizCfg;
    var lowF = typeof cfg.low_factor === "number" ? cfg.low_factor : 0.9;
    var highF = typeof cfg.high_factor === "number" ? cfg.high_factor : 1.15;
    var root = calc.getAttribute("data-root") || "";
    var areas = cfg.areas || [];
    var baths = cfg.baths || [];

    var rates = cfg.types.map(function (t) { return Number(t.rate) || 0; }).filter(function (v) { return v > 0; });
    var minR = rates.length ? Math.min.apply(null, rates) : 0;
    var maxR = rates.length ? Math.max.apply(null, rates) : 0;
    function typeCoef(t) {
      if (t && typeof t.weeks === "number") return t.weeks;
      var r = Number(t && t.rate) || minR;
      if (maxR === minR) return 0.8;
      return 0.45 + 0.55 * (r - minR) / (maxR - minR);
    }
    function weekWord(n) {
      var m10 = n % 10, m100 = n % 100;
      if (m10 === 1 && m100 !== 11) return "неделя";
      if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "недели";
      return "недель";
    }
    function money(v) { return formatNum(Math.round(v / 1000) * 1000) + " ₽"; }

    var state = {
      type: cfg.types[0].id,
      area: areas.length ? areas[Math.min(2, areas.length - 1)].id : null,
      bath: baths.length ? (baths.length > 1 ? baths[1].id : baths[0].id) : null
    };
    var shownLow = null;

    function calcTotal() {
      var type = findOpt(cfg.types, state.type) || cfg.types[0];
      var areaOpt = findOpt(areas, state.area) || areas[0] || null;
      var bath = findOpt(baths, state.bath);
      var rate = Number(type && type.rate) || 0;
      var area = Number(areaOpt && areaOpt.area) || 0;
      var fixed = bath && Number(bath.cost) ? Number(bath.cost) : 0;
      var base = rate * area;
      var low = base * lowF + fixed;
      var high = base * highF + fixed;
      var wl = Math.max(2, Math.round(area / 8 * typeCoef(type)));
      var wh = wl + Math.max(1, Math.round(wl * 0.35));
      return { low: low, high: high, wl: wl, wh: wh };
    }
    function calcHref() {
      var q = [];
      if (state.type) q.push("type=" + encodeURIComponent(state.type));
      if (state.area) q.push("area=" + encodeURIComponent(state.area));
      if (state.bath) q.push("bath=" + encodeURIComponent(state.bath));
      return root + "ceny/index.html" + (q.length ? "?" + q.join("&") : "") + "#calc";
    }
    function saveCalc() {
      try { window.sessionStorage.setItem("heroCalc", JSON.stringify({ type: state.type, area: state.area, bath: state.bath })); } catch (err) { /* приватный режим */ }
    }
    function pcGroup(label, key, opts, textKey) {
      var out = '<div class="pc-group"><span class="pc-label">' + esc(label) + '</span><div class="pc-opts" role="group" aria-label="' + esc(label) + '">';
      (opts || []).forEach(function (o) {
        var on = state[key] === o.id;
        out += '<button type="button" class="pc-opt' + (on ? " is-on" : "") + '" data-pc="' + esc(key) + '" data-id="' + esc(o.id) + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(o[textKey] || o.title || "") + "</button>";
      });
      return out + "</div></div>";
    }
    function animateSum(el, from, to) {
      var start = null;
      var dur = 240;
      function step(ts) {
        if (!start) start = ts;
        var p = clamp((ts - start) / dur, 0, 1);
        var v = from + (to - from) * p;
        el.textContent = "от " + money(v);
        if (p < 1) window.requestAnimationFrame(step);
        else el.textContent = "от " + money(to);
      }
      window.requestAnimationFrame(step);
    }
    function renderCalc(animate) {
      var t = calcTotal();
      var out = '<div class="passport-head"><span class="kicker">Паспорт сметы</span><span class="passport-mark">' + esc(brand) + (city ? " · " + esc(city) : "") + "</span></div>";
      out += pcGroup("Тип ремонта", "type", cfg.types, "title");
      if (areas.length) out += pcGroup("Площадь", "area", areas, "title");
      if (baths.length) out += pcGroup("Санузел", "bath", baths, "title");
      out += '<div class="passport-total"><span>Предварительная смета</span><strong data-pc-sum>от ' + esc(money(t.low)) + "</strong><em data-pc-term>" + t.wl + "–" + t.wh + " " + weekWord(t.wh) + "</em></div>";
      out += '<p class="passport-note">Смета фиксируется в договоре: стоимость не растёт по ходу ремонта.</p>';
      out += '<a class="btn btn-block" data-pc-cta href="' + esc(calcHref()) + '">Уточнить смету</a>';
      out += '<a class="passport-link" href="' + esc(root + "uslugi/index.html") + '">Все услуги и цены →</a>';
      calc.innerHTML = out;
      var sumEl = calc.querySelector("[data-pc-sum]");
      if (sumEl && animate && shownLow !== null && !reduce) animateSum(sumEl, shownLow, t.low);
      shownLow = t.low;
      saveCalc();
    }
    calc.addEventListener("click", function (event) {
      var btn = event.target.closest ? event.target.closest("[data-pc]") : null;
      if (!btn) {
        if (event.target.closest && event.target.closest("[data-pc-cta]")) saveCalc();
        return;
      }
      var key = btn.getAttribute("data-pc");
      var id = btn.getAttribute("data-id");
      if (!id || !(key in state)) return;
      state[key] = id;
      renderCalc(true);
    });
    renderCalc(false);
  }

  /* ── Фишка 1: «Разрез ремонта» — sticky scroll-сцена слоёв ── */
  var layersSec = doc.querySelector("[data-layers]");
  if (layersSec && !reduce) {
    var scene = layersSec.querySelector("[data-layers-scene]");
    var layerGroups = layersSec.querySelectorAll("[data-layer-g]");
    var layerCards = layersSec.querySelectorAll("[data-layer-card]");
    var mqDesktop = window.matchMedia ? window.matchMedia("(min-width: 960px)") : null;
    function isDesktop() { return mqDesktop ? mqDesktop.matches : window.innerWidth >= 960; }
    function resetLayers() {
      for (var i = 0; i < layerGroups.length; i++) layerGroups[i].setAttribute("transform", "translate(0 0)");
      for (var j = 0; j < layerCards.length; j++) layerCards[j].classList.remove("is-active");
    }
    function updateLayers() {
      if (!scene || !isDesktop()) return;
      var rect = scene.getBoundingClientRect();
      var vh = window.innerHeight || 800;
      var total = scene.offsetHeight - vh;
      if (total <= 0) total = 1;
      var p = clamp((-rect.top) / total, 0, 1);
      layersSec.style.setProperty("--lp", p.toFixed(3));
      var mid = (layerGroups.length - 1) / 2;
      for (var i = 0; i < layerGroups.length; i++) {
        var dx = (i - mid) * p * 46;
        layerGroups[i].setAttribute("transform", "translate(" + dx.toFixed(1) + " 0)");
      }
      if (layerCards.length) {
        var idx = clamp(Math.floor(p * layerCards.length), 0, layerCards.length - 1);
        for (var j = 0; j < layerCards.length; j++) layerCards[j].classList.toggle("is-active", j === idx);
      }
    }
    function setupLayers() {
      if (isDesktop()) {
        layersSec.classList.add("has-layers-js");
        updateLayers();
      } else {
        layersSec.classList.remove("has-layers-js");
        resetLayers();
      }
    }
    setupLayers();
    if (mqDesktop && mqDesktop.addEventListener) mqDesktop.addEventListener("change", setupLayers);
    scrollFns.push(updateLayers);
  }

  /* ── Прогресс-линия этапов ── */
  var stepsWrap = doc.querySelector("[data-steps]");
  if (stepsWrap && !reduce) {
    scrollFns.push(function () {
      var r = stepsWrap.getBoundingClientRect();
      var vh = window.innerHeight || 800;
      var p = clamp((vh * 0.82 - r.top) / Math.max(1, r.height), 0, 1);
      stepsWrap.style.setProperty("--sp", p.toFixed(3));
    });
  }

  /* ── Мобильная липкая CTA: показываем после первого экрана ── */
  var mcta = doc.querySelector("[data-mcta]");
  if (mcta) {
    var anchor = doc.querySelector(".hero, .page-head");
    scrollFns.push(function () {
      var on = anchor ? anchor.getBoundingClientRect().bottom < 70 : true;
      mcta.classList.toggle("is-on", on);
    });
  }

  onScroll();
})();
