import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = db.prepare("SELECT avatar, avatar_type FROM users WHERE id = ?").get(id) as
    | { avatar: Buffer | null; avatar_type: string | null }
    | undefined;
  if (!row?.avatar || !row.avatar_type) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(row.avatar), {
    headers: {
      "Content-Type": row.avatar_type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
