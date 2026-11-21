import { BottomTabBar } from "@/components/layout/BottomTabBar";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { getPublicSettings } from "@/lib/supabase/queries";
import { safeInstagramUrl } from "@/lib/security/safeExternalUrl";

export default async function PublicLayout({ children }: LayoutProps<"/">) {
  const settings = await getPublicSettings();
  return (
    <>
      <main className="with-tabbar mx-auto min-h-dvh w-full max-w-screen-sm px-5 pt-[calc(var(--safe-top)+16px)]">
        {children}
        <SiteFooter settings={settings} />
      </main>
      <BottomTabBar instagramUrl={safeInstagramUrl(settings.instagram_url)} />
    </>
  );
}
