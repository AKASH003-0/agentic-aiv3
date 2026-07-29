import { useChat } from "@ai-sdk/react";
import { createFileRoute } from "@tanstack/react-router";
import { DefaultChatTransport } from "ai";
import {
  ArrowUp,
  Bookmark,
  Calendar,
  ChevronDown,
  Copy,
  Globe,
  Grid2x2,
  HardDrive,
  Hexagon,
  Info,
  Mail,
  Menu,
  Mic,
  Plus,
  Sparkles,
  Table2,
  Target,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { AgentOrb } from "@/components/nexa/agent-orb";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      {
        title: "Nexa — Premium AI dashboard for Gmail, Calendar, Drive & the live web",
      },
      {
        name: "description",
        content:
          "A premium AI dashboard with a real tool-using agent that reads Gmail, plans your calendar, searches Drive and the live web — no hallucinations.",
      },
      {
        property: "og:title",
        content: "Nexa — Premium AI dashboard for Gmail, Calendar, Drive & the live web",
      },
      {
        property: "og:description",
        content:
          "A premium AI dashboard with a real tool-using agent that reads Gmail, plans your calendar, searches Drive and the live web — no hallucinations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const NAV = [
  { label: "Strategy", icon: Grid2x2 },
  { label: "Intelligence", icon: Sparkles },
  { label: "Agent", icon: Hexagon },
  { label: "Stake In", icon: Table2 },
];

const CHIPS = [
  { label: "Summarize my unread emails", icon: Mail, tone: "text-amber-300" },
  { label: "What's on my calendar today?", icon: Calendar, tone: "text-sky-300" },
  { label: "Find my latest doc in Drive", icon: HardDrive, tone: "text-emerald-300" },
  { label: "Latest AI news right now", icon: Globe, tone: "text-indigo-300" },
];

function Dashboard() {
  const [active, setActive] = useState("Intelligence");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const transport = useMemo(() => new DefaultChatTransport({ api: "/api/chat" }), []);
  const { messages, sendMessage, status, setMessages } = useChat({ transport });

  const busy = status === "submitted" || status === "streaming";

  useEffect(() => {
    if (!busy) textareaRef.current?.focus();
  }, [busy]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  const submit = (text: string) => {
    const value = text.trim();
    if (!value || busy) return;
    void sendMessage({ text: value });
    setInput("");
  };

  const hasChat = messages.length > 0;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      {/* ambient diamond sheen */}
      <div
        className="pointer-events-none fixed inset-0 opacity-70"
        aria-hidden
        style={{
          background:
            "radial-gradient(900px 500px at 18% -10%, oklch(0.58 0.21 279 / 12%), transparent 70%), radial-gradient(700px 500px at 100% 110%, oklch(0.7 0.12 300 / 8%), transparent 70%)",
        }}
      />

      <Sidebar
        active={active}
        onSelect={setActive}
        className="enter-left hidden w-[220px] shrink-0 md:flex"
      />

      {/* mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <Sidebar
            active={active}
            onSelect={(l) => {
              setActive(l);
              setDrawerOpen(false);
            }}
            onClose={() => setDrawerOpen(false)}
            className="enter-left absolute left-0 top-0 flex h-full w-[260px]"
          />
        </div>
      )}

      <main className="relative flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/6 px-4 md:px-5">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDrawerOpen(true)}
              className="grid size-9 place-items-center rounded-lg text-muted-foreground transition hover:bg-white/5 hover:text-foreground md:hidden"
              aria-label="Open menu"
            >
              <Menu className="size-4" />
            </button>
            <button className="diamond-panel flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground/90 transition hover:brightness-125">
              <Sparkles className="size-3.5 text-indigo-300" />
              <span className="font-medium tracking-tight">NeuralBot 4.0</span>
              <ChevronDown className="size-3.5 text-muted-foreground" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              className="diamond-panel grid size-9 place-items-center rounded-full text-muted-foreground transition hover:text-foreground"
              aria-label="Network"
            >
              <Globe className="size-4" />
            </button>
            <div className="diamond-panel flex items-center gap-2 rounded-full px-3 py-1.5 text-xs text-foreground/80">
              <span className="size-4 rounded-full bg-gradient-to-br from-indigo-400 to-fuchsia-500" />
              <span className="hidden sm:inline">29sAdp…DaKt</span>
              <span className="sm:hidden">Wallet</span>
            </div>
            {hasChat && (
              <button
                onClick={() => setMessages([])}
                className="hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-muted-foreground transition hover:bg-white/5 hover:text-foreground sm:flex"
              >
                <Trash2 className="size-3.5" /> Clear
              </button>
            )}
          </div>
        </header>

        {/* Right icon rail */}
        <div className="absolute right-4 top-1/2 z-10 hidden -translate-y-1/2 flex-col gap-2 lg:flex">
          {[Bookmark, Copy, Info].map((Icon, i) => (
            <button
              key={i}
              className="diamond-panel grid size-9 place-items-center rounded-full text-muted-foreground transition hover:text-foreground"
            >
              <Icon className="size-4" />
            </button>
          ))}
        </div>

        {/* Body */}
        {hasChat ? (
          <div ref={scrollRef} className="no-scrollbar flex-1 overflow-y-auto px-4 py-6">
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
              {messages.map((m) => {
                const text = m.parts
                  .map((p) => (p.type === "text" ? p.text : ""))
                  .join("");
                return (
                  <div
                    key={m.id}
                    className={cn(
                      "enter-up flex",
                      m.role === "user" ? "justify-end" : "justify-start",
                    )}
                  >
                    {m.role === "user" ? (
                      <div className="max-w-[85%] rounded-2xl bg-primary px-4 py-2.5 text-sm leading-relaxed text-primary-foreground">
                        {text}
                      </div>
                    ) : (
                      <div className="max-w-[90%] whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                        {text}
                      </div>
                    )}
                  </div>
                );
              })}
              {status === "submitted" && (
                <div className="animate-pulse text-sm text-muted-foreground">Thinking…</div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center px-4">
            <div className="enter-pop">
              <AgentOrb />
            </div>
            <div className="enter-up mt-10 text-center" style={{ animationDelay: "160ms" }}>
              <p className="text-[22px] font-normal tracking-tight text-foreground/75">
                Let&apos;s get started.
              </p>
              <p className="mt-1 text-[22px] tracking-tight text-foreground/75">
                How Can I assist{" "}
                <span className="font-semibold text-indigo-400">You Today?</span>
              </p>
            </div>
          </div>
        )}

        {/* Prompt input */}
        <div className="enter-up shrink-0 px-4 pb-4" style={{ animationDelay: "240ms" }}>
          <div className="diamond-panel prompt-glow mx-auto w-full max-w-[680px] rounded-3xl p-4">
            <div className="flex items-start gap-2">
              <Sparkles className="mt-1.5 size-4 shrink-0 text-indigo-400" />
              <textarea
                ref={textareaRef}
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    submit(input);
                  }
                }}
                placeholder="Ask me anything..."
                className="min-h-10 w-full resize-none bg-transparent text-[15px] leading-relaxed text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
              />
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
                <button className="grid size-7 shrink-0 place-items-center rounded-full border border-white/10 text-muted-foreground transition hover:border-white/25 hover:text-foreground">
                  <Plus className="size-3.5" />
                </button>
                {CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    onClick={() => submit(chip.label)}
                    className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-xs text-muted-foreground transition hover:border-white/25 hover:text-foreground"
                  >
                    <chip.icon className={cn("size-3.5", chip.tone)} />
                    <span className="hidden sm:inline">{chip.label}</span>
                  </button>
                ))}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  className="grid size-7 place-items-center rounded-full text-muted-foreground transition hover:text-foreground"
                  aria-label="Voice input"
                >
                  <Mic className="size-4" />
                </button>
                <button
                  onClick={() => submit(input)}
                  disabled={!input.trim() || busy}
                  aria-label="Send"
                  className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground transition hover:scale-105 hover:brightness-110 active:scale-95 disabled:pointer-events-none disabled:opacity-40"
                >
                  <ArrowUp className="size-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="mx-auto mt-3 flex w-full max-w-[680px] items-center justify-between px-1 text-[11px] text-muted-foreground/50">
            <span>© 2026 Nexa. All rights reserved.</span>
            <a href="#" className="transition hover:text-foreground/70 hover:underline">
              Contact us
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}

function Sidebar({
  active,
  onSelect,
  onClose,
  className,
}: {
  active: string;
  onSelect: (label: string) => void;
  onClose?: () => void;
  className?: string;
}) {
  return (
    <aside
      className={cn(
        "z-50 flex-col border-r border-white/6 bg-sidebar/95 backdrop-blur-xl",
        className,
      )}
    >
      <div className="flex h-14 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-fuchsia-500 shadow-lg shadow-indigo-500/30">
            <Sparkles className="size-3.5 text-white" />
          </span>
          <span className="text-base font-semibold tracking-tight">Nexa</span>
        </div>
        {onClose ? (
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="size-4" />
          </button>
        ) : (
          <Grid2x2 className="size-4 text-muted-foreground" />
        )}
      </div>

      <nav className="mt-3 flex flex-col gap-1 pr-3">
        {NAV.map((item) => {
          const isActive = item.label === active;
          return (
            <button
              key={item.label}
              onClick={() => onSelect(item.label)}
              className={cn(
                "flex h-12 items-center gap-3 rounded-r-lg px-3 text-sm transition-all duration-150",
                isActive
                  ? "pill-active font-medium"
                  : "text-muted-foreground hover:bg-white/[0.05] hover:text-foreground/80",
              )}
            >
              <item.icon className="size-4" />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto p-3">
        <div className="diamond-panel flex items-center gap-3 rounded-xl p-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-500/30 to-fuchsia-500/30 text-indigo-300">
            <Target className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight text-foreground">
              Activate Super
            </p>
            <p className="truncate text-[11px] text-muted-foreground/70">
              Unlock all features
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
