const workspace = document.getElementById("workspace");
const paneGuide = document.getElementById("pane-guide");
const paneEditor = document.getElementById("pane-editor");
const modeBtns = document.querySelectorAll(".mode-btn");

const collapseGuideBtn = document.getElementById("collapse-guide-btn");
const collapseEditorBtn = document.getElementById("collapse-editor-btn");
const expandGuideStrip = document.getElementById("expand-guide-strip");
const expandEditorStrip = document.getElementById("expand-editor-strip");

const tocSidebar = document.getElementById("toc-sidebar");
const toggleTocBtn = document.getElementById("toggle-toc-btn");
const tocExpandAllBtn = document.getElementById("toc-expand-all");
const tocCollapseAllBtn = document.getElementById("toc-collapse-all");
const tocNav = document.getElementById("toc-nav");
const guideScroll = document.getElementById("guide-scroll");
const guideContent = document.getElementById("guide-content");

const editor = document.getElementById("editor");
const lineNumbers = document.getElementById("line-numbers");
const output = document.getElementById("output");
const runBtn = document.getElementById("run-btn");
const clearBtn = document.getElementById("clear-btn");
const statusBadge = document.getElementById("status-badge");

let activeQuiz = null;    // 現在挑戦中の練習問題 { id, title, expect, cardEl }
let lastStdoutRaw = "";   // 直近の実行における標準出力（生テキスト）
let currentCourseId = "beginner";

const stdinInput = document.getElementById("stdin-input");

let stdinBytes = new Uint8Array(0);
let stdinPos = 0;
let stdoutDecoder = new TextDecoder("utf-8", { stream: true });
let stderrDecoder = new TextDecoder("utf-8", { stream: true });
let stderrLineBuf = "";

function setStdinText(text) {
  const normalized = text ? (text.endsWith("\n") ? text : text + "\n") : "";
  stdinBytes = new TextEncoder().encode(normalized);
  stdinPos = 0;
}

// =========================================
// 状態保存・復元ヘルパー（リロード対策）
// =========================================
function getStorageKey(type) {
  return `japeng_${type}_${currentCourseId}`;
}

function saveEditorState() {
  try {
    localStorage.setItem("japeng_editor_code", editor.value);
    const checkedLang = document.querySelector('input[name="lang"]:checked');
    if (checkedLang) {
      localStorage.setItem("japeng_editor_lang", checkedLang.value);
    }
    if (stdinInput) {
      localStorage.setItem("japeng_editor_stdin", stdinInput.value);
    }
  } catch (_) {}
}

function restoreEditorState() {
  try {
    const savedCode = localStorage.getItem("japeng_editor_code");
    if (savedCode === null) return false;

    editor.value = savedCode;
    updateLineNumbers();

    const savedLang = localStorage.getItem("japeng_editor_lang");
    if (savedLang) {
      const radio = document.querySelector(`input[name="lang"][value="${savedLang}"]`);
      if (radio) radio.checked = true;
    }

    const savedStdin = localStorage.getItem("japeng_editor_stdin");
    if (stdinInput && savedStdin !== null) {
      stdinInput.value = savedStdin;
    }
    return true;
  } catch (_) {
    return false;
  }
}

function isDefaultSampleCode(text) {
  const trimmed = (text || "").trim();
  if (!trimmed) return true;
  return Object.values(COURSES).some((c) => c.sample.trim() === trimmed);
}

function saveClosedChapters() {
  const closedIndices = [];
  guideContent.querySelectorAll(".chapter").forEach((el, idx) => {
    if (el.classList.contains("is-closed")) {
      closedIndices.push(idx);
    }
  });
  try {
    localStorage.setItem(getStorageKey("closed"), JSON.stringify(closedIndices));
  } catch (_) {}
}

function restoreClosedChapters() {
  try {
    const raw = localStorage.getItem(getStorageKey("closed"));
    if (!raw) return;
    const closedIndices = JSON.parse(raw);
    const chapters = guideContent.querySelectorAll(".chapter");
    closedIndices.forEach((idx) => {
      if (chapters[idx]) {
        chapters[idx].classList.add("is-closed");
      }
    });
  } catch (_) {}
}

function saveSolvedQuizzes() {
  const solvedTitles = [];
  guideContent.querySelectorAll(".quiz-card.is-solved").forEach((card) => {
    if (card.dataset.title) {
      solvedTitles.push(card.dataset.title);
    }
  });
  try {
    localStorage.setItem(getStorageKey("solved"), JSON.stringify(solvedTitles));
  } catch (_) {}
}

function restoreSolvedQuizzes() {
  try {
    const raw = localStorage.getItem(getStorageKey("solved"));
    if (!raw) return;
    const solvedTitles = JSON.parse(raw);
    guideContent.querySelectorAll(".quiz-card").forEach((card) => {
      if (solvedTitles.includes(card.dataset.title)) {
        card.classList.add("is-solved");
        const badge = card.querySelector(".quiz-badge");
        if (badge) badge.textContent = "✅ クリア済み";
      }
    });
  } catch (_) {}
}

// =========================================
// 1. Markdown → HTML 自動変換エンジン
// =========================================
function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatInline(text) {
  const inlineCodes = [];
  let escaped = text.replace(/\x60([^\x60]+)\x60/g, (_, code) => {
    const idx = inlineCodes.length;
    inlineCodes.push(`<code>${escapeHtml(code)}</code>`);
    return `\x00ICODE${idx}\x00`;
  });

  escaped = escapeHtml(escaped);
  escaped = escaped.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  escaped = escaped.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  escaped = escaped.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  escaped = escaped.replace(/\x00ICODE(\d+)\x00/g, (_, idx) => inlineCodes[idx]);
  return escaped;
}

function formatSyntaxCode(code) {
  const escaped = escapeHtml(code.replace(/\\\*/g, "\x00AST\x00"));
  return escaped
    .replace(/\*([^*\n]+)\*/g, "<em>$1</em>")
    .replace(/\x00AST\x00/g, "*");
}

function renderMarkdownToHtml(md, isNested = false) {
  const normalizedMd = md.replace(/\r\n/g, "\n");
  const codeBlocks = [];

  // 1. 引用ブロック（> で始まる連続行）を退避して再帰変換
  const quoteBlocks = [];
  const withoutQuotes = isNested
    ? normalizedMd
    : normalizedMd.replace(/(?:^>[ \t]?.*(?:\n|$))+/gm, (block) => {
        const innerMd = block
          .replace(/\n$/, "")
          .split("\n")
          .map((l) => l.replace(/^>[ \t]?/, ""))
          .join("\n");

        const linesInQuote = innerMd.split("\n");
        const firstLine = linesInQuote[0].trim();
        const colMatch = firstLine.match(/^\*\*コラム[：:]\s*(.+?)\*\*$/);

        const idx = quoteBlocks.length;
        if (colMatch) {
          const colTitle = colMatch[1].trim();
          const bodyMd = linesInQuote.slice(1).join("\n").trim();
          const innerHtml = renderMarkdownToHtml(bodyMd, true);
          quoteBlocks.push(
            `<details class="column-box">` +
            `<summary><span class="column-badge">コラム</span><span class="column-title">${formatInline(colTitle)}</span></summary>` +
            `<div class="column-body">${innerHtml}</div>` +
            `</details>`
          );
        } else {
          const trimmed = innerMd.trim();
          const isWarn = trimmed.startsWith("**注意") || trimmed.startsWith("**警告");
          const innerHtml = renderMarkdownToHtml(innerMd, true);
          quoteBlocks.push(
            `<div class="callout ${isWarn ? "callout-warn" : "callout-tip"}">${innerHtml}</div>`
          );
        }
        return `\n\x00QBLOCK${idx}\x00\n`;
      });

  // 2. コードブロック（```）を退避
  const preprocessed = withoutQuotes.replace(/\x60{3}([^\n]*)\n([\s\S]*?)\x60{3}/g, (_, header, code) => {
    const parts = header.trim().split(/\s+/);
    const rawLang = (parts[0] || "ja").toLowerCase();

    // 練習問題ブロック (```quiz タイトル)
    if (rawLang === "quiz") {
      const title = parts.slice(1).join(" ") || "練習問題";
      let qLang = "ja";
      let expect = "";
      let hint = "";
      const contentLines = [];

      code.replace(/\n$/, "").split("\n").forEach((line) => {
        const trimmed = line.trim();
        const meta = trimmed.replace(/^\/\/\s*/, "");
        if (meta.startsWith("@lang:")) {
          qLang = meta.replace("@lang:", "").trim();
        } else if (meta.startsWith("@expect:")) {
          expect = meta.replace("@expect:", "").trim();
        } else if (meta.startsWith("@hint:")) {
          hint = meta.replace("@hint:", "").trim();
        } else {
          contentLines.push(line);
        }
      });

      const sepIndex = contentLines.findIndex((l) => l.trim() === "---");
      const descLines = sepIndex !== -1 ? contentLines.slice(0, sepIndex) : [];
      const codeLines = sepIndex !== -1 ? contentLines.slice(sepIndex + 1) : contentLines;

      const descText = descLines.join("\n").trim();
      const codeText = codeLines.join("\n").replace(/^\n+|\n+$/g, "");

      const descHtml = descText
        ? `<div class="quiz-desc">${descText.split("\n").map(formatInline).join("<br>")}</div>`
        : "";
      const codeHtml = codeText
        ? `<pre><code>${escapeHtml(codeText)}</code></pre>`
        : "";

      const idx = codeBlocks.length;
      codeBlocks.push(
        `<div class="quiz-card" data-quiz-id="quiz-${idx}" data-lang="${escapeHtml(qLang)}" data-expect="${escapeHtml(expect)}" data-hint="${escapeHtml(hint)}" data-title="${escapeHtml(title)}">` +
        descHtml +
        codeHtml +
        `</div>`
      );
      return `\n\x00CBLOCK${idx}\x00\n`;
    }

    // 通常のサンプルコードブロック・構文紹介ブロック
    const isSyntax = rawLang === "syntax";
    const isRunnable = !isSyntax && ["ja", "jje", "en", "je"].includes(rawLang);
    const lang = (rawLang === "en" || rawLang === "je") ? "en" : "ja";
    const defaultTitle = isSyntax
      ? "構文パターン"
      : (isRunnable ? (lang === "en" ? "サンプル (English)" : "サンプル (日本語)") : "コード例");
    const title = parts.slice(1).join(" ") || defaultTitle;

    const cleanCode = code.replace(/\n$/, "");
    const idx = codeBlocks.length;

    // 日英バイリンガル区切り（---jje / ---ja / ---je / ---en）の判定
    const dualMatch = !isSyntax && cleanCode.match(/^\s*---\s*(jje|ja|je|en)\s*$/im);
    if (dualMatch) {
      const splitIndex = dualMatch.index;
      const firstCode = cleanCode.slice(0, splitIndex).replace(/\n$/, "");
      const secondCode = cleanCode.slice(splitIndex + dualMatch[0].length).replace(/^\n/, "");

      const secondRaw = dualMatch[1].toLowerCase();
      const secondLang = (secondRaw === "en" || secondRaw === "je") ? "en" : "ja";

      const jaCode = lang === "ja" ? firstCode : secondCode;
      const enCode = lang === "en" ? firstCode : secondCode;

      codeBlocks.push(
        `<div class="code-sample is-dual" data-lang="${lang}" data-runnable="${isRunnable}" data-title="${escapeHtml(title)}">` +
        `<pre class="code-pane${lang === "ja" ? "" : " is-hidden"}" data-pane-lang="ja"><code>${escapeHtml(jaCode)}</code></pre>` +
        `<pre class="code-pane${lang === "en" ? "" : " is-hidden"}" data-pane-lang="en"><code>${escapeHtml(enCode)}</code></pre>` +
        `</div>`
      );
      return `\n\x00CBLOCK${idx}\x00\n`;
    }

    const renderedCode = isSyntax ? formatSyntaxCode(cleanCode) : escapeHtml(cleanCode);

    codeBlocks.push(
      `<div class="code-sample${isSyntax ? " is-syntax" : ""}" data-lang="${lang}" data-runnable="${isRunnable}" data-title="${escapeHtml(title)}">` +
      `<pre><code>${renderedCode}</code></pre>` +
      `</div>`
    );
    return `\n\x00CBLOCK${idx}\x00\n`;
  });

  const lines = preprocessed.split("\n");
  let html = "";
  let inChapter = false;
  let paraBuf = [];
  let ulBuf = [];
  let olBuf = [];
  let tableBuf = [];

  function flushPara() {
    if (paraBuf.length > 0) {
      html += `<p>${paraBuf.map(formatInline).join("<br>")}</p>\n`;
      paraBuf = [];
    }
  }
  function flushUl() {
    if (ulBuf.length > 0) {
      html += "<ul>\n" + ulBuf.map((item) => `  <li>${formatInline(item)}</li>`).join("\n") + "\n</ul>\n";
      ulBuf = [];
    }
  }
  function flushOl() {
    if (olBuf.length > 0) {
      html += "<ol>\n" + olBuf.map((item) => `  <li>${formatInline(item)}</li>`).join("\n") + "\n</ol>\n";
      olBuf = [];
    }
  }
  function flushTable() {
    if (tableBuf.length >= 2) {
      const parseRow = (row) =>
        row
          .replace(/\\\|/g, "\x00PIPE\x00")
          .replace(/^\||\|$/g, "")
          .split("|")
          .map((cell) => cell.trim().replace(/\x00PIPE\x00/g, "|"));
      const headers = parseRow(tableBuf[0]);
      const bodyStart = /^[\s|:-]+$/.test(tableBuf[1]) ? 2 : 1;
      html += `<table class="syntax-table"><thead><tr>`;
      headers.forEach((h) => (html += `<th>${formatInline(h)}</th>`));
      html += `</tr></thead><tbody>`;
      for (let r = bodyStart; r < tableBuf.length; r++) {
        const cells = parseRow(tableBuf[r]);
        html += `<tr>`;
        cells.forEach((c) => (html += `<td>${formatInline(c)}</td>`));
        html += `</tr>`;
      }
      html += `</tbody></table>\n`;
    }
    tableBuf = [];
  }
  function flushAll() {
    flushPara();
    flushUl();
    flushOl();
    flushTable();
  }

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line === "") {
      flushAll();
      continue;
    }

    const cbMatch = line.match(/^\x00CBLOCK(\d+)\x00$/);
    if (cbMatch) {
      flushAll();
      html += codeBlocks[cbMatch[1]] + "\n";
      continue;
    }

    const qbMatch = line.match(/^\x00QBLOCK(\d+)\x00$/);
    if (qbMatch) {
      flushAll();
      html += quoteBlocks[qbMatch[1]] + "\n";
      continue;
    }

    if (line.startsWith("# ")) {
      flushAll();
      if (inChapter) html += `</div></section>\n`;
      const chapTitle = line.slice(2).trim();
      html += `<section class="chapter" data-chapter="${escapeHtml(chapTitle)}">\n` +
              `<h1 class="chapter-toggle"><span class="chapter-arrow">▼</span><span>${formatInline(chapTitle)}</span></h1>\n` +
              `<div class="chapter-body">\n`;
      inChapter = true;
      continue;
    }
    if (line.startsWith("## ")) {
      flushAll();
      html += `<h2>${formatInline(line.slice(3).trim())}</h2>\n`;
      continue;
    }
    if (line.startsWith("### ")) {
      flushAll();
      html += `<h3>${formatInline(line.slice(4).trim())}</h3>\n`;
      continue;
    }
    if (line.startsWith("#### ")) {
      flushAll();
      html += `<h4>${formatInline(line.slice(5).trim())}</h4>\n`;
      continue;
    }

    if (line.startsWith("|") && line.endsWith("|")) {
      flushPara(); flushUl(); flushOl();
      tableBuf.push(line);
      continue;
    } else if (tableBuf.length > 0) {
      flushTable();
    }

    if (line.startsWith("- ") || line.startsWith("* ")) {
      flushPara(); flushOl(); flushTable();
      ulBuf.push(line.slice(2).trim());
      continue;
    } else if (ulBuf.length > 0) {
      flushUl();
    }

    const olMatch = line.match(/^\d+\.\s+(.*)$/);
    if (olMatch) {
      flushPara(); flushUl(); flushTable();
      olBuf.push(olMatch[1].trim());
      continue;
    } else if (olBuf.length > 0) {
      flushOl();
    }

    paraBuf.push(line);
  }

  flushAll();
  if (inChapter) html += `</div></section>\n`;
  return html;
}

// =========================================
// 2. 章の折りたたみ・目次生成・練習問題カード構築
// =========================================
let tocLinks = [];
let tocChapterEntries = [];
let headingElements = [];

function setupChapterFolding() {
  guideContent.querySelectorAll(".chapter").forEach((chapterEl) => {
    const toggleH1 = chapterEl.querySelector(".chapter-toggle");
    if (!toggleH1) return;
    toggleH1.addEventListener("click", () => {
      chapterEl.classList.toggle("is-closed");
      saveClosedChapters();
      updateActiveTocOnScroll();
    });
  });
}

function buildTableOfContents() {
  tocNav.innerHTML = "";
  tocLinks = [];
  tocChapterEntries = [];
  headingElements = [];

  const chapters = guideContent.querySelectorAll(".chapter");
  let headingIndex = 0;

  chapters.forEach((chapterEl, chapIdx) => {
    const chapterTitle = chapterEl.dataset.chapter || `第${chapIdx + 1}章`;
    const headings = chapterEl.querySelectorAll("h2, h3");
    const chapterQuizCards = Array.from(chapterEl.querySelectorAll(".quiz-card"));

    const quizMapByHeading = new Map();
    let currentHeading = null;
    chapterEl.querySelectorAll("h2, h3, .quiz-card").forEach((el) => {
      if (el.tagName === "H2" || el.tagName === "H3") {
        currentHeading = el;
        if (!quizMapByHeading.has(el)) {
          quizMapByHeading.set(el, []);
        }
      } else if (el.classList.contains("quiz-card") && currentHeading) {
        quizMapByHeading.get(currentHeading).push(el);
      }
    });

    const groupDiv = document.createElement("div");
    groupDiv.className = "toc-chapter";

    const chapterBtn = document.createElement("button");
    chapterBtn.type = "button";
    chapterBtn.className = "toc-chapter-btn";

    const chapterLabel = document.createElement("span");
    chapterLabel.className = "toc-chapter-label";
    chapterLabel.textContent = chapterTitle;

    const chapterMark = document.createElement("span");
    chapterMark.className = "toc-chapter-quiz-dot";

    chapterBtn.innerHTML = `<span class="toc-arrow">▼</span>`;
    chapterBtn.appendChild(chapterLabel);
    if (chapterQuizCards.length > 0) {
      chapterBtn.appendChild(chapterMark);
    }

    chapterBtn.addEventListener("click", () => {
      groupDiv.classList.toggle("is-closed");
    });

    tocChapterEntries.push({
      chapterEl,
      groupDiv,
      quizCards: chapterQuizCards,
      markEl: chapterQuizCards.length > 0 ? chapterMark : null
    });

    const ul = document.createElement("ul");
    ul.className = "toc-items";

    headings.forEach((hEl) => {
      const id = `sec-${headingIndex++}`;
      hEl.id = id;
      headingElements.push(hEl);

      const secQuizCards = quizMapByHeading.get(hEl) || [];

      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = `#${id}`;
      a.className = "toc-link" + (hEl.tagName === "H3" ? " is-h3" : "");

      const textSpan = document.createElement("span");
      textSpan.className = "toc-link-text";
      textSpan.textContent = hEl.textContent;
      a.appendChild(textSpan);

      let markSpan = null;
      if (secQuizCards.length > 0) {
        markSpan = document.createElement("span");
        markSpan.className = "toc-quiz-mark";
        markSpan.textContent = "✎";
        markSpan.title = "練習問題あり";
        a.appendChild(markSpan);
      }

      a.addEventListener("click", (e) => {
        e.preventDefault();
        if (chapterEl.classList.contains("is-closed")) {
          chapterEl.classList.remove("is-closed");
          saveClosedChapters();
        }
        hEl.scrollIntoView({ behavior: "smooth", block: "start" });
      });

      li.appendChild(a);
      ul.appendChild(li);
      tocLinks.push({
        id,
        linkEl: a,
        chapterGroup: groupDiv,
        chapterEl,
        quizCards: secQuizCards,
        markEl: markSpan
      });
    });

    groupDiv.appendChild(chapterBtn);
    if (headings.length > 0) {
      groupDiv.appendChild(ul);
    }
    tocNav.appendChild(groupDiv);
  });

  updateTocQuizIndicators();
}

function updateTocQuizIndicators() {
  tocLinks.forEach(({ quizCards, markEl }) => {
    if (!markEl || quizCards.length === 0) return;
    const allSolved = quizCards.every((c) => c.classList.contains("is-solved"));
    markEl.classList.toggle("is-done", allSolved);
    markEl.textContent = allSolved ? "✓" : "✎";
    markEl.title = allSolved ? "練習問題クリア済み" : "練習問題あり";
  });

  tocChapterEntries.forEach(({ quizCards, markEl }) => {
    if (!markEl || quizCards.length === 0) return;
    const allSolved = quizCards.every((c) => c.classList.contains("is-solved"));
    markEl.classList.toggle("is-done", allSolved);
    markEl.title = allSolved ? "この章の練習問題をクリア済み" : "練習問題あり";
  });
}

function attachSampleButtons() {
  guideContent.querySelectorAll(".code-sample").forEach((box) => {
    const isDual = box.classList.contains("is-dual");
    const title = box.dataset.title || "サンプルコード";
    const isRunnable = box.dataset.runnable === "true";

    const bar = document.createElement("div");
    bar.className = "code-sample-bar";

    const titleSpan = document.createElement("span");
    titleSpan.textContent = title;
    bar.appendChild(titleSpan);

    const actionsDiv = document.createElement("div");
    actionsDiv.className = "code-bar-actions";

    // 日英切り替えスイッチ（.is-dual のときのみ表示）
    if (isDual) {
      const switchWrap = document.createElement("div");
      switchWrap.className = "code-lang-switch";

      const panes = box.querySelectorAll(".code-pane");
      const btns = [
        { lang: "ja", label: "日本語" },
        { lang: "en", label: "English" }
      ].map(({ lang, label }) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "code-lang-btn" + (box.dataset.lang === lang ? " is-active" : "");
        btn.textContent = label;
        btn.addEventListener("click", () => {
          box.dataset.lang = lang;
          switchWrap.querySelectorAll(".code-lang-btn").forEach((b) => b.classList.remove("is-active"));
          btn.classList.add("is-active");
          panes.forEach((p) => {
            p.classList.toggle("is-hidden", p.dataset.paneLang !== lang);
          });
        });
        switchWrap.appendChild(btn);
        return btn;
      });

      actionsDiv.appendChild(switchWrap);
    }

    // 現在表示中の <code> 要素を取得するヘルパー
    function getActiveCodeEl() {
      if (isDual) {
        return box.querySelector(`.code-pane[data-pane-lang="${box.dataset.lang}"] code`);
      }
      return box.querySelector("code");
    }

    const initialCodeEl = getActiveCodeEl();
    if (!initialCodeEl) return;

    const actionBtn = document.createElement("button");
    actionBtn.type = "button";
    actionBtn.className = "try-sample-btn";

    if (isRunnable) {
      actionBtn.textContent = "エディタに送る ▶";
      actionBtn.addEventListener("click", () => {
        const activeCodeEl = getActiveCodeEl();
        if (!activeCodeEl) return;

        const currentLang = box.dataset.lang || "ja";
        activeQuiz = null;
        editor.value = activeCodeEl.textContent.trim();
        updateLineNumbers();

        const radioVal = currentLang === "en" ? "0" : "1";
        const radio = document.querySelector(`input[name="lang"][value="${radioVal}"]`);
        if (radio) radio.checked = true;
        saveEditorState();

        if (workspace.dataset.mode === "guide") {
          setViewMode("split");
        }
        paneEditor.classList.remove("is-collapsed");
        setStatus("待機中");
        editor.focus();
      });
    } else {
      actionBtn.textContent = "コピー";
      actionBtn.addEventListener("click", () => {
        const activeCodeEl = getActiveCodeEl();
        if (!activeCodeEl) return;
        navigator.clipboard.writeText(activeCodeEl.textContent.trim());
        actionBtn.textContent = "コピー完了 ✓";
        setTimeout(() => (actionBtn.textContent = "コピー"), 1500);
      });
    }

    actionsDiv.appendChild(actionBtn);
    bar.appendChild(actionsDiv);
    box.insertBefore(bar, box.firstChild);
  });
}

function attachQuizCards() {
  guideContent.querySelectorAll(".quiz-card").forEach((card) => {
    const codeEl = card.querySelector("code");
    const initialCode = codeEl ? codeEl.textContent.trim() : "";

    const id = card.dataset.quizId;
    const title = card.dataset.title;
    const lang = card.dataset.lang || "ja";
    const expect = card.dataset.expect || "";
    const hint = card.dataset.hint || "";

    const header = document.createElement("div");
    header.className = "quiz-header";

    const titleSpan = document.createElement("span");
    titleSpan.className = "quiz-title";
    titleSpan.textContent = `📝 ${title}`;

    const badge = document.createElement("button");
    badge.type = "button";
    badge.className = "quiz-badge";
    badge.textContent = "未クリア";
    badge.title = "クリア済みのときクリックすると解除できます";
    badge.addEventListener("click", () => {
      if (card.classList.contains("is-solved")) {
        card.classList.remove("is-solved");
        badge.textContent = "未クリア";
        saveSolvedQuizzes();
        updateTocQuizIndicators();
        if (activeQuiz && activeQuiz.id === id) {
          setStatus(`挑戦中: ${title}`);
        }
      }
    });

    const leftGroup = document.createElement("div");
    leftGroup.style.display = "flex";
    leftGroup.style.alignItems = "center";
    leftGroup.style.gap = "8px";
    leftGroup.appendChild(titleSpan);
    leftGroup.appendChild(badge);
    header.appendChild(leftGroup);

    const actions = document.createElement("div");
    actions.className = "quiz-actions";

    const tryBtn = document.createElement("button");
    tryBtn.type = "button";
    tryBtn.className = "try-sample-btn";
    tryBtn.textContent = "挑戦する ▶";
    tryBtn.addEventListener("click", () => {
      activeQuiz = { id, title, expect, cardEl: card };
      editor.value = initialCode;
      updateLineNumbers();

      const radioVal = lang === "en" ? "0" : "1";
      const radio = document.querySelector(`input[name="lang"][value="${radioVal}"]`);
      if (radio) radio.checked = true;
      saveEditorState();

      if (workspace.dataset.mode === "guide") setViewMode("split");
      paneEditor.classList.remove("is-collapsed");
      output.innerHTML = "";
      setStatus(`挑戦中: ${title}`);
      editor.focus();
    });
    actions.appendChild(tryBtn);

    let hintBox = null;
    if (hint) {
      const hintBtn = document.createElement("button");
      hintBtn.type = "button";
      hintBtn.className = "secondary-btn";
      hintBtn.style.fontSize = "12px";
      hintBtn.style.padding = "3px 8px";
      hintBtn.textContent = "💡 ヒント";
      hintBtn.addEventListener("click", () => {
        hintBox.style.display = hintBox.style.display === "none" ? "block" : "none";
      });
      actions.appendChild(hintBtn);
    }

    header.appendChild(actions);
    card.insertBefore(header, card.firstChild);

    if (hint) {
      hintBox = document.createElement("div");
      hintBox.className = "quiz-hint";
      hintBox.style.display = "none";
      hintBox.textContent = "💡 ヒント: " + hint;
      card.appendChild(hintBox);
    }
  });
}

function evaluateQuizIfActive(exitCode) {
  if (!activeQuiz || !activeQuiz.expect) return;

  const judgeDiv = document.createElement("div");
  judgeDiv.className = "quiz-judge";

  if (exitCode !== 0) {
    judgeDiv.classList.add("is-fail");
    judgeDiv.textContent = "❌ エラーが発生しています。エラーメッセージを確認して修正してみましょう。";
    output.appendChild(judgeDiv);
    return;
  }

  const actualOut = lastStdoutRaw.trim();
  const expectedOut = activeQuiz.expect.replace(/\\n/g, "\n").trim();

  if (actualOut === expectedOut) {
    judgeDiv.classList.add("is-pass");
    judgeDiv.textContent = `🎉 正解です！（「${activeQuiz.title}」をクリアしました！）`;
    setStatus("🎉 正解！", "is-ok");

    activeQuiz.cardEl.classList.add("is-solved");
    const badge = activeQuiz.cardEl.querySelector(".quiz-badge");
    if (badge) badge.textContent = "✅ クリア済み";
    saveSolvedQuizzes();
    updateTocQuizIndicators();
  } else {
    judgeDiv.classList.add("is-fail");
    judgeDiv.textContent = `🤔 惜しい！出力が一致しません。\n期待される出力: ${expectedOut}\n実際の出力  : ${actualOut || "(出力なし)"}`;
  }

  output.appendChild(judgeDiv);
}

function updateActiveTocOnScroll() {
  if (headingElements.length === 0) return;
  const scrollTop = guideScroll.scrollTop;
  let currentId = null;

  for (const hEl of headingElements) {
    const parentChapter = hEl.closest(".chapter");
    if (parentChapter && parentChapter.classList.contains("is-closed")) {
      continue;
    }
    if (hEl.offsetTop - 80 <= scrollTop) {
      currentId = hEl.id;
    } else {
      break;
    }
  }

  tocLinks.forEach(({ id, linkEl, chapterGroup }) => {
    const active = currentId !== null && id === currentId;
    linkEl.classList.toggle("is-active", active);
    if (active) {
      chapterGroup.classList.remove("is-closed");
    }
  });
}

// =========================================
// 3. 4コース定義と切り替え制御
// =========================================
const COURSES = {
  "beginner": {
    md: "./docs/guides/beginner.md",
    title: "🌱 プログラミング入門（日本語構文）",
    lang: "1",
    sample: `「こんにちは、JapEng！」・println。`
  },
  "exp-ja": {
    md: "./docs/guides/exp_ja.md",
    title: "🇯🇵 日本語構文リファレンス（経験者向け）",
    lang: "1",
    sample: `数列: リスト型<整数型>。\n数列・追加(10)。\n数列・追加(20)。\n「要素数: {数列・長さ}」・println。`
  },
  "exp-en": {
    md: "./docs/guides/exp_en.md",
    title: "🇺🇸 English Syntax Reference (経験者向け)",
    lang: "0",
    sample: `nums: List<Integer>;\nnums.push(10);\nnums.push(20);\n"Count: {nums.length}".println;`
  },
  "exp-dual": {
    md: "./docs/guides/exp_dual.md",
    title: "🔄 日英バイリンガル比較ガイド",
    lang: "1",
    sample: `// 日本語 (.jje) と英語 (.je) を切り替えて試せます\n合計: 整数型 = 10 + 20。\n「計算結果: {合計}」・println。`
  }
};

const courseTabs = document.querySelectorAll(".course-tab");
const guidePaneTitle = document.querySelector("#pane-guide .pane-title");

async function selectCourse(courseId, updateUrl = true) {
  const course = COURSES[courseId] ? courseId : "beginner";
  currentCourseId = course;
  const config = COURSES[course];

  activeQuiz = null;
  courseTabs.forEach((tab) => {
    tab.classList.toggle("is-active", tab.dataset.course === course);
  });

  if (guidePaneTitle) {
    guidePaneTitle.textContent = config.title;
  }

  const restored = !updateUrl && restoreEditorState();
  if (!restored && isDefaultSampleCode(editor.value)) {
    const radio = document.querySelector(`input[name="lang"][value="${config.lang}"]`);
    if (radio) radio.checked = true;
    editor.value = config.sample;
    updateLineNumbers();
  }
  output.innerHTML = "";
  setStatus("待機中");

  if (updateUrl) {
    const url = new URL(window.location);
    url.searchParams.set("course", course);
    window.history.replaceState({}, "", url);
  }

  try {
    const res = await fetch(config.md, { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const mdText = await res.text();
    guideContent.innerHTML = renderMarkdownToHtml(mdText);

    setupChapterFolding();
    restoreClosedChapters();
    attachSampleButtons();
    attachQuizCards();
    restoreSolvedQuizzes();
    buildTableOfContents();

    if (updateUrl) {
      guideScroll.scrollTop = 0;
    } else {
      const savedScroll = Number(localStorage.getItem(getStorageKey("scroll")) || 0);
      requestAnimationFrame(() => {
        guideScroll.scrollTop = savedScroll;
        updateActiveTocOnScroll();
      });
    }
    updateActiveTocOnScroll();
  } catch (err) {
    guideContent.innerHTML = `<div class="callout callout-warn"><strong>読み込みエラー：</strong> <code>${escapeHtml(config.md)}</code> が見つかりません。</div>`;
  }
}

courseTabs.forEach((tab) => {
  tab.addEventListener("click", () => selectCourse(tab.dataset.course, true));
});

document.getElementById("reset-all-quizzes-btn")?.addEventListener("click", () => {
  guideContent.querySelectorAll(".quiz-card.is-solved").forEach((card) => {
    card.classList.remove("is-solved");
    const badge = card.querySelector(".quiz-badge");
    if (badge) badge.textContent = "未クリア";
  });
  saveSolvedQuizzes();
  updateTocQuizIndicators();
  activeQuiz = null;
  setStatus("待機中");
});

const initialCourse = new URLSearchParams(window.location.search).get("course") || "beginner";
selectCourse(initialCourse, false);

guideScroll.addEventListener("scroll", () => {
  updateActiveTocOnScroll();
  try {
    localStorage.setItem(getStorageKey("scroll"), String(guideScroll.scrollTop));
  } catch (_) {}
});

// =========================================
// 4. 目次開閉 & 3モード切替 & 片側縮小化
// =========================================
toggleTocBtn.addEventListener("click", () => {
  tocSidebar.classList.toggle("is-hidden");
});

tocExpandAllBtn.addEventListener("click", () => {
  document.querySelectorAll(".toc-chapter").forEach((el) => el.classList.remove("is-closed"));
});

tocCollapseAllBtn.addEventListener("click", () => {
  document.querySelectorAll(".toc-chapter").forEach((el) => el.classList.add("is-closed"));
});

function setViewMode(mode) {
  workspace.dataset.mode = mode;
  paneGuide.classList.remove("is-collapsed");
  paneEditor.classList.remove("is-collapsed");

  if (mode === "guide") {
    tocSidebar.classList.remove("is-hidden");
  }

  modeBtns.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.mode === mode);
  });
}

modeBtns.forEach((btn) => {
  btn.addEventListener("click", () => setViewMode(btn.dataset.mode));
});

collapseGuideBtn.addEventListener("click", () => {
  paneEditor.classList.remove("is-collapsed");
  paneGuide.classList.add("is-collapsed");
});

expandGuideStrip.addEventListener("click", () => {
  paneGuide.classList.remove("is-collapsed");
});

collapseEditorBtn.addEventListener("click", () => {
  paneGuide.classList.remove("is-collapsed");
  paneEditor.classList.add("is-collapsed");
});

expandEditorStrip.addEventListener("click", () => {
  paneEditor.classList.remove("is-collapsed");
});

// =========================================
// 5. エディタ行番号・ショートカット・Wasm実行
// =========================================
function updateLineNumbers() {
  const lines = editor.value.split("\n").length;
  let nums = "";
  for (let i = 1; i <= lines; i++) {
    nums += i + "\n";
  }
  lineNumbers.textContent = nums;
}

editor.addEventListener("input", () => {
  updateLineNumbers();
  saveEditorState();
});
editor.addEventListener("scroll", () => {
  lineNumbers.scrollTop = editor.scrollTop;
});
document.querySelectorAll('input[name="lang"]').forEach((radio) => {
  radio.addEventListener("change", saveEditorState);
});
if (stdinInput) {
  stdinInput.addEventListener("input", saveEditorState);
}

editor.addEventListener("keydown", (e) => {
  if (e.key === "Tab") {
    e.preventDefault();
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    editor.value = editor.value.substring(0, start) + "    " + editor.value.substring(end);
    editor.selectionStart = editor.selectionEnd = start + 4;
    updateLineNumbers();
    saveEditorState();
  }
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    if (!runBtn.disabled) executeCode();
  }
});

function stripAnsi(str) {
  return str.replace(/\x1b\[[0-9;]*m/g, "");
}

function appendRawOutput(text, isError = false) {
  if (!text) return;
  const clean = stripAnsi(text);
  if (!isError) {
    lastStdoutRaw += clean;
  }
  const span = document.createElement("span");
  if (isError) span.className = "err";
  span.textContent = clean;
  output.appendChild(span);
  output.scrollTop = output.scrollHeight;
}

function setStatus(text, type = "") {
  statusBadge.textContent = text;
  statusBadge.className = "status-badge" + (type ? ` ${type}` : "");
}

async function executeCode() {
  if (typeof createJapEng !== "function") {
    appendRawOutput("Wasmモジュールの読み込みが完了していません。\n", true);
    return;
  }

  runBtn.disabled = true;
  output.innerHTML = "";
  lastStdoutRaw = "";
  stdoutDecoder = new TextDecoder("utf-8", { stream: true });
  stderrDecoder = new TextDecoder("utf-8", { stream: true });
  stderrLineBuf = "";
  setStdinText(stdinInput ? stdinInput.value : "");
  setStatus("実行中...");

  const code = editor.value;
  const isJa = document.querySelector('input[name="lang"]:checked').value === "1" ? 1 : 0;

  let exitCode = 1;
  try {
    const instance = await createJapEng({
      locateFile: function (path) {
        return "./wasm/" + path;
      },
      preRun: [
        function (mod) {
          const fs = mod.FS || (typeof FS !== "undefined" ? FS : null);
          if (fs && fs.init) {
            fs.init(
              function () {
                if (stdinPos >= stdinBytes.length) return null;
                return stdinBytes[stdinPos++];
              },
              function (charCode) {
                if (charCode === null || charCode === undefined) return;
                const ch = stdoutDecoder.decode(new Uint8Array([charCode]), { stream: true });
                if (ch) appendRawOutput(ch, false);
              },
              function (charCode) {
                if (charCode === null || charCode === undefined) return;
                const ch = stderrDecoder.decode(new Uint8Array([charCode]), { stream: true });
                if (!ch) return;
                stderrLineBuf += ch;
                if (ch.includes("\n")) {
                  appendRawOutput(stderrLineBuf, true);
                  stderrLineBuf = "";
                }
              }
            );
          }
        }
      ],
      print: function (text) {
        appendRawOutput(text + "\n", false);
      },
      printErr: function (text) {
        appendRawOutput(text + "\n", true);
      }
    });

    instance.ccall("init_runtime", null, [], []);
    exitCode = instance.ccall("run_code", "number", ["string", "number"], [code, isJa]);

    const remOut = stdoutDecoder.decode();
    if (remOut) appendRawOutput(remOut, false);
    const remErr = stderrDecoder.decode();
    stderrLineBuf += remErr;
    if (stderrLineBuf) {
      appendRawOutput(stderrLineBuf, true);
      stderrLineBuf = "";
    }
  } catch (err) {
    if (err && typeof err.status === "number") {
      exitCode = err.status;
    } else {
      appendRawOutput(String(err) + "\n", true);
    }
  } finally {
    runBtn.disabled = false;
  }

  if (exitCode === 0) {
    setStatus("実行完了", "is-ok");
  } else {
    setStatus("エラーあり", "is-err");
  }
  evaluateQuizIfActive(exitCode);
  output.scrollTop = output.scrollHeight;
}

runBtn.addEventListener("click", executeCode);

clearBtn.addEventListener("click", () => {
  activeQuiz = null;
  editor.value = "";
  if (stdinInput) stdinInput.value = "";
  output.innerHTML = "";
  updateLineNumbers();
  saveEditorState();
  setStatus("待機中");
});

function enableRunButton() {
  runBtn.disabled = false;
  runBtn.textContent = "▶ 実行する";
  setStatus("待機中");
}

if (typeof createJapEng === "function") {
  enableRunButton();
} else {
  window.addEventListener("load", enableRunButton);
}

(function preserveAccessKey() {
  const params = new URLSearchParams(window.location.search);
  const key = params.get("key");
  if (key) {
    localStorage.setItem("japeng_access_key", key);
  }
  const savedKey = key || localStorage.getItem("japeng_access_key");
  if (!savedKey) return;

  // すでに画面にあるリンクの href を書き換え
  document.querySelectorAll('a[href*="survey_after.html"]').forEach((link) => {
    const url = new URL(link.getAttribute("href"), window.location.href);
    url.searchParams.set("key", savedKey);
    link.href = url.toString();
  });

  // Markdown読み込み後に後から追加されたボタン（footerHtmlなど）もクリック時に付与
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href*="survey_after.html"]');
    if (!link) return;
    const url = new URL(link.getAttribute("href"), window.location.href);
    if (!url.searchParams.get("key")) {
      url.searchParams.set("key", savedKey);
      link.href = url.toString();
    }
  });
})();
