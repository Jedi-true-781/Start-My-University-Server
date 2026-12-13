import { route, json } from "@/lib/http";
import { toSessionUser } from "@/lib/auth";
import { getPrefs } from "@/lib/prefs";

export const GET = route({}, async (_req, { user }) => json({ user: toSessionUser(user), prefs: getPrefs(user.id) }));
