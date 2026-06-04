/**
 * PageLens — Side panel application logic
 */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const state = {
  chatStarted: false,
  messages: [],
  siteName: "",
};

const els = {
  welcome: $("#welcomeState"),
  chatArea: $("#chatArea"),
  messages: $("#messages"),
  typing: $("#typingIndicator"),
  input: $("#messageInput"),
  send: $("#btnSend"),
  toast: $("#toast"),
  settingsBackdrop: $("#settingsBackdrop"),
  settingsSheet: $("#settingsSheet"),
};

const DEMO = {
  summarize: `## Page summary

The current page presents its main idea clearly in the headline, then supports it with structured sections you can scan quickly.

### Key takeaways

- The primary message appears above the fold
- Supporting details are grouped into readable blocks
- Clear next steps guide what to do after reading

| Section | Purpose |
| --- | --- |
| Hero | States the core value |
| Body | Explains features or content |
| Footer | Links and legal info |

\`\`\`text
Tip: Ask about a specific section for a deeper breakdown.
\`\`\``,

  about: `### What this site is about

From the page structure and copy, this site focuses on its core product or topic for a defined audience.

> I can go deeper into pricing, features, or documentation—just name the section.

1. Identify the main offering
2. Note who it's for
3. Compare alternatives if mentioned on the page`,

  code: `Here's a structured answer with **formatting** support:

\`\`\`javascript
// Example: extract visible headings from page context
const headings = [...document.querySelectorAll("h1, h2, h3")]
  .map((el) => el.textContent.trim());
console.log(headings);
\`\`\`

- Inline \`code\` works too
- Lists and tables render cleanly
- Headings improve scanability`,

  default: `I've analyzed the page you're viewing. Ask me to:

- **Summarize** long sections
- **Compare** options mentioned on the page
- **Extract** steps, pricing, or specs

What would you like to focus on first?`,
};

function showToast(msg) {
  const t = els.toast;
  t.textContent = msg;
  t.classList.remove("hidden");
  requestAnimationFrame(() => t.classList.add("is-visible"));
  clearTimeout(showToast._id);
  showToast._id = setTimeout(() => {
    t.classList.remove("is-visible");
    setTimeout(() => t.classList.add("hidden"), 260);
  }, 2000);
}

function autoResize(el) {
  el.style.height = "auto";
  el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
}

function updateSend() {
  const ready = els.input.value.trim().length > 0;
  els.send.disabled = !ready;
  els.send.classList.toggle("is-ready", ready);
}

async function loadTabContext() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;
    try {
      state.siteName = new URL(tab.url || "").hostname.replace(/^www\./, "");
    } catch {
      state.siteName = "this page";
    }
    els.input.placeholder = `Ask about ${state.siteName}…`;
  } catch {
    els.input.placeholder = "Ask anything…";
  }
}

function flow() {
  let f = $(".thread__flow", els.messages);
  if (!f) {
    f = document.createElement("div");
    f.className = "thread__flow";
    els.messages.appendChild(f);
  }
  return f;
}

function startChat() {
  if (state.chatStarted) return;
  state.chatStarted = true;
  els.welcome.classList.add("is-leaving");
  setTimeout(() => {
    els.welcome.classList.add("hidden");
    els.chatArea.classList.remove("hidden");
  }, 500);
}

function scrollEnd() {
  requestAnimationFrame(() => {
    els.messages.scrollTop = els.messages.scrollHeight;
  });
}

function pickDemo(text) {
  const k = text.toLowerCase();
  if (k.includes("summarize")) return DEMO.summarize;
  if (k.includes("about") || k.includes("site")) return DEMO.about;
  if (k.includes("code") || k.includes("extract")) return DEMO.code;
  return DEMO.default;
}

function toolbarHtml() {
  return `
    <div class="turn__toolbar">
      <button type="button" class="turn__tool" data-action="copy" aria-label="Copy">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
      </button>
      <button type="button" class="turn__tool" data-action="like" aria-label="Good response">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 10v12M15 5.88V3a2 2 0 012 2v6.29a2 2 0 01-.46 1.28l-3.54 4.72a2 2 0 01-1.53.71H9.5a2 2 0 01-2-2v-1a2 2 0 012-2h1.5"/></svg>
      </button>
      <button type="button" class="turn__tool" data-action="dislike" aria-label="Poor response">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 14V2M9 18.12V21a2 2 0 01-2-2v-6.29a2 2 0 01.46-1.28l3.54-4.72a2 2 0 011.53-.71H14.5a2 2 0 012 2v1a2 2 0 01-2 2h-1.5"/></svg>
      </button>
    </div>`;
}

function createTurn(role, text) {
  const el = document.createElement("article");
  const isHuman = role === "user";
  el.className = `turn turn--${isHuman ? "human" : "ai"}`;

  if (isHuman) {
    el.innerHTML = `<div class="turn__content">${Markdown.escapeHtml(text)}</div>`;
  } else {
    el.dataset.raw = text;
    el.innerHTML = `
      <div class="turn__content">${Markdown.render(text)}</div>
      ${toolbarHtml()}`;
  }
  return el;
}

function appendTurn(role, text) {
  const el = createTurn(role, text);
  flow().appendChild(el);
  scrollEnd();
  state.messages.push({ role, text });
  return el;
}

function showTyping() {
  els.typing.classList.remove("hidden");
  scrollEnd();
}

function hideTyping() {
  els.typing.classList.add("hidden");
}

async function sendMessage(text) {
  const trimmed = text.trim();
  if (!trimmed) return;

  startChat();
  appendTurn("user", trimmed);
  els.input.value = "";
  autoResize(els.input);
  updateSend();

  showTyping();
  await new Promise((r) => setTimeout(r, 750 + Math.random() * 450));
  hideTyping();
  appendTurn("ai", pickDemo(trimmed));
}

function resetChat() {
  state.chatStarted = false;
  state.messages = [];
  els.messages.innerHTML = "";
  els.welcome.classList.remove("hidden", "is-leaving");
  els.chatArea.classList.add("hidden");
  hideTyping();
  els.input.value = "";
  autoResize(els.input);
  updateSend();
}

function openSettings() {
  els.settingsBackdrop.classList.remove("hidden");
  els.settingsSheet.classList.remove("hidden");
  els.settingsBackdrop.setAttribute("aria-hidden", "false");
}

function closeSettings() {
  els.settingsBackdrop.classList.add("hidden");
  els.settingsSheet.classList.add("hidden");
  els.settingsBackdrop.setAttribute("aria-hidden", "true");
}

function bindEvents() {
  els.input.addEventListener("input", () => {
    autoResize(els.input);
    updateSend();
  });

  els.input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!els.send.disabled) sendMessage(els.input.value);
    }
  });

  els.send.addEventListener("click", () => sendMessage(els.input.value));
  $("#btnNewChat").addEventListener("click", resetChat);

  $$(".chip").forEach((c) => c.addEventListener("click", () => sendMessage(c.dataset.prompt)));

  els.messages.addEventListener("click", async (e) => {
    const copyBtn = e.target.closest(".md-pre__copy");
    if (copyBtn) {
      const pre = copyBtn.closest(".md-pre");
      const code = pre?.querySelector("code")?.textContent || "";
      try {
        await navigator.clipboard.writeText(code);
        copyBtn.textContent = "Copied";
        setTimeout(() => { copyBtn.textContent = "Copy"; }, 1500);
      } catch {
        showToast("Could not copy");
      }
      return;
    }

    const tool = e.target.closest(".turn__tool");
    if (!tool) return;
    const turn = tool.closest(".turn");
    const action = tool.dataset.action;
    const raw = turn?.dataset.raw || turn?.querySelector(".turn__content")?.innerText || "";

    if (action === "copy") {
      try {
        await navigator.clipboard.writeText(raw);
        showToast("Copied");
      } catch {
        showToast("Could not copy");
      }
      return;
    }

    if (action === "like" || action === "dislike") {
      const other = action === "like" ? "dislike" : "like";
      tool.classList.toggle("is-on");
      turn.querySelector(`[data-action="${other}"]`)?.classList.remove("is-on");
    }
  });

  $("#btnSettings").addEventListener("click", openSettings);
  $("#btnCloseSettings").addEventListener("click", closeSettings);
  els.settingsBackdrop.addEventListener("click", closeSettings);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeSettings();
  });

  $(".topbar__brand").addEventListener("click", (e) => e.preventDefault());
}

function init() {
  loadTabContext();
  bindEvents();
  updateSend();
  autoResize(els.input);
}

document.addEventListener("DOMContentLoaded", init);
