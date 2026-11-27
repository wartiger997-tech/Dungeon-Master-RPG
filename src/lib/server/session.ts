import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";

const COOKIE = "dm_session";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

/** Returns the guest owner id, creating a signed-in-by-cookie session if needed. */
export async function getOwnerId(create = true): Promise<string | null> {
  const jar = await cookies();
  const existing = jar.get(COOKIE)?.value;
  if (existing && isUuid(existing)) return existing;
  if (!create) return null;

  const id = randomUUID();
  jar.set(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.VERCEL === "1",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return id;
}

export async function clearOwner(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}