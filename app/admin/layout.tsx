import type { Metadata } from "next";

// /admin 아래는 방송국원용 홈 화면 앱 정보를 쓴다 (학생 앱과 따로 설치)
export const metadata: Metadata = {
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "IHBS 관리자", statusBarStyle: "black-translucent" },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return children;
}
