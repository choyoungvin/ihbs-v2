export const FLASH: Record<string, { tone: "success" | "danger" | "warning"; text: string }> = {
  saved: { tone: "success", text: "저장했어요." },
  deleted: { tone: "success", text: "삭제했어요." },
  rejected: { tone: "success", text: "가입 신청을 거절했어요." },
  updated: { tone: "success", text: "변경했어요." },
  error: { tone: "danger", text: "처리하지 못했어요. 잠시 후 다시 시도해 주세요." },
  regular_only: { tone: "warning", text: "정국원부터 할 수 있어요." },
  forbidden: { tone: "danger", text: "권한이 없어 처리하지 못했어요." },
  preview: { tone: "warning", text: "미리보기 모드(Supabase 미연결)에서는 저장·수정·삭제할 수 없어요." },
  last_admin: { tone: "danger", text: "마지막 남은 최고관리자는 강등·비활성화·삭제할 수 없어요." },
  self: { tone: "danger", text: "자기 자신의 권한은 낮추거나 비활성화·삭제할 수 없어요." },
};
