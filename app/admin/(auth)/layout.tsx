import Link from "next/link";
import { Logo } from "@/components/common/Logo";

export default function AuthLayout({ children }: LayoutProps<"/admin">) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-[calc(var(--safe-bottom)+24px)] pt-[calc(var(--safe-top)+32px)]">
      <Link href="/" className="mb-8 inline-flex items-center gap-2 self-start text-caption font-semibold text-muted">
        <Logo className="h-7 w-auto" priority />
        학생 화면으로
      </Link>
      {children}
    </main>
  );
}
