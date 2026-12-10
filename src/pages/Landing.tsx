import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Cloud,
  Code2,
  FolderTree,
  GitBranch,
  GitCommitHorizontal,
  Globe,
  Heart,
  Keyboard,
  Link2,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { languages } from "@/lib/languages";
import { executeCode } from "@/lib/pistonApi";
import { runJavaScriptLocally } from "@/lib/localJsRunner";
import { STARTER_PACKS } from "@/lib/starters";
import { PARENT_SITE_URL, SITE_NAME } from "@/content/site";
import {
  AUDIENCES,
  FAQS,
  FEATURES,
  GITHUB_SYNC_POINTS,
  HERO_CHIPS,
  MISSION,
  SHARING_POINTS,
  STEPS,
  type FeatureIcon,
} from "@/content/landing";

const FEATURE_ICONS: Record<FeatureIcon, LucideIcon> = {
  play: Play,
  code: Code2,
  folders: FolderTree,
  globe: Globe,
  cloud: Cloud,
  keyboard: Keyboard,
  lock: Lock,
  heart: Heart,
};

/* ─────────────────────────── shared styles ─────────────────────────── */

const shell = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";
const sectionClass = "scroll-mt-20 border-t border-white/[0.07] py-20 md:py-28";
const muted = "text-[#8B90A0]";

const primaryButton =
  "tactile-btn focus-ring inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-[15px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90";
const secondaryButton =
  "tactile-btn focus-ring inline-flex items-center justify-center gap-2 rounded-md border border-white/15 px-5 py-3 text-[15px] font-medium text-white/85 transition-colors hover:border-white/35 hover:text-white";

/** Colour helpers for the static syntax-highlighted mocks. */
const kw = "text-[#c792ea]";
const fn = "text-[#82aaff]";
const str = "text-[#c3e88d]";
const punct = "text-white/45";

function SectionHeading({ id, title, children }: { id: string; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="max-w-md">
      <h2
        id={id}
        className="text-balance font-display text-[2rem] font-bold leading-[1.05] tracking-[-0.025em] text-white sm:text-[2.6rem]"
      >
        {title}
      </h2>
      {children && <p className={`mt-5 text-pretty text-base leading-relaxed sm:text-[17px] ${muted}`}>{children}</p>}
    </div>
  );
}

/* ─────────────────────────── hero playground + physics ─────────────────────────── */

type DemoTabId = "python" | "javascript" | "cpp" | "physics";

interface DemoSpec {
  id: DemoTabId;
  label: string;
  fileName: string;
  starterId: string;
  code: string;
  cmd: string;
  defaultOutput: string[];
}

const DEMO_SPECS: DemoSpec[] = [
  {
    id: "python",
    label: "Python",
    fileName: "main.py",
    starterId: "python-algo",
    cmd: "$ python main.py",
    code: `def greet(name):\n    return f"Hello, {name}!"\n\nfor lang in ["Python", "C++", "Java"]:\n    print(greet(lang))`,
    defaultOutput: ["Hello, Python!", "Hello, C++!", "Hello, Java!"],
  },
  {
    id: "javascript",
    label: "JavaScript",
    fileName: "spring.js",
    starterId: "js-sandbox",
    cmd: "$ node --instant spring.js",
    code: `const langs = ["Python", "Rust", "Go"];\nconst step = (x) => Math.round(x * 0.85);\nconsole.log("Ready:", langs.join(" · "));\nconsole.log("Damped impulse:", step(120));`,
    defaultOutput: ["Ready: Python · Rust · Go", "Damped impulse: 102"],
  },
  {
    id: "cpp",
    label: "C++",
    fileName: "main.cpp",
    starterId: "cpp-competitive",
    cmd: "$ g++ main.cpp && ./a.out",
    code: `#include <iostream>\nint main() {\n    for (int i = 1; i <= 3; ++i)\n        std::cout << "Node " << i << " online\\n";\n    return 0;\n}`,
    defaultOutput: ["Node 1 online", "Node 2 online", "Node 3 online"],
  },
  {
    id: "physics",
    label: "HTML Physics",
    fileName: "physics.html",
    starterId: "web-physics",
    cmd: "Interactive Canvas",
    code: `// Pointer-reactive 2D spring & gravity lab\n// Click the stage to spawn particles.`,
    defaultOutput: [],
  },
];

function MiniPhysicsCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette = ["#e63462", "#3ddc84", "#f0b44c", "#82aaff", "#e6e8ee"];
    const w = 340;
    const h = 180;
    canvas.width = w;
    canvas.height = h;

    const balls = Array.from({ length: 14 }, (_, i) => ({
      x: 30 + (i * 21) % (w - 60),
      y: 25 + (i * 13) % 70,
      vx: ((i % 2 === 0 ? 1 : -1) * (1.2 + (i % 4) * 0.4)),
      vy: (i % 3) * 0.7,
      r: 4.5 + (i % 4) * 1.4,
      color: palette[i % palette.length],
    }));

    const pointer = { x: w / 2, y: h / 2, active: false };
    let raf = 0;

    const renderFrame = () => {
      ctx.fillStyle = "rgba(10, 12, 17, 0.35)";
      ctx.fillRect(0, 0, w, h);

      for (const b of balls) {
        if (!reduceMotion) {
          b.vy += 0.14;
          if (pointer.active) {
            const dx = pointer.x - b.x;
            const dy = pointer.y - b.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d < 95) {
              b.vx += (dx / d) * 0.28;
              b.vy += (dy / d) * 0.28;
            }
          }
          b.vx *= 0.992;
          b.vy *= 0.992;
          b.x += b.vx;
          b.y += b.vy;
          if (b.x - b.r < 0) { b.x = b.r; b.vx *= -0.85; }
          if (b.x + b.r > w) { b.x = w - b.r; b.vx *= -0.85; }
          if (b.y - b.r < 0) { b.y = b.r; b.vy *= -0.85; }
          if (b.y + b.r > h) { b.y = h - b.r; b.vy *= -0.86; }
        }
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.fill();
      }
      if (!reduceMotion) raf = requestAnimationFrame(renderFrame);
    };

    renderFrame();

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width) * w;
      pointer.y = ((e.clientY - r.top) / r.height) * h;
      pointer.active = true;
    };
    const onDown = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * w;
      const py = ((e.clientY - r.top) / r.height) * h;
      for (const b of balls) {
        const dx = b.x - px;
        const dy = b.y - py;
        const dist = Math.hypot(dx, dy) || 1;
        b.vx += (dx / dist) * 3.5;
        b.vy -= 2.5;
      }
    };
    const onLeave = () => { pointer.active = false; };

    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [reduceMotion]);

  return (
    <div className="relative flex h-full min-h-[11.5rem] flex-col justify-between bg-[#080a0f]">
      <canvas ref={canvasRef} className="h-[180px] w-full cursor-crosshair" />
      <div className="border-t border-white/[0.06] px-3 py-1.5 font-mono text-[11px] text-white/50">
        Hover to attract · Click to impulse
      </div>
    </div>
  );
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;
}

/**
 * Interactive multi-language Hero sandbox with spring-physics cursor tilt and real local/remote execution.
 */
function EditorDemo() {
  const [activeTab, setActiveTab] = useState<DemoTabId>("python");
  const spec = DEMO_SPECS.find((s) => s.id === activeTab) ?? DEMO_SPECS[0];
  const [buffers, setBuffers] = useState<Record<DemoTabId, string>>({
    python: DEMO_SPECS[0].code,
    javascript: DEMO_SPECS[1].code,
    cpp: DEMO_SPECS[2].code,
    physics: DEMO_SPECS[3].code,
  });
  const [outputLines, setOutputLines] = useState<string[]>(DEMO_SPECS[0].defaultOutput);
  const [shown, setShown] = useState(0);
  const [isExecuting, setIsExecuting] = useState(false);
  const [runStatus, setRunStatus] = useState("exit code 0");
  const [hasError, setHasError] = useState(false);
  const timers = useRef<number[]>([]);
  const reduceMotion = useReducedMotion();

  // Spring-driven 3D pointer tilt & cursor spotlight
  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(pointerY, [0, 1], [3.5, -3.5]), { stiffness: 180, damping: 20 });
  const rotateY = useSpring(useTransform(pointerX, [0, 1], [-4.5, 4.5]), { stiffness: 180, damping: 20 });
  const spotX = useTransform(pointerX, (v) => `${(v * 100).toFixed(1)}%`);
  const spotY = useTransform(pointerY, (v) => `${(v * 100).toFixed(1)}%`);
  const spotlight = useMotionTemplate`radial-gradient(360px circle at ${spotX} ${spotY}, rgba(230, 52, 98, 0.14), transparent 70%)`;

  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);

  const revealAnimated = useCallback(
    (lines: string[], delay: number) => {
      clearTimers();
      setOutputLines(lines);
      const total = lines.length + 1;
      if (prefersReducedMotion()) {
        setShown(total);
        return;
      }
      setShown(0);
      for (let i = 1; i <= total; i++) {
        timers.current.push(window.setTimeout(() => setShown(i), delay + i * 210));
      }
    },
    [clearTimers],
  );

  useEffect(() => {
    revealAnimated(DEMO_SPECS[0].defaultOutput, 350);
    return () => clearTimers();
  }, [revealAnimated, clearTimers]);

  const handleSelectTab = (nextId: DemoTabId) => {
    const nextSpec = DEMO_SPECS.find((s) => s.id === nextId) ?? DEMO_SPECS[0];
    setActiveTab(nextId);
    setHasError(false);
    setRunStatus("exit code 0");
    if (nextId !== "physics") {
      revealAnimated(nextSpec.defaultOutput, 60);
    }
  };

  const handleRunDemo = async () => {
    const code = buffers[activeTab];
    if (activeTab === "physics") return;

    if (activeTab === "javascript") {
      setHasError(false);
      const res = runJavaScriptLocally(code);
      setHasError(!res.success);
      setRunStatus(res.success ? `exit code 0 · ${res.durationMs} ms` : res.message || "runtime error");
      const lines = res.output.length > 0 ? res.output.join("\n").split("\n") : ["(no output)"];
      revealAnimated(lines, 0);
      return;
    }

    // If user didn't edit the starter demo, play instant local preview; if edited, execute live via /api/execute!
    if (code.trim() === spec.code.trim()) {
      setHasError(false);
      setRunStatus("exit code 0");
      revealAnimated(spec.defaultOutput, 0);
      return;
    }

    setIsExecuting(true);
    setHasError(false);
    const res = await executeCode(spec.id === "cpp" ? "c++" : spec.id, "", code, undefined, {
      fileName: spec.fileName,
      timeoutMs: 12_000,
    });
    setIsExecuting(false);
    setHasError(!res.success);
    setRunStatus(res.success ? `exit code 0 · ${res.durationMs} ms` : res.message || "execution error");
    const lines = res.output.length > 0 ? res.output.join("\n").split("\n") : [res.message || "(no output)"];
    revealAnimated(lines, 0);
  };

  const totalSteps = outputLines.length + 1;

  return (
    <figure className="relative w-full text-left lg:-mr-12 xl:-mr-20" style={{ perspective: 1200 }}>
      <figcaption className="sr-only">
        Interactive playground in the {SITE_NAME} editor supporting Python, JavaScript, C++, and HTML physics.
      </figcaption>
      <motion.div
        style={reduceMotion ? undefined : { rotateX, rotateY }}
        onPointerMove={(e) => {
          if (reduceMotion) return;
          const rect = e.currentTarget.getBoundingClientRect();
          pointerX.set((e.clientX - rect.left) / rect.width);
          pointerY.set((e.clientY - rect.top) / rect.height);
        }}
        onPointerLeave={() => {
          pointerX.set(0.5);
          pointerY.set(0.5);
        }}
        className="relative overflow-hidden rounded-lg border border-white/[0.11] bg-[#0A0C11] shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)]"
      >
        {!reduceMotion && (
          <motion.div aria-hidden="true" style={{ background: spotlight }} className="pointer-events-none absolute inset-0 z-10" />
        )}

        {/* tab strip */}
        <div className="relative z-20 flex flex-wrap items-stretch border-b border-white/[0.07] bg-[#12141B] font-mono text-xs">
          {DEMO_SPECS.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`relative px-3.5 py-2.5 transition-colors ${
                  isActive ? "bg-[#0A0C11] text-white" : "text-white/45 hover:text-white/80"
                }`}
              >
                {isActive &&
                  (reduceMotion ? (
                    <span className="absolute inset-x-0 top-0 h-[2px] bg-primary" aria-hidden="true" />
                  ) : (
                    <motion.span
                      layoutId="hero-demo-tab"
                      transition={{ type: "spring", stiffness: 460, damping: 34 }}
                      className="absolute inset-x-0 top-0 h-[2px] bg-primary"
                      aria-hidden="true"
                    />
                  ))}
                {tab.fileName}
              </button>
            );
          })}
          <div className="ml-auto flex items-center gap-1.5 pr-2">
            <Link
              to={`/editor?starter=${encodeURIComponent(spec.starterId)}`}
              className="hidden rounded px-2 py-1 font-sans text-[11px] font-medium text-white/60 transition-colors hover:bg-white/10 hover:text-white sm:inline-flex"
            >
              Open in Editor
            </Link>
            {activeTab !== "physics" && (
              <button
                type="button"
                onClick={() => void handleRunDemo()}
                disabled={isExecuting}
                className="tactile-btn focus-ring my-1.5 inline-flex items-center gap-1.5 rounded bg-primary px-3 py-1 font-sans text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
                aria-label="Run the example program again"
              >
                {isExecuting ? (
                  <RotateCcw size={11} className="animate-spin" aria-hidden="true" />
                ) : shown < totalSteps ? (
                  <Play size={11} fill="currentColor" aria-hidden="true" />
                ) : (
                  <RotateCcw size={11} aria-hidden="true" />
                )}
                {isExecuting ? "Running" : "Run"}
              </button>
            )}
          </div>
        </div>

        <div className="relative z-20 grid grid-cols-1 md:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <div className="p-3.5 sm:p-4">
            <label htmlFor="hero-demo-code" className="sr-only">
              Editable {spec.label} demo code
            </label>
            <textarea
              id="hero-demo-code"
              value={buffers[activeTab]}
              onChange={(e) => setBuffers((prev) => ({ ...prev, [activeTab]: e.target.value }))}
              readOnly={activeTab === "physics"}
              rows={6}
              spellCheck={false}
              className="w-full resize-none bg-transparent font-mono text-[12.5px] leading-6 text-white/90 outline-none selection:bg-primary/35 sm:text-[13px]"
            />
            <div className="mt-1 flex items-center justify-between border-t border-white/[0.06] pt-2 font-mono text-[11px] text-white/35">
              <span>{activeTab === "physics" ? "2D Canvas Simulation" : "Editable · Edit and press Run"}</span>
              <span>{spec.label}</span>
            </div>
          </div>

          <div className="min-h-[12rem] border-t border-white/[0.07] bg-black/35 md:border-l md:border-t-0">
            {activeTab === "physics" ? (
              <MiniPhysicsCanvas />
            ) : (
              <div className="p-4 font-mono text-[12.5px] leading-6 sm:p-5">
                <div className="text-white/50">{spec.cmd}</div>
                {outputLines.map((line, i) => (
                  <div
                    key={`${i}-${line}`}
                    className={
                      i < shown
                        ? hasError
                          ? "whitespace-pre-wrap text-[#FF6B6B]"
                          : "whitespace-pre-wrap text-white/90"
                        : "invisible"
                    }
                  >
                    {line}
                  </div>
                ))}
                <div
                  className={`mt-2 flex items-center gap-2 ${hasError ? "text-[#FF6B6B]" : "text-[#3DDC84]"} ${
                    shown >= totalSteps ? "" : "invisible"
                  }`}
                >
                  <Check size={13} aria-hidden="true" /> {runStatus}
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </figure>
  );
}

function Hero() {
  return (
    <section id="top" aria-labelledby="hero-title" className="pb-16 pt-24 sm:pt-28 md:pb-24">
      <div className={`${shell} grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.22fr)] lg:gap-10`}>
        <div>
          <h1
            id="hero-title"
            className="text-balance font-display text-[2.75rem] font-extrabold leading-[0.98] tracking-[-0.035em] text-white sm:text-5xl lg:text-[4rem]"
          >
            Free Online Code Editor that just runs.
          </h1>

          <p className={`mt-5 max-w-[34rem] text-pretty text-[16px] leading-relaxed sm:text-lg ${muted}`}>
            Write, run and share Python, JavaScript, C++, Java and more right in your browser. Real execution, no
            install and no setup.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link to="/editor" className={primaryButton}>
              Open the editor
            </Link>
            <Link to="/#languages" className={secondaryButton}>
              See supported languages
            </Link>
          </div>

          <ul className={`mt-7 grid max-w-md grid-cols-2 gap-x-6 gap-y-2 text-sm ${muted}`}>
            {HERO_CHIPS.map((chip) => (
              <li key={chip} className="flex items-start gap-2">
                <Check size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
                {chip}
              </li>
            ))}
          </ul>

          <a
            href={PARENT_SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={`focus-ring mt-8 inline-flex items-center gap-1 rounded text-sm underline decoration-white/20 underline-offset-4 transition-colors hover:text-white hover:decoration-primary ${muted}`}
          >
            A Zuup initiative
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </div>

        <EditorDemo />
      </div>
    </section>
  );
}

/* ─────────────────────────── starter labs showcase ─────────────────────────── */

function StarterLabs() {
  return (
    <section id="labs" aria-labelledby="labs-title" className={sectionClass}>
      <div className={shell}>
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading id="labs-title" title="Ready-to-run coding labs">
            Pick an interactive workspace with multi-file bundling, live preview, and instant browser execution.
          </SectionHeading>
          <Link to="/editor" className={secondaryButton}>
            <Sparkles size={15} className="text-primary" aria-hidden="true" />
            Open blank workspace
          </Link>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STARTER_PACKS.map((pack) => (
            <Link
              key={pack.id}
              to={`/editor?starter=${encodeURIComponent(pack.id)}`}
              className="card-physics group flex flex-col justify-between rounded-lg border border-white/[0.09] bg-[#101219] p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-primary">{pack.badge}</span>
                  <ArrowUpRight
                    size={14}
                    aria-hidden="true"
                    className="text-white/30 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white"
                  />
                </div>
                <h3 className="mt-2.5 text-[17px] font-semibold text-white">{pack.title}</h3>
                <p className={`mt-1.5 text-[14px] leading-relaxed ${muted}`}>{pack.description}</p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3 font-mono text-[11.5px] text-white/45">
                <span>{pack.files.map((f) => f.name).join(" · ")}</span>
                <span className="text-white/75 group-hover:text-primary">Launch →</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────── features ─────────────────────────── */

function TerminalSnippet() {
  return (
    <div
      aria-hidden="true"
      className="rounded-md border border-white/[0.07] bg-[#0A0C11] p-4 font-mono text-[12.5px] leading-6 text-white/70"
    >
      <div className="text-white/35">$ run main.cpp</div>
      <div>
        Enter a number: <span className="text-primary">12</span>
      </div>
      <div>12 x 12 = 144</div>
      <div className="mt-1 text-[#3DDC84]">exit code 0</div>
    </div>
  );
}

function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className={sectionClass}>
      <div className={`${shell} grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16`}>
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading id="features-title" title="Everything an online code editor should have">
            A complete coding workspace in a browser tab. No downloads, no configuration and nothing to pay for.
          </SectionHeading>
        </div>

        <dl className="grid grid-cols-1 gap-x-10 sm:grid-cols-2">
          {FEATURES.map((f) => {
            const Icon = FEATURE_ICONS[f.icon];
            return (
              <div
                key={f.id}
                className={`border-t border-white/[0.09] pb-9 pt-5 ${f.wide ? "grid grid-cols-1 gap-6 sm:col-span-2 md:grid-cols-2" : ""}`}
              >
                <div>
                  <dt className="flex items-center gap-2.5 text-[17px] font-semibold text-white">
                    <Icon size={17} aria-hidden="true" className="shrink-0 text-primary" />
                    {f.title}
                  </dt>
                  <dd className={`mt-2 text-[15px] leading-relaxed ${muted}`}>{f.description}</dd>
                </div>
                {f.id === "execution" && <TerminalSnippet />}
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}

/* ─────────────────────────── languages ─────────────────────────── */

function LanguageListing({ title, items, dim = false }: { title: string; items: typeof languages; dim?: boolean }) {
  return (
    <div>
      <h3 className="text-[15px] font-semibold text-white">
        {title} <span className={`font-normal ${muted}`}>({items.length})</span>
      </h3>
      <ul className="mt-4 grid grid-cols-2 gap-x-8 border-t border-white/[0.09] sm:grid-cols-3">
        {items.map((l) => (
          <li key={l.id} className="border-b border-white/[0.06]">
            <Link
              to={`/editor?starter=${encodeURIComponent(`lang:${l.id}`)}`}
              className={`group flex items-baseline justify-between gap-3 py-2.5 text-[15px] transition-colors hover:text-white ${
                dim ? "text-white/60" : "text-white/90"
              }`}
            >
              <span className="group-hover:text-primary">{l.label}</span>
              <span className="font-mono text-xs text-white/35 group-hover:text-white/70">{l.extension}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Languages() {
  const runnable = languages.filter((l) => l.pistonLang !== "");
  const editOnly = languages.filter((l) => l.pistonLang === "");

  return (
    <section id="languages" aria-labelledby="languages-title" className={sectionClass}>
      <div className={`${shell} grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16`}>
        <SectionHeading id="languages-title" title={`Run ${runnable.length} languages online, zero setup`}>
          From Python and JavaScript to C++, Java, Go and Rust: pick any language below to launch it straight in the editor.
        </SectionHeading>

        <div className="space-y-12">
          <LanguageListing title="Run with real output" items={runnable} />
          <div>
            <LanguageListing title="Edit with syntax highlighting" items={editOnly} dim />
            <p className={`mt-4 text-sm ${muted}`}>
              HTML, CSS, Markdown, SVG, JSON, and CSV files also render in a live preview beside your code.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────── how it works ─────────────────────────── */

function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className={sectionClass}>
      <div className={shell}>
        <SectionHeading id="how-title" title="From blank file to running program in seconds" />
        <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
          {STEPS.map((s, i) => (
            <li key={s.title} className="border-t-2 border-primary/70 pt-5">
              <span aria-hidden="true" className="font-display text-4xl font-bold text-primary">
                {i + 1}
              </span>
              <h3 className="mt-3 text-lg font-semibold text-white">{s.title}</h3>
              <p className={`mt-2 max-w-sm text-[15px] leading-relaxed ${muted}`}>{s.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ─────────────────────────── github sync ─────────────────────────── */

function SyncMock() {
  return (
    <div
      role="img"
      aria-label="Illustration of GitHub sync: a project connected to a repository, with recent commits listed and the status shown as in sync"
      className="card-physics overflow-hidden rounded-lg border border-white/[0.09] bg-[#0A0C11]"
    >
      <div aria-hidden="true">
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] bg-[#12141B] px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5 font-mono text-sm text-white/85">
            <GitBranch size={16} className="shrink-0 text-primary" />
            <span className="truncate">your-name/hello-python</span>
            <span className="text-white/40">main</span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-[#3DDC84]">
            <Check size={13} /> In sync
          </span>
        </div>
        <ul className="divide-y divide-white/[0.05] font-mono text-[13px]">
          {[
            ["Update main.py", "main.py", "2m"],
            ["Add helper functions", "utils.py", "14m"],
            ["Fix loop range", "main.py", "1h"],
          ].map(([msg, file, age]) => (
            <li key={msg} className="flex items-center gap-3 px-5 py-3.5">
              <GitCommitHorizontal size={16} className="shrink-0 text-white/30" />
              <span className="min-w-0 flex-1 truncate text-white/80">{msg}</span>
              <span className="hidden shrink-0 text-xs text-white/40 sm:inline">{file}</span>
              <span className="w-8 shrink-0 text-right text-xs text-white/30">{age}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function GithubSync() {
  return (
    <section id="github-sync" aria-labelledby="sync-title" className={sectionClass}>
      <div className={`${shell} grid grid-cols-1 items-start gap-12 lg:grid-cols-2 lg:gap-16`}>
        <div>
          <SectionHeading id="sync-title" title="Keep your code in sync with GitHub">
            Your editor and your repository stay in step, so your work lives where the rest of your code does.
          </SectionHeading>
          <dl className="mt-10 space-y-6">
            {GITHUB_SYNC_POINTS.map((p) => (
              <div key={p.title} className="border-l-2 border-white/10 pl-5">
                <dt className="font-semibold text-white">{p.title}</dt>
                <dd className={`mt-1 text-[15px] leading-relaxed ${muted}`}>{p.description}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="lg:pt-2">
          <SyncMock />
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────── sharing ─────────────────────────── */

function ShareMock() {
  return (
    <div
      role="img"
      aria-label="Illustration of a share link for a code project"
      className="card-physics overflow-hidden rounded-lg border border-white/[0.09] bg-[#0A0C11]"
    >
      <div aria-hidden="true">
        <div className="flex items-center gap-3 border-b border-white/[0.07] bg-[#12141B] px-4 py-3 font-mono text-sm text-white/75">
          <Link2 size={15} className="shrink-0 text-primary" />
          <span className="truncate">code.zuup.dev/s/your-project</span>
          <span className="ml-auto shrink-0 font-sans text-xs text-white/40">Read only</span>
        </div>
        <div className="overflow-x-auto whitespace-pre p-4 font-mono text-[12.5px] leading-6 text-white/80">
          <div>
            <span className={kw}>def</span> <span className={fn}>greet</span>
            <span className={punct}>(</span>name<span className={punct}>):</span>
          </div>
          <div>
            {"    "}
            <span className={kw}>return</span> <span className={str}>"Hello!"</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Sharing() {
  return (
    <section id="sharing" aria-labelledby="sharing-title" className={sectionClass}>
      <div className={`${shell} grid grid-cols-1 items-start gap-12 lg:grid-cols-2 lg:gap-16`}>
        <div>
          <SectionHeading id="sharing-title" title="Share code with one link">
            Send a classmate, a teacher or a friend exactly what you wrote.
          </SectionHeading>
          <ul className="mt-9 space-y-3">
            {SHARING_POINTS.map((p) => (
              <li key={p} className="flex gap-3 text-[15px] leading-relaxed text-white/75">
                <Check size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:pt-2">
          <ShareMock />
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────── students, teachers and the Zuup mission ─────────────────────────── */

function About() {
  return (
    <section id="about" aria-labelledby="about-title" className={sectionClass}>
      <div className={shell}>
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
          <SectionHeading id="about-title" title="Built by youth, for everyone who is learning">
            {SITE_NAME} is part of Zuup&apos;s mission: a free tool to learn and practise coding without expensive
            software, powerful hardware or a credit card.
          </SectionHeading>

          <div>
            <figure>
              <blockquote className="text-balance font-display text-2xl font-semibold leading-snug tracking-[-0.015em] text-white sm:text-[2rem]">
                &ldquo;{MISSION.quote}&rdquo;
              </blockquote>
              <figcaption className={`mt-5 max-w-xl text-[15px] leading-relaxed ${muted}`}>{MISSION.body}</figcaption>
            </figure>

            <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4 text-[15px]">
              {MISSION.stats.map((s) => (
                <div key={s.label} className="flex items-baseline gap-2">
                  <dt className={`order-2 ${muted}`}>{s.label.toLowerCase()}</dt>
                  <dd className="order-1 font-display text-2xl font-bold text-white">{s.value}</dd>
                </div>
              ))}
            </dl>

            <p className={`mt-6 max-w-xl text-sm leading-relaxed ${muted}`}>
              Zuup is a youth-led initiative by Zylon Labs, founded by 16-year-old Jagrit Sachdev, dedicated to
              empowering underprivileged youth through digital skill development.
            </p>
          </div>
        </div>

        <div className="mt-16 grid gap-10 border-t border-white/[0.09] pt-10 md:grid-cols-2">
          {AUDIENCES.map((a) => (
            <div key={a.title}>
              <h3 className="text-lg font-semibold text-white">{a.title}</h3>
              <p className={`mt-2 max-w-md text-[15px] leading-relaxed ${muted}`}>{a.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────── faq ─────────────────────────── */

function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className={sectionClass}>
      <div className={`${shell} grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16`}>
        <SectionHeading id="faq-title" title="Questions about the online code editor" />
        <div className="border-t border-white/[0.09]">
          {FAQS.map((item) => (
            <details key={item.q} className="group border-b border-white/[0.09]">
              <summary className="focus-ring flex cursor-pointer list-none items-center justify-between gap-4 rounded py-5 text-left text-white marker:hidden [&::-webkit-details-marker]:hidden">
                <span className="text-base font-medium">{item.q}</span>
                <ChevronDown
                  size={18}
                  aria-hidden="true"
                  className="shrink-0 text-white/40 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
                />
              </summary>
              <p className={`max-w-[62ch] pb-6 pr-8 text-[15px] leading-relaxed ${muted}`}>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────── final cta ─────────────────────────── */

function FinalCta() {
  return (
    <section aria-labelledby="cta-title" className="border-t border-white/[0.07] py-20 md:py-28">
      <div className={`${shell} flex flex-col gap-8 md:flex-row md:items-end md:justify-between`}>
        <div className="max-w-xl">
          <h2
            id="cta-title"
            className="text-balance font-display text-[2.25rem] font-extrabold leading-[1.02] tracking-[-0.03em] text-white sm:text-5xl"
          >
            Ready to run your first program?
          </h2>
          <p className={`mt-4 text-base leading-relaxed sm:text-lg ${muted}`}>
            Open the editor, write a few lines and press Run. It is free and there is nothing to install.
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
          <Link to="/editor" className={primaryButton}>
            Open the editor
          </Link>
          <Link to="/login" className={secondaryButton}>
            Sign in with Zuup
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────── page ─────────────────────────── */

const Landing = () => {
  const { hash, key } = useLocation();

  useEffect(() => {
    if (!hash) return;
    let id = hash.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {
      // keep the raw id
    }
    const frame = requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView();
    });
    return () => cancelAnimationFrame(frame);
  }, [hash, key]);

  return (
    <SiteLayout padTop={false}>
      <Hero />
      <StarterLabs />
      <Features />
      <Languages />
      <HowItWorks />
      <GithubSync />
      <Sharing />
      <About />
      <Faq />
      <FinalCta />
    </SiteLayout>
  );
};

export default Landing;
