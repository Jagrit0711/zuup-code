import type { ExecutionResult } from "./pistonApi";

function stringifyArg(val: unknown): string {
  if (typeof val === "string") return val;
  if (val === undefined) return "undefined";
  if (val === null) return "null";
  if (typeof val === "object") {
    try {
      return JSON.stringify(val, null, 2);
    } catch {
      return String(val);
    }
  }
  return String(val);
}

/**
 * Runs pure JavaScript locally in the browser (captures console.log/warn/error/table and return value)
 * for zero-latency experimentation when testing JS snippets or expressions.
 */
export function runJavaScriptLocally(code: string): ExecutionResult {
  const start = typeof performance !== "undefined" ? performance.now() : Date.now();
  const stdoutLines: string[] = [];
  const stderrLines: string[] = [];

  const localConsole = {
    log: (...args: unknown[]) => stdoutLines.push(args.map(stringifyArg).join(" ")),
    info: (...args: unknown[]) => stdoutLines.push(args.map(stringifyArg).join(" ")),
    warn: (...args: unknown[]) => stderrLines.push(`[warn] ${args.map(stringifyArg).join(" ")}`),
    error: (...args: unknown[]) => stderrLines.push(`[error] ${args.map(stringifyArg).join(" ")}`),
    table: (data: unknown) => {
      try {
        stdoutLines.push(JSON.stringify(data, null, 2));
      } catch {
        stdoutLines.push(String(data));
      }
    },
  };

  try {
    // Wrap with shadowed globals so snippets cannot access cookies or storage accidentally.
    const runner = new Function(
      "console",
      "window",
      "document",
      "localStorage",
      "sessionStorage",
      "fetch",
      `"use strict";\n${code}`,
    );
    const result = runner(localConsole, undefined, undefined, undefined, undefined, undefined);
    if (result !== undefined && stdoutLines.length === 0) {
      stdoutLines.push(stringifyArg(result));
    }
    const durationMs = Math.max(1, Math.round((typeof performance !== "undefined" ? performance.now() : Date.now()) - start));
    const stdout = stdoutLines.join("\n");
    const stderr = stderrLines.join("\n");
    return {
      output: [stdout, stderr].filter(Boolean),
      success: true,
      outcome: "success",
      exitCode: 0,
      signal: null,
      durationMs,
      stdout,
      stderr,
      compileOutput: "",
      message: "",
    };
  } catch (err) {
    const durationMs = Math.max(1, Math.round((typeof performance !== "undefined" ? performance.now() : Date.now()) - start));
    const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    const stderr = [stderrLines.join("\n"), msg].filter(Boolean).join("\n");
    return {
      output: [stdoutLines.join("\n"), stderr].filter(Boolean),
      success: false,
      outcome: "runtime-error",
      exitCode: 1,
      signal: null,
      durationMs,
      stdout: stdoutLines.join("\n"),
      stderr,
      compileOutput: "",
      message: msg,
    };
  }
}
