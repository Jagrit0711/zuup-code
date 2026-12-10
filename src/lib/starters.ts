import type { FileTab } from "./fileSystem";
import { createFile } from "./fileSystem";
import { getLanguageById } from "./languages";

export interface StarterFileSpec {
  name: string;
  languageId: string;
  content: string;
}

export interface StarterPack {
  id: string;
  title: string;
  category: "Python" | "Web & Physics" | "Systems" | "Scripting" | "Data";
  badge: string;
  description: string;
  files: StarterFileSpec[];
}

export const STARTER_PACKS: StarterPack[] = [
  {
    id: "web-physics",
    title: "2D Spring & Gravity Canvas",
    category: "Web & Physics",
    badge: "HTML + CSS + JS",
    description: "Interactive multi-file browser physics playground with cursor attraction, collisions, and live preview.",
    files: [
      {
        name: "index.html",
        languageId: "html",
        content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Zuup Physics Lab</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <div class="hud">
    <div>
      <h1>Orbital Spring Lab</h1>
      <p>Move your pointer or click anywhere to impulse particles.</p>
    </div>
    <button id="burst" type="button">Spawn Burst</button>
  </div>
  <canvas id="stage"></canvas>
  <script src="app.js"></script>
</body>
</html>`,
      },
      {
        name: "style.css",
        languageId: "css",
        content: `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: #090b10;
  color: #e6e8ee;
  font-family: Inter, system-ui, sans-serif;
  overflow: hidden;
  height: 100vh;
}
.hud {
  position: fixed;
  top: 16px;
  left: 16px;
  right: 16px;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 10px;
  background: rgba(19, 21, 28, 0.86);
  border: 1px solid rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(8px);
}
h1 { font-size: 15px; font-weight: 700; }
p { font-size: 12px; color: #8b90a0; margin-top: 2px; }
button {
  background: #e63462;
  color: #fff;
  border: 0;
  border-radius: 7px;
  padding: 8px 14px;
  font-weight: 600;
  font-size: 12px;
  cursor: pointer;
}
button:active { transform: scale(0.96); }
canvas { display: block; width: 100vw; height: 100vh; }`,
      },
      {
        name: "app.js",
        languageId: "javascript",
        content: `const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2, active: false };
const balls = [];

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener("resize", resize);

function addBalls(count, cx = canvas.width / 2, cy = canvas.height / 2) {
  const palette = ["#e63462", "#3ddc84", "#f0b44c", "#61afef", "#e6e8ee"];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2 + Math.random() * 5;
    balls.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      r: 5 + Math.random() * 9,
      color: palette[i % palette.length],
    });
  }
}

addBalls(26);
document.getElementById("burst").addEventListener("click", () => addBalls(14));
canvas.addEventListener("pointermove", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; });
canvas.addEventListener("pointerdown", (e) => addBalls(8, e.clientX, e.clientY));

function step() {
  ctx.fillStyle = "rgba(9, 11, 16, 0.25)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const b of balls) {
    b.vy += 0.16;
    if (pointer.active) {
      const dx = pointer.x - b.x;
      const dy = pointer.y - b.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 180) {
        b.vx += (dx / dist) * 0.22;
        b.vy += (dy / dist) * 0.22;
      }
    }
    b.vx *= 0.992;
    b.vy *= 0.992;
    b.x += b.vx;
    b.y += b.vy;

    if (b.x - b.r < 0) { b.x = b.r; b.vx *= -0.84; }
    if (b.x + b.r > canvas.width) { b.x = canvas.width - b.r; b.vx *= -0.84; }
    if (b.y - b.r < 0) { b.y = b.r; b.vy *= -0.84; }
    if (b.y + b.r > canvas.height) { b.y = canvas.height - b.r; b.vy *= -0.84; }

    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = b.color;
    ctx.fill();
  }
  requestAnimationFrame(step);
}
requestAnimationFrame(step);`,
      },
    ],
  },
  {
    id: "python-algo",
    title: "Python Algorithms & BFS",
    category: "Python",
    badge: "Python 3.10",
    description: "Shortest-path graph traversal and benchmark timing ready to run immediately.",
    files: [
      {
        name: "main.py",
        languageId: "python",
        content: `from collections import deque
import time

def shortest_path(graph: dict[str, list[str]], start: str, goal: str) -> list[str] | None:
    queue = deque([[start]])
    seen = {start}
    while queue:
        path = queue.popleft()
        node = path[-1]
        if node == goal:
            return path
        for nxt in graph.get(node, []):
            if nxt not in seen:
                seen.add(nxt)
                queue.append([*path, nxt])
    return None

network = {
    "Auth": ["Code", "Validate", "Dash"],
    "Code": ["GitHub", "Piston"],
    "Validate": ["PDF", "QR"],
    "Dash": ["Telemetry", "Billing"],
    "Piston": ["Sandbox"],
}

t0 = time.perf_counter()
route = shortest_path(network, "Auth", "Sandbox")
ms = (time.perf_counter() - t0) * 1000
print("Shortest route:", " -> ".join(route or []))
print(f"Solved in {ms:.3f} ms")`,
      },
    ],
  },
  {
    id: "cpp-competitive",
    title: "C++ Fast I/O Lab",
    category: "Systems",
    badge: "C++ 10.2",
    description: "Clean competitive programming harness with vector sorting and prefix sums.",
    files: [
      {
        name: "main.cpp",
        languageId: "cpp",
        content: `#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);

    std::vector<int> scores{42, 17, 93, 64, 88, 51};
    std::sort(scores.begin(), scores.end(), std::greater<int>());

    int total = std::accumulate(scores.begin(), scores.end(), 0);
    std::cout << "Ranked scores: ";
    for (size_t i = 0; i < scores.size(); ++i) {
        std::cout << scores[i] << (i + 1 < scores.size() ? ", " : "\\n");
    }
    std::cout << "Total: " << total << " | Top: " << scores.front() << "\\n";
    return 0;
}`,
      },
    ],
  },
  {
    id: "rust-cli",
    title: "Rust Prime Sieve",
    category: "Systems",
    badge: "Rust 1.68",
    description: "Zero-dependency Sieve of Eratosthenes demonstrating Rust slices and iterators.",
    files: [
      {
        name: "main.rs",
        languageId: "rust",
        content: `fn sieve(limit: usize) -> Vec<usize> {
    let mut is_prime = vec![true; limit + 1];
    is_prime[0] = false;
    if limit >= 1 { is_prime[1] = false; }

    let mut p = 2;
    while p * p <= limit {
        if is_prime[p] {
            for mult in (p * p..=limit).step_by(p) {
                is_prime[mult] = false;
            }
        }
        p += 1;
    }

    is_prime
        .iter()
        .enumerate()
        .filter_map(|(n, &ok)| if ok { Some(n) } else { None })
        .collect()
}

fn main() {
    let primes = sieve(100);
    println!("Primes <= 100 ({} found): {:?}", primes.len(), primes);
}`,
      },
    ],
  },
  {
    id: "js-sandbox",
    title: "JavaScript Spring Solver",
    category: "Scripting",
    badge: "JS ES2022",
    description: "Harmonic damped spring integrator you can run remotely or instantaneously in the browser.",
    files: [
      {
        name: "main.js",
        languageId: "javascript",
        content: `function simulateSpring({ target = 100, stiffness = 180, damping = 18, steps = 12 }) {
  let pos = 0;
  let vel = 0;
  const dt = 1 / 60;
  const trace = [];

  for (let i = 0; i < steps; i++) {
    const force = -stiffness * (pos - target);
    const damper = -damping * vel;
    vel += (force + damper) * dt;
    pos += vel * dt;
    trace.push({ frame: i + 1, pos: Number(pos.toFixed(2)), vel: Number(vel.toFixed(2)) });
  }
  return trace;
}

console.table(simulateSpring({}));`,
      },
    ],
  },
  {
    id: "markdown-data",
    title: "Markdown & JSON Lab",
    category: "Data",
    badge: "MD + JSON",
    description: "Live-rendered study notes paired with a structured JSON dataset preview.",
    files: [
      {
        name: "notes.md",
        languageId: "markdown",
        content: `# Zuup Study Notes

Write **Markdown** here and inspect the rendered preview right next to your source.

## Quick Shortcuts
- \`Ctrl+Enter\` — Run active program
- \`Ctrl+K\` — Open Command Palette
- \`Shift+Alt+F\` — Format document

> Capability beats charity: learn by building real programs.`,
      },
      {
        name: "benchmarks.json",
        languageId: "json",
        content: `{
  "workspace": "Zuup Code",
  "runnableLanguages": 24,
  "features": ["Monaco Editor", "GitHub Sync", "Live HTML Bundle", "Instant JS Sandbox"],
  "physics": { "stiffness": 220, "damping": 22 }
}`,
      },
    ],
  },
];

export function getStarterPack(id: string): StarterPack | undefined {
  if (id.startsWith("lang:")) {
    const langId = id.slice(5);
    const lang = getLanguageById(langId);
    const starterByLang: Record<string, string> = {
      python: `name = "Zuup Builder"\nprint(f"Hello from {name} in Python!")\n`,
      javascript: `const langs = ["Python", "C++", "Rust"];\nconsole.log("Running JS:", langs.join(" · "));\n`,
      typescript: `const greet = (name: string): string => \`Hello, \${name}!\`;\nconsole.log(greet("Zuup Code"));\n`,
      cpp: `#include <iostream>\nint main() {\n    std::cout << "Hello from Zuup C++!\\n";\n    return 0;\n}\n`,
      c: `#include <stdio.h>\nint main(void) {\n    printf("Hello from Zuup C!\\n");\n    return 0;\n}\n`,
      java: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Zuup Java!");\n    }\n}\n`,
      go: `package main\nimport "fmt"\nfunc main() {\n    fmt.Println("Hello from Zuup Go!")\n}\n`,
      rust: `fn main() {\n    println!("Hello from Zuup Rust!");\n}\n`,
      html: `<!DOCTYPE html>\n<html>\n<body style="font-family:Inter,sans-serif;background:#0e1016;color:#fff;padding:32px">\n  <h1 style="color:#e63462">Hello from Zuup Code</h1>\n  <p>Edit this HTML to see instant live updates.</p>\n</body>\n</html>\n`,
    };
    return {
      id,
      title: `${lang.label} Scratchpad`,
      category: "Scripting",
      badge: lang.label,
      description: `Starter file for ${lang.label}`,
      files: [
        {
          name: `main${lang.extension}`,
          languageId: lang.id,
          content: starterByLang[lang.id] ?? `// ${lang.label} starter\n`,
        },
      ],
    };
  }
  return STARTER_PACKS.find((p) => p.id === id);
}

export function materializeStarterFiles(pack: StarterPack): FileTab[] {
  return pack.files.map((f) => createFile(f.name, f.languageId, f.content));
}
