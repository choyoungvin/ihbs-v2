import { ConfirmButton } from "./ConfirmButton";

// 상태마다 다른 색: 미확인(주황) · 확인 완료(파랑) · 방송 반영/선곡 완료(초록) · 보류(회색)
const TONE: Record<string, { dot: string; on: string }> = {
  pending: { dot: "bg-warning", on: "bg-warning text-white ring-warning" },
  confirmed: { dot: "bg-brand", on: "bg-brand text-white ring-brand" },
  aired: { dot: "bg-success", on: "bg-success text-white ring-success" },
  selected: { dot: "bg-success", on: "bg-success text-white ring-success" },
  held: { dot: "bg-muted", on: "bg-muted text-white ring-muted" },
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
  deleteAction: (f: FormData) => Promise<void>;
}) {
  return (
    <div className="flex w-full flex-col gap-2 lg:w-72">
      <form action={updateAction}>
        <input type="hidden" name="id" value={id} />
        <div role="group" aria-label="상태 변경 (누르면 바로 저장)" className="grid grid-cols-2 gap-2">
          {Object.entries(labels).map(([value, label]) => {
            const current = value === status;
            const tone = TONE[value] ?? TONE.held;
            return (
              <button
                key={value}
                type="submit"
                name="status"
                value={value}
                disabled={current}
                aria-pressed={current}
                className={`touch-target flex min-h-11 items-center justify-center gap-2 rounded-control px-2 text-caption font-semibold whitespace-nowrap ring-1 transition active:scale-[0.97] ${
                  current ? tone.on : "bg-surface text-text ring-line"
                }`}
              >
                <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${current ? "bg-white" : tone.dot}`} />
                {label}
              </button>
            );
          })}
        </div>
      </form>
      <form action={deleteAction} className="flex justify-end">
        <input type="hidden" name="id" value={id} />
        <ConfirmButton message="이 접수 내용을 삭제할까요? 되돌릴 수 없어요." variant="danger" confirmLabel="삭제">
          삭제
        </ConfirmButton>
      </form>
    </div>
  );
}
