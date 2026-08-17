import { auth } from "@/lib/auth";
import { isAdmin } from "@/lib/permissions";
import type { Role } from "@prisma/client";

export interface SessionUser {
  id: string;
  role: Role;
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

/** Returns the current session user, or null when signed out. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  return session.user as SessionUser;
}

/** Returns the session user only when they are an admin, otherwise null. */
export async function requireAdmin(): Promise<SessionUser | null> {
  const user = await getSessionUser();
  if (!isAdmin(user)) return null;
  return user;
}

/** Returns the session user or null — actions respond with an Unauthorized error. */
export async function requireUser(): Promise<SessionUser | null> {
  return getSessionUser();
}
