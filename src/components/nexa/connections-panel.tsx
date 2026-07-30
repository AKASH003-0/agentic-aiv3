import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Calendar, Check, HardDrive, Loader2, Mail } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { runConnectPopup } from "@/lib/app-user-connector-client";
import {
  disconnectGoogleConnector,
  getGoogleConnectionStatus,
  startGoogleConnect,
} from "@/lib/google-connections.functions";
import { GOOGLE_CONNECTORS, type GoogleConnectorId } from "@/lib/google-connectors";
import { cn } from "@/lib/utils";

const ICONS: Record<GoogleConnectorId, typeof Mail> = {
  google_mail: Mail,
  google_calendar: Calendar,
  google_drive: HardDrive,
};

const TONES: Record<GoogleConnectorId, string> = {
  google_mail: "text-amber-300",
  google_calendar: "text-sky-300",
  google_drive: "text-emerald-300",
};

export function ConnectionsPanel({ signedIn }: { signedIn: boolean }) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<GoogleConnectorId | null>(null);

  const status = useQuery({
    queryKey: ["google-connections"],
    queryFn: () => getGoogleConnectionStatus(),
    enabled: signedIn,
  });

  const connected = new Set(status.data?.connected ?? []);

  const disconnect = useMutation({
    mutationFn: (connectorId: GoogleConnectorId) =>
      disconnectGoogleConnector({ data: { connectorId } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["google-connections"] }),
    onError: () => toast.error("Could not disconnect that account."),
  });

  const connect = async (connectorId: GoogleConnectorId, label: string) => {
    setPending(connectorId);
    try {
      await runConnectPopup(connectorId, async () => {
        const { authorizationUrl } = await startGoogleConnect({ data: { connectorId } });
        return authorizationUrl;
      });
      await queryClient.invalidateQueries({ queryKey: ["google-connections"] });
      toast.success(`${label} connected.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `Could not connect ${label}.`);
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="diamond-panel rounded-xl p-3">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
        Your accounts
      </p>

      {!signedIn && (
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          <Link to="/auth" className="text-indigo-300 underline-offset-2 hover:underline">
            Sign in
          </Link>{" "}
          to authorize your own Gmail, Calendar and Drive.
        </p>
      )}

      <div className="mt-2 flex flex-col gap-1.5">
        {GOOGLE_CONNECTORS.map((connector) => {
          const Icon = ICONS[connector.id];
          const isConnected = connected.has(connector.id);
          const isBusy =
            pending === connector.id ||
            (disconnect.isPending && disconnect.variables === connector.id);

          return (
            <div key={connector.id} className="flex items-center gap-2 text-xs">
              <Icon className={cn("size-3.5 shrink-0", TONES[connector.id])} />
              <span className="min-w-0 flex-1 truncate text-foreground/80">{connector.label}</span>
              {isBusy ? (
                <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
              ) : isConnected ? (
                <button
                  onClick={() => disconnect.mutate(connector.id)}
                  className="group flex items-center gap-1 text-[11px] text-emerald-300"
                  title="Disconnect"
                >
                  <Check className="size-3.5" />
                  <span className="hidden group-hover:inline">Disconnect</span>
                  <span className="group-hover:hidden">Connected</span>
                </button>
              ) : (
                <button
                  onClick={() => connect(connector.id, connector.label)}
                  disabled={!signedIn}
                  className="rounded-full border border-white/12 px-2 py-0.5 text-[11px] text-muted-foreground transition hover:border-white/30 hover:text-foreground disabled:opacity-40"
                >
                  Connect
                </button>
              )}
            </div>
          );
        })}
      </div>

      <p className="mt-2.5 text-[10px] leading-relaxed text-muted-foreground/60">
        Read-only access. You can disconnect at any time.
      </p>
    </div>
  );
}