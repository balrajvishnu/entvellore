(function () {
  "use strict";
  var HOSPITAL_WA = "917598467035";

  /* Header shadow on scroll */
  var header = document.querySelector(".header");
  if (header) {
    var onScroll = function () { header.classList.toggle("scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* Mobile menu */
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.querySelector(".nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open);
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) nav.classList.remove("open");
    });
  }

  /* Hero slideshow */
  var slides = document.querySelectorAll(".slides img");
  var dotsWrap = document.querySelector(".slide-dots");
  if (slides.length && dotsWrap) {
    var idx = 0, timer;
    slides.forEach(function (_, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Show photo " + (i + 1));
      b.addEventListener("click", function () { show(i); restart(); });
      dotsWrap.appendChild(b);
    });
    var dots = dotsWrap.querySelectorAll("button");
    function show(i) {
      slides[idx].classList.remove("on"); dots[idx].classList.remove("on");
      idx = (i + slides.length) % slides.length;
      slides[idx].classList.add("on"); dots[idx].classList.add("on");
    }
    function restart() { clearInterval(timer); timer = setInterval(function () { show(idx + 1); }, 5500); }
    slides[0].classList.add("on"); dots[0].classList.add("on");
    restart();
  }

  /* Reveal on scroll */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* Open-now status (IST, Mon–Sat 8:00–20:00) */
  function istNow() {
    var d = new Date();
    return new Date(d.getTime() + d.getTimezoneOffset() * 60000 + 330 * 60000);
  }
  document.querySelectorAll("[data-open-status]").forEach(function (el) {
    var n = istNow(), day = n.getDay(), mins = n.getHours() * 60 + n.getMinutes();
    var open = day !== 0 && mins >= 480 && mins < 1200;
    el.innerHTML = '<span class="open-dot' + (open ? "" : " closed") + '"></span>' +
      (open ? "<strong>Open now</strong> · until 8:00 PM" : "<strong>Closed now</strong> · opens Mon–Sat, 8:00 AM");
  });

  /* Year */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* Helpers */
  function waLink(number, text) {
    return "https://wa.me/" + (number || "") + "?text=" + encodeURIComponent(text);
  }
  function validPhone(v) { return /^[6-9]\d{9}$/.test(v.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "")); }
  function cleanPhone(v) { return v.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, ""); }
  function setInvalid(field, bad) { field.closest(".field").classList.toggle("invalid", bad); return !bad; }

  /* Contact form → WhatsApp */
  var cForm = document.getElementById("contact-form");
  if (cForm) {
    cForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = cForm.elements.name, phone = cForm.elements.phone;
      var ok = setInvalid(name, !name.value.trim()) & setInvalid(phone, !validPhone(phone.value));
      if (!ok) return;
      var msg = "Hello Raj Nursing Home,\n\nName: " + name.value.trim() +
        "\nPhone: +91 " + cleanPhone(phone.value) +
        (cForm.elements.email.value.trim() ? "\nEmail: " + cForm.elements.email.value.trim() : "") +
        "\n\n" + (cForm.elements.message.value.trim() || "I would like to make an enquiry.");
      window.open(waLink(HOSPITAL_WA, msg), "_blank", "noopener");
    });
  }

  /* Appointment wizard */
  var wiz = document.getElementById("wizard");
  if (!wiz) return;

  var DOCTORS = {
    kumaran: { name: "Dr. B. Kumaran", dept: "ENT · Head & Neck", sessions: [["Morning", "10:00", "13:30"], ["Evening", "16:00", "20:00"]] },
    manjuladevi: { name: "Dr. M. Manjuladevi", dept: "Psychiatry", sessions: [["Morning", "10:30", "13:30"], ["Evening", "16:30", "20:00"]] }
  };
  var state = { step: 1, doctor: null, date: null, time: null };
  var panels = wiz.querySelectorAll(".panel");
  var stepEls = wiz.querySelectorAll(".steps li");
  var dateInput = document.getElementById("appt-date");
  var slotsEl = document.getElementById("slots");
  var dateErr = document.getElementById("date-err");

  function go(step) {
    state.step = step;
    panels.forEach(function (p) { p.classList.toggle("on", +p.dataset.step === step); });
    stepEls.forEach(function (li, i) {
      li.classList.toggle("active", i + 1 === step);
      li.classList.toggle("done", i + 1 < step);
    });
    wiz.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* Preselect doctor via ?doctor= */
  var pre = new URLSearchParams(location.search).get("doctor");

  wiz.querySelectorAll(".choice").forEach(function (c) {
    c.addEventListener("click", function () {
      wiz.querySelectorAll(".choice").forEach(function (x) { x.classList.remove("on"); x.setAttribute("aria-pressed", "false"); });
      c.classList.add("on"); c.setAttribute("aria-pressed", "true");
      state.doctor = c.dataset.doctor; state.time = null;
      document.getElementById("next-1").disabled = false;
      if (state.date) renderSlots();
    });
    if (pre && c.dataset.doctor === pre) c.click();
  });

  /* Date limits: today → +60 days */
  var t = istNow();
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  dateInput.min = iso(t);
  var max = new Date(t); max.setDate(max.getDate() + 60); dateInput.max = iso(max);

  function toMin(hm) { var p = hm.split(":"); return +p[0] * 60 + +p[1]; }
  function fmt(m) {
    var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? "PM" : "AM", h12 = h % 12 || 12;
    return h12 + ":" + String(mm).padStart(2, "0") + " " + ap;
  }

  function renderSlots() {
    slotsEl.innerHTML = "";
    document.getElementById("next-2").disabled = true;
    if (!state.date || !state.doctor) return;
    var d = new Date(state.date + "T00:00:00");
    if (d.getDay() === 0) { dateErr.textContent = "The hospital is closed on Sundays. Please choose another date."; dateErr.style.display = "block"; return; }
    dateErr.style.display = "none";
    var isToday = state.date === iso(istNow());
    var nowMin = istNow().getHours() * 60 + istNow().getMinutes();
    var any = false;
    DOCTORS[state.doctor].sessions.forEach(function (s) {
      var g = document.createElement("div"); g.className = "slot-group"; g.textContent = s[0];
      var wrap = document.createElement("div"); wrap.className = "slots";
      for (var m = toMin(s[1]); m < toMin(s[2]); m += 30) {
        if (isToday && m <= nowMin + 30) continue;
        any = true;
        var b = document.createElement("button");
        b.type = "button"; b.className = "slot"; b.textContent = fmt(m); b.dataset.t = fmt(m);
        if (state.time === b.dataset.t) b.classList.add("on");
        b.addEventListener("click", function () {
          slotsEl.querySelectorAll(".slot").forEach(function (x) { x.classList.remove("on"); });
          this.classList.add("on"); state.time = this.dataset.t;
          document.getElementById("next-2").disabled = false;
        });
        wrap.appendChild(b);
      }
      if (wrap.children.length) { slotsEl.appendChild(g); slotsEl.appendChild(wrap); }
    });
    if (!any) { dateErr.textContent = "No slots left for this date. Please pick another day."; dateErr.style.display = "block"; }
    if (state.time) document.getElementById("next-2").disabled = false;
  }
  dateInput.addEventListener("change", function () { state.date = dateInput.value; state.time = null; renderSlots(); });

  document.getElementById("next-1").addEventListener("click", function () { if (state.doctor) go(2); });
  document.getElementById("next-2").addEventListener("click", function () { if (state.time) go(3); });
  wiz.querySelectorAll("[data-back]").forEach(function (b) { b.addEventListener("click", function () { go(state.step - 1); }); });

  var f = document.getElementById("appt-form");
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = setInvalid(f.elements.name, !f.elements.name.value.trim()) & setInvalid(f.elements.phone, !validPhone(f.elements.phone.value));
    if (!ok) return;
    state.name = f.elements.name.value.trim();
    state.phone = cleanPhone(f.elements.phone.value);
    state.email = f.elements.email.value.trim();
    state.reason = f.elements.reason.value.trim();
    var d = new Date(state.date + "T00:00:00");
    state.dateLabel = d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    var rows = [
      ["Doctor", DOCTORS[state.doctor].name + " — " + DOCTORS[state.doctor].dept],
      ["Date", state.dateLabel], ["Time", state.time], ["Patient", state.name],
      ["Phone", "+91 " + state.phone]
    ];
    if (state.email) rows.push(["Email", state.email]);
    if (state.reason) rows.push(["Reason", state.reason]);
    var dl = document.getElementById("summary");
    dl.innerHTML = "";
    rows.forEach(function (r) {
      var div = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd");
      dt.textContent = r[0]; dd.textContent = r[1]; div.appendChild(dt); div.appendChild(dd); dl.appendChild(div);
    });
    go(4);
  });

  document.getElementById("confirm").addEventListener("click", function () {
    var n = istNow();
    var id = "RNH-" + String(n.getFullYear()).slice(2) + String(n.getMonth() + 1).padStart(2, "0") + String(n.getDate()).padStart(2, "0") +
      "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
    var msg = "Appointment request — Raj Nursing Home\n\nBooking ID: " + id +
      "\nDoctor: " + DOCTORS[state.doctor].name +
      "\nDate: " + state.dateLabel + "\nTime: " + state.time +
      "\nPatient: " + state.name + "\nPhone: +91 " + state.phone +
      (state.email ? "\nEmail: " + state.email : "") +
      (state.reason ? "\nReason: " + state.reason : "");
    document.getElementById("booking-id").textContent = id;
    document.getElementById("wa-hospital").href = waLink(HOSPITAL_WA, msg);
    document.getElementById("wa-self").href = waLink("91" + state.phone, msg);
    panels.forEach(function (p) { p.classList.remove("on"); });
    document.getElementById("done").classList.add("on");
    stepEls.forEach(function (li) { li.classList.remove("active"); li.classList.add("done"); });
  });
})();
