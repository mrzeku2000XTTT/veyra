import { createFileRoute } from "@tanstack/react-router";
import { AGENT_INSTRUCTIONS } from "@/content/agent-instructions";

export const Route = createFileRoute("/api/public-routes/agent-instructions")({
  server: {
    handlers: {
      GET: async () =>
        new Response(AGENT_INSTRUCTIONS, {
          headers: {
            "content-type": "text/markdown; charset=utf-8",
            "cache-control": "public, max-age=300",
          },
        }),
    },
  },
});