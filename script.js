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

  /* ---------- Prices (read from prices.txt) ---------- */
  const TXT = {
    en: {
      night: "/ night", onRequest: "On request", now: "now",
      error: "Prices are not available right now — please call or e-mail us.",
      empty: "Please call or e-mail us for prices.",
      months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    },
    ru: {
      night: "/ ночь", onRequest: "По запросу", now: "сейчас",
      error: "Сейчас цены недоступны — пожалуйста, позвоните или напишите нам.",
      empty: "Пожалуйста, позвоните или напишите нам, чтобы узнать цены.",
      months: ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"],
    },
    bg: {
      night: "/ нощувка", onRequest: "По запитване", now: "сега",
      error: "В момента цените не могат да се заредят — моля, обадете се или ни пишете.",
      empty: "Моля, обадете се или ни пишете за цени.",
      months: ["яну", "фев", "март", "апр", "май", "юни", "юли", "авг", "сеп", "окт", "ное", "дек"],
    },
  }[LANG];

  // Which line in prices.txt belongs to which card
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

  function parsePrices(text) {
    const out = { currency: "€", periods: [], note: { bg: "", en: "", ru: "" }, problems: [] };
    let current = null;
    text.split(/\r?\n/).forEach((raw, i) => {
      const line = raw.trim();
      if (!line || line.startsWith("#")) return;
      const c = line.indexOf(":");
      if (c < 0) { out.problems.push(`ред ${i + 1}: ${line}`); return; }
      const key = line.slice(0, c).trim(), val = line.slice(c + 1).trim(), k = norm(key);
      if (k === "валута" || k === "currency") { if (val) out.currency = val; return; }
      if (k === "бележка") { out.note.bg = val; return; }
      if (k === "note") { out.note.en = val; return; }
      if (k === "примечание") { out.note.ru = val; return; }
      if (k === "период" || k === "period") {
        const parts = val.split(/\s*[-–—]\s*|\s+до\s+/);
        const from = parseDay(parts[0] || ""), to = parseDay(parts[1] || "");
        if (!from || !to) { out.problems.push(`ред ${i + 1}: ${line}`); current = null; return; }
        current = { from, to, prices: {} };
        out.periods.push(current);
        return;
      }
      const type = typeOf(key);
      if (!type || !current) { out.problems.push(`ред ${i + 1}: ${line}`); return; }
      const num = val.replace(/\s/g, "").replace(",", ".").match(/\d+(\.\d+)?/);
      current.prices[type] = num ? +num[0] : null; // null = on request
    });
    if (out.problems.length) console.warn("prices.txt — неразпознати редове:\n" + out.problems.join("\n"));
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
      if (!rows.length) { box.innerHTML = `<p class="price-list__msg">${TXT.empty}</p>`; return; }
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

  fetch(`${ROOT}prices.txt`, { cache: "no-cache" })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then((text) => renderPrices(parsePrices(text)))
    .catch((err) => {
      console.warn("Could not load prices.txt", err);
      document.querySelectorAll(".price-list").forEach((box) => { box.innerHTML = `<p class="price-list__msg">${TXT.error}</p>`; });
    });

  /* ---------- Special offers (read from offers.txt) ---------- */
  const OTX = {
    en: { pill: "Special offers", pillShort: "Offers", one: "Special offer", tag: "Offer", room: "Room", period: "Period", price: "Price", all: "All apartments", call: "Call to book" },
    ru: { pill: "Специальные предложения", pillShort: "Акции", one: "Специальное предложение", tag: "Акция", room: "Номер", period: "Период", price: "Цена", all: "Все апартаменты", call: "Позвонить для бронирования" },
    bg: { pill: "Специални оферти", pillShort: "Оферти", one: "Специална оферта", tag: "Оферта", room: "Стая", period: "Период", price: "Цена", all: "Всички апартаменти", call: "Обадете се за резервация" },
  }[LANG];
  const PHONE = "+359898559958";

  function parseOffers(text) {
    const list = []; let cur = null, last = null;
    const KEYS = {
      title: ["оферта", "заглавие", "offer", "title", "предложение", "акция"],
      room: ["стая", "стаи", "апартамент", "room", "номер"],
      period: ["период", "дати", "period", "dates"],
      price: ["цена", "price"],
      desc: ["описание", "бележка", "текст", "description", "note", "примечание"],
    };
    const keyOf = (k) => Object.keys(KEYS).find((f) => KEYS[f].includes(k));
    text.split(/\r?\n/).forEach((raw) => {
      const line = raw.trim();
      if (!line || line.startsWith("#")) return;
      const c = line.indexOf(":");
      const field = c > 0 ? keyOf(norm(line.slice(0, c))) : null;
      if (field) {
        const val = line.slice(c + 1).trim();
        if (field === "title" || !cur) { cur = { title: "", room: "", period: "", price: "", desc: "" }; list.push(cur); }
        cur[field] = cur[field] ? cur[field] + " " + val : val;
        last = field;
      } else if (cur) {
        // a line without a known label continues the previous field (usually the description)
        const f = last || "desc"; cur[f] = cur[f] ? cur[f] + " " + line : line;
      }
    });
    return list.filter((o) => o.title || o.price || o.desc).filter((o) => !isExpired(o.period));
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

  fetch(`${ROOT}offers.txt`, { cache: "no-cache" })
    .then((r) => (r.ok ? r.text() : ""))
    .then((text) => renderOffers(parseOffers(text)))
    .catch(() => {});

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
