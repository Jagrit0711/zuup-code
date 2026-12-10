import type { FileTab } from "./fileSystem";

export type PreviewKind = "html" | "markdown" | "svg" | "json" | "csv";

export function previewKindForFile(file: Pick<FileTab, "name" | "languageId"> | null | undefined): PreviewKind | null {
  if (!file) return null;
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".svg")) return "svg";
  if (file.languageId === "html" || file.languageId === "css") return "html";
  if (file.languageId === "markdown" || lower.endsWith(".md")) return "markdown";
  if (file.languageId === "json" || lower.endsWith(".json")) return "json";
  if (file.languageId === "csv" || lower.endsWith(".csv")) return "csv";
  return null;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function normalizePath(path: string): string {
  return path.replace(/^\.?\//, "").toLowerCase();
}

function findSiblingFile(href: string, files: readonly FileTab[]): FileTab | undefined {
  const clean = normalizePath(href.split("?")[0].split("#")[0]);
  const base = clean.split("/").pop() || clean;
  return files.find((f) => {
    const fn = normalizePath(f.name);
    return fn === clean || (fn.split("/").pop() || fn) === base;
  });
}

const CONSOLE_BRIDGE_SCRIPT = `<script>
(function(){
  var send = function(level, args){
    try {
      var text = Array.prototype.slice.call(args).map(function(a){
        if (typeof a === 'string') return a;
        try { return JSON.stringify(a); } catch(e) { return String(a); }
      }).join(' ');
      window.parent.postMessage({ type: 'zuup-preview-console', level: level, text: text }, '*');
    } catch(e) {}
  };
  ['log','info','warn','error'].forEach(function(lvl){
    var orig = console[lvl];
    console[lvl] = function(){ send(lvl, arguments); if (orig) return orig.apply(console, arguments); };
  });
  window.addEventListener('error', function(ev){ send('error', [ev.message + (ev.lineno ? ' (line ' + ev.lineno + ')' : '')]); });
})();
</script>`;

function injectConsoleBridge(html: string): string {
  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head[^>]*>/i, (m) => `${m}\n${CONSOLE_BRIDGE_SCRIPT}`);
  }
  return `${CONSOLE_BRIDGE_SCRIPT}\n${html}`;
}

/**
 * Resolves sibling `.css` and `.js` workspace references inside an HTML document so multi-file
 * web projects run seamlessly in the sandboxed iframe preview.
 */
export function bundleHtmlDocument(html: string, files: readonly FileTab[]): string {
  let out = html;

  // Inline <link rel="stylesheet" href="...">
  out = out.replace(/<link\b([^>]*?)href=["']([^"']+)["']([^>]*?)>/gi, (full, pre, href, post) => {
    if (!/stylesheet/i.test(`${pre}${post}`)) return full;
    if (/^https?:\/\//i.test(href)) return full;
    const target = findSiblingFile(href, files);
    if (!target) return full;
    return `<style data-source="${escapeHtml(target.name)}">\n${target.content}\n</style>`;
  });

  // Inline <script src="..."></script>
  out = out.replace(/<script\b([^>]*?)src=["']([^"']+)["']([^>]*?)>\s*<\/script>/gi, (full, _pre, src) => {
    if (/^https?:\/\//i.test(src)) return full;
    const target = findSiblingFile(src, files);
    if (!target) return full;
    const safeJs = target.content.replace(/<\/script>/gi, "<\\/script>");
    return `<script data-source="${escapeHtml(target.name)}">\n${safeJs}\n</script>`;
  });

  return injectConsoleBridge(out);
}

/** Lightweight, safe Markdown-to-HTML renderer for the editor preview pane. */
export function renderMarkdownToHtml(md: string): string {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let inCode = false;
  let inList = false;

  const closeList = () => {
    if (inList) {
      out.push("</ul>");
      inList = false;
    }
  };

  const inline = (text: string) =>
    escapeHtml(text)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      closeList();
      if (!inCode) {
        inCode = true;
        out.push("<pre><code>");
      } else {
        inCode = false;
        out.push("</code></pre>");
      }
      continue;
    }
    if (inCode) {
      out.push(`${escapeHtml(line)}\n`);
      continue;
    }
    if (!line.trim()) {
      closeList();
      continue;
    }
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      closeList();
      const lvl = h[1].length;
      out.push(`<h${lvl}>${inline(h[2])}</h${lvl}>`);
      continue;
    }
    if (line.startsWith("> ")) {
      closeList();
      out.push(`<blockquote>${inline(line.slice(2))}</blockquote>`);
      continue;
    }
    if (/^[-*]\s+/.test(line.trim())) {
      if (!inList) {
        out.push("<ul>");
        inList = true;
      }
      out.push(`<li>${inline(line.trim().replace(/^[-*]\s+/, ""))}</li>`);
      continue;
    }
    closeList();
    out.push(`<p>${inline(line)}</p>`);
  }
  closeList();
  if (inCode) out.push("</code></pre>");

  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
    body{font-family:Inter,system-ui,sans-serif;background:#0e1016;color:#e6e8ee;margin:0;padding:24px 28px;line-height:1.65;max-width:74ch}
    h1,h2,h3,h4{color:#fff;margin:1.2em 0 0.45em;line-height:1.2}
    h1{font-size:1.75rem;border-bottom:1px solid #262a36;padding-bottom:8px;margin-top:0}
    h2{font-size:1.3rem}
    p{margin:0.65em 0;color:#c7cbd6}
    a{color:#e63462}
    code{font-family:'JetBrains Mono',monospace;background:#1a1d26;padding:2px 6px;border-radius:4px;font-size:0.88em;color:#f3a8bc}
    pre{background:#13151c;border:1px solid #262a36;border-radius:8px;padding:14px;overflow:auto}
    pre code{background:transparent;padding:0;color:#e6e8ee}
    blockquote{margin:1em 0;padding:8px 14px;border-left:3px solid #e63462;background:#13151c;color:#b8becd;border-radius:0 6px 6px 0}
    ul{padding-left:1.3rem;color:#c7cbd6} li{margin:0.35em 0}
  </style></head><body>${out.join("\n")}</body></html>`;
}

export function buildPreviewDocument(activeFile: FileTab | null, files: readonly FileTab[]): {
  kind: PreviewKind;
  srcDoc: string;
} | null {
  const kind = previewKindForFile(activeFile);
  if (!kind || !activeFile) return null;

  if (kind === "html") {
    if (activeFile.languageId === "css") {
      const htmlMate = files.find((f) => f.languageId === "html");
      if (htmlMate) {
        return { kind: "html", srcDoc: bundleHtmlDocument(htmlMate.content, files) };
      }
      return {
        kind: "html",
        srcDoc: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>${activeFile.content}</style></head><body><div class="preview-card"><h1>CSS Live Specimen</h1><p>Create an <code>index.html</code> file in this workspace to preview styles with your own markup.</p><button type="button">Primary Button</button></div></body></html>`,
      };
    }
    return {
      kind: "html",
      srcDoc: bundleHtmlDocument(
        activeFile.content.trim()
          ? activeFile.content
          : '<!DOCTYPE html><html><body style="font-family:Inter,sans-serif;padding:24px;color:#8b90a0;background:#0e1016">Nothing to preview yet. Write some HTML and it renders here.</body></html>',
        files,
      ),
    };
  }

  if (kind === "markdown") {
    return { kind: "markdown", srcDoc: renderMarkdownToHtml(activeFile.content) };
  }

  if (kind === "svg") {
    return {
      kind: "svg",
      srcDoc: `<!DOCTYPE html><html><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:conic-gradient(#1a1d26 90deg,#13151c 90deg 180deg,#1a1d26 180deg 270deg,#13151c 270deg) 0 0/24px 24px">${activeFile.content}</body></html>`,
    };
  }

  if (kind === "json") {
    let pretty = activeFile.content;
    let statusBadge = "Valid JSON";
    let isErr = false;
    try {
      pretty = JSON.stringify(JSON.parse(activeFile.content), null, 2);
    } catch (err) {
      isErr = true;
      statusBadge = err instanceof Error ? err.message : "Invalid JSON";
    }
    return {
      kind: "json",
      srcDoc: `<!DOCTYPE html><html><body style="margin:0;padding:18px;background:#0e1016;color:#e6e8ee;font-family:'JetBrains Mono',monospace;font-size:12.5px">
        <div style="display:inline-block;margin-bottom:12px;padding:3px 10px;border-radius:6px;font-size:11px;font-family:Inter,sans-serif;background:${isErr ? "rgba(255,107,107,0.16)" : "rgba(61,220,132,0.16)"};color:${isErr ? "#ff6b6b" : "#3ddc84"}">${escapeHtml(statusBadge)}</div>
        <pre style="margin:0;white-space:pre-wrap;line-height:1.6">${escapeHtml(pretty)}</pre>
      </body></html>`,
    };
  }

  // CSV table preview
  const rows = activeFile.content
    .trim()
    .split(/\r?\n/)
    .slice(0, 200)
    .map((line) => line.split(",").map((c) => c.trim()));
  const head = rows[0] || [];
  const body = rows.slice(1);
  return {
    kind: "csv",
    srcDoc: `<!DOCTYPE html><html><body style="margin:0;padding:16px;background:#0e1016;color:#e6e8ee;font-family:Inter,sans-serif;font-size:12px">
      <table style="width:100%;border-collapse:collapse">
        <thead><tr>${head.map((c) => `<th style="text-align:left;padding:8px;border-bottom:1px solid #262a36;color:#fff;background:#13151c">${escapeHtml(c)}</th>`).join("")}</tr></thead>
        <tbody>${body.map((r) => `<tr>${r.map((c) => `<td style="padding:7px 8px;border-bottom:1px solid #1e2130;color:#c7cbd6">${escapeHtml(c)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table>
    </body></html>`,
  };
}
