import { useChat } from "@ai-sdk/react";
import { createFileRoute } from "@tanstack/react-router";
import { DefaultChatTransport } from "ai";
import {
  ArrowUp,
  Calendar,
  Globe,
  HardDrive,
  Mail,
  Menu,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";

import { AgentOrb } from "@/components/nexa/agent-orb";
import { Thinking } from "@/components/agentic/thinking";
import { ToolActivity, type ToolState } from "@/components/agentic/tool-activity";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Agentic AI — Live agent for Gmail, Calendar, Drive & the web" },
      {
        name: "description",
        content:
          "Agentic AI is a personal operations agent with live tool access to Gmail, Google Calendar, Google Drive and real-time web search.",
      },
      {
        property: "og:title",
        content: "Agentic AI — Live agent for Gmail, Calendar, Drive & the web",
      },
      {
        property: "og:description",
        content:
          "A personal operations agent with live tool access to Gmail, Google Calendar, Google Drive and real-time web search.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

type Workspace = { label: string; icon: typeof Mail; tone: string; prompts: string[] };

const WORKSPACES: Workspace[] = [
  {
    label: "Intelligence",
    icon: Sparkles,
    tone: "text-indigo-300",
    prompts: [
      "Summarize my unread emails",
      "What's on my calendar today?",
      "Find my latest doc in Drive",
      "Latest AI news right now",
    ],
  },
  {
    label: "Mail",
    icon: Mail,
    tone: "text-amber-300",
    prompts: [
      "Summarize my unread emails",
      "Anything urgent in my inbox?",
      "Draft a reply to my latest email",
    ],
  },
  {
    label: "Calendar",
    icon: Calendar,
    tone: "text-sky-300",
    prompts: [
      "What's on my calendar today?",
      "Find a free hour tomorrow",
      "What does my week look like?",
    ],
  },
  {
    label: "Drive",
    icon: HardDrive,
    tone: "text-emerald-300",
    prompts: [
      "Find my latest doc in Drive",
      "Search Drive for meeting notes",
      "Summarize my most recent document",
    ],
  },
  {
    label: "Web",
    icon: Globe,
    tone: "text-fuchsia-300",
    prompts: [
      "Latest AI news right now",
      "What happened in tech today?",
      "Search the web for current market news",
    ],
  },
];

const CHANNELS = [
  { label: "Gmail", icon: Mail, tone: "text-amber-300" },
  { label: "Calendar", icon: Calendar, tone: "text-sky-300" },
  { label: "Drive", icon: HardDrive, tone: "text-emerald-300" },
  { label: "Web search", icon: Globe, tone: "text-fuchsia-300" },
];

function Dashboard() {
  const [active, setActive] = useState("Intelligence");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const transport = useMemo(() => new DefaultChatTransport({ api: "/api/chat" }), []);
  const { messages, sendMessage, status, setMessages, stop } = useChat({
    transport,
    onError: (error) => toast.error(error.message || "The agent hit an error"),
  });

  const busy = status === "submitted" || status === "streaming";
  const workspace = WORKSPACES.find((w) => w.label === active) ?? WORKSPACES[0];
  const hasChat = messages.length > 0;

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

  const lastMessage = messages[messages.length - 1];
  const waiting =
    busy &&
    (!lastMessage ||
      lastMessage.role === "user" ||
      !lastMessage.parts.some((p) => p.type === "text" && p.text.length > 0));

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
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
        className="enter-left hidden w-[224px] shrink-0 md:flex"
      />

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
            className="enter-left absolute left-0 top-0 flex h-full w-[264px]"
          />
        </div>
      )}

      <main className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/6 px-4 md:px-5">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDrawerOpen(true)}
              className="grid size-9 place-items-center rounded-lg text-muted-foreground transition hover:bg-white/5 hover:text-foreground md:hidden"
              aria-label="Open menu"
            >
              <Menu className="size-4" />
            </button>
            <div className="diamond-panel flex items-center gap-2 rounded-full px-3 py-1.5 text-sm text-foreground/90">
              <Sparkles className="size-3.5 text-indigo-300" />
              <span className="font-medium tracking-tight">Agentic AI</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-1.5 rounded-full border border-white/8 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground sm:flex">
              <span className="size-1.5 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_oklch(0.8_0.17_155)]" />
              4 channels live
            </div>
            {hasChat && (
              <button
                onClick={() => setMessages([])}
                className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-muted-foreground transition hover:bg-white/5 hover:text-foreground"
              >
                <Trash2 className="size-3.5" /> Clear
              </button>
            )}
          </div>
        </header>

        {hasChat ? (
          <div ref={scrollRef} className="no-scrollbar flex-1 overflow-y-auto px-4 py-6">
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
              {messages.map((m) => (
                <div key={m.id} className="flex flex-col gap-2.5">
                  {m.parts.map((part, i) => {
                    if (part.type === "text") {
                      if (!part.text) return null;
                      return m.role === "user" ? (
                        <div key={i} className="enter-up flex justify-end">
                          <div className="max-w-[85%] rounded-2xl bg-primary px-4 py-2.5 text-sm leading-relaxed text-primary-foreground">
                            {part.text}
                          </div>
                        </div>
                      ) : (
                        <div
                          key={i}
                          className="md-body enter-up max-w-[92%] text-sm leading-relaxed text-foreground/90"
                        >
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{part.text}</ReactMarkdown>
                        </div>
                      );
                    }

                    if (part.type === "dynamic-tool" || part.type.startsWith("tool-")) {
                      const p = part as unknown as {
                        type: string;
                        toolName?: string;
                        state: ToolState;
                        input?: unknown;
                        output?: unknown;
                        errorText?: string;
                      };
                      return (
                        <ToolActivity
                          key={i}
                          toolName={p.toolName ?? p.type.replace(/^tool-/, "")}
                          state={p.state}
                          input={p.input}
                          output={p.output}
                          errorText={p.errorText}
                        />
                      );
                    }

                    return null;
                  })}
                </div>
              ))}
              {waiting && <Thinking />}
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
                How can I assist <span className="font-semibold text-indigo-400">you today?</span>
              </p>
            </div>
          </div>
        )}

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
                {workspace.prompts.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => submit(prompt)}
                    disabled={busy}
                    className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-xs text-muted-foreground transition hover:border-white/25 hover:text-foreground disabled:opacity-40"
                  >
                    <workspace.icon className={cn("size-3.5", workspace.tone)} />
                    <span className="hidden sm:inline">{prompt}</span>
                  </button>
                ))}
              </div>

              {busy ? (
                <button
                  onClick={() => stop()}
                  aria-label="Stop"
                  className="grid size-8 shrink-0 place-items-center rounded-full border border-white/15 text-foreground transition hover:bg-white/5 active:scale-95"
                >
                  <Square className="size-3 fill-current" />
                </button>
              ) : (
                <button
                  onClick={() => submit(input)}
                  disabled={!input.trim()}
                  aria-label="Send"
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition hover:scale-105 hover:brightness-110 active:scale-95 disabled:pointer-events-none disabled:opacity-40"
                >
                  <ArrowUp className="size-4" />
                </button>
              )}
            </div>
          </div>

          <div className="mx-auto mt-3 flex w-full max-w-[680px] items-center justify-between px-1 text-[11px] text-muted-foreground/50">
            <span>© 2026 Agentic AI. All rights reserved.</span>
            <span>Live tools · no hallucinations</span>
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
          <span className="text-base font-semibold tracking-tight">Agentic AI</span>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      <nav className="mt-3 flex flex-col gap-1 pr-3">
        {WORKSPACES.map((item) => {
          const isActive = item.label === active;
          return (
            <button
              key={item.label}
              onClick={() => onSelect(item.label)}
              className={cn(
                "flex h-11 items-center gap-3 rounded-r-lg px-3 text-sm transition-all duration-150",
                isActive
                  ? "pill-active font-medium"
                  : "text-muted-foreground hover:bg-white/[0.05] hover:text-foreground/80",
              )}
            >
              <item.icon className={cn("size-4", isActive && item.tone)} />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto p-3">
        <div className="hud-card rounded-xl p-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground/70">
            Channels
          </p>
          <ul className="mt-2 flex flex-col gap-2">
            {CHANNELS.map((c) => (
              <li key={c.label} className="flex items-center gap-2 text-xs text-foreground/80">
                <c.icon className={cn("size-3.5", c.tone)} />
                <span className="flex-1 truncate">{c.label}</span>
                <span className="size-1.5 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_6px_oklch(0.8_0.17_155)]" />
              </li>
            ))}
          </ul>
          <p className="mt-2.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-emerald-300/80">
            connection established
          </p>
        </div>
      </div>
    </aside>
  );
}
