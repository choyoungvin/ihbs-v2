import type { AnchorHTMLAttributes } from "react";
import { safeExternalUrl } from "@/lib/security/safeExternalUrl";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "target" | "rel"> & {
  href: string | null | undefined;
};

/** 검증된 http/https 주소일 때만 링크로 렌더링한다. 아니면 텍스트로만 표시. */
export function ExternalLink({ href, children, ...props }: Props) {
  const safe = safeExternalUrl(href);
  if (!safe) return <span {...(props as AnchorHTMLAttributes<HTMLSpanElement>)}>{children}</span>;
  return (
    <a href={safe} target="_blank" rel="noopener noreferrer" {...props}>
      {children}
    </a>
  );
}
