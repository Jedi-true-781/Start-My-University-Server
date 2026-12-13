import { route, parseBody, json } from "@/lib/http";
import { getPrefs, prefsSchema, savePrefs } from "@/lib/prefs";

export const GET = route({}, async (_req, { user }) => json({ prefs: getPrefs(user.id) }));

export const PUT = route({ limit: [60, 60_000] }, async (req, { user }) => {
  const prefs = await parseBody(req, prefsSchema);
  savePrefs(user.id, prefs);
  return json({ prefs });
});
