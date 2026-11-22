import type { MetadataRoute } from "next";
import { BACKGROUND, BRAND_PRIMARY, ICON_VERSION } from "@/lib/theme";

/**
 * 홈 화면 앱 정보. 학생용(/)과 방송국원용(/admin)을 따로 둬서
 * 관리자 화면에서 '홈 화면에 추가'하면 관리자 앱(로그인 화면부터)으로 열린다.
 */
export function buildManifest(kind: "student" | "admin"): MetadataRoute.Manifest {
  const admin = kind === "admin";
  return {
    id: admin ? "/admin" : "/",
    name: admin ? "IHBS 관리자" : "IHBS",
    short_name: admin ? "IHBS 관리" : "IHBS",
    description: admin ? "인하공업전문대학 교육방송국 IHBS 방송국원용" : "인하공업전문대학 교육방송국 IHBS",
    start_url: admin ? "/admin" : "/",
    scope: admin ? "/admin" : "/",
    display: "standalone",
    orientation: "portrait",
    lang: "ko",
    theme_color: BRAND_PRIMARY,
    background_color: BACKGROUND,
    icons: [
      { src: `/icons/icon-192.png?v=${ICON_VERSION}`, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: `/icons/icon-512.png?v=${ICON_VERSION}`, sizes: "512x512", type: "image/png", purpose: "any" },
      { src: `/icons/icon-maskable-512.png?v=${ICON_VERSION}`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

export function manifestResponse(kind: "student" | "admin") {
  return Response.json(buildManifest(kind), { headers: { "Content-Type": "application/manifest+json" } });
}
