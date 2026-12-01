"use client";

export const ADMIN_AUTH_STORAGE_KEY = "cs100_admin_unlocked_v1";
export const EXPECTED_ADMIN_PASSKEY = (
  process.env.NEXT_PUBLIC_ADMIN_PASSKEY ?? ""
).trim();

export function readAdminUnlocked(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(ADMIN_AUTH_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function writeAdminUnlocked(unlocked: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (unlocked) {
      window.sessionStorage.setItem(ADMIN_AUTH_STORAGE_KEY, "true");
    } else {
      window.sessionStorage.removeItem(ADMIN_AUTH_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted browser modes
  }
}

