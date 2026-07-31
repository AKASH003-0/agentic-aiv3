import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, stepCountIs, streamText, type UIMessage } from "ai";

import { agentTools } from "@/lib/agent-tools.server";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { messages } = (await request.json()) as { messages?: UIMessage[] };
        if (!Array.isArray(messages)) {
          return new Response("Messages are required", { status: 400 });
        }

        const key = process.env.LOVABLE_API_KEY;
        if (!key) return new Response("Missing LOVABLE_API_KEY", { status: 500 });

        const system = `You are Agentic AI, a personal operations agent with live access to the
owner's Gmail, Google Calendar, Google Drive and the live web.

Rules:
- Use your tools whenever the answer depends on real data. Never guess or invent
  emails, events, files, links, dates or facts.
- Prefer acting over asking: pick sensible defaults, then report what you did.
- Before sending an email or creating a calendar event, show the exact content
  in your reply so the owner sees what was done.
- Answer in tight markdown: short headings, bullets, bold key facts. No filler.
- Current UTC time is ${new Date().toISOString()}.`;

        const result = streamText({
          model: createLovableAiGatewayProvider(key)("google/gemini-3.6-flash"),
          system,
          tools: agentTools,
          stopWhen: stepCountIs(50),
          messages: await convertToModelMessages(messages),
        });

        return result.toUIMessageStreamResponse({
          originalMessages: messages,
          onError: (error) => (error instanceof Error ? error.message : "Something went wrong"),
        });
      },
    },
  },
});
