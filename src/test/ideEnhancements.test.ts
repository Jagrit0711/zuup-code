import { describe, expect, it } from "vitest";
import { formatSourceCode } from "@/lib/formatCode";
import { runJavaScriptLocally } from "@/lib/localJsRunner";
import { buildPreviewDocument, bundleHtmlDocument, previewKindForFile, renderMarkdownToHtml } from "@/lib/previewBundle";
import { getStarterPack, materializeStarterFiles, STARTER_PACKS } from "@/lib/starters";
import type { FileTab } from "@/lib/fileSystem";

describe("Starter packs", () => {
  it("resolves built-in starter packs and per-language starters", () => {
    expect(STARTER_PACKS.length).toBeGreaterThanOrEqual(5);
    const physics = getStarterPack("web-physics");
    expect(physics?.files.map((f) => f.name)).toEqual(["index.html", "style.css", "app.js"]);
    const materialized = materializeStarterFiles(physics!);
    expect(materialized).toHaveLength(3);

    const rustLang = getStarterPack("lang:rust");
    expect(rustLang?.files[0].name).toBe("main.rs");
    expect(rustLang?.files[0].content).toContain("println!");
  });
});

describe("Preview workspace bundler", () => {
  const files: FileTab[] = [
    { id: "1", name: "index.html", languageId: "html", content: '<link rel="stylesheet" href="style.css"><h1>Hi</h1><script src="app.js"></script>', isDirty: false },
    { id: "2", name: "style.css", languageId: "css", content: "h1 { color: #e63462; }", isDirty: false },
    { id: "3", name: "app.js", languageId: "javascript", content: "console.log('ready');", isDirty: false },
    { id: "4", name: "notes.md", languageId: "markdown", content: "# Heading\n\n- item 1", isDirty: false },
    { id: "5", name: "data.json", languageId: "json", content: '{"ok":true}', isDirty: false },
  ];

  it("inlines sibling css and js files into HTML previews", () => {
    const out = bundleHtmlDocument(files[0].content, files);
    expect(out).toContain("h1 { color: #e63462; }");
    expect(out).toContain("console.log('ready');");
    expect(out).toContain("zuup-preview-console");
  });

  it("detects preview kinds for HTML, Markdown, SVG, JSON, and CSV", () => {
    expect(previewKindForFile(files[0])).toBe("html");
    expect(previewKindForFile(files[3])).toBe("markdown");
    expect(previewKindForFile(files[4])).toBe("json");
    expect(previewKindForFile({ name: "icon.svg", languageId: "xml" })).toBe("svg");
    expect(renderMarkdownToHtml("# Hello").includes("<h1>Hello</h1>")).toBe(true);
    expect(buildPreviewDocument(files[4], files)?.srcDoc).toContain("Valid JSON");
  });
});

describe("Deterministic code formatter", () => {
  it("formats JSON and C-style braces cleanly", () => {
    const jsonRes = formatSourceCode('{"a":1,"b":[2,3]}', "json", 2, true);
    expect(jsonRes.changed).toBe(true);
    expect(jsonRes.formatted).toContain('\n  "a": 1,');

    const jsRes = formatSourceCode("function f() {\nreturn 1;\n}", "javascript", 2, true);
    expect(jsRes.formatted).toBe("function f() {\n  return 1;\n}\n");
  });
});

describe("Local JS runner", () => {
  it("executes pure JavaScript and captures console output", () => {
    const ok = runJavaScriptLocally("console.log('sum:', 2 + 3);");
    expect(ok.success).toBe(true);
    expect(ok.stdout).toBe("sum: 5");

    const fail = runJavaScriptLocally("throw new Error('boom');");
    expect(fail.success).toBe(false);
    expect(fail.stderr).toContain("boom");
  });
});
