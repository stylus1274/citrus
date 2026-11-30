import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { ADMIN_EMAIL, newSession, sameOrigin, SESSION_COOKIE } from "@/lib/traffic/auth";
import { ensureTrafficSchema, trafficDb } from "@/lib/traffic/db";
import { verifyTrafficPassword } from "@/lib/traffic/password";

export const runtime = "nodejs";

function reply(message: string, status: number) {
  return NextResponse.json({ message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!sameOrigin(request) || request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return reply("Invalid request.", 403);
  }

  let email: string;
  let password: string;
  try {
    const payload = await request.json();
    email = typeof payload.email === "string" ? payload.email.trim().toLowerCase().slice(0, 200) : "";
    password = typeof payload.password === "string" ? payload.password : "";
    if (!email || !password || password.length > 256) return reply("Email or password is incorrect.", 401);
  } catch {
    return reply("Invalid request.", 400);
  }

  try {
    const secret = process.env.TRAFFIC_AUTH_SECRET;
    const passwordHash = process.env.TRAFFIC_PASSWORD_HASH;
    if (!secret || secret.length < 32 || !passwordHash) throw new Error("Traffic login is not configured.");

    await ensureTrafficSchema();
    const sql = trafficDb();
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const ipHash = createHmac("sha256", secret).update(ip).digest("hex");
    await sql`DELETE FROM traffic_login_attempts WHERE attempted_at < now() - interval '24 hours'`;
    const attempts = await sql`SELECT count(*)::int AS total FROM traffic_login_attempts
      WHERE ip_hash = ${ipHash} AND attempted_at > now() - interval '15 minutes'`;
    if (Number(attempts[0]?.total || 0) >= 5) return reply("Too many attempts. Try again in 15 minutes.", 429);

    const validPassword = await verifyTrafficPassword(password, passwordHash);
    if (email !== ADMIN_EMAIL.toLowerCase() || !validPassword) {
      await sql`INSERT INTO traffic_login_attempts (ip_hash) VALUES (${ipHash})`;
      return reply("Email or password is incorrect.", 401);
    }

    await sql`DELETE FROM traffic_login_attempts WHERE ip_hash = ${ipHash}`;
    const response = reply("Signed in.", 200);
    response.cookies.set(SESSION_COOKIE, newSession(), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    return response;
  } catch (error) {
    console.error("Traffic login failed", error);
    return reply("Sign-in is temporarily unavailable. Please try again shortly.", 503);
  }
}
