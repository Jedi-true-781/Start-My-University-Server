import { route, json } from "@/lib/http";
import { AI_MODEL, aiConfigured, PERSONAS } from "@/lib/ai";

export const GET = route({}, async () =>
  json({
    configured: aiConfigured(),
    model: AI_MODEL,
    personas: Object.entries(PERSONAS).map(([id, p]) => ({ id, name: p.name })),
  }),
);
