// Serverless Function — runs code via Piston (when PISTON_API_KEY is configured),
// falling back automatically to Judge0 CE and Wandbox public compilers.

const PISTON_API = "https://emkc.org/api/v2/piston/execute";
const JUDGE0_API = "https://ce.judge0.com/submissions?base64_encoded=false&wait=true";
const WANDBOX_API = "https://wandbox.org/api/compile.json";
const RUNNER_TIMEOUT_MS = 18000;

interface VercelRequest {
  method?: string;
  body: {
    language?: string;
    version?: string;
    files?: unknown;
    stdin?: unknown;
    args?: unknown;
  };
}

interface VercelResponse {
  setHeader(name: string, value: string): void;
  status(code: number): { json(body: unknown): void };
}

type StageResult = {
  stdout: string;
  stderr: string;
  output: string;
  code: number | null;
  signal: string | null;
  wall_time?: number;
};

type NormalizedExecuteResponse = {
  language: string;
  version: string;
  compile?: StageResult;
  run?: StageResult;
  runner?: string;
  message?: string;
};

const LANGUAGE_ALIASES: Record<string, string> = {
  py: "python",
  python3: "python",
  js: "javascript",
  node: "javascript",
  nodejs: "javascript",
  ts: "typescript",
  cpp: "c++",
  cxx: "c++",
  cs: "csharp",
  "c#": "csharp",
  sh: "bash",
  shell: "bash",
  r: "rscript",
  rb: "ruby",
  kt: "kotlin",
  hs: "haskell",
  clj: "clojure",
  ex: "elixir",
  exs: "elixir",
};

const JUDGE0_LANGUAGE_IDS: Record<string, number> = {
  python: 100,
  javascript: 97,
  typescript: 101,
  java: 91,
  c: 103,
  "c++": 105,
  go: 107,
  rust: 108,
  php: 98,
  ruby: 72,
  swift: 83,
  csharp: 51,
  kotlin: 111,
  bash: 46,
  lua: 64,
  perl: 85,
  rscript: 99,
  scala: 112,
  haskell: 61,
  clojure: 86,
  dart: 90,
  elixir: 57,
  sql: 82,
};

const WANDBOX_COMPILERS: Record<string, string> = {
  python: "cpython-3.12.16",
  javascript: "nodejs-20.17.0",
  typescript: "typescript-5.6.2",
  c: "gcc-head-c",
  "c++": "gcc-head",
  go: "go-1.27.4",
  rust: "rust-1.100.0",
  java: "openjdk-jdk-22+36",
  php: "php-8.3.12",
  ruby: "ruby-4.0.2",
  swift: "swift-6.0.1",
  csharp: "mono-6.12.0.199",
  bash: "bash",
  lua: "lua-5.4.7",
  perl: "perl-5.44.0",
  rscript: "r-4.4.1",
  scala: "scala-3.5.1",
  haskell: "ghc-9.10.1",
  elixir: "elixir-1.17.3",
  nim: "nim-2.2.12",
};

function normalizeLanguage(language: string): string {
  const key = language.trim().toLowerCase();
  return LANGUAGE_ALIASES[key] || key;
}

function joinStreams(stdout: string, stderr: string): string {
  if (!stdout) return stderr;
  if (!stderr) return stdout;
  return stdout.endsWith("\n") ? `${stdout}${stderr}` : `${stdout}\n${stderr}`;
}

function prepareSource(langKey: string, code: string): string {
  if (langKey === "java" && !/\bclass\s+Main\b/.test(code)) {
    return code.replace(/\bpublic\s+class\s+[A-Za-z_]\w*\b/, "public class Main");
  }
  return code;
}

async function fetchJsonWithTimeout(url: string, init: RequestInit): Promise<{ ok: boolean; status: number; data: unknown }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RUNNER_TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const text = await res.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { message: text };
    }
    return { ok: res.ok, status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

async function runJudge0(
  langKey: string,
  language: string,
  version: string,
  sourceCode: string,
  stdin?: string
): Promise<NormalizedExecuteResponse | null> {
  const languageId = JUDGE0_LANGUAGE_IDS[langKey];
  if (!languageId) return null;

  const startedAt = Date.now();
  const payload: Record<string, unknown> = {
    language_id: languageId,
    source_code: prepareSource(langKey, sourceCode),
  };
  if (typeof stdin === "string" && stdin.length > 0) {
    payload.stdin = stdin;
  }

  const { ok, data } = await fetchJsonWithTimeout(JUDGE0_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!ok || !data || typeof data !== "object") return null;

  const res = data as {
    stdout?: string | null;
    stderr?: string | null;
    compile_output?: string | null;
    message?: string | null;
    time?: string | null;
    status?: { id?: number; description?: string };
  };
  const statusId = res.status?.id ?? 0;
  if (statusId === 0 || statusId >= 13) return null;

  const compileOut = res.compile_output ?? "";
  const stdout = res.stdout ?? "";
  let stderr = res.stderr ?? "";
  const parsedTimeMs = res.time ? Math.round(Number(res.time) * 1000) : Date.now() - startedAt;
  const wallTime = Number.isFinite(parsedTimeMs) ? parsedTimeMs : Date.now() - startedAt;

  if (statusId === 6) {
    return {
      language,
      version,
      runner: "judge0-ce",
      compile: {
        stdout: "",
        stderr: compileOut || res.message || "Compilation error",
        output: compileOut || res.message || "Compilation error",
        code: 1,
        signal: null,
      },
    };
  }

  let signal: string | null = null;
  let exitCode: number | null = 0;
  if (statusId === 5) {
    signal = "SIGKILL";
    exitCode = null;
    stderr = joinStreams(stderr, "Execution timed out (Time Limit Exceeded)");
  } else if (statusId !== 3) {
    exitCode = 1;
    const signalMap: Record<number, string> = {
      7: "SIGSEGV",
      8: "SIGXFSZ",
      9: "SIGFPE",
      10: "SIGABRT",
    };
    signal = signalMap[statusId] ?? null;
    if (!stderr) {
      stderr = res.message || res.status?.description || "Runtime error";
    }
  }

  return {
    language,
    version,
    runner: "judge0-ce",
    ...(compileOut
      ? {
          compile: {
            stdout: compileOut,
            stderr: "",
            output: compileOut,
            code: 0,
            signal: null,
          },
        }
      : {}),
    run: {
      stdout,
      stderr,
      output: joinStreams(stdout, stderr),
      code: exitCode,
      signal,
      wall_time: wallTime,
    },
  };
}

async function runWandbox(
  langKey: string,
  language: string,
  version: string,
  sourceCode: string,
  stdin?: string
): Promise<NormalizedExecuteResponse | null> {
  const compiler = WANDBOX_COMPILERS[langKey];
  if (!compiler) return null;

  const startedAt = Date.now();
  const payload: Record<string, unknown> = {
    compiler,
    code: sourceCode,
  };
  if (typeof stdin === "string" && stdin.length > 0) {
    payload.stdin = stdin;
  }

  const { ok, data } = await fetchJsonWithTimeout(WANDBOX_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!ok || !data || typeof data !== "object") return null;

  const res = data as {
    status?: string | number | null;
    signal?: string | null;
    compiler_output?: string;
    compiler_error?: string;
    program_output?: string;
    program_error?: string;
  };

  const compilerOut = res.compiler_output ?? "";
  const compilerErr = res.compiler_error ?? "";
  const stdout = res.program_output ?? "";
  const stderr = res.program_error ?? "";
  const hasExitStatus = res.status !== undefined && res.status !== null && String(res.status) !== "";
  const parsedCode = hasExitStatus ? Number(res.status) : null;
  const exitCode = parsedCode !== null && Number.isFinite(parsedCode) ? parsedCode : null;
  const failedAtCompile =
    Boolean(compilerErr) && !stdout && !stderr && (!hasExitStatus || (exitCode !== null && exitCode !== 0));

  if (failedAtCompile) {
    return {
      language,
      version,
      runner: "wandbox",
      compile: {
        stdout: compilerOut,
        stderr: compilerErr,
        output: joinStreams(compilerOut, compilerErr),
        code: exitCode && exitCode !== 0 ? exitCode : 1,
        signal: null,
      },
    };
  }

  const suppressCompilerChatter = langKey === "nim" && exitCode === 0 && /\[SuccessX\]/.test(compilerErr);

  return {
    language,
    version,
    runner: "wandbox",
    ...((compilerOut || compilerErr) && !suppressCompilerChatter
      ? {
          compile: {
            stdout: compilerOut,
            stderr: compilerErr,
            output: joinStreams(compilerOut, compilerErr),
            code: 0,
            signal: null,
          },
        }
      : {}),
    run: {
      stdout,
      stderr,
      output: joinStreams(stdout, stderr),
      code: exitCode ?? (res.signal ? null : 0),
      signal: res.signal || null,
      wall_time: Date.now() - startedAt,
    },
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Only allow POST
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  try {
    const { language, version, files, stdin, args } = req.body;

    // Validate required fields
    if (!language || !version || !files || !Array.isArray(files)) {
      return res.status(400).json({
        message: "Missing required fields: language, version, files",
      });
    }

    const pistonApiKey = process.env.PISTON_API_KEY;
    if (pistonApiKey) {
      try {
        const pistonPayload: Record<string, unknown> = { language, version, files };
        if (typeof stdin === "string") {
          pistonPayload.stdin = stdin;
        }
        if (Array.isArray(args)) {
          pistonPayload.args = args;
        }

        const pistonRes = await fetchJsonWithTimeout(PISTON_API, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: pistonApiKey,
          },
          body: JSON.stringify(pistonPayload),
        });
        if (pistonRes.ok && pistonRes.data) {
          return res.status(pistonRes.status).json(pistonRes.data);
        }
      } catch (err) {
        console.warn("Primary Piston runner failed, falling back:", err);
      }
    }

    const langKey = normalizeLanguage(language);
    const stdinStr = typeof stdin === "string" ? stdin : undefined;
    const sourceCode = (files as Array<{ content?: string }>).map((file) => file?.content ?? "").join("\n");

    const judgeResult = await runJudge0(langKey, language, version, sourceCode, stdinStr).catch((err) => {
      console.warn("Judge0 runner error:", err);
      return null;
    });
    if (judgeResult) {
      return res.status(200).json(judgeResult);
    }

    const wandboxResult = await runWandbox(langKey, language, version, sourceCode, stdinStr).catch((err) => {
      console.warn("Wandbox runner error:", err);
      return null;
    });
    if (wandboxResult) {
      return res.status(200).json(wandboxResult);
    }

    return res.status(502).json({
      message: `Execution runners unavailable for "${language}". Try another language or set PISTON_API_KEY.`,
    });
  } catch (error: unknown) {
    console.error("Execute proxy error:", error);
    return res.status(502).json({
      message: "Failed to execute code",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
