/** Client-safe metadata for the per-user Google connectors. No secrets here. */

export type GoogleConnectorId = "google_mail" | "google_calendar" | "google_drive";

export interface GoogleConnectorMeta {
  id: GoogleConnectorId;
  label: string;
  description: string;
  scopes: string[];
}

const IDENTITY_SCOPES = [
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
];

export const GOOGLE_CONNECTORS: GoogleConnectorMeta[] = [
  {
    id: "google_mail",
    label: "Gmail",
    description: "Read and summarize your inbox",
    scopes: [...IDENTITY_SCOPES, "https://www.googleapis.com/auth/gmail.readonly"],
  },
  {
    id: "google_calendar",
    label: "Google Calendar",
    description: "See your events and free time",
    scopes: [...IDENTITY_SCOPES, "https://www.googleapis.com/auth/calendar.readonly"],
  },
  {
    id: "google_drive",
    label: "Google Drive",
    description: "Search and summarize your files",
    scopes: [...IDENTITY_SCOPES, "https://www.googleapis.com/auth/drive.readonly"],
  },
];

export function isGoogleConnectorId(value: string): value is GoogleConnectorId {
  return GOOGLE_CONNECTORS.some((connector) => connector.id === value);
}

export function getGoogleConnector(id: GoogleConnectorId): GoogleConnectorMeta {
  const connector = GOOGLE_CONNECTORS.find((entry) => entry.id === id);
  if (!connector) throw new Error(`Unknown Google connector: ${id}`);
  return connector;
}