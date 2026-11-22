import { ConfirmButton } from "./ConfirmButton";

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
    <div className="flex w-full flex-col gap-2 lg:w-80">
      <form action={updateAction}>
        <input type="hidden" name="id" value={id} />
        <div role="group" aria-label="상태 변경" className="grid grid-cols-4 gap-1 rounded-control bg-background p-1">
          {Object.entries(labels).map(([value, label]) => {
            const current = value === status;
            return (
              <button
                key={value}
                type="submit"
                name="status"
                value={value}
                disabled={current}
                aria-pressed={current}
                className={`touch-target min-h-10 rounded-[10px] px-1 text-caption font-semibold whitespace-nowrap transition ${
                  current ? "bg-surface text-brand shadow-card" : "text-muted active:bg-surface/60"
                }`}
              >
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
