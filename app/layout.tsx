import type { Metadata, Viewport } from "next";
import { ServiceWorkerRegister } from "@/components/layout/ServiceWorkerRegister";
import { BRAND_PRIMARY, ICON_VERSION } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "IHBS", template: "%s | IHBS" },
  description: "인하공업전문대학 교육방송국 IHBS",
  applicationName: "IHBS",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "IHBS", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: {
    // 탭 아이콘: 모서리를 둥글게 깎은 이미지 (홈 화면 아이콘은 manifest 의 네모 아이콘)
    icon: [{ url: `/icons/favicon.png?v=${ICON_VERSION}`, sizes: "96x96", type: "image/png" }],
    apple: [{ url: `/icons/apple-touch-icon.png?v=${ICON_VERSION}`, sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // 없으면 env(safe-area-inset-*) 가 0 이 되어 탭바가 홈 인디케이터/제스처바와 겹친다
  viewportFit: "cover",
  themeColor: BRAND_PRIMARY,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
