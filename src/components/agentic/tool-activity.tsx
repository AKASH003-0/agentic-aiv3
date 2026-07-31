import {
  Calendar,
  CalendarPlus,
  Check,
  ChevronRight,
  FileText,
  Globe,
  HardDrive,
  Mail,
  Send,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type ToolState =
  | "input-streaming"
  | "input-available"
  | "output-available"
  | "output-error";

type Meta = { label: string; channel: string; icon: LucideIcon; tone: string };

const TOOL_META: Record<string, Meta> = {
  gmail_search: {
    label: "Scanning inbox",
    channel: "GMAIL",
    icon: Mail,
    tone: "text-amber-300",
  },
  gmail_send: { label: "Dispatching mail", channel: "GMAIL", icon: Send, tone: "text-amber-300" },
  calendar_list_events: {
    label: "Reading calendar",
    channel: "CALENDAR",
    icon: Calendar,
    tone: "text-sky-300",
  },
  calendar_create_event: {
    label: "Writing event",
    channel: "CALENDAR",
    icon: CalendarPlus,
    tone: "text-sky-300",
  },
  drive_search: {
    label: "Indexing Drive",
    channel: "DRIVE",
    icon: HardDrive,
    tone: "text-emerald-300",
  },
  drive_read_file: {
    label: "Parsing document",
    channel: "DRIVE",
    icon: FileText,
    tone: "text-emerald-300",
  },
  web_search: { label: "Querying live web", channel: "WEB", icon: Globe, tone: "text-fuchsia-300" },
};

const PHASES = [
  "handshake",
  "authorizing",
  "streaming packets",
  "parsing payload",
  "ranking results",
];

function useFakeProgress(active: boolean, done: boolean) {
  const [pct, setPct] = useState(active ? 4 : 100);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    if (done) {
      setPct(100);
      return;
    }
    if (!active) return;
    let value = 4;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - last, 120);
      last = now;
      // ease out: fast early, crawl near 96%
      value += ((96 - value) / 900) * dt;
      setPct(value);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [active, done]);

  return Math.round(pct);
}

export function ToolActivity({
  toolName,
  state,
  input,
  output,
  errorText,
}: {
  toolName: string;
  state: ToolState;
  input?: unknown;
  output?: unknown;
  errorText?: string;
}) {
  const meta: Meta = TOOL_META[toolName] ?? {
    label: toolName.replace(/_/g, " "),
    channel: "TOOL",
    icon: Globe,
    tone: "text-indigo-300",
  };
  const done = state === "output-available";
  const failed = state === "output-error";
  const running = !done && !failed;
  const pct = useFakeProgress(running, done || failed);
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setPhase((p) => (p + 1) % PHASES.length), 1100);
    return () => clearInterval(id);
  }, [running]);

  const Icon = meta.icon;
  const payload = done ? output : failed ? { error: errorText } : input;

  return (
    <div
      className={cn(
        "enter-up hud-card group relative overflow-hidden rounded-xl px-3 py-2.5",
        running && "hud-live",
      )}
    >
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            "grid size-7 shrink-0 place-items-center rounded-md border border-white/10 bg-white/[0.04]",
            meta.tone,
            running && "animate-pulse",
          )}
        >
          {done ? (
            <Check className="size-3.5 text-emerald-300" />
          ) : failed ? (
            <TriangleAlert className="size-3.5 text-destructive" />
          ) : (
            <Icon className="size-3.5" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[13px] font-medium tracking-tight text-foreground/90">
              {failed ? `${meta.label} failed` : meta.label}
            </span>
            <span
              className={cn(
                "shrink-0 font-mono text-[10px] tabular-nums tracking-widest",
                failed ? "text-destructive" : done ? "text-emerald-300" : "text-indigo-300",
              )}
            >
              {failed ? "ERR" : `${pct}%`}
            </span>
          </div>

          <div className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full bg-white/[0.07]">
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-200 ease-out",
                failed
                  ? "bg-destructive"
                  : done
                    ? "bg-emerald-400"
                    : "bg-gradient-to-r from-indigo-400 to-fuchsia-400",
              )}
              style={{ width: `${failed ? 100 : pct}%` }}
            />
          </div>

          <div className="mt-1.5 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground/70">
            <span className="text-foreground/45">{meta.channel}</span>
            <span className="text-muted-foreground/30">/</span>
            <span className={cn(running && "shimmer-text")}>
              {failed
                ? "link dropped"
                : done
                  ? "connection established"
                  : PHASES[phase]}
            </span>
          </div>
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle tool details"
          className="grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground/60 transition hover:bg-white/5 hover:text-foreground"
        >
          <ChevronRight className={cn("size-3.5 transition-transform", open && "rotate-90")} />
        </button>
      </div>

      {open && (
        <pre className="no-scrollbar mt-2.5 max-h-56 overflow-auto rounded-lg border border-white/8 bg-black/40 p-2.5 font-mono text-[10.5px] leading-relaxed text-muted-foreground">
          {JSON.stringify(payload ?? {}, null, 2)}
        </pre>
      )}
    </div>
  );
}
