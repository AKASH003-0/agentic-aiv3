/** Browser-safe popup helper for the App User Connector OAuth round-trip. */

export function waitForOAuthCompletion(popup: Window, connectorId: string) {
  return new Promise<void>((resolve, reject) => {
    let poll: number | undefined;
    const cleanup = () => {
      window.removeEventListener("message", onMessage);
      if (poll !== undefined) window.clearInterval(poll);
    };
    const onMessage = (event: MessageEvent) => {
      const type = (event.data as { type?: string })?.type;
      if (
        event.origin !== window.location.origin ||
        event.source !== popup ||
        (event.data as { connectorId?: string })?.connectorId !== connectorId ||
        (type !== "appUserConnectorOAuthComplete" && type !== "appUserConnectorOAuthFailed")
      ) {
        return;
      }
      cleanup();
      if (type === "appUserConnectorOAuthComplete") {
        resolve();
        return;
      }
      popup.close();
      reject(new Error("Authorization failed."));
    };
    window.addEventListener("message", onMessage);
    poll = window.setInterval(() => {
      if (!popup.closed) return;
      cleanup();
      reject(new Error("The authorization window was closed before finishing."));
    }, 500);
  });
}

export async function runConnectPopup(
  connectorId: string,
  getAuthorizationUrl: () => Promise<string>,
) {
  const popup = window.open("", "lovable-oauth", "width=600,height=720");
  if (!popup) throw new Error("Popup blocked. Allow popups and try again.");
  try {
    const authorizationUrl = await getAuthorizationUrl();
    const completion = waitForOAuthCompletion(popup, connectorId);
    popup.location.href = authorizationUrl;
    await completion;
  } catch (error) {
    popup.close();
    throw error;
  }
}