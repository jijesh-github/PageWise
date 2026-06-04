/**
 * Lightweight, safe Markdown → HTML for assistant messages.
 */
const Markdown = (() => {
  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function inlineFormat(text) {
    let s = escapeHtml(text);
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/\*(.+?)\*/g, "<em>$1</em>");
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
      const safe = url.startsWith("http") ? url : "#";
      return `<a href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    });
    return s;
  }

  function parseTable(lines) {
    if (lines.length < 2) return "";
    const split = (row) =>
      row
        .trim()
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((c) => c.trim());
    const header = split(lines[0]);
    const bodyRows = lines.slice(2).map(split);
    const thead = `<thead><tr>${header.map((c) => `<th>${inlineFormat(c)}</th>`).join("")}</tr></thead>`;
    const tbody = `<tbody>${bodyRows
      .map((row) => `<tr>${row.map((c) => `<td>${inlineFormat(c)}</td>`).join("")}</tr>`)
      .join("")}</tbody>`;
    return `<div class="md-table-wrap"><table class="md-table">${thead}${tbody}</table></div>`;
  }

  function render(md) {
    const lines = md.replace(/\r\n/g, "\n").split("\n");
    const out = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      if (/^```/.test(line)) {
        const lang = line.slice(3).trim() || "text";
        const codeLines = [];
        i += 1;
        while (i < lines.length && !/^```\s*$/.test(lines[i])) {
          codeLines.push(lines[i]);
          i += 1;
        }
        const code = escapeHtml(codeLines.join("\n"));
        out.push(
          `<div class="md-pre"><div class="md-pre__head"><span class="md-pre__lang">${escapeHtml(lang)}</span><button type="button" class="md-pre__copy" data-copy>Copy</button></div><pre><code>${code}</code></pre></div>`
        );
        i += 1;
        continue;
      }

      if (/^\|.+\|/.test(line) && i + 1 < lines.length && /^\|[-:\s|]+\|/.test(lines[i + 1])) {
        const tableLines = [line];
        i += 1;
        tableLines.push(lines[i]);
        i += 1;
        while (i < lines.length && /^\|.+\|/.test(lines[i])) {
          tableLines.push(lines[i]);
          i += 1;
        }
        out.push(parseTable(tableLines));
        continue;
      }

      if (/^### /.test(line)) {
        out.push(`<h3 class="md-h3">${inlineFormat(line.slice(4))}</h3>`);
        i += 1;
        continue;
      }
      if (/^## /.test(line)) {
        out.push(`<h2 class="md-h2">${inlineFormat(line.slice(3))}</h2>`);
        i += 1;
        continue;
      }
      if (/^# /.test(line)) {
        out.push(`<h1 class="md-h1">${inlineFormat(line.slice(2))}</h1>`);
        i += 1;
        continue;
      }

      if (/^> /.test(line)) {
        const quote = [];
        while (i < lines.length && /^> /.test(lines[i])) {
          quote.push(lines[i].slice(2));
          i += 1;
        }
        out.push(`<blockquote class="md-quote"><p>${inlineFormat(quote.join(" "))}</p></blockquote>`);
        continue;
      }

      if (/^[-*] /.test(line)) {
        const items = [];
        while (i < lines.length && /^[-*] /.test(lines[i])) {
          items.push(`<li>${inlineFormat(lines[i].slice(2))}</li>`);
          i += 1;
        }
        out.push(`<ul class="md-ul">${items.join("")}</ul>`);
        continue;
      }

      if (/^\d+\. /.test(line)) {
        const items = [];
        while (i < lines.length && /^\d+\. /.test(lines[i])) {
          items.push(`<li>${inlineFormat(lines[i].replace(/^\d+\.\s/, ""))}</li>`);
          i += 1;
        }
        out.push(`<ol class="md-ol">${items.join("")}</ol>`);
        continue;
      }

      if (line.trim() === "") {
        i += 1;
        continue;
      }

      const para = [];
      while (
        i < lines.length &&
        lines[i].trim() !== "" &&
        !/^#{1,3}\s/.test(lines[i]) &&
        !/^[-*] /.test(lines[i]) &&
        !/^\d+\. /.test(lines[i]) &&
        !/^> /.test(lines[i]) &&
        !/^\|/.test(lines[i]) &&
        !/^```/.test(lines[i])
      ) {
        para.push(lines[i]);
        i += 1;
      }
      out.push(`<p class="md-p">${inlineFormat(para.join(" "))}</p>`);
    }

    return `<div class="md">${out.join("")}</div>`;
  }

  return { render, escapeHtml };
})();
