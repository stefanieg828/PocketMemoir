import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMemoir } from "@/lib/memoir/store";
import { formatHappenedOn } from "@/lib/memoir/dates";
import type { MemoirEntry } from "@/lib/memoir/types";

/** Christmas day drop: a glass jar that fills with paper scraps as you keep them. Tap the lid and one tumbles out. */
const COLORS = ["#f3c8b0", "#bdd0b5", "#c3dbd7", "#f3d3b4", "#eeb49c", "#e9c6d6", "#d8e2b0", "#fff1c9"];
const MAX = 60;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

type Phase = "idle" | "opening" | "tumble" | "open";

export function MemoriesJar({ onClose }: { onClose?: () => void }) {
  const entries = useMemoir((s) => s.entries);
  const [phase, setPhase] = useState<Phase>("idle");
  const [pick, setPick] = useState<MemoirEntry | null>(null);
  const [shake, setShake] = useState(0);
  const last = useRef<string | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const scraps = useMemo(() => {
    const list = entries.slice(0, MAX);
    return list.map((e, i) => {
      const h = hash(e.id);
      const row = Math.floor(i / 5);
      const col = i % 5;
      return {
        id: e.id,
        x: 50 + col * 27 + ((h >> 3) % 9) - 4,
        y: 266 - row * 13 - ((h >> 7) % 6),
        r: ((h >> 11) % 70) - 35,
        c: COLORS[h % COLORS.length]!,
      };
    });
  }, [entries]);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  function open() {
    if (!entries.length || phase === "opening" || phase === "tumble") return;
    const pool = entries.length > 1 ? entries.filter((e) => e.id !== last.current) : entries;
    const e = pool[Math.floor(Math.random() * pool.length)]!;
    last.current = e.id;
    setPick(e);
    setPhase("opening");
    later(() => setPhase("tumble"), 650);
    later(() => setPhase("open"), 1850);
  }

  function putBack(again: boolean) {
    setPhase("idle");
    setShake((n) => n + 1);
    if (again) later(open, 700);
  }

  const n = entries.length;
  const label = n === 0 ? "your jar is waiting" : n === 1 ? "1 scrap in your jar" : n + " scraps in your jar";
  const when = pick ? formatHappenedOn(pick.happenedOn) || new Date(pick.createdAt).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" }) : "";

  return (
    <div className={"mjar mjar-" + phase}>
      <div className="mjar-stage">
        <svg key={shake} className={"mjar-svg" + (shake ? " mjar-shake" : "")} viewBox="0 0 240 310" role="img" aria-label={label}>
          <defs>
            <linearGradient id="mjar-glass" x1="0" x2="1">
              <stop offset="0" stopColor="#e7f2f4" stopOpacity="0.75" />
              <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.25" />
              <stop offset="1" stopColor="#d5e6ea" stopOpacity="0.7" />
            </linearGradient>
            <clipPath id="mjar-inside">
              <path d="M46 92 Q44 84 54 84 L186 84 Q196 84 194 92 L194 262 Q194 284 170 284 L70 284 Q46 284 46 262 Z" />
            </clipPath>
          </defs>
          <ellipse cx="120" cy="296" rx="92" ry="9" fill="rgba(74,63,55,0.16)" />
          <g clipPath="url(#mjar-inside)">
            {scraps.map((s, i) => (
              <g key={s.id} transform={"translate(" + s.x + " " + s.y + ") rotate(" + s.r + " 13 9)"} className="mjar-scrap" style={{ animationDelay: (i % 10) * 40 + "ms" }}>
                <rect width="27" height="18" rx="3" fill={s.c} stroke="rgba(74,63,55,0.35)" strokeWidth="0.8" />
                <line x1="5" y1="7" x2="21" y2="7" stroke="rgba(74,63,55,0.3)" strokeWidth="1" />
                <line x1="5" y1="11" x2="16" y2="11" stroke="rgba(74,63,55,0.3)" strokeWidth="1" />
              </g>
            ))}
          </g>
          <path d="M46 92 Q44 84 54 84 L186 84 Q196 84 194 92 L194 262 Q194 284 170 284 L70 284 Q46 284 46 262 Z" fill="url(#mjar-glass)" stroke="#8fb3ba" strokeWidth="3" />
          <path d="M60 104 Q56 180 62 254" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="6" strokeLinecap="round" fill="none" />
          <path d="M178 112 Q182 140 180 160" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="4" strokeLinecap="round" fill="none" />
          <rect x="62" y="64" width="116" height="24" rx="7" fill="url(#mjar-glass)" stroke="#8fb3ba" strokeWidth="3" />
          <g className="mjar-lid">
            <rect x="52" y="40" width="136" height="28" rx="8" fill="#b4553f" stroke="#7d2f22" strokeWidth="3" />
            <path d="M60 50 H180 M60 58 H180" stroke="#f3d3b4" strokeWidth="2" strokeDasharray="6 6" />
            <path d="M120 40 C100 18 82 28 96 40 Z M120 40 C140 18 158 28 144 40 Z" fill="#6f8b6c" stroke="#3f5a3d" strokeWidth="2.5" />
            <circle cx="120" cy="40" r="6" fill="#e9b949" stroke="#9c7420" strokeWidth="2" />
          </g>
          <g className="mjar-label">
            <rect x="78" y="180" width="84" height="40" rx="6" fill="#fffaf1" stroke="#c8826d" strokeWidth="2" transform="rotate(-3 120 200)" />
            <text x="120" y="205" textAnchor="middle" fontSize="15" fill="#4a3f37" fontFamily="'Patrick Hand', cursive" transform="rotate(-3 120 200)">memories</text>
          </g>
          {[[22, 60], [214, 92], [30, 200], [216, 236], [200, 30]].map(([x, y], i) => (
            <path key={i} className="mjar-spark" style={{ animationDelay: i * 0.45 + "s" }} d={"M" + x + " " + (y - 8) + " L" + (x + 2) + " " + (y - 2) + " L" + (x + 8) + " " + y + " L" + (x + 2) + " " + (y + 2) + " L" + x + " " + (y + 8) + " L" + (x - 2) + " " + (y + 2) + " L" + (x - 8) + " " + y + " L" + (x - 2) + " " + (y - 2) + " Z"} fill="#e9b949" />
          ))}
        </svg>
        {phase === "tumble" ? <span className="mjar-note" aria-hidden="true" /> : null}
        {phase === "idle" && n > 0 ? (
          <button type="button" className="mjar-tap" onClick={open} aria-label="open the lid and pull out a memory">
            <span>tap the lid</span>
          </button>
        ) : null}
      </div>
      <p className="mjar-count">{label}</p>
      {n === 0 ? <p className="mjar-hint">keep a scrap and watch your jar start to fill.</p> : null}
      {phase === "open" && pick ? (
        <div className="mjar-memory" role="status">
          {pick.photo ? <img src={pick.photo} alt="" className="mjar-photo" /> : null}
          <p className="mjar-when">{when}</p>
          <p className="mjar-title">{pick.title}</p>
          {pick.note || pick.how ? <p className="mjar-line">{(pick.note || pick.how).slice(0, 140)}</p> : null}
          <div className="mjar-actions">
            <Link to="/kept/$id" params={{ id: pick.id }} className="drop-btn" onClick={() => onClose?.()}>
              open this scrap
            </Link>
            <button type="button" className="drop-btn drop-btn-alt" onClick={() => putBack(true)}>
              shake out another
            </button>
            <button type="button" className="drop-btn drop-btn-alt" onClick={() => putBack(false)}>
              put it back
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
