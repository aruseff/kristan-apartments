/* ==========================================================
   Kristan Apartments — script
   ========================================================== */
(function () {
  "use strict";

  /* ---------- Sticky nav ---------- */
  const nav = document.getElementById("nav");
  const onScroll = () => nav.classList.toggle("is-solid", window.scrollY > 40);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */
  const burger = document.getElementById("burger");
  burger.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    burger.setAttribute("aria-expanded", String(open));
  });
  document.querySelectorAll("#navLinks a").forEach((a) =>
    a.addEventListener("click", () => {
      nav.classList.remove("is-open");
      burger.setAttribute("aria-expanded", "false");
    })
  );

  /* ---------- Language (the page itself is EN at / and BG at /bg/) ---------- */
  const LANG = ["bg", "ru"].includes(document.documentElement.lang) ? document.documentElement.lang : "en";
  const ROOT = document.documentElement.dataset.root || "";

  /* ---------- Google Sheet with prices and offers ----------
     In Google Sheets: File → Share → Publish to web → choose the tab → CSV → Publish.
     Paste the two links here. */
  const SHEET = {
    prices: "https://docs.google.com/spreadsheets/d/e/2PACX-1vTcgC6zav1fvjyaeQoKTh0OL3kgSxym7tRsKR4Y1vm3UXflJCA-O2LV3RGaWg68B5KwMleLbAUA-2ny/pub?gid=1978864797&single=true&output=csv",   // the "Цени" tab
    offers: "https://docs.google.com/spreadsheets/d/e/2PACX-1vTcgC6zav1fvjyaeQoKTh0OL3kgSxym7tRsKR4Y1vm3UXflJCA-O2LV3RGaWg68B5KwMleLbAUA-2ny/pub?gid=1945388009&single=true&output=csv",   // the "Оферти" tab
  };

  // Minimal CSV parser (handles quotes, commas and line breaks inside cells)
  function parseCSV(text) {
    const rows = []; let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ",") { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += ch;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c !== ""));
  }
  const loadSheet = (url) => {
    if (!url) return Promise.reject(new Error("no sheet link"));
    return fetch(url, { cache: "no-cache" })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then((t) => { if (/^\s*<(!doctype|html)/i.test(t)) throw new Error("not CSV"); return parseCSV(t); });
  };

  /* ---------- Prices (read from the Google Sheet) ---------- */
  const TXT = {
    en: {
      night: "/ night", onRequest: "On request", now: "now",
      months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    },
    ru: {
      night: "/ ночь", onRequest: "По запросу", now: "сейчас",
      months: ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"],
    },
    bg: {
      night: "/ нощувка", onRequest: "По запитване", now: "сега",
      months: ["яну", "фев", "март", "апр", "май", "юни", "юли", "авг", "сеп", "окт", "ное", "дек"],
    },
  }[LANG];

  // Which sheet column belongs to which card
  const norm = (s) => s.toLowerCase().replace(/[\s\-–—_.]/g, "");
  function typeOf(name) {
    const n = norm(name);
    if (n.startsWith("апартамент") || n.includes("морска") || n.startsWith("apartment") || n.includes("seaview")) return "sea22";
    if (n.endsWith("2+2")) return "studio22";
    if (n.endsWith("2+1")) return "studio21";
    if (n.endsWith("2")) return "studio2";
    return null;
  }

  // "01.06" / "1.6." / "01.06.2027" -> {d, m}
  function parseDay(s) {
    const m = s.trim().match(/^(\d{1,2})\s*[.\/]\s*(\d{1,2})/);
    if (!m) return null;
    const d = +m[1], mo = +m[2];
    return d >= 1 && d <= 31 && mo >= 1 && mo <= 12 ? { d, m: mo } : null;
  }

  // Sheet "Цени": first row = headers (Период | Студио 2 | Студио 2+1 | …), then one row per period.
  // A row starting with "Бележка" / "Note" / "Примечание" holds the note shown under the prices.
  function parsePrices(rows) {
    const out = { currency: "€", periods: [], note: { bg: "", en: "", ru: "" } };
    if (!rows.length) return out;
    const head = rows[0].map((h) => (norm(h) === "период" || norm(h) === "period" ? "period" : typeOf(h)));
    const pCol = Math.max(0, head.indexOf("period"));
    rows.slice(1).forEach((r) => {
      const first = norm(r[0] || "");
      if (first === "бележка") { out.note.bg = r.slice(1).join(" ").trim(); return; }
      if (first === "note") { out.note.en = r.slice(1).join(" ").trim(); return; }
      if (first === "примечание") { out.note.ru = r.slice(1).join(" ").trim(); return; }
      const parts = (r[pCol] || "").split(/\s*[-–—]\s*|\s+до\s+/);
      const from = parseDay(parts[0] || ""), to = parseDay(parts[1] || "");
      if (!from || !to) return;
      const p = { from, to, prices: {} };
      head.forEach((type, i) => {
        if (!type || type === "period") return;
        const num = (r[i] || "").replace(/\s/g, "").replace(",", ".").match(/\d+(\.\d+)?/);
        p.prices[type] = num ? +num[0] : null; // empty = on request
      });
      out.periods.push(p);
    });
    return out;
  }

  const fmtDay = (p) => `${p.d} ${TXT.months[p.m - 1]}`;
  const fmtRange = (a, b) => (a.m === b.m ? `${a.d} – ${b.d} ${TXT.months[a.m - 1]}` : `${fmtDay(a)} – ${fmtDay(b)}`);
  const fmtPrice = (v, cur) => {
    const n = Number.isInteger(v) ? String(v) : v.toFixed(2).replace(".", LANG === "en" ? "." : ",");
    return cur === "€" && LANG === "en" ? `€${n}` : `${n} ${cur}`;
  };
  function isNow(p) {
    const t = new Date(), v = (t.getMonth() + 1) * 100 + t.getDate();
    const a = p.from.m * 100 + p.from.d, b = p.to.m * 100 + p.to.d;
    return a <= b ? v >= a && v <= b : v >= a || v <= b;
  }
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function renderPrices(data) {
    document.querySelectorAll(".price-list").forEach((box) => {
      const type = box.dataset.type;
      const rows = data.periods.filter((p) => type in p.prices);
      if (!rows.length) { box.innerHTML = `<p class="price-list__msg price-list__req">${TXT.onRequest}</p>`; return; }
      box.innerHTML = `<div class="ptable" role="table" style="--n:${rows.length}">` + rows.map((p) => {
        const v = p.prices[type];
        const now = isNow(p);
        const price = v === null
          ? `<span class="ptable__req">${TXT.onRequest}</span>`
          : `<b>${esc(fmtPrice(v, data.currency))}</b><small>${TXT.night}</small>`;
        return `<div class="ptable__col${now ? " is-now" : ""}" role="row">` +
          `<div class="ptable__head" role="columnheader">${fmtRange(p.from, p.to)}${now ? `<em>${TXT.now}</em>` : ""}</div>` +
          `<div class="ptable__cell" role="cell">${price}</div></div>`;
      }).join("") + "</div>";
    });
    const note = data.note[LANG] || data.note.bg;
    const noteEl = document.getElementById("priceNote");
    if (note && noteEl) { noteEl.textContent = note; noteEl.hidden = false; }
  }

  const showOnRequest = () =>
    document.querySelectorAll(".price-list").forEach((box) => {
      box.innerHTML = `<p class="price-list__msg price-list__req">${TXT.onRequest}</p>`;
    });
  loadSheet(SHEET.prices)
    .then((rows) => {
      const data = parsePrices(rows);
      if (!data.periods.length) return showOnRequest();
      renderPrices(data);
    })
    .catch((err) => { console.warn("Prices sheet could not be read", err); showOnRequest(); });

  /* ---------- Special offers (read from the Google Sheet) ---------- */
  const OTX = {
    en: { pill: "Special offers", pillShort: "Offers", one: "Special offer", tag: "Offer", room: "Room", period: "Period", price: "Price", all: "All apartments", call: "Call to book" },
    ru: { pill: "Специальные предложения", pillShort: "Акции", one: "Специальное предложение", tag: "Акция", room: "Номер", period: "Период", price: "Цена", all: "Все апартаменты", call: "Позвонить для бронирования" },
    bg: { pill: "Специални оферти", pillShort: "Оферти", one: "Специална оферта", tag: "Оферта", room: "Стая", period: "Период", price: "Цена", all: "Всички апартаменти", call: "Обадете се за резервация" },
  }[LANG];
  const PHONE = "+359898559958";

  // Sheet "Оферти": first row = headers (Оферта | Стая | Период | Цена | Описание), one offer per row
  function parseOffers(rows) {
    if (!rows.length) return [];
    const KEYS = {
      title: ["оферта", "заглавие", "offer", "title", "предложение", "акция"],
      room: ["стая", "стаи", "апартамент", "room", "номер"],
      period: ["период", "дати", "period", "dates"],
      price: ["цена", "price"],
      desc: ["описание", "бележка", "текст", "description", "note", "примечание"],
    };
    const head = rows[0].map((h) => Object.keys(KEYS).find((f) => KEYS[f].includes(norm(h))) || null);
    return rows.slice(1)
      .map((r) => {
        const o = { title: "", room: "", period: "", price: "", desc: "" };
        head.forEach((f, i) => { if (f && r[i]) o[f] = r[i]; });
        return o;
      })
      .filter((o) => o.title || o.price || o.desc)
      .filter((o) => !isExpired(o.period));
  }

  // Hide an offer once its period has ended — only when the end date includes a year (e.g. 20.06.2027)
  function isExpired(period) {
    const m = period.match(/(\d{1,2})\s*[.\/]\s*(\d{1,2})\s*[.\/]\s*(\d{4}|\d{2})\D*$/);
    if (!m) return false;
    let y = +m[3]; if (y < 100) y += 2000;
    const end = new Date(y, +m[2] - 1, +m[1]);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return end < today;
  }

  const roomTypes = (room) => {
    const n = norm(room);
    if (!n || n.startsWith("всички") || n.startsWith("все") || n.startsWith("all")) return ["studio2", "studio21", "studio22", "sea22"];
    const out = [];
    room.split(/[,;]|\sи\s|\sand\s/).forEach((part) => { const t = typeOf(part); if (t && !out.includes(t)) out.push(t); });
    return out;
  };

  const offerHTML = (o) => `<article class="offer">
      ${o.title ? `<h4 class="offer__title">${esc(o.title)}</h4>` : ""}
      <dl class="offer__facts">
        ${o.room ? `<div><dt>${OTX.room}</dt><dd>${esc(o.room)}</dd></div>` : ""}
        ${o.period ? `<div><dt>${OTX.period}</dt><dd>${esc(o.period)}</dd></div>` : ""}
        ${o.price ? `<div><dt>${OTX.price}</dt><dd class="offer__price">${esc(o.price)}</dd></div>` : ""}
      </dl>
      ${o.desc ? `<p class="offer__desc">${esc(o.desc)}</p>` : ""}
    </article>`;

  // One floating panel, reused by the corner pill and the "Offer" tags on the room cards
  const pop = document.createElement("div");
  pop.className = "offers-pop"; pop.hidden = true; pop.setAttribute("role", "dialog");
  document.body.appendChild(pop);
  let popAnchor = null, hideTimer = null;
  function openPop(anchor, items, where) {
    clearTimeout(hideTimer);
    popAnchor = anchor;
    pop.innerHTML = `<div class="offers-pop__head">${items.length > 1 ? OTX.pill : OTX.one}</div>
      <div class="offers-pop__list">${items.map(offerHTML).join("")}</div>
      <a class="btn btn--accent offers-pop__call" href="tel:${PHONE}">${OTX.call}</a>`;
    pop.hidden = false;
    const r = anchor.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, m = 12;
    let left = where === "corner" ? r.right - w : r.left + r.width / 2 - w / 2;
    left = Math.max(m, Math.min(left, innerWidth - w - m));
    let top = where === "corner" ? r.top - h - 10 : r.bottom + 10;
    if (where !== "corner" && top + h > innerHeight - m) top = Math.max(m, r.top - h - 10);
    pop.style.left = left + "px"; pop.style.top = Math.max(m, top) + "px";
    anchor.setAttribute("aria-expanded", "true");
  }
  function closePop() {
    pop.hidden = true;
    if (popAnchor) popAnchor.setAttribute("aria-expanded", "false");
    popAnchor = null;
  }
  const hoverable = matchMedia("(hover: hover)").matches;
  function wire(anchor, getItems, where) {
    if (hoverable) {
      anchor.addEventListener("mouseenter", () => openPop(anchor, getItems(), where));
      anchor.addEventListener("mouseleave", () => { hideTimer = setTimeout(closePop, 220); });
    }
    anchor.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      popAnchor === anchor && !pop.hidden ? closePop() : openPop(anchor, getItems(), where);
    });
  }
  pop.addEventListener("mouseenter", () => clearTimeout(hideTimer));
  pop.addEventListener("mouseleave", () => { hideTimer = setTimeout(closePop, 220); });
  document.addEventListener("click", (e) => { if (!pop.hidden && !pop.contains(e.target)) closePop(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closePop(); });
  addEventListener("scroll", () => { if (!pop.hidden && !hoverable) closePop(); }, { passive: true });

  function renderOffers(offers) {
    if (!offers.length) return;
    // promo badge in the top bar, next to the booking button
    const pill = document.createElement("button");
    pill.type = "button"; pill.className = "offers-pill"; pill.setAttribute("aria-haspopup", "dialog");
    pill.setAttribute("aria-label", `${OTX.pill} (${offers.length})`);
    pill.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.3"/><circle cx="17" cy="17" r="2.3"/></svg>` +
      `<span class="offers-pill__text">${OTX.pillShort}</span><span class="offers-pill__count">${offers.length}</span>`;
    const actions = document.querySelector(".nav__actions");
    actions.insertBefore(pill, actions.querySelector(".nav__burger"));
    wire(pill, () => offers, "below");
    // tags on the room cards
    document.querySelectorAll(".price-list").forEach((box) => {
      const type = box.dataset.type;
      const mine = offers.filter((o) => roomTypes(o.room).includes(type));
      if (!mine.length) return;
      const meta = box.closest(".apt").querySelector(".apt__meta");
      const tag = document.createElement("button");
      tag.type = "button"; tag.className = "offer-tag"; tag.setAttribute("aria-haspopup", "dialog");
      tag.textContent = OTX.tag;
      meta.appendChild(tag);
      wire(tag, () => mine, "below");
    });
  }

  // If the sheet can't be read, simply show no offers
  loadSheet(SHEET.offers)
    .then((rows) => renderOffers(parseOffers(rows)))
    .catch((err) => console.warn("Offers sheet could not be read", err));

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver(
    (entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
    }),
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  /* ---------- Gallery lightbox ---------- */
  const PHOTO_COUNT = 29; // img/gallery/01.jpg … 29.jpg
  const photos = Array.from({ length: PHOTO_COUNT }, (_, i) => `${ROOT}img/gallery/${String(i + 1).padStart(2, "0")}.jpg`);
  const lb = document.getElementById("lightbox");
  const lbImg = lb.querySelector("img");
  const lbCount = lb.querySelector(".lightbox__count");
  let idx = 0;
  function show(i) {
    idx = (i + photos.length) % photos.length;
    lbImg.src = photos[idx];
    lbCount.textContent = `${idx + 1} / ${photos.length}`;
    // preload neighbours
    [idx + 1, idx - 1].forEach((n) => { new Image().src = photos[(n + photos.length) % photos.length]; });
  }
  function openLb(i) { show(i); lb.hidden = false; document.body.style.overflow = "hidden"; }
  function closeLb() { lb.hidden = true; lbImg.src = ""; document.body.style.overflow = ""; }

  document.querySelectorAll(".gallery__item").forEach((btn) =>
    btn.addEventListener("click", () => openLb(Math.max(0, photos.indexOf(btn.dataset.src))))
  );
  document.getElementById("allPhotos").addEventListener("click", () => openLb(0));
  lb.querySelector(".lightbox__nav--prev").addEventListener("click", (e) => { e.stopPropagation(); show(idx - 1); });
  lb.querySelector(".lightbox__nav--next").addEventListener("click", (e) => { e.stopPropagation(); show(idx + 1); });
  lb.addEventListener("click", (e) => { if (e.target === lb || e.target.classList.contains("lightbox__close")) closeLb(); });
  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLb();
    if (e.key === "ArrowRight") show(idx + 1);
    if (e.key === "ArrowLeft") show(idx - 1);
  });
  let touchX = null;
  lb.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  document.getElementById("year").textContent = new Date().getFullYear();


})();
