(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;

  /* ---------- Starfield ---------- */
  const canvas = $("#stars");
  const ctx = canvas.getContext("2d");
  let W, H, stars = [], mouseX = 0, mouseY = 0, warp = 0;
  const COLORS = ["#ffffff", "#ffd23f", "#ff3cac", "#22d3ee", "#c4b5fd"];
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(260, (W * H) / 6000));
    stars = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      z: Math.random() * 0.9 + 0.1,
      r: Math.random() * 1.4 + 0.3,
      c: Math.random() < 0.82 ? COLORS[0] : COLORS[1 + Math.floor(Math.random() * 4)],
      tw: Math.random() * Math.PI * 2,
    }));
  }
  let shooting = null;
  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    const px = (mouseX - W / 2) * 0.02, py = (mouseY - H / 2) * 0.02;
    const scrollOff = scrollY * 0.15;
    for (const s of stars) {
      s.y += (0.05 + warp * 6) * s.z;
      if (s.y > H + 10) { s.y = -10; s.x = Math.random() * W; }
      const x = s.x + px * s.z, y = ((s.y - scrollOff * s.z) % (H + 20) + H + 20) % (H + 20) - 10 + py * s.z;
      const a = 0.5 + 0.5 * Math.sin(t * 0.002 + s.tw);
      ctx.globalAlpha = 0.35 + a * 0.65 * s.z;
      ctx.fillStyle = s.c;
      if (warp > 0.05) {
        ctx.strokeStyle = s.c; ctx.lineWidth = s.r;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - warp * 40 * s.z); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(x, y, s.r * s.z + 0.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    // shooting star
    if (!shooting && Math.random() < 0.006) {
      shooting = { x: Math.random() * W * 0.7, y: Math.random() * H * 0.4, l: 0 };
    }
    if (shooting) {
      shooting.l += 14;
      const g = ctx.createLinearGradient(shooting.x, shooting.y, shooting.x + shooting.l, shooting.y + shooting.l * 0.45);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,255,255,.9)");
      ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(shooting.x, shooting.y); ctx.lineTo(shooting.x + shooting.l, shooting.y + shooting.l * 0.45); ctx.stroke();
      if (shooting.l > 380) shooting = null;
    }
    ctx.globalAlpha = 1;
    warp *= 0.94;
    requestAnimationFrame(draw);
  }
  resize();
  addEventListener("resize", resize);
  if (reduced) { draw(0); } else requestAnimationFrame(draw);

  /* ---------- Cursor glow ---------- */
  const glow = $("#cursorGlow");
  addEventListener("pointermove", (e) => {
    mouseX = e.clientX; mouseY = e.clientY;
    if (finePointer) { glow.style.left = e.clientX + "px"; glow.style.top = e.clientY + "px"; }
  }, { passive: true });

  /* ---------- Nav, progress, active link ---------- */
  const nav = $("#nav"), progress = $("#progress");
  const links = $$(".nav__links a");
  const sections = links.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  function onScroll() {
    const h = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = (h > 0 ? (scrollY / h) * 100 : 0) + "%";
    nav.classList.toggle("scrolled", scrollY > 30);
    let current = null;
    for (const s of sections) if (s.getBoundingClientRect().top < innerHeight * 0.4) current = s;
    links.forEach((a) => a.classList.toggle("active", current && a.getAttribute("href") === "#" + current.id));
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  $("#burger").addEventListener("click", () => nav.classList.toggle("open"));
  links.forEach((a) => a.addEventListener("click", () => nav.classList.remove("open")));

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      const siblings = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
      el.style.transitionDelay = Math.min(siblings.indexOf(el), 6) * 90 + "ms";
      el.classList.add("in");
      io.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  $$(".reveal").forEach((el) => io.observe(el));

  /* ---------- Counters ---------- */
  const cio = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target, target = +el.dataset.count, suf = el.dataset.suffix || "";
      const start = performance.now(), dur = 1600;
      (function step(now) {
        const p = Math.min((now - start) / dur, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suf;
        if (p < 1) requestAnimationFrame(step);
      })(start);
      cio.unobserve(el);
    });
  });
  $$("[data-count]").forEach((el) => cio.observe(el));

  /* ---------- Tilt & spotlight ---------- */
  if (finePointer && !reduced) {
    $$("[data-tilt]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.transform = `perspective(900px) rotateY(${(x - 0.5) * 10}deg) rotateX(${(0.5 - y) * 10}deg) translateY(-4px)`;
        el.style.setProperty("--mx", x * 100 + "%");
        el.style.setProperty("--my", y * 100 + "%");
      });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });

    /* Magnetic buttons */
    $$(".magnetic").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
      });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });
  }

  /* ---------- Rocket launch on CTA ---------- */
  $$(".launch").forEach((el) => el.addEventListener("click", (e) => {
    warp = 1.2;
    if (reduced) return;
    const r = el.getBoundingClientRect();
    const rocket = document.createElement("div");
    rocket.className = "flying-rocket"; rocket.textContent = "🚀";
    rocket.style.left = r.left + r.width / 2 - 24 + "px"; rocket.style.top = r.top - 20 + "px";
    document.body.appendChild(rocket);
    setTimeout(() => rocket.remove(), 1500);
    burst(e.clientX || r.left + r.width / 2, e.clientY || r.top);
  }));
  function burst(x, y) {
    for (let i = 0; i < 26; i++) {
      const s = document.createElement("i");
      s.className = "spark";
      const ang = Math.random() * Math.PI * 2, dist = 40 + Math.random() * 90;
      s.style.left = x + "px"; s.style.top = y + "px";
      s.style.background = COLORS[1 + (i % 4)];
      s.style.setProperty("--dx", Math.cos(ang) * dist + "px");
      s.style.setProperty("--dy", Math.sin(ang) * dist + "px");
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 850);
    }
  }

  /* ---------- Timeline ---------- */
  const track = $(".timeline__track"), fill = $("#timelineFill");
  function tlProgress() {
    const max = track.scrollWidth - track.clientWidth;
    fill.style.width = (max > 0 ? Math.max(0.08, track.scrollLeft / max) : 1) * 100 + "%";
  }
  track.addEventListener("scroll", tlProgress, { passive: true });
  addEventListener("resize", tlProgress);
  tlProgress();
  const stepW = () => (track.querySelector(".episode")?.offsetWidth || 300) + 24;
  $("#tlPrev").addEventListener("click", () => track.scrollBy({ left: -stepW(), behavior: "smooth" }));
  $("#tlNext").addEventListener("click", () => track.scrollBy({ left: stepW(), behavior: "smooth" }));
  // drag to scroll
  let dragging = false, startX = 0, startLeft = 0, moved = false;
  track.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") return;
    dragging = true; moved = false; startX = e.clientX; startLeft = track.scrollLeft;
    track.style.scrollSnapType = "none";
  });
  addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 5) moved = true;
    track.scrollLeft = startLeft - dx;
  });
  addEventListener("pointerup", () => {
    if (!dragging) return;
    dragging = false; track.style.scrollSnapType = "";
  });
  track.addEventListener("click", (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);

  /* ---------- Lightbox ---------- */
  const lb = $("#lightbox"), lbImg = $("#lbImg"), lbCap = $("#lbCap");
  let group = [], idx = 0;
  function openLb(list, i) {
    group = list; idx = i; showLb();
    lb.hidden = false; document.body.style.overflow = "hidden";
  }
  function showLb() {
    const el = group[idx];
    lbImg.src = el.dataset.lightbox; lbImg.alt = el.dataset.caption || "";
    lbCap.textContent = el.dataset.caption || "";
    lbImg.style.animation = "none"; void lbImg.offsetWidth; lbImg.style.animation = "";
  }
  function closeLb() { lb.hidden = true; document.body.style.overflow = ""; }
  ["#series", "#gallery"].forEach((sel) => {
    const items = $$(`${sel} [data-lightbox]`);
    items.forEach((el, i) => el.addEventListener("click", () => openLb(items, i)));
  });
  $("#lbClose").addEventListener("click", closeLb);
  $("#lbPrev").addEventListener("click", () => { idx = (idx - 1 + group.length) % group.length; showLb(); });
  $("#lbNext").addEventListener("click", () => { idx = (idx + 1) % group.length; showLb(); });
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
  addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLb();
    if (e.key === "ArrowLeft") $("#lbPrev").click();
    if (e.key === "ArrowRight") $("#lbNext").click();
  });

  /* ---------- Countdown ---------- */
  const cd = $("#countdown");
  const deadline = new Date(cd.dataset.deadline).getTime();
  const cdEls = { d: $("#cdD"), h: $("#cdH"), m: $("#cdM"), s: $("#cdS") };
  function setVal(el, v) {
    v = String(v).padStart(2, "0");
    if (el.textContent !== v) { el.textContent = v; el.classList.remove("tick"); void el.offsetWidth; el.classList.add("tick"); }
  }
  function tickCd() {
    let diff = Math.max(0, deadline - Date.now());
    if (diff === 0) {
      cd.parentElement.querySelector("p").textContent = "Итоги подведены!";
      cd.parentElement.querySelector(".muted").textContent = "Смотри имя победителя в сообществе ВК 🎉";
    }
    const d = Math.floor(diff / 864e5); diff %= 864e5;
    const h = Math.floor(diff / 36e5); diff %= 36e5;
    const m = Math.floor(diff / 6e4); diff %= 6e4;
    setVal(cdEls.d, d); setVal(cdEls.h, h); setVal(cdEls.m, m); setVal(cdEls.s, Math.floor(diff / 1000));
  }
  tickCd(); setInterval(tickCd, 1000);

  /* Confetti */
  const conf = $(".giveaway__confetti");
  if (!reduced) {
    for (let i = 0; i < 36; i++) {
      const c = document.createElement("i");
      c.style.left = Math.random() * 100 + "%";
      c.style.background = COLORS[1 + (i % 4)];
      c.style.animationDuration = 5 + Math.random() * 6 + "s";
      c.style.animationDelay = -Math.random() * 10 + "s";
      conf.appendChild(c);
    }
  }

  /* ---------- Neuroslop generator ---------- */
  const WHO = ["🍍 Капитан Ананас", "🍌 Банан Бананыч", "🍉 Арбуз Полосатый", "🥥 Кокос Диско", "🥑 Авокадо Косточкин",
    "👽 Пришелец Гоша", "🐈 Кот в очках", "🦈 Акула-философ", "🐸 Лягушка-король", "🦙 Лама-блогер", "🥔 Картошка-шпион",
    "🍓 Клубничная бабушка", "🦐 Креветка-пророк", "🥒 Огурец-диджей", "🐄 Корова из НЛО"];
  const WHAT = ["открывает портал", "угоняет летающую тарелку", "устраивает рейв", "ищет Wi-Fi", "учится играть на тромбоне",
    "продаёт крипту пришельцам", "женится на кактусе", "строит баню", "запускает подкаст", "сражается с гигантским тостером",
    "проходит собеседование", "печёт торт из звёзд", "спасает галактику", "катается на скейте", "читает «Как стать успешным»"];
  const WHERE = ["на Луне", "в чёрной дыре", "на кольцах Сатурна", "в неоновом городе пришельцев", "в овощном отделе «Пятёрочки»",
    "на пляже Марса", "внутри арбуза", "на МКС", "в астероидном поясе", "в параллельной вселенной", "на дискотеке 80-х",
    "в подводном царстве", "на крыше хрущёвки", "в бесконечном космосе", "в соседнем измерении"];
  const STYLE = ["в стиле Pixar", "в 8K гиперреализме", "как будто снято на тапок", "в стиле советского мультфильма",
    "в неоновом киберпанке", "как эпичный трейлер", "в стиле аниме", "с драматичным закатом"];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const slotEls = [$("#slotWho"), $("#slotWhat"), $("#slotWhere")];
  const pools = [WHO, WHAT, WHERE];
  const result = $("#genResult");
  let spinning = false, lastText = "";
  $("#genBtn").addEventListener("click", () => {
    if (spinning) return;
    spinning = true;
    const finals = pools.map(pick);
    const style = pick(STYLE);
    result.textContent = "Нейросеть думает…";
    slotEls.forEach((el, i) => {
      const slot = el.parentElement;
      if (!reduced) slot.classList.add("spinning");
      const iv = setInterval(() => { el.textContent = pick(pools[i]); }, 70);
      setTimeout(() => {
        clearInterval(iv); slot.classList.remove("spinning"); el.textContent = finals[i];
        if (i === 2) {
          lastText = `${finals[0]} ${finals[1]} ${finals[2]}, ${style}.`;
          typeText(result, `✨ ${lastText}`);
          spinning = false;
        }
      }, reduced ? 0 : 600 + i * 450);
    });
  });
  function typeText(el, text) {
    if (reduced) { el.textContent = text; return; }
    el.textContent = ""; let i = 0;
    const iv = setInterval(() => { el.textContent = text.slice(0, ++i); if (i >= text.length) clearInterval(iv); }, 22);
  }
  $("#genCopy").addEventListener("click", async () => {
    if (!lastText) return toast("Сначала сгенерируй сюжет 🎲");
    try { await navigator.clipboard.writeText(lastText + " — идея для «Фруктового космоса»"); toast("Скопировано! Неси в комментарии 🚀"); }
    catch { toast("Не получилось скопировать 😢"); }
  });

  /* ---------- Callsign ---------- */
  const FRUITS = ["🍍", "🍌", "🍉", "🥥", "🥑", "🍓", "🍒", "🥝", "🍑", "🍋"];
  const ADJ = ["Неоновый", "Галактический", "Сочный", "Турбо", "Квантовый", "Хрустящий", "Лунный", "Звёздный", "Космический", "Тропический"];
  const NOUNS = ["Ананас", "Банан", "Арбуз", "Кокос", "Авокадо", "Манго", "Киви", "Лайм", "Персик", "Помело"];
  function hash(str) { let h = 2166136261; for (const ch of str) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  $("#callsignForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#callsignInput").value.trim();
    if (!name) return toast("Введи имя, космонавт 🧑‍🚀");
    const h = hash(name.toLowerCase());
    const sign = `${ADJ[h % ADJ.length]} ${NOUNS[(h >>> 4) % NOUNS.length]}-${(h % 97) + 1}`;
    $("#callsignEmoji").textContent = FRUITS[(h >>> 8) % FRUITS.length];
    $("#callsignText").textContent = sign;
    const badge = $("#callsignBadge");
    badge.hidden = true; void badge.offsetWidth; badge.hidden = false;
    const r = badge.getBoundingClientRect();
    if (!reduced) burst(r.left + 40, r.top + r.height / 2);
  });

  /* ---------- YouTube lite embeds ---------- */
  $$("[data-yt]").forEach((btn) => btn.addEventListener("click", () => {
    const id = btn.dataset.yt;
    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    iframe.title = "YouTube video";
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    iframe.allowFullscreen = true;
    const holder = document.createElement("div");
    holder.className = "video__frame";
    holder.appendChild(iframe);
    btn.replaceWith(holder);
  }));

  /* ---------- Toast ---------- */
  const toastEl = $("#toast"); let toastT;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("show"), 2400);
  }

  $("#year").textContent = new Date().getFullYear();
})();
