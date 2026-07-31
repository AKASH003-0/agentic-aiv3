import { tool } from "ai";
import { z } from "zod";

const GATEWAY = "https://connector-gateway.lovable.dev";

type Connector = "google_mail" | "google_calendar" | "google_drive";

const KEY_ENV: Record<Connector, string> = {
  google_mail: "GOOGLE_MAIL_API_KEY",
  google_calendar: "GOOGLE_CALENDAR_API_KEY",
  google_drive: "GOOGLE_DRIVE_API_KEY",
};

async function gateway(
  connector: Connector,
  path: string,
  init: { method?: string; body?: unknown; raw?: boolean } = {},
) {
  const lovableKey = process.env.LOVABLE_API_KEY;
  const connKey = process.env[KEY_ENV[connector]];
  if (!lovableKey) throw new Error("Missing LOVABLE_API_KEY");
  if (!connKey) throw new Error(`${connector} is not connected`);

  const res = await fetch(`${GATEWAY}/${connector}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": connKey,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${connector} request failed [${res.status}]: ${text.slice(0, 400)}`);
  }
  return init.raw ? await res.text() : await res.json();
}

function b64urlDecode(data: string) {
  try {
    const bin = atob(data.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return "";
  }
}

function b64urlEncode(text: string) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

type GmailPart = { mimeType?: string; body?: { data?: string }; parts?: GmailPart[] };

function extractBody(payload: GmailPart | undefined): string {
  if (!payload) return "";
  if (payload.mimeType === "text/plain" && payload.body?.data) return b64urlDecode(payload.body.data);
  for (const part of payload.parts ?? []) {
    const found = extractBody(part);
    if (found) return found;
  }
  if (payload.body?.data) return b64urlDecode(payload.body.data).replace(/<[^>]+>/g, " ");
  return "";
}

function header(headers: { name: string; value: string }[] | undefined, name: string) {
  return headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? "";
}

export const agentTools = {
  gmail_search: tool({
    description:
      "Search or list emails in the connected Gmail inbox. Returns sender, subject, date, snippet and a text preview.",
    inputSchema: z.object({
      query: z
        .string()
        .describe("Gmail search syntax, e.g. 'is:unread', 'from:sam@x.com', 'newer_than:2d'")
        .optional(),
      maxResults: z.number().describe("How many messages to fetch, default 8").optional(),
    }),
    execute: async ({ query, maxResults }) => {
      const limit = Math.min(Math.max(maxResults ?? 8, 1), 20);
      const params = new URLSearchParams({ maxResults: String(limit) });
      if (query) params.set("q", query);
      const list = (await gateway(
        "google_mail",
        `/gmail/v1/users/me/messages?${params.toString()}`,
      )) as { messages?: { id: string }[] };

      const messages = await Promise.all(
        (list.messages ?? []).slice(0, limit).map(async ({ id }) => {
          const msg = (await gateway(
            "google_mail",
            `/gmail/v1/users/me/messages/${id}?format=full`,
          )) as {
            id: string;
            snippet?: string;
            labelIds?: string[];
            payload?: GmailPart & { headers?: { name: string; value: string }[] };
          };
          return {
            id: msg.id,
            from: header(msg.payload?.headers, "From"),
            subject: header(msg.payload?.headers, "Subject"),
            date: header(msg.payload?.headers, "Date"),
            unread: msg.labelIds?.includes("UNREAD") ?? false,
            snippet: msg.snippet ?? "",
            body: extractBody(msg.payload).slice(0, 1200),
          };
        }),
      );
      return { count: messages.length, messages };
    },
  }),

  gmail_send: tool({
    description: "Send an email from the connected Gmail account.",
    inputSchema: z.object({
      to: z.string().describe("Recipient email address, comma separated for several"),
      subject: z.string(),
      body: z.string().describe("Plain text body"),
      cc: z.string().optional(),
    }),
    execute: async ({ to, subject, body, cc }) => {
      const lines = [
        `To: ${to}`,
        ...(cc ? [`Cc: ${cc}`] : []),
        `Subject: ${subject}`,
        'Content-Type: text/plain; charset="UTF-8"',
        "",
        body,
      ];
      const sent = (await gateway("google_mail", "/gmail/v1/users/me/messages/send", {
        method: "POST",
        body: { raw: b64urlEncode(lines.join("\r\n")) },
      })) as { id: string };
      return { sent: true, id: sent.id, to, subject };
    },
  }),

  calendar_list_events: tool({
    description: "List events from the connected Google Calendar within a time range.",
    inputSchema: z.object({
      timeMin: z.string().describe("ISO datetime lower bound").optional(),
      timeMax: z.string().describe("ISO datetime upper bound").optional(),
      maxResults: z.number().optional(),
      calendarId: z.string().describe("Defaults to 'primary'").optional(),
    }),
    execute: async ({ timeMin, timeMax, maxResults, calendarId }) => {
      const params = new URLSearchParams({
        singleEvents: "true",
        orderBy: "startTime",
        maxResults: String(Math.min(Math.max(maxResults ?? 10, 1), 30)),
        timeMin: timeMin ?? new Date().toISOString(),
      });
      if (timeMax) params.set("timeMax", timeMax);
      const data = (await gateway(
        "google_calendar",
        `/calendar/v3/calendars/${encodeURIComponent(calendarId ?? "primary")}/events?${params.toString()}`,
      )) as {
        items?: {
          id: string;
          summary?: string;
          location?: string;
          description?: string;
          start?: { dateTime?: string; date?: string };
          end?: { dateTime?: string; date?: string };
          attendees?: { email: string }[];
          hangoutLink?: string;
        }[];
      };
      const events = (data.items ?? []).map((e) => ({
        id: e.id,
        title: e.summary ?? "(no title)",
        start: e.start?.dateTime ?? e.start?.date,
        end: e.end?.dateTime ?? e.end?.date,
        location: e.location,
        attendees: e.attendees?.map((a) => a.email),
        meetLink: e.hangoutLink,
        description: e.description?.slice(0, 400),
      }));
      return { count: events.length, events };
    },
  }),

  calendar_create_event: tool({
    description: "Create an event on the connected Google Calendar.",
    inputSchema: z.object({
      title: z.string(),
      start: z.string().describe("ISO datetime with timezone offset"),
      end: z.string().describe("ISO datetime with timezone offset"),
      description: z.string().optional(),
      location: z.string().optional(),
      attendees: z.array(z.string()).describe("Attendee email addresses").optional(),
    }),
    execute: async ({ title, start, end, description, location, attendees }) => {
      const created = (await gateway("google_calendar", "/calendar/v3/calendars/primary/events", {
        method: "POST",
        body: {
          summary: title,
          description,
          location,
          start: { dateTime: start },
          end: { dateTime: end },
          attendees: attendees?.map((email) => ({ email })),
        },
      })) as { id: string; htmlLink?: string };
      return { created: true, id: created.id, link: created.htmlLink, title, start, end };
    },
  }),

  drive_search: tool({
    description: "Search files in the connected Google Drive.",
    inputSchema: z.object({
      query: z.string().describe("Text to match in file names").optional(),
      maxResults: z.number().optional(),
    }),
    execute: async ({ query, maxResults }) => {
      const params = new URLSearchParams({
        pageSize: String(Math.min(Math.max(maxResults ?? 10, 1), 30)),
        orderBy: "modifiedTime desc",
        fields: "files(id,name,mimeType,modifiedTime,size,webViewLink)",
        q: query
          ? `name contains '${query.replace(/'/g, "")}' and trashed = false`
          : "trashed = false",
      });
      const data = (await gateway("google_drive", `/drive/v3/files?${params.toString()}`)) as {
        files?: {
          id: string;
          name: string;
          mimeType: string;
          modifiedTime: string;
          webViewLink?: string;
        }[];
      };
      return { count: data.files?.length ?? 0, files: data.files ?? [] };
    },
  }),

  drive_read_file: tool({
    description:
      "Read the text content of a Drive file. Google Docs/Sheets/Slides are exported as text.",
    inputSchema: z.object({
      fileId: z.string(),
      mimeType: z.string().describe("The file's mimeType from drive_search").optional(),
    }),
    execute: async ({ fileId, mimeType }) => {
      const isGoogleDoc = (mimeType ?? "").startsWith("application/vnd.google-apps");
      const path = isGoogleDoc
        ? `/drive/v3/files/${fileId}/export?mimeType=text/plain`
        : `/drive/v3/files/${fileId}?alt=media`;
      const text = (await gateway("google_drive", path, { raw: true })) as string;
      return { fileId, content: text.slice(0, 8000) };
    },
  }),

  web_search: tool({
    description:
      "Search the live web for current information, news, prices or facts. Use whenever the answer depends on up-to-date information.",
    inputSchema: z.object({ query: z.string() }),
    execute: async ({ query }) => {
      const res = await fetch("https://html.duckduckgo.com/html/", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
        },
        body: new URLSearchParams({ q: query }).toString(),
      });
      if (!res.ok) throw new Error(`Web search failed [${res.status}]`);
      const html = await res.text();

      const strip = (s: string) =>
        s
          .replace(/<[^>]+>/g, "")
          .replace(/&amp;/g, "&")
          .replace(/&quot;/g, '"')
          .replace(/&#x27;/g, "'")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/\s+/g, " ")
          .trim();

      const results: { title: string; url: string; snippet: string }[] = [];
      const re =
        /result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>([\s\S]*?result__snippet[^>]*>([\s\S]*?)<\/a>)?/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(html)) && results.length < 8) {
        let url = m[1];
        const uddg = /uddg=([^&]+)/.exec(url);
        if (uddg) url = decodeURIComponent(uddg[1]);
        if (!url.startsWith("http")) continue;
        results.push({ title: strip(m[2]), url, snippet: strip(m[4] ?? "").slice(0, 280) });
      }
      return { query, count: results.length, results };
    },
  }),
};
