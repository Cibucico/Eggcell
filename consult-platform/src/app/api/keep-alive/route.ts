import { connection } from "next/server";
import { createPublicClient } from "@/lib/supabase/server";

/**
 * Called once a day by a Vercel cron job (see vercel.json). Free Supabase
 * projects pause after a week without database activity, and most pages are
 * cached, so a quiet week could otherwise take sign-in offline.
 */
export async function GET(request: Request) {
  await connection();
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const { error } = await createPublicClient().from("services").select("id").limit(1);
  if (error) return Response.json({ ok: false }, { status: 503 });
  return Response.json({ ok: true });
}
