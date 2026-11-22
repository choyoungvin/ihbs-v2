import type { MetadataRoute } from "next";
import { BACKGROUND, BRAND_PRIMARY, ICON_VERSION } from "@/lib/theme";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "IHBS",
    short_name: "IHBS",
    description: "인하공업전문대학 교육방송국 IHBS",
    start_url: "/",
    scope: "/",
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
