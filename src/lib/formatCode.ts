/**
 * Deterministic client-side code formatter for languages without a built-in Monaco formatter.
 */
export function formatSourceCode(
  code: string,
  languageId: string,
  tabSize: number = 2,
  insertSpaces: boolean = true,
): { formatted: string; changed: boolean; error?: string } {
  const indentUnit = insertSpaces ? " ".repeat(Math.max(1, tabSize)) : "\t";

  if (languageId === "json") {
    try {
      const parsed = JSON.parse(code);
      const formatted = JSON.stringify(parsed, null, insertSpaces ? tabSize : "\t") + "\n";
      return { formatted, changed: formatted !== code };
    } catch (err) {
      return {
        formatted: code,
        changed: false,
        error: err instanceof Error ? err.message : "Invalid JSON",
      };
    }
  }

  if (["javascript", "typescript", "css", "c", "cpp", "java", "go", "rust", "csharp", "kotlin", "swift", "php", "dart", "scala"].includes(languageId)) {
    const lines = code.replace(/\r\n/g, "\n").split("\n");
    let depth = 0;
    const out: string[] = [];

    for (const raw of lines) {
      const trimmed = raw.trim();
      if (!trimmed) {
        out.push("");
        continue;
      }
      if (/^[}\])]/.test(trimmed)) {
        depth = Math.max(0, depth - 1);
      }
      out.push(indentUnit.repeat(depth) + trimmed);
      const opens = (trimmed.match(/[{([]/g) || []).length;
      const closes = (trimmed.match(/[})\]]/g) || []).length;
      const startsWithClose = /^[}\])]/.test(trimmed);
      const delta = opens - closes + (startsWithClose ? 1 : 0);
      if (delta > 0) depth += delta;
      else if (delta < 0 && !startsWithClose) depth = Math.max(0, depth + delta);
    }

    const formatted = out.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
    return { formatted, changed: formatted !== code };
  }

  // Fallback for Python/HTML/Markdown/YAML: normalize line endings, trailing whitespace, and final newline
  const formatted =
    code
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map((l) => l.replace(/[ \t]+$/g, ""))
      .join("\n")
      .trimEnd() + "\n";

  return { formatted, changed: formatted !== code };
}
