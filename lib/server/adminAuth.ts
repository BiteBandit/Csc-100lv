import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "cs100_admin_session";
const SESSION_DURATION = 60 * 60 * 4; // 4 hours

function getSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must be at least 32 characters.");
  }

  return secret;
}

function sign(payload: string) {
  return createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
}

export function createAdminToken() {
  const expiresAt = Date.now() + SESSION_DURATION * 1000;

  const payload = Buffer.from(
    JSON.stringify({ admin: true, exp: expiresAt })
  ).toString("base64url");

  return `${payload}.${sign(payload)}`;
}

export function verifyAdminToken(token: string) {
  try {
    const [payload, signature] = token.split(".");

    if (!payload || !signature) return false;

    const expected = sign(payload);
    const actualBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);

    if (actualBuffer.length !== expectedBuffer.length) return false;

    if (!timingSafeEqual(actualBuffer, expectedBuffer)) return false;

    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString()
    );

    return data.admin === true && data.exp > Date.now();
  } catch {
    return false;
  }
}

export async function setAdminSession(token: string) {
  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_DURATION,
  });
}

export async function clearAdminSession() {
  const cookieStore = await cookies();

  cookieStore.delete(COOKIE_NAME);
}

export async function isAdminAuthenticated() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  return !!token && verifyAdminToken(token);
}