export type MemberRole = "owner" | "admin" | "editor";
export const MEMBER_ROLES = ["owner", "admin", "editor"] as const;

/** Vínculo do usuário com uma igreja. */
export type Membership = { tenantId: string; tenantSlug: string; tenantName: string; role: MemberRole };

export type ManagedUser = {
  id: string;
  name: string;
  email: string;
  isSuperAdmin: boolean;
  disabledAt: Date | null;
  createdAt: Date;
  memberships: Membership[];
};

/** Igreja que pode receber um vínculo (para o seletor da tela). */
export type TenantOption = { id: string; name: string; slug: string };

export const NAME_MAX = 80;
export const SEARCH_MAX = 100;
/** Tamanho mínimo de senha (igual ao Better Auth). */
export const MIN_PASSWORD_LENGTH = 8;
export const PASSWORD_MAX = 128;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();
export const isValidEmail = (email: string) => email.length <= 254 && EMAIL.test(email);
export const isActive = (user: Pick<ManagedUser, "disabledAt">) => user.disabledAt === null;
