// 碎笔集 · 交互逻辑（无第三方依赖）
(function () {
  "use strict";

  const wall = document.getElementById("wall");
  const tagsEl = document.getElementById("tags");
  const searchEl = document.getElementById("search");
  const emptyEl = document.getElementById("empty");
  const randomBtn = document.getElementById("randomBtn");

  const reader = document.getElementById("reader");
  const readerTitle = document.getElementById("readerTitle");
  const readerBody = document.getElementById("readerBody");
  const readerTags = document.getElementById("readerTags");
  const readerMeta = document.getElementById("readerMeta");
  const readerBar = document.getElementById("readerBar");
  const readerClose = document.getElementById("readerClose");
  const readerPrev = document.getElementById("readerPrev");
  const readerNext = document.getElementById("readerNext");
  const copyBtn = document.getElementById("copyBtn");

  let activeTag = null;
  let currentList = [];
  let currentIndex = 0;
  let lastFocus = null;

  // ---------- 工具 ----------
  function escapeHtml(s) {
    return (s || "").replace(/[&<>"']/g, (m) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m])
    );
  }
  function countChars(body) {
    return (body || "").replace(/\s/g, "").length;
  }

  // ---------- 站点信息 ----------
  function renderSite() {
    document.getElementById("brandName").textContent = SITE.name;
    document.getElementById("brandSub").textContent = SITE.subtitle;
    document.getElementById("heroTitle").textContent = SITE.name;
    document.getElementById("heroSub").textContent = SITE.subtitle;
    document.getElementById("heroIntro").textContent = SITE.intro;
    document.getElementById("footName").textContent = SITE.name;
    document.getElementById("footAbout").textContent = "一个人的碎笔，慢慢写，慢慢收。";
    document.getElementById("footCopy").textContent = "© " + SITE.year + " " + SITE.name;
    document.title = SITE.name + " · " + SITE.subtitle;
  }

  // ---------- 标签（可点击筛选 + 词语散落） ----------
  function makeChip(label, value, extraClass) {
    const el = document.createElement("span");
    el.className = "tag-chip" + (extraClass ? " " + extraClass : "");
    // 按字数微调字号，制造大小不一的散落感
    const len = (label || "").length;
    let fs = 0.96;
    if (len <= 2) fs = 1.08;
    else if (len === 3) fs = 0.98;
    else fs = 0.9;
    el.style.fontSize = fs + "rem";
    el.textContent = label;
    el.dataset.value = value || "";
    el.addEventListener("click", () => {
      activeTag = el.dataset.value === "" ? null : el.dataset.value;
      setActiveChip(activeTag);
      renderWall();
    });
    return el;
  }
  function setActiveChip(value) {
    Array.from(tagsEl.children).forEach((c) => {
      const v = c.dataset.value === "" ? null : c.dataset.value;
      c.classList.toggle("active", v === value);
    });
  }
  function buildTags() {
    const set = new Set();
    POEMS.forEach((p) => (p.tags || []).forEach((t) => set.add(t)));
    tagsEl.innerHTML = "";
    tagsEl.appendChild(makeChip("全部", null, "tag-all"));
    Array.from(set).forEach((t) => tagsEl.appendChild(makeChip(t, t)));
    setActiveChip(activeTag);
  }

  // ---------- 筛选 ----------
  function getFiltered() {
    const q = searchEl.value.trim().toLowerCase();
    return POEMS.filter((p) => {
      const tagOk = !activeTag || (p.tags || []).includes(activeTag);
      const qOk = !q || (p.title + "\n" + p.body).toLowerCase().includes(q);
      return tagOk && qOk;
    });
  }

  // ---------- 诗墙 ----------
  function renderWall() {
    currentList = getFiltered();
    wall.innerHTML = "";
    emptyEl.hidden = currentList.length > 0;
    currentList.forEach((p, i) => {
      const card = document.createElement("article");
      card.className = "card";
      card.style.animationDelay = i * 0.05 + "s";
      // 预览按行显示，保留诗的呼吸，而非用 " / " 拼成段落
      const lines = p.body.split("\n");
      const shown = lines.slice(0, 4).map((l) => escapeHtml(l)).join("<br>");
      const more = lines.length > 4 ? '<span class="pv-more">…</span>' : "";
      card.innerHTML =
        '<h3 class="card-title">' + escapeHtml(p.title) + "</h3>" +
        '<p class="card-preview' + (p.symmetric ? " is-symmetric" : "") + '">' + shown + more + "</p>" +
        '<div class="card-foot">' +
          '<span class="card-count">' + countChars(p.body) + " 字</span>" +
          '<span class="card-date">' + (p.date || "") + "</span>" +
        "</div>";
      card.addEventListener("click", () => openReader(i));
      wall.appendChild(card);
    });
  }

  // ---------- 阅读模态 ----------
  function openReader(i) {
    if (!currentList.length) return;
    currentIndex = ((i % currentList.length) + currentList.length) % currentList.length;
    const p = currentList[currentIndex];
    const total = currentList.length;
    const pos = currentIndex + 1;

    readerTitle.textContent = p.title;
    readerTags.innerHTML = (p.tags || [])
      .map((t) => '<span class="rt">' + escapeHtml(t) + "</span>")
      .join("");

    readerBody.innerHTML = "";
    readerBody.className = "reader-body" + (p.symmetric ? " is-symmetric" : "");
    p.body.split("\n").forEach((ln, k) => {
      const d = document.createElement("span");
      d.className = "line";
      d.style.animationDelay = 0.12 + k * 0.09 + "s";
      d.textContent = ln === "" ? " " : ln;
      readerBody.appendChild(d);
    });

    // 弱化的辅助信息：日期 / 字数 + 阅读进度（第 x / 共 y 首）
    readerMeta.innerHTML =
      (p.date ? '<span class="rm-date">' + escapeHtml(p.date) + "</span>" : "") +
      '<span class="rm-dot">·</span>' +
      '<span class="rm-count">' + countChars(p.body) + " 字</span>" +
      '<span class="rm-dot">·</span>' +
      '<span class="rm-pos">第 ' + pos + " / " + total + " 首</span>";

    if (readerBar) readerBar.style.width = (pos / total) * 100 + "%";

    reader.classList.remove("hidden");
    void reader.offsetWidth; // 触发重排以播放过渡
    reader.classList.add("show");
    document.body.style.overflow = "hidden";
    lastFocus = document.activeElement;
    readerClose.focus();
  }
  function closeReader() {
    reader.classList.remove("show");
    document.body.style.overflow = "";
    setTimeout(() => reader.classList.add("hidden"), 300);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function nav(dir) {
    if (!currentList.length) return;
    openReader(currentIndex + dir);
  }

  // ---------- 复制 ----------
  let toastEl = null, toastTimer = null;
  function showToast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg || "已复制这首诗 ✦";
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1600);
  }
  function copyCurrent() {
    const p = currentList[currentIndex];
    if (!p) return;
    const text = p.title + "\n\n" + p.body + "\n\n—— " + SITE.name;
    const done = () => showToast("已复制《" + p.title + "》✦");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
    function fallbackCopy() {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (e) {}
      document.body.removeChild(ta);
    }
  }

  // ---------- 事件 ----------
  searchEl.addEventListener("input", () => {
    if (!reader.classList.contains("hidden")) closeReader();
    renderWall();
  });
  randomBtn.addEventListener("click", () => {
    if (!currentList.length) return;
    openReader(Math.floor(Math.random() * currentList.length));
  });
  readerClose.addEventListener("click", closeReader);
  readerPrev.addEventListener("click", () => nav(-1));
  readerNext.addEventListener("click", () => nav(1));
  copyBtn.addEventListener("click", copyCurrent);
  reader.addEventListener("click", (e) => { if (e.target === reader) closeReader(); });
  document.addEventListener("keydown", (e) => {
    if (reader.classList.contains("hidden")) return;
    if (e.key === "Escape") closeReader();
    else if (e.key === "ArrowLeft") nav(-1);
    else if (e.key === "ArrowRight") nav(1);
  });

  // ---------- 初始化 ----------
  renderSite();
  buildTags();
  renderWall();
})();
