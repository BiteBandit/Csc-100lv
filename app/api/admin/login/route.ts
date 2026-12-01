import { NextResponse } from "next/server";
import {
  createAdminToken,
  setAdminSession,
} from "@/lib/server/adminAuth";



// Basic per-process protection.
// This resets when the server restarts and is NOT a distributed limiter.
const attempts = new Map<string, { count: number; resetAt: number }>();

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      "unknown";

    const now = Date.now();
    const record = attempts.get(ip);

    if (record && record.resetAt > now && record.count >= 5) {
      return NextResponse.json(
        { error: "Too many attempts. Try again later." },
        { status: 429 }
      );
    }

    if (!record || record.resetAt <= now) {
      attempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    } else {
      record.count++;
    }

    const { passkey } = await request.json();

    const expected = process.env.ADMIN_PASSKEY;

    if (!expected) {
      return NextResponse.json(
        { error: "Admin authentication is not configured." },
        { status: 500 }
      );
    }

    if (
      typeof passkey !== "string" ||
      passkey.length === 0 ||
      passkey !== expected
    ) {
      return NextResponse.json(
        { error: "Incorrect admin passkey." },
        { status: 401 }
      );
    }

    attempts.delete(ip);

    const token = createAdminToken();

    await setAdminSession(token);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to sign in." },
      { status: 500 }
    );
  }
}