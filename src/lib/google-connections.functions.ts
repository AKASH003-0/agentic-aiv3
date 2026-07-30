import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getGoogleConnector, isGoogleConnectorId } from "@/lib/google-connectors";
import type { GoogleConnectorId } from "@/lib/google-connectors";

const GATEWAY_BASE_URL = "https://connector-gateway.lovable.dev";

function parseConnectorId(input: { connectorId: string }): { connectorId: GoogleConnectorId } {
  if (!input || !isGoogleConnectorId(input.connectorId)) {
    throw new Error("Unsupported connector");
  }
  return { connectorId: input.connectorId };
}

export const getGoogleConnectionStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { listConnectedConnectorIds } = await import("@/server/appUserConnections.server");
    return { connected: await listConnectedConnectorIds(context.userId) };
  });

export const startGoogleConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(parseConnectorId)
  .handler(async ({ data, context }) => {
    const connector = getGoogleConnector(data.connectorId);
    const envName = `${connector.id.toUpperCase()}_APP_USER_CONNECTOR_CLIENT_API_KEY`;
    const clientAPIKey = process.env[envName];
    if (!clientAPIKey) throw new Error(`${envName} is not set`);

    const request = getRequest();
    if (!request) throw new Error("OAuth must start from an app request.");
    const returnUrl = new URL("/oauth/google/return", request.url).toString();

    const { authorizeAppUserOAuth } = await import("@/integrations/lovable/appUserConnector");
    const { getConnectionKeyForUser } = await import("@/server/appUserConnections.server");

    // Reconnect: pass the stored key so the gateway can confirm ownership.
    const connectionAPIKey = await getConnectionKeyForUser(context.userId, connector.id);

    const { authorizationUrl } = await authorizeAppUserOAuth({
      gatewayBaseUrl: GATEWAY_BASE_URL,
      connectorId: connector.id,
      appUserId: context.userId,
      clientAPIKey,
      returnUrl,
      connectionAPIKey: connectionAPIKey ?? undefined,
      credentialsConfiguration: { scopes: connector.scopes },
    });

    return { authorizationUrl };
  });

export const completeGoogleConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { code: string }) => {
    if (!input?.code) throw new Error("Missing OAuth code");
    return { code: input.code };
  })
  .handler(async ({ data, context }) => {
    const { exchangeAppUserOAuthCode } = await import("@/integrations/lovable/appUserConnector");
    const { saveConnectionKeyForUser } = await import("@/server/appUserConnections.server");

    const { connectionAPIKey, connectorId } = await exchangeAppUserOAuthCode(
      GATEWAY_BASE_URL,
      data.code,
    );
    if (!isGoogleConnectorId(connectorId)) {
      throw new Error("OAuth completion returned an unexpected connector");
    }
    await saveConnectionKeyForUser(context.userId, connectorId, connectionAPIKey);
    return { ok: true, connectorId };
  });

export const disconnectGoogleConnector = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(parseConnectorId)
  .handler(async ({ data, context }) => {
    const { disconnectAppUser } = await import("@/integrations/lovable/appUserConnector");
    const { getConnectionKeyForUser, deleteConnectionForUser } = await import(
      "@/server/appUserConnections.server"
    );

    const connectionAPIKey = await getConnectionKeyForUser(context.userId, data.connectorId);
    if (connectionAPIKey) {
      await disconnectAppUser({
        gatewayBaseUrl: GATEWAY_BASE_URL,
        connectionAPIKey,
        connectorId: data.connectorId,
      });
    }
    await deleteConnectionForUser(context.userId, data.connectorId);
    return { ok: true };
  });