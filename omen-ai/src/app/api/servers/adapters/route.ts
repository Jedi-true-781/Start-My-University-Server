import { route, json } from "@/lib/http";
import { ADAPTER_OPTIONS } from "@/lib/servers";

export const GET = route({}, async () => json({ adapters: ADAPTER_OPTIONS }));
