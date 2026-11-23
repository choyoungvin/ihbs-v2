import { ConfirmButton } from "./ConfirmButton";

// 상태마다 다른 색: 미확인(주황) · 확인 완료(초록)
const TONE: Record<string, { dot: string; on: string }> = {
  pending: { dot: "bg-warning", on: "bg-warning text-white ring-warning" },
  confirmed: { dot: "bg-success", on: "bg-success text-white ring-success" },
};


/** 상태 변경(누르면 바로 저장) + 삭제(확인 창). 내용 수정 기능은 없다. */
export function SubmissionControls({
  id,
  status,
  labels,
  updateAction,
  deleteAction,
}: {
  id: string;
  status: string;
  labels: Record<string, string>;
  updateAction: (f: FormData) => Promise<void>;
  /** 없으면 삭제 버튼을 숨김 (수습국원) */
  deleteAction?: (f: FormData) => Promise<void>;
}) {
  return (
    <div className="flex w-full items-center justify-between gap-2 lg:w-64">
      <form action={updateAction}>
        <input type="hidden" name="id" value={id} />
        <div role="group" aria-label="상태 변경 (누르면 바로 저장)" className="flex gap-1.5">
          {Object.entries(labels).map(([value, label]) => {
            const current = value === status;
            const tone = TONE[value] ?? TONE.confirmed;
            return (
              <button
                key={value}
                type="submit"
                name="status"
                value={value}
                disabled={current}
                aria-pressed={current}
                className={`touch-target flex min-h-9 items-center justify-center gap-1.5 rounded-full px-3 text-caption font-semibold whitespace-nowrap ring-1 transition active:scale-[0.97] ${
                  current ? tone.on : "bg-surface text-text ring-line"
                }`}
              >
                <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${current ? "bg-white" : tone.dot}`} />
                {label}
              </button>
            );
          })}
        </div>
      </form>
      {deleteAction && (
        <form action={deleteAction} className="flex">
          <input type="hidden" name="id" value={id} />
          <ConfirmButton message="이 접수 내용을 삭제할까요? 되돌릴 수 없어요." variant="danger" confirmLabel="삭제">
            삭제
          </ConfirmButton>
        </form>
      )}
    </div>
  );
}
