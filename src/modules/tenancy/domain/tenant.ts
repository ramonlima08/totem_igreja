import type { DefaultModule } from "./default-modules";

export type TenantStatus = "active" | "suspended" | "cancelled";
export type MemberRole = "owner" | "admin" | "editor";

export type TenantSummary = {
  id: string;
  slug: string;
  name: string;
  status: TenantStatus;
  planName: string;
  moduleCount: number;
  createdAt: Date;
};

export type MyTenant = {
  id: string;
  slug: string;
  name: string;
  role: MemberRole;
};

export type Plan = {
  id: string;
  code: string;
  name: string;
  maxDevices: number;
};

/** Quem será o dono da igreja: alguém que já tem conta ou uma conta nova. */
export type OwnerRecord =
  | { kind: "existing"; userId: string }
  | { kind: "new"; name: string; email: string; passwordHash: string };

/** Tudo o que é gravado, numa única transação, ao cadastrar uma igreja. */
export type NewTenantRecord = {
  name: string;
  slug: string;
  planId: string;
  legalName: string | null;
  cnpj: string | null;
  owner: OwnerRecord;
  modules: readonly DefaultModule[];
};
