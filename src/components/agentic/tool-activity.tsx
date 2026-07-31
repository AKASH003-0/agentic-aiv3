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
import { useState } from "react";

import { cn } from "@/lib/utils";

export type ToolState =
  | "input-streaming"
  | "input-available"
  | "output-available"
  | "output-error";

type Meta = { label: string; icon: LucideIcon };

const TOOL_META: Record<string, Meta> = {
  gmail_search: { label: "Searching mail", icon: Mail },
  gmail_send: { label: "Sending mail", icon: Send },
  calendar_list_events: { label: "Reading calendar", icon: Calendar },
  calendar_create_event: { label: "Creating event", icon: CalendarPlus },
  drive_search: { label: "Searching Drive", icon: HardDrive },
  drive_read_file: { label: "Reading document", icon: FileText },
  web_search: { label: "Searching the web", icon: Globe },
};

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
    icon: Globe,
  };
  const done = state === "output-available";
  const failed = state === "output-error";
  const running = !done && !failed;
  const [open, setOpen] = useState(false);

  const Icon = meta.icon;
  const payload = done ? output : failed ? { error: errorText } : input;

  return (
    <div className="enter-up w-full max-w-[92%]">
      <button
        onClick={() => setOpen((v) => !v)}
        className="group flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left transition hover:bg-foreground/[0.04]"
      >
        {done ? (
          <Check className="size-3.5 shrink-0 text-accent" />
        ) : failed ? (
          <TriangleAlert className="size-3.5 shrink-0 text-destructive" />
        ) : (
          <Icon className="size-3.5 shrink-0 text-muted-foreground" />
        )}
        <span
          className={cn(
            "truncate text-xs",
            failed ? "text-destructive" : done ? "text-muted-foreground" : "text-foreground/80",
          )}
        >
          {failed ? `${meta.label} failed` : meta.label}
        </span>
        <ChevronRight
          className={cn(
            "size-3 shrink-0 text-muted-foreground/50 transition-transform",
            open && "rotate-90",
          )}
        />
      </button>

      <div
        className={cn(
          "mx-1.5 mt-1 h-px rounded-full",
          running ? "trace-run bg-border" : failed ? "bg-destructive/40" : "bg-border",
        )}
      />

      {open && (
        <pre className="no-scrollbar mt-2 max-h-52 overflow-auto rounded-lg border border-border bg-background/60 p-2.5 font-mono text-[10.5px] leading-relaxed text-muted-foreground">
          {JSON.stringify(payload ?? {}, null, 2)}
        </pre>
      )}
    </div>
  );
}
