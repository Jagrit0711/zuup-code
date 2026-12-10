import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Monitor, RotateCw, Smartphone, Tablet, Terminal, Trash2 } from "lucide-react";
import IconButton from "@/components/ide/chrome/IconButton";
import type { FileTab } from "@/lib/fileSystem";
import { buildPreviewDocument, previewKindForFile } from "@/lib/previewBundle";
import { cn } from "@/lib/utils";

interface HtmlPreviewProps {
  code: string;
  activeFile?: FileTab | null;
  files?: readonly FileTab[];
}

interface PreviewConsoleEntry {
  id: number;
  level: "log" | "info" | "warn" | "error";
  text: string;
}

type ViewportMode = "full" | "tablet" | "mobile";

const EMPTY_DOCUMENT =
  '<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body{font-family:Inter,system-ui,sans-serif;font-size:14px;color:#5C6170;margin:0;padding:24px}</style></head><body><p>Nothing to preview yet. Write some HTML and it appears here.</p></body></html>';

/** Delay before the preview reloads, so typing doesn't restart the page on every keystroke. */
const PREVIEW_DEBOUNCE_MS = 220;

const KIND_LABELS = {
  html: "Live HTML",
  markdown: "Markdown",
  svg: "SVG Canvas",
  json: "JSON Inspector",
  csv: "CSV Table",
} as const;

const HtmlPreview = ({ code, activeFile, files = [] }: HtmlPreviewProps) => {
  const [debouncedCode, setDebouncedCode] = useState(code);
  const [debouncedFiles, setDebouncedFiles] = useState(files);
  const [reloadKey, setReloadKey] = useState(0);
  const [viewport, setViewport] = useState<ViewportMode>("full");
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [consoleLogs, setConsoleLogs] = useState<PreviewConsoleEntry[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedCode(code);
      setDebouncedFiles(files);
    }, PREVIEW_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [code, files]);

  // Listen to console messages from the sandboxed preview iframe
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const data = e.data as { type?: string; level?: string; text?: string } | null;
      if (!data || data.type !== "zuup-preview-console") return;
      const lvl = (data.level === "error" || data.level === "warn" || data.level === "info" ? data.level : "log") as PreviewConsoleEntry["level"];
      setConsoleLogs((prev) => [...prev.slice(-79), { id: Date.now() + Math.random(), level: lvl, text: String(data.text ?? "") }]);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const preview = useMemo(() => {
    if (activeFile) {
      return buildPreviewDocument({ ...activeFile, content: debouncedCode }, debouncedFiles);
    }
    return null;
  }, [activeFile, debouncedCode, debouncedFiles]);

  const srcDoc = preview?.srcDoc ?? (debouncedCode.trim() ? debouncedCode : EMPTY_DOCUMENT);
  const kind = preview?.kind ?? previewKindForFile(activeFile) ?? "html";
  const errorCount = consoleLogs.filter((l) => l.level === "error").length;

  const openInNewTab = () => {
    const blob = new Blob([srcDoc], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  return (
    <div className="flex h-full flex-col bg-ink">
      <div className="flex h-8 shrink-0 items-center justify-between gap-2 border-b border-rule bg-panel pl-3 pr-1">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[12px] font-semibold text-muted-foreground">{KIND_LABELS[kind]}</span>
          {files.length > 1 && kind === "html" && (
            <span className="hidden rounded bg-raised px-1.5 py-0.5 text-[10px] text-faint sm:inline">
              Bundled
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5">
          <div className="hidden items-center rounded-md border border-rule bg-ink p-0.5 sm:flex" role="group" aria-label="Preview viewport size">
            {([
              { id: "full", label: "Full width", Icon: Monitor },
              { id: "tablet", label: "Tablet width (768px)", Icon: Tablet },
              { id: "mobile", label: "Mobile width (375px)", Icon: Smartphone },
            ] as const).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                aria-label={label}
                aria-pressed={viewport === id}
                onClick={() => setViewport(id)}
                className={cn(
                  "flex h-5 w-5 items-center justify-center rounded text-muted-foreground transition-colors",
                  viewport === id ? "bg-raised text-foreground" : "hover:text-foreground",
                )}
              >
                <Icon size={11} />
              </button>
            ))}
          </div>

          {kind === "html" && (
            <button
              type="button"
              onClick={() => setConsoleOpen((o) => !o)}
              aria-label="Toggle preview console"
              aria-pressed={consoleOpen}
              className={cn(
                "inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] transition-colors",
                consoleOpen ? "bg-raised text-foreground" : "text-muted-foreground hover:bg-raised hover:text-foreground",
                errorCount > 0 && "text-danger",
              )}
            >
              <Terminal size={11} />
              <span className="tabular-nums">{consoleLogs.length}</span>
            </button>
          )}

          <IconButton label="Open preview in new tab" onClick={openInNewTab} className="h-6 w-6">
            <ExternalLink size={12} strokeWidth={1.75} />
          </IconButton>

          <IconButton
            label="Reload preview"
            onClick={() => {
              setConsoleLogs([]);
              setReloadKey((k) => k + 1);
            }}
            className="h-6 w-6"
          >
            <RotateCw size={13} strokeWidth={1.75} />
          </IconButton>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 items-stretch justify-center overflow-auto bg-[#0b0d12]">
        <div
          className={cn(
            "h-full transition-[width] duration-200 motion-reduce:transition-none",
            viewport === "full" && "w-full",
            viewport === "tablet" && "w-[768px] max-w-full border-x border-rule",
            viewport === "mobile" && "w-[375px] max-w-full border-x border-rule",
            kind === "html" ? "bg-white" : "bg-ink",
          )}
        >
          {/*
            Scripts may run, but the frame is NOT same-origin with the editor (no allow-same-origin),
            so previewed or shared code cannot read the editor's storage or session.
          */}
          <iframe
            key={reloadKey}
            title="HTML preview"
            className="h-full w-full border-0"
            sandbox="allow-scripts allow-forms allow-modals"
            srcDoc={srcDoc}
          />
        </div>
      </div>

      {consoleOpen && kind === "html" && (
        <div className="flex max-h-32 shrink-0 flex-col border-t border-rule bg-panel">
          <div className="flex h-6 shrink-0 items-center justify-between border-b border-rule px-2.5 text-[11px] text-muted-foreground">
            <span>Preview console</span>
            <button
              type="button"
              onClick={() => setConsoleLogs([])}
              className="inline-flex items-center gap-1 rounded px-1 hover:text-foreground"
              aria-label="Clear preview console"
            >
              <Trash2 size={11} /> Clear
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-2.5 py-1.5 font-mono text-[11.5px] leading-relaxed">
            {consoleLogs.length === 0 ? (
              <span className="text-faint">No console output from preview yet.</span>
            ) : (
              consoleLogs.map((entry) => (
                <div
                  key={entry.id}
                  className={cn(
                    "whitespace-pre-wrap break-words",
                    entry.level === "error" ? "text-danger" : entry.level === "warn" ? "text-warning" : "text-foreground/85",
                  )}
                >
                  {entry.text}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default HtmlPreview;
