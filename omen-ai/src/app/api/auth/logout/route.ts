import { route, json } from "@/lib/http";
import { destroySession } from "@/lib/auth";

export const POST = route({ auth: false }, async () => {
  await destroySession();
  return json({ ok: true });
});
