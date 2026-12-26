import "server-only";

import { cookies } from "next/headers";

import { AUTH_COOKIE_NAME, type Role } from "@/shared/constants";
import type { SessionUserDTO } from "@/shared/types/account";
import { connectDB } from "@/server/db/connect";
import { ForbiddenError, UnauthorizedError } from "@/server/http/errors";
import { User } from "@/server/models/user.model";
import { isDeletionDue } from "./account-deletion";
import { verifyToken } from "./jwt";

/**
 * Reads the session from the cookie and re-validates it against the database
 * so disabled accounts and revoked tokens take effect on page loads too.
 * Returns the fresh user record (including `employeeRef`).
 */
export async function getSession(): Promise<SessionUserDTO | null> {
  const token = (await cookies()).get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload) return null;

  await connectDB();
  const user = await User.findById(payload.id)
    .select(
      "name username role isActive tokenVersion mustChangePassword employeeRef deletionScheduledAt",
    )
    .lean();

  if (
    !user ||
    !user.isActive ||
    isDeletionDue(user.deletionScheduledAt) ||
    user.tokenVersion !== payload.tv
  ) {
    return null;
  }

  return {
    id: String(user._id),
    name: user.name,
    username: user.username,
    role: user.role as Role,
    mustChangePassword: user.mustChangePassword,
    employeeRef: user.employeeRef ? String(user.employeeRef) : null,
    tv: user.tokenVersion,
  };
}

export async function requireUser(): Promise<SessionUserDTO> {
  const user = await getSession();
  if (!user) throw new UnauthorizedError();
  return user;
}

/** Landing page for a signed-in user, respecting forced password changes. */
export function homePathForSession(
  user: Pick<SessionUserDTO, "mustChangePassword" | "role">,
): string {
  if (user.mustChangePassword) return "/account?required=1";
  return user.role === "employee" ? "/me" : "/dashboard";
}

export async function requireRole(
  roles: readonly Role[],
  opts: { allowMustChange?: boolean } = {},
): Promise<SessionUserDTO> {
  const token = (await cookies()).get(AUTH_COOKIE_NAME)?.value;
  const payload = token ? await verifyToken(token).catch(() => null) : null;
  if (!payload) throw new UnauthorizedError();

  const u = await User.findById(payload.id)
    .select(
      "name username role isActive tokenVersion mustChangePassword employeeRef deletionScheduledAt",
    )
    .lean();

  if (
    !u ||
    !u.isActive ||
    isDeletionDue(u.deletionScheduledAt) ||
    u.tokenVersion !== payload.tv
  ) {
    throw new UnauthorizedError("Session expired. Please sign in again.");
  }
  if (u.mustChangePassword && !opts.allowMustChange) {
    throw new ForbiddenError("You must change your password before continuing");
  }
  if (!roles.includes(u.role as Role)) throw new ForbiddenError();

  return {
    id: String(u._id),
    name: u.name,
    username: u.username,
    role: u.role as Role,
    mustChangePassword: u.mustChangePassword,
    employeeRef: u.employeeRef ? String(u.employeeRef) : null,
    tv: u.tokenVersion,
  };
}
