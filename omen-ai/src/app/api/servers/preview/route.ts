import { z } from "zod";
import { route, json, parseBody } from "@/lib/http";
import { ADAPTERS, queryAddress } from "@/lib/servers";

const schema = z.object({
  address: z.string().trim().min(1).max(260),
  adapter: z.string().refine((a) => a === "auto" || a in ADAPTERS).default("auto"),
});

/** Query a server without saving it (used by the "Add server" dialog). */
export const POST = route({ limit: [30, 60_000] }, async (req) => {
  const b = await parseBody(req, schema);
  return json(await queryAddress(b.address, b.adapter));
});
