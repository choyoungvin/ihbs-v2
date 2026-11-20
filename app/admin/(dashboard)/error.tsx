"use client";

import { Button } from "@/components/common/Button";
import { ErrorState } from "@/components/common/States";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return <ErrorState description="잠시 후 다시 시도해 주세요. 계속되면 다시 로그인해 보세요." action={<Button variant="secondary" onClick={reset}>다시 시도</Button>} />;
}
