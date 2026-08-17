import { describe, it, expect } from "vitest";
import { isAdmin, canManageStore, canViewOrder } from "@/lib/permissions";

describe("admin authorization", () => {
  it("grants management access to admins only", () => {
    expect(canManageStore({ role: "ADMIN" })).toBe(true);
    expect(canManageStore({ role: "CUSTOMER" })).toBe(false);
    expect(canManageStore(null)).toBe(false);
    expect(canManageStore(undefined)).toBe(false);
  });

  it("isAdmin is strict", () => {
    expect(isAdmin({ role: "ADMIN" })).toBe(true);
    expect(isAdmin({ role: "CUSTOMER" })).toBe(false);
  });
});

describe("order visibility", () => {
  it("lets owners see their orders", () => {
    expect(canViewOrder({ id: "u1", role: "CUSTOMER" }, "u1")).toBe(true);
  });

  it("blocks other customers", () => {
    expect(canViewOrder({ id: "u2", role: "CUSTOMER" }, "u1")).toBe(false);
  });

  it("lets admins see any order", () => {
    expect(canViewOrder({ id: "admin1", role: "ADMIN" }, "u1")).toBe(true);
  });

  it("blocks anonymous users from owned orders", () => {
    expect(canViewOrder(null, "u1")).toBe(false);
  });
});
