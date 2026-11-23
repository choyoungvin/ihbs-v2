import type { AccountStatus, Profile, Role } from "@/types/database";

type Gate = Pick<Profile, "role" | "status"> | null | undefined;

/** 관리자 기능 허용: status = active 이면서 role 이 staff 또는 super_admin */
export function isActiveStaff(p: Gate): boolean {
  return !!p && p.status === "active" && (p.role === "staff" || p.role === "super_admin");
}

export function isSuperAdmin(p: Gate): boolean {
  return !!p && p.status === "active" && p.role === "super_admin";
}

export const TRAINEE = "수습국원";
export const REGULAR = "정국원";

/** 정국원 이상: 삭제·공개 승인·공지·설정 가능 (수습국원은 만들고 고치는 일만). DB 의 is_regular_staff() 와 같은 규칙 */
export function isRegularStaff(p: (Gate & { position?: string | null }) | null | undefined): boolean {
  return isActiveStaff(p) && (p!.role === "super_admin" || p!.position !== TRAINEE);
}

export const ROLE_LABEL: Record<Role, string> = { staff: "방송국원", super_admin: "최고관리자" };
export const STATUS_LABEL: Record<AccountStatus, string> = {
  pending: "승인 대기",
  active: "활성",
  inactive: "비활성",
  rejected: "거절",
};
