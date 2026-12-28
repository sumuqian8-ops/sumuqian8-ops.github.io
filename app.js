// 碎笔集 · 交互逻辑（无第三方依赖）
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const wall = $("wall");
  const tagsEl = $("tags");
  const searchEl = $("search");
  const searchClear = $("searchClear");
  const emptyEl = $("empty");
  const wallCount = $("wallCount");

  const reader = $("reader");
  const readerScroll = $("readerScroll");
  const readerTitle = $("readerTitle");
  const readerBody = $("readerBody");
  const readerTags = $("readerTags");
  const readerMeta = $("readerMeta");
  const readerBar = $("readerBar");
  const readerTopLabel = $("readerTopLabel");

  const FONT_SIZES = ["1.06rem", "1.16rem", "1.32rem"];
  let fontStep = 1;
  try { fontStep = Math.min(2, Math.max(0, parseInt(localStorage.getItem("suibi.font") || "1", 10) || 1)); } catch (e) {}

  let activeTag = null;
  let currentList = [];
  let currentIndex = 0;
  let currentView = "poems";
  let lastFocus = null;
  let toastEl = null, toastTimer = null;

  // ---------- 工具 ----------
  function escapeHtml(s) {
    return (s || "").replace(/[&<>"']/g, (m) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m])
    );
  }
  function countChars(body) { return (body || "").replace(/\s/g, "").length; }
  function firstLine(body) { return (body || "").split("\n")[0] || ""; }
  function years() {
    const ys = POEMS.map((p) => (p.date || "").slice(0, 4)).filter(Boolean).sort();
    return ys.length ? [ys[0], ys[ys.length - 1]] : ["", ""];
  }
  function allTags() {
    const set = new Set();
    POEMS.forEach((p) => (p.tags || []).forEach((t) => set.add(t)));
    return Array.from(set);
  }
  function showToast(msg) {
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "toast"; document.body.appendChild(toastEl); }
    toastEl.textContent = msg || "已复制 ✦";
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1700);
  }
  function applyFont() {
    document.documentElement.style.setProperty("--poem-size", FONT_SIZES[fontStep]);
  }

  // ---------- 站点信息 ----------
  function renderSite() {
    const [y0, y1] = years();
    const span = y0 ? (y0 === y1 ? y0 : y0 + "—" + y1) : SITE.year;
    $("brandName").textContent = SITE.name;
    $("brandSub").textContent = SITE.subtitle;
    $("heroEyebrow").textContent = SITE.name.split("").join(" ");
    $("heroTitle").textContent = SITE.name;
    $("heroSub").textContent = SITE.subtitle;
    $("heroIntro").textContent = SITE.intro;
    $("aboutText").textContent = SITE.about || SITE.intro;
    $("topbarMeta").textContent = POEMS.length + " 首 · " + span;
    $("footName").textContent = SITE.name;
    $("footCopy").textContent = "© " + SITE.year + " " + SITE.name + (SITE.author ? " · " + SITE.author : "");
    document.title = SITE.name + " · " + SITE.subtitle;
  }

  // ---------- 视图 ----------
  function switchView(name, updateHash) {
    if (!["poems", "chronicle", "about"].includes(name)) name = "poems";
    currentView = name;
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + name));
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.view === name));
    window.scrollTo({ top: 0, behavior: "instant" });
    if (updateHash !== false && location.hash !== "#/" + name) history.pushState(null, "", "#/" + name);
  }

  // ---------- 标签 ----------
  function makeChip(label, value, extraClass) {
    const el = document.createElement("span");
    el.className = "tag-chip" + (extraClass ? " " + extraClass : "");
    const len = (label || "").length;
    el.style.fontSize = (len <= 2 ? 1.08 : len === 3 ? 0.98 : 0.9) + "rem";
    el.textContent = label;
    el.dataset.value = value || "";
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    const pick = () => {
      activeTag = value || null;
      setActiveChip(activeTag);
      renderWall();
    };
    el.addEventListener("click", pick);
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
    return el;
  }
  function setActiveChip(value) {
    Array.from(tagsEl.children).forEach((c) => {
      const v = c.dataset.value || null;
      c.classList.toggle("active", v === value);
    });
  }
  function buildTags() {
    tagsEl.innerHTML = "";
    tagsEl.appendChild(makeChip("全部", null, "tag-all"));
    allTags().forEach((t) => tagsEl.appendChild(makeChip(t, t)));
    setActiveChip(activeTag);
  }

  // ---------- 筛选与诗墙 ----------
  function getFiltered() {
    const q = searchEl.value.trim().toLowerCase();
    return POEMS.filter((p) => {
      const tagOk = !activeTag || (p.tags || []).includes(activeTag);
      const qOk = !q || (p.title + "\n" + p.body + "\n" + (p.tags || []).join(" ")).toLowerCase().includes(q);
      return tagOk && qOk;
    });
  }
  function renderWall() {
    currentList = getFiltered();
    wall.innerHTML = "";
    emptyEl.hidden = currentList.length > 0;
    wallCount.textContent = "共 " + currentList.length + " 首";
    searchClear.hidden = !searchEl.value;
    currentList.forEach((p, i) => {
      const card = document.createElement("article");
      card.className = "card";
      card.style.animationDelay = Math.min(i, 8) * 0.045 + "s";
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");
      const lines = p.body.split("\n");
      const shown = lines.slice(0, 4).map(escapeHtml).join("<br>");
      const more = lines.length > 4 ? '<span class="pv-more">…</span>' : "";
      const tags = (p.tags || []).map((t) => "<span>" + escapeHtml(t) + "</span>").join("");
      card.innerHTML =
        '<div class="card-head"><h3 class="card-title">' + escapeHtml(p.title) + '</h3>' +
        '<div class="card-tags">' + tags + "</div></div>" +
        '<p class="card-preview' + (p.symmetric ? " is-symmetric" : "") + '">' + shown + more + "</p>" +
        '<div class="card-foot">' +
          "<span>" + escapeHtml(p.date || "") + " · " + countChars(p.body) + " 字</span>" +
          '<span class="card-open">读 诗 →</span>' +
        "</div>";
      card.addEventListener("click", () => openReader(i, currentList));
      card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openReader(i, currentList); } });
      wall.appendChild(card);
    });
  }

  // ---------- 编年 ----------
  function renderChronicle() {
    const el = $("chronicle");
    el.innerHTML = "";
    const groups = {};
    POEMS.slice().sort((a, b) => (a.date || "").localeCompare(b.date || "")).forEach((p) => {
      const y = (p.date || "未系年").slice(0, 4);
      (groups[y] = groups[y] || []).push(p);
    });
    Object.keys(groups).sort().forEach((y) => {
      const wrap = document.createElement("div");
      wrap.className = "year-group";
      wrap.innerHTML = '<div class="year-label">' + escapeHtml(y) + "</div>";
      const tl = document.createElement("div");
      tl.className = "timeline";
      groups[y].forEach((p) => {
        const item = document.createElement("div");
        item.className = "tl-item";
        item.innerHTML =
          '<div class="tl-date">' + escapeHtml((p.date || "").slice(5)) + " · " + countChars(p.body) + " 字</div>" +
          '<h3 class="tl-title">' + escapeHtml(p.title) + "</h3>" +
          '<p class="tl-line">' + escapeHtml(firstLine(p.body)) + "</p>";
        item.addEventListener("click", () => openPoemById(p.id, POEMS));
        tl.appendChild(item);
      });
      wrap.appendChild(tl);
      el.appendChild(wrap);
    });
  }

  // ---------- 关于 ----------
  function renderAbout() {
    const [y0, y1] = years();
    const yearsCount = y0 ? (parseInt(y1, 10) - parseInt(y0, 10) + 1) : 1;
    const totalChars = POEMS.reduce((s, p) => s + countChars(p.body), 0);
    $("stats").innerHTML =
      '<div class="stat"><div class="stat-num">' + POEMS.length + '</div><div class="stat-label">首 诗</div></div>' +
      '<div class="stat"><div class="stat-num">' + yearsCount + '</div><div class="stat-label">个 写 作 年</div></div>' +
      '<div class="stat"><div class="stat-num">' + totalChars + '</div><div class="stat-label">个 字</div></div>';
    const at = $("aboutTags");
    at.innerHTML = "";
    allTags().forEach((t) => {
      const s = document.createElement("span");
      s.textContent = t;
      s.addEventListener("click", () => {
        activeTag = t;
        buildTags();
        renderWall();
        switchView("poems");
      });
      at.appendChild(s);
    });
  }

  // ---------- 阅读器 ----------
  function openReader(i, list) {
    list = list || POEMS;
    if (!list.length) return;
    currentList = list;
    currentIndex = ((i % list.length) + list.length) % list.length;
    const p = currentList[currentIndex];
    const total = currentList.length;
    const pos = currentIndex + 1;

    readerTitle.textContent = p.title;
    readerTopLabel.textContent = "第 " + pos + " / " + total + " 首";
    readerTags.innerHTML = (p.tags || []).map((t) => '<span class="rt">' + escapeHtml(t) + "</span>").join("");
    readerBody.innerHTML = "";
    readerBody.className = "reader-body" + (p.symmetric ? " is-symmetric" : "");
    p.body.split("\n").forEach((ln, k) => {
      const d = document.createElement("span");
      d.className = "line";
      d.style.animationDelay = 0.08 + k * 0.07 + "s";
      d.textContent = ln === "" ? " " : ln;
      readerBody.appendChild(d);
    });
    readerMeta.innerHTML =
      (p.date ? '<span class="rm-date">' + escapeHtml(p.date) + "</span>" : "") +
      '<span class="rm-dot">·</span><span class="rm-count">' + countChars(p.body) + " 字</span>" +
      (SITE.author ? '<span class="rm-dot">·</span><span>' + escapeHtml(SITE.author) + "</span>" : "");
    readerBar.style.width = (pos / total) * 100 + "%";
    readerScroll.scrollTop = 0;

    if (reader.classList.contains("hidden")) {
      reader.classList.remove("hidden");
      void reader.offsetWidth;
      document.body.classList.add("reader-open");
      lastFocus = document.activeElement;
    }
    reader.classList.add("show");
    if (location.hash !== "#/poem/" + p.id) history.pushState(null, "", "#/poem/" + p.id);
  }
  function openPoemById(id, list) {
    const arr = list || POEMS;
    const i = arr.findIndex((p) => p.id === id);
    openReader(i < 0 ? 0 : i, arr);
  }
  function closeReader(updateHash) {
    if (reader.classList.contains("hidden")) return;
    reader.classList.remove("show");
    document.body.classList.remove("reader-open");
    setTimeout(() => reader.classList.add("hidden"), 280);
    if (updateHash !== false && location.hash.startsWith("#/poem/")) history.replaceState(null, "", "#/" + currentView);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function nav(dir) {
    if (!currentList.length) return;
    openReader(currentIndex + dir, currentList);
  }

  // ---------- 复制与分享 ----------
  function currentText(withLink) {
    const p = currentList[currentIndex];
    if (!p) return "";
    return p.title + "\n\n" + p.body + "\n\n—— " + SITE.name +
      (withLink ? "\n" + location.origin + location.pathname + "#/poem/" + p.id : "");
  }
  function fallbackCopy(text, done) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (e) { showToast("复制失败，请长按选择文字"); }
    document.body.removeChild(ta);
  }
  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else fallbackCopy(text, done);
  }
  function copyCurrent() {
    const p = currentList[currentIndex];
    if (!p) return;
    copyText(currentText(false), () => showToast("已复制《" + p.title + "》✦"));
  }
  function shareCurrent() {
    const p = currentList[currentIndex];
    if (!p) return;
    const url = location.origin + location.pathname + "#/poem/" + p.id;
    if (navigator.share) {
      navigator.share({ title: p.title + " · " + SITE.name, text: firstLine(p.body), url })
        .catch((e) => { if (e && e.name !== "AbortError") copyText(currentText(true), () => showToast("已复制含链接的全文 ✦")); });
    } else {
      copyText(currentText(true), () => showToast("已复制含链接的全文 ✦"));
    }
  }

  // ---------- 路由 ----------
  function applyHash() {
    const h = location.hash || "";
    const m = h.match(/^#\/poem\/(\d+)$/);
    if (m) {
      openPoemById(parseInt(m[1], 10), POEMS);
      return;
    }
    const view = h.replace(/^#\/?/, "") || "poems";
    if (!reader.classList.contains("hidden")) closeReader(false);
    if (view !== currentView) switchView(view, false);
  }

  // ---------- 事件 ----------
  searchEl.addEventListener("input", () => { renderWall(); });
  searchClear.addEventListener("click", () => { searchEl.value = ""; renderWall(); searchEl.focus(); });
  $("randomBtn").addEventListener("click", () => {
    const pool = getFiltered().length ? getFiltered() : POEMS;
    openReader(Math.floor(Math.random() * pool.length), pool);
  });
  document.querySelectorAll(".tab").forEach((t) => {
    t.addEventListener("click", () => switchView(t.dataset.view));
  });
  $("readerClose").addEventListener("click", () => closeReader());
  $("readerPrev").addEventListener("click", () => nav(-1));
  $("readerNext").addEventListener("click", () => nav(1));
  $("readerPrevMobile").addEventListener("click", () => nav(-1));
  $("readerNextMobile").addEventListener("click", () => nav(1));
  $("copyBtn").addEventListener("click", copyCurrent);
  $("shareBtn").addEventListener("click", shareCurrent);
  $("readerFont").addEventListener("click", () => {
    fontStep = (fontStep + 1) % FONT_SIZES.length;
    applyFont();
    try { localStorage.setItem("suibi.font", String(fontStep)); } catch (e) {}
    showToast(["小字", "适中", "大字"][fontStep]);
  });
  reader.addEventListener("click", (e) => { if (e.target === reader) closeReader(); });
  document.addEventListener("keydown", (e) => {
    if (reader.classList.contains("hidden")) return;
    if (e.key === "Escape") closeReader();
    else if (e.key === "ArrowLeft") nav(-1);
    else if (e.key === "ArrowRight") nav(1);
  });
  window.addEventListener("popstate", applyHash);

  // 阅读器左右滑动切诗
  let tx = 0, ty = 0;
  readerScroll.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    tx = e.touches[0].clientX; ty = e.touches[0].clientY;
  }, { passive: true });
  readerScroll.addEventListener("touchend", (e) => {
    if (!e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - tx;
    const dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.4) nav(dx < 0 ? 1 : -1);
  }, { passive: true });

  // ---------- 初始化 ----------
  applyFont();
  renderSite();
  buildTags();
  renderWall();
  renderChronicle();
  renderAbout();
  applyHash();
})();
