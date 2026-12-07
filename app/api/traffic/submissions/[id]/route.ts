import { hasTrafficAccess, sameOrigin } from "@/lib/traffic/auth";
import { ensureTrafficSchema, trafficDb } from "@/lib/traffic/db";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function DELETE(request: Request, { params }: Context) {
  if (!sameOrigin(request)) {
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  }
  if (!(await hasTrafficAccess())) {
    return Response.json({ error: "Sign in to delete submissions." }, { status: 401 });
  }

  const { id } = await params;
  if (!/^[1-9]\d{0,18}$/.test(id)) {
    return Response.json({ error: "Invalid submission." }, { status: 400 });
  }

  try {
    await ensureTrafficSchema();
    const sql = trafficDb();
    const deleted = await sql`DELETE FROM estimate_submissions WHERE id = ${id}::bigint RETURNING id`;
    if (deleted.length === 0) {
      return Response.json({ error: "Submission not found." }, { status: 404 });
    }
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (reason) {
    console.error("Could not delete estimate submission", reason);
    return Response.json({ error: "Could not delete this submission. Please try again." }, { status: 500 });
  }
}
