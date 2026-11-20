import { Banner } from "@/components/common/Banner";
import type { ActionState } from "@/lib/admin/crud";

export function FormError({ state }: { state: ActionState }) {
  return state?.error ? <Banner tone="danger">{state.error}</Banner> : null;
}
