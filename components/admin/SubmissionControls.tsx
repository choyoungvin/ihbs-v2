import { ConfirmButton } from "./ConfirmButton";

/** 상태 변경 + 삭제 (확인 절차 포함). 내용 수정 기능은 없다. */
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
    <div className="flex flex-wrap items-center gap-2">
      <form action={updateAction} className="flex items-center gap-2">
        <input type="hidden" name="id" value={id} />
        <label className="sr-only" htmlFor={`status-${id}`}>
          상태
        </label>
        <select id={`status-${id}`} name="status" defaultValue={status} className="min-h-10 rounded-control border border-line bg-surface px-2 text-caption">
          {Object.entries(labels).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <ConfirmButton message="선택한 상태로 변경할까요?">변경</ConfirmButton>
      </form>
      <form action={deleteAction}>
        <input type="hidden" name="id" value={id} />
        <ConfirmButton message="이 접수 내용을 삭제할까요? 되돌릴 수 없어요." variant="danger">
          삭제
        </ConfirmButton>
      </form>
    </div>
  );
}
