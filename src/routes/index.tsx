import { useChat } from "@ai-sdk/react";
import { createFileRoute } from "@tanstack/react-router";
import { DefaultChatTransport } from "ai";
import { ArrowUp, Menu, Orbit, Plus, Square, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";

import { Thinking } from "@/components/agentic/thinking";
import { ToolActivity, type ToolState } from "@/components/agentic/tool-activity";
import { AgentOrb } from "@/components/nexa/agent-orb";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Orbit Agent — AI agent for mail, calendar, drive & the web" },
      {
        name: "description",
        content:
          "Orbit Agent is an autonomous AI agent with live tool access to your mail, calendar, drive and real-time web search.",
      },
      {
        property: "og:title",
        content: "Orbit Agent — AI agent for mail, calendar, drive & the web",
      },
      {
        property: "og:description",
        content:
          "An autonomous AI agent with live tool access to your mail, calendar, drive and real-time web search.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AgentPage,
});

const ACCOUNT_EMAIL = "ash31129@gmail.com";

function AgentPage() {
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
  const hasChat = messages.length > 0;

  const history = messages
    .filter((m) => m.role === "user")
    .map((m) => ({
      id: m.id,
      title:
        m.parts
          .map((p) => (p.type === "text" ? p.text : ""))
          .join(" ")
          .trim()
          .slice(0, 60) || "Untitled",
    }));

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

  const sidebar = (onNavigate?: () => void, onClose?: () => void) => (
    <ChatHistory
      history={history}
      email={ACCOUNT_EMAIL}
      onNew={() => {
        setMessages([]);
        setInput("");
        onNavigate?.();
        textareaRef.current?.focus();
      }}
      onJump={(id) => {
        document.getElementById(`msg-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
        onNavigate?.();
      }}
      onClose={onClose}
    />
  );

  return (
    <div className="relative flex h-screen w-full overflow-hidden bg-background text-foreground">
      <div
        className="pointer-events-none fixed inset-0"
        aria-hidden
        style={{
          background:
            "radial-gradient(1100px 620px at 20% -12%, oklch(0.44 0.11 268 / 30%), transparent 70%), radial-gradient(800px 560px at 100% 112%, oklch(0.5 0.08 240 / 18%), transparent 70%)",
        }}
      />
      <div className="starfield pointer-events-none fixed inset-0" aria-hidden />

      <aside className="enter-left relative z-10 hidden w-[248px] shrink-0 border-r border-border/70 bg-sidebar/70 backdrop-blur-xl md:flex">
        {sidebar()}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-background/70 backdrop-blur-sm"
          />
          <aside className="enter-left absolute left-0 top-0 flex h-full w-[272px] border-r border-border bg-sidebar">
            {sidebar(() => setDrawerOpen(false), () => setDrawerOpen(false))}
          </aside>
        </div>
      )}

      <main className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border/70 px-4 md:px-6">
          <button
            onClick={() => setDrawerOpen(true)}
            className="grid size-9 place-items-center rounded-lg text-muted-foreground transition hover:bg-foreground/5 hover:text-foreground md:hidden"
            aria-label="Open menu"
          >
            <Menu className="size-4" />
          </button>
          <h1 className="text-sm font-medium tracking-tight text-foreground/85">Orbit Agent</h1>
          <span className="ml-auto text-[11px] text-muted-foreground">{ACCOUNT_EMAIL}</span>
        </header>

        {hasChat ? (
          <div ref={scrollRef} className="no-scrollbar flex-1 overflow-y-auto px-4 py-8">
            <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
              {messages.map((m) => (
                <div key={m.id} id={`msg-${m.id}`} className="flex flex-col gap-2.5">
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
            <p
              className="enter-up mt-10 text-center text-[21px] leading-snug tracking-tight text-foreground/70"
              style={{ animationDelay: "140ms" }}
            >
              Your agent is in orbit.
              <br />
              <span className="text-foreground/90">What should it work on?</span>
            </p>
          </div>
        )}

        <div className="enter-up shrink-0 px-4 pb-6" style={{ animationDelay: "220ms" }}>
          <div className="diamond-panel prompt-glow mx-auto w-full max-w-[680px] rounded-2xl p-3">
            <div className="flex items-end gap-2">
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
                placeholder="Ask your agent anything…"
                className="min-h-11 w-full resize-none bg-transparent px-2 py-1 text-[15px] leading-relaxed text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
              />
              {busy ? (
                <button
                  onClick={() => stop()}
                  aria-label="Stop"
                  className="grid size-9 shrink-0 place-items-center rounded-full border border-border text-foreground transition hover:bg-foreground/5 active:scale-95"
                >
                  <Square className="size-3 fill-current" />
                </button>
              ) : (
                <button
                  onClick={() => submit(input)}
                  disabled={!input.trim()}
                  aria-label="Send"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition duration-200 hover:brightness-110 active:scale-95 disabled:pointer-events-none disabled:opacity-40"
                >
                  <ArrowUp className="size-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function ChatHistory({
  history,
  email,
  onNew,
  onJump,
  onClose,
}: {
  history: { id: string; title: string }[];
  email: string;
  onNew: () => void;
  onJump: (id: string) => void;
  onClose?: () => void;
}) {
  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex h-14 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <Orbit className="size-4 text-accent" />
          <span className="text-sm font-semibold tracking-tight">Orbit Agent</span>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="text-muted-foreground transition hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      <div className="px-3">
        <button
          onClick={onNew}
          className="flex h-9 w-full items-center gap-2 rounded-lg border border-border/80 px-3 text-sm text-foreground/85 transition duration-200 hover:border-border hover:bg-foreground/5"
        >
          <Plus className="size-3.5" /> New chat
        </button>
      </div>

      <p className="px-4 pb-2 pt-5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground/70">
        Chat history
      </p>

      <nav className="no-scrollbar flex-1 overflow-y-auto px-2 pb-4">
        {history.length === 0 ? (
          <p className="px-2 text-xs leading-relaxed text-muted-foreground/60">
            No messages yet.
          </p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {history.map((h) => (
              <li key={h.id}>
                <button
                  onClick={() => onJump(h.id)}
                  className={cn(
                    "w-full truncate rounded-lg px-2.5 py-2 text-left text-[13px] text-muted-foreground",
                    "transition duration-200 hover:bg-foreground/5 hover:text-foreground",
                  )}
                >
                  {h.title}
                </button>
              </li>
            ))}
          </ul>
        )}
      </nav>

      <div className="border-t border-border/70 px-4 py-3">
        <p className="truncate text-xs text-foreground/80">{email}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground/70">Connected</p>
      </div>
    </div>
  );
}
