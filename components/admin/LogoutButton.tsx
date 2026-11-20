import { SubmitButton } from "@/components/forms/SubmitButton";
import { logoutAction } from "@/lib/auth/actions";

export function LogoutButton({ className = "w-full" }: { className?: string }) {
  return (
    <form action={logoutAction}>
      <SubmitButton variant="secondary" className={className} pendingText="로그아웃 중…">
        로그아웃
      </SubmitButton>
    </form>
  );
}
