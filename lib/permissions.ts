/** Pure authorization predicates — unit-tested, reused by server guards. */

export type RoleLike = "CUSTOMER" | "ADMIN";

export interface RoleSubject {
  role: RoleLike;
}

export function isAdmin(subject: RoleSubject | null | undefined): boolean {
  return subject?.role === "ADMIN";
}

export function isCustomer(subject: RoleSubject | null | undefined): boolean {
  return subject?.role === "CUSTOMER";
}

/** Any privileged management operation (products, orders, inventory, customers, categories, analytics). */
export function canManageStore(subject: RoleSubject | null | undefined): boolean {
  return isAdmin(subject);
}

/** A user may view an order when they own it, or when they are an admin. */
export function canViewOrder(
  subject: (RoleSubject & { id?: string }) | null | undefined,
  orderUserId: string | null
): boolean {
  if (isAdmin(subject)) return true;
  if (!subject?.id) return false;
  return orderUserId !== null && subject.id === orderUserId;
}
