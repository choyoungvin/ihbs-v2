"use client";

import { useEffect } from "react";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      // 개발 중에는 등록하지 않고, 운영 모드(npm start)에서 남은 SW·캐시가 옛 JS 를 계속 주지 않게 지운다
      navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
      caches.keys().then((keys) => keys.filter((k) => k.startsWith("ihbs-")).forEach((k) => caches.delete(k)));
      return;
    }
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  }, []);
  return null;
}
