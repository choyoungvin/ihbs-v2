"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * 서버에서 계산한 방송 상태를 최신으로 유지:
 *  - 30초마다, 앱이 다시 보일 때(visibilitychange/focus) router.refresh()
 *  - 다음 시작/종료 시각에 맞춰 한 번 더 갱신 (delayMs 는 서버 시각 기준으로 계산되어 기기 시계와 무관)
 */
export function AutoRefresh({ nextChangeDelayMs }: { nextChangeDelayMs: number | null }) {
  const router = useRouter();

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const interval = setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [router]);

  useEffect(() => {
    // setTimeout 최대 지연(약 24.8일) 이하이고 의미 있는 범위일 때만
    if (nextChangeDelayMs === null || nextChangeDelayMs < 0 || nextChangeDelayMs > 24 * 60 * 60 * 1000) return;
    const t = setTimeout(() => router.refresh(), nextChangeDelayMs + 1000);
    return () => clearTimeout(t);
  }, [nextChangeDelayMs, router]);

  return null;
}
