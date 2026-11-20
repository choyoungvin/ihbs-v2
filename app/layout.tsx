import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IHBS",
  description: "인하공업전문대학 교육방송국 IHBS",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
