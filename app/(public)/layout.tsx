import { BottomTabBar } from "@/components/layout/BottomTabBar";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { getTodayBroadcasts } from "@/lib/broadcast/resolveStatus";
import { getBroadcasts, getPublicSettings } from "@/lib/supabase/queries";
import { safeInstagramUrl } from "@/lib/security/safeExternalUrl";

export default async function PublicLayout({ children }: LayoutProps<"/">) {
  // 편성표를 못 불러와도 탭바는 떠야 하므로 실패 시 빈 목록 (각 페이지가 오류를 따로 보여 준다)
  const [settings, broadcasts] = await Promise.all([getPublicSettings(), getBroadcasts().catch(() => [])]);
  // shortcut: 오늘 방송 시간대만 넘겨서, 앱을 자정 넘게 켜 두면 다음 날 빨간 점은 새로 고침 후에 나온다
  const liveWindows = getTodayBroadcasts(broadcasts, new Date())
    .filter((o) => !o.cancelled)
    .map((o): [number, number] => [o.startMs, o.endMs]);
  return (
    <>
      <main className="with-tabbar mx-auto min-h-dvh w-full max-w-screen-sm px-5 pt-[calc(var(--safe-top)+16px)]">
        {children}
        <SiteFooter settings={settings} />
      </main>
      <BottomTabBar instagramUrl={safeInstagramUrl(settings.instagram_url)} liveWindows={liveWindows} />
    </>
  );
}
