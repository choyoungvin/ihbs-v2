"use client";

import { Button } from "@/components/common/Button";
import { ErrorState } from "@/components/common/States";

export default function PublicError({ reset }: { error: Error; reset: () => void }) {
  return (
    <ErrorState
      action={
        <Button variant="secondary" onClick={reset}>
          다시 시도
        </Button>
      }
    />
  );
}
