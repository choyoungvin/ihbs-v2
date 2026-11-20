import "server-only";

// 학번 → Supabase Auth 내부 식별자. 화면/안내/오류 메시지에 노출하지 않는다.
export function studentIdToInternalEmail(studentId: string): string {
  return `${studentId}@ihbs.local`;
}
