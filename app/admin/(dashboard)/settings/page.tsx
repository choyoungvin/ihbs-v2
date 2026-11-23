import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { Card } from "@/components/common/Card";
import { redirect } from "next/navigation";
import { isRegularViewer } from "@/lib/auth/session";
import { getAllSettings } from "@/lib/supabase/adminQueries";

export const metadata: Metadata = { title: "설정" };

export default async function SettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  const { msg } = await searchParams;
  if (!(await isRegularViewer())) redirect("/admin");
  const rows = await getAllSettings();
  const values = Object.fromEntries(rows.map((r) => [r.key, r.value ?? ""]));
  const contactPublic = rows.find((r) => r.key === "contact_email")?.is_public ?? false;
  return (
    <div>
      <AdminHeader eyebrow="Settings" title="방송국 설정" description="학생 화면에 보이는 기본 정보예요." msg={msg} />
      <Card>
        <SettingsForm values={values} contactPublic={contactPublic} />
      </Card>
    </div>
  );
}
