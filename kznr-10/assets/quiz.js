/* Квиз-калькулятор ремонта: 4 шага → вилка стоимости → заявка в WhatsApp. */
(function () {
  "use strict";

  var host = document.querySelector("[data-quiz]");
  var cfgEl = document.getElementById("quiz-config");
  if (!host || !cfgEl) return;

  var cfg = null;
  try {
    cfg = JSON.parse(cfgEl.textContent || "{}");
  } catch (err) {
    return;
  }
  if (!cfg || !cfg.types || !cfg.types.length) return;

  var wa = String(cfg.wa || (document.body.getAttribute("data-wa") || "")).replace(/\D/g, "");
  var brand = cfg.brand || document.body.getAttribute("data-brand") || document.title;
  var lowFactor = typeof cfg.low_factor === "number" ? cfg.low_factor : 0.9;
  var highFactor = typeof cfg.high_factor === "number" ? cfg.high_factor : 1.15;

  var state = { type: null, area: null, bath: null, extras: [] };
  var steps = [
    { key: "type", single: true, title: cfg.types_title || "Какой ремонт нужен?", hint: cfg.types_hint || "Выберите тип — от него зависит цена за м².", opts: cfg.types || [] },
    { key: "area", single: true, title: cfg.areas_title || "Площадь квартиры", hint: cfg.areas_hint || "Можно выбрать примерно.", opts: cfg.areas || [] },
    { key: "bath", single: true, title: cfg.baths_title || "Санузел", hint: cfg.baths_hint || "", opts: cfg.baths || [] },
    { key: "extras", single: false, title: cfg.extras_title || "Дополнительные работы", hint: cfg.extras_hint || "Можно выбрать несколько или пропустить.", opts: cfg.extras || [] }
  ];
  var index = 0;

  function esc(text) {
    return String(text == null ? "" : text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function money(value) {
    var n = Math.round(value / 1000) * 1000;
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₽";
  }

  function findOpt(list, id) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function selectedOption(step) {
    return findOpt(step.opts, state[step.key]);
  }

  function isOn(step, opt) {
    if (step.single) return state[step.key] === opt.id;
    return state.extras.indexOf(opt.id) !== -1;
  }

  function total() {
    var type = findOpt(cfg.types, state.type);
    var areaOpt0 = findOpt(cfg.areas || [], state.area);
    var area = areaOpt0 && Number(areaOpt0.area) ? Number(areaOpt0.area) : 0;
    var rate = type && Number(type.rate) ? Number(type.rate) : 0;
    var bath = findOpt(cfg.baths || [], state.bath);
    var base = rate * area;
    var fixed = bath && Number(bath.cost) ? Number(bath.cost) : 0;
    var perM2 = 0;
    var names = [];
    (cfg.extras || []).forEach(function (opt) {
      if (state.extras.indexOf(opt.id) === -1) return;
      names.push(opt.title);
      if (Number(opt.cost)) fixed += Number(opt.cost);
      if (Number(opt.per_m2)) perM2 += Number(opt.per_m2) * area;
    });
    var low = base * lowFactor + fixed + perM2;
    var high = base * highFactor + fixed + perM2;
    return { low: low, high: high, extras: names };
  }

  function summaryRows() {
    var rows = [];
    var type = findOpt(cfg.types, state.type);
    var areaOpt = findOpt(cfg.areas || [], state.area);
    var bath = findOpt(cfg.baths || [], state.bath);
    var t = total();
    if (type) rows.push("Тип ремонта: " + type.title + (type.note ? " (" + type.note + ")" : ""));
    if (areaOpt) rows.push("Площадь: " + areaOpt.title);
    if (bath) rows.push("Санузел: " + bath.title);
    if (t.extras.length) rows.push("Доп. работы: " + t.extras.join(", "));
    return rows;
  }

  function messageText() {
    var t = total();
    var lines = ["Здравствуйте! Расчёт ремонта с сайта «" + brand + "»:"];
    summaryRows().forEach(function (row) { lines.push("• " + row); });
    lines.push("Примерная стоимость: от " + money(t.low) + " до " + money(t.high));
    var nameEl = host.querySelector("[data-quiz-name]");
    var phoneEl = host.querySelector("[data-quiz-phone]");
    if (nameEl && nameEl.value.trim()) lines.push("Имя: " + nameEl.value.trim());
    if (phoneEl && phoneEl.value.trim()) lines.push("Телефон: " + phoneEl.value.trim());
    return lines.join("\n");
  }

  function waLink() {
    return "https://wa.me/" + wa + "?text=" + encodeURIComponent(messageText());
  }

  function canNext() {
    var step = steps[index];
    if (!step) return false;
    if (step.key === "extras") return true;
    return !!selectedOption(step);
  }

  function render() {
    var step = steps[index];
    var html = "";

    if (!step) {
      var t = total();
      var rows = summaryRows();
      html += '<div class="quiz-result" data-quiz-result>';
      html += '<span class="kicker">Предварительный расчёт</span>';
      html += '<h3>Примерная стоимость работ</h3>';
      html += '<div class="quiz-range" data-quiz-range>от ' + esc(money(t.low)) + " до " + esc(money(t.high)) + "</div>";
      html += '<ul class="quiz-summary">';
      rows.forEach(function (row) { html += "<li>" + esc(row) + "</li>"; });
      html += "</ul>";
      html += '<div class="quiz-fields">';
      html += '<div class="field"><label for="q-name">Ваше имя</label><input id="q-name" data-quiz-name name="name" autocomplete="name" placeholder="Как к вам обращаться"></div>';
      html += '<div class="field"><label for="q-phone">Телефон</label><input id="q-phone" data-quiz-phone name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 900 000-00-00"></div>';
      html += "</div>";
      html += '<a class="btn btn-wa btn-block" data-quiz-send href="' + esc(waLink()) + '" target="_blank" rel="noopener">Отправить расчёт в WhatsApp</a>';
      html += '<div class="quiz-nav"><button class="btn btn-ghost btn-sm" type="button" data-quiz-back>Назад</button><button class="btn btn-ghost btn-sm" type="button" data-quiz-reset>Начать заново</button></div>';
      html += '<p class="form-note">Расчёт ориентировочный: точная смета — после бесплатного замера. Нажатие кнопки откроет WhatsApp с готовым сообщением.</p>';
      html += "</div>";
      host.innerHTML = html;
      var send = host.querySelector("[data-quiz-send]");
      var nameInput = host.querySelector("[data-quiz-name]");
      var phoneInput = host.querySelector("[data-quiz-phone]");
      function sync() { if (send) send.href = waLink(); }
      if (nameInput) nameInput.addEventListener("input", sync);
      if (phoneInput) phoneInput.addEventListener("input", sync);
      return;
    }

    var totalSteps = steps.length;
    var pct = Math.round(((index + 1) / (totalSteps + 1)) * 100);

    html += '<div class="quiz-top"><span class="quiz-step-label">Шаг ' + (index + 1) + " из " + totalSteps + "</span></div>";
    html += '<div class="quiz-bar"><i style="width:' + pct + '%"></i></div>';
    html += "<h3>" + esc(step.title) + "</h3>";
    if (step.hint) html += '<p class="quiz-hint">' + esc(step.hint) + "</p>";
    html += '<div class="opts">';
    step.opts.forEach(function (opt) {
      var on = isOn(step, opt);
      html += '<button type="button" class="opt' + (on ? " is-on" : "") + '" data-opt="' + esc(opt.id) + '" aria-pressed="' + (on ? "true" : "false") + '">';
      html += '<span class="opt-mark" aria-hidden="true"></span>';
      html += '<span class="opt-body"><b>' + esc(opt.title) + "</b>";
      if (opt.note) html += "<small>" + esc(opt.note) + "</small>";
      html += "</span>";
      if (opt.price_note) html += '<span class="opt-price">' + esc(opt.price_note) + "</span>";
      html += "</button>";
    });
    html += "</div>";
    html += '<div class="quiz-nav">';
    if (index > 0) html += '<button class="btn btn-ghost btn-sm" type="button" data-quiz-back>Назад</button>';
    if (step.key === "extras") {
      html += '<button class="btn btn-block btn-sm" type="button" data-quiz-next>Показать расчёт</button>';
    }
    html += "</div>";
    host.innerHTML = html;
  }

  host.addEventListener("click", function (event) {
    var target = event.target.closest ? event.target.closest("button, a") : null;
    if (!target) return;

    if (target.hasAttribute("data-quiz-reset")) {
      state = { type: null, area: null, bath: null, extras: [] };
      index = 0;
      render();
      return;
    }
    if (target.hasAttribute("data-quiz-back")) {
      if (index > 0) {
        index -= 1;
      } else {
        index = steps.length;
      }
      render();
      return;
    }
    if (target.hasAttribute("data-quiz-next")) {
      if (canNext()) {
        index += 1;
        render();
      }
      return;
    }
    if (target.hasAttribute("data-opt")) {
      var step = steps[index];
      if (!step) return;
      var id = target.getAttribute("data-opt");
      if (step.single) {
        state[step.key] = id === state[step.key] ? null : id;
        if (state[step.key]) {
          index += 1;
        }
        render();
      } else {
        var pos = state.extras.indexOf(id);
        if (pos === -1) {
          state.extras.push(id);
        } else {
          state.extras.splice(pos, 1);
        }
        render();
      }
    }
  });

  /* Предзаполнение из «Паспорта сметы» на главной: URL-параметры или sessionStorage → не проходим вопросы заново. */
  function validId(opts, id) {
    if (!id) return false;
    return !!findOpt(opts || [], String(id));
  }
  function applyPrefill() {
    var pre = {};
    try {
      var sp = new URLSearchParams(window.location.search);
      pre.type = sp.get("type");
      pre.area = sp.get("area");
      pre.bath = sp.get("bath");
    } catch (err) { /* старый браузер */ }
    var saved = null;
    try { saved = JSON.parse(window.sessionStorage.getItem("heroCalc") || "null"); } catch (err) { saved = null; }
    var keys = ["type", "area", "bath"];
    var any = false;
    keys.forEach(function (key) {
      var lists = key === "type" ? cfg.types : (key === "area" ? cfg.areas : cfg.baths);
      var fromUrl = validId(lists, pre[key]) ? String(pre[key]) : null;
      var fromSaved = saved && validId(lists, saved[key]) ? String(saved[key]) : null;
      var pick = fromUrl || fromSaved;
      if (pick) {
        state[key] = pick;
        any = true;
      }
    });
    if (!any) return;
    var firstEmpty = -1;
    for (var i = 0; i < steps.length; i++) {
      var stKey = steps[i].key;
      if (stKey === "extras") continue;
      if (!state[stKey]) { firstEmpty = i; break; }
    }
    if (firstEmpty !== -1) {
      index = firstEmpty;
    } else {
      index = steps.length - 1; /* все три ответа уже есть — сразу доп. работы/расчёт */
    }
  }

  applyPrefill();
  render();
})();
