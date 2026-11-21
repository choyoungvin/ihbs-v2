"use client";

import { useRef, useState } from "react";
import { Banner } from "@/components/common/Banner";
import { Button } from "@/components/common/Button";
import { Card } from "@/components/common/Card";
import { CheckboxField, TextAreaField, TextField } from "@/components/forms/Field";
import { Honeypot } from "@/components/forms/Honeypot";
import { Turnstile } from "@/components/forms/Turnstile";
import { SUBMISSION_TYPES, SUBMISSION_TYPE_LABEL, type SubmissionType } from "@/lib/validation/submission";

type Result = { ok: boolean; error?: string; fieldErrors?: Record<string, string> };

export function RequestForm({ initialType }: { initialType: SubmissionType }) {
  const [type, setType] = useState<SubmissionType>(initialType);
  const [anonymous, setAnonymous] = useState(false);
  const [contactAllowed, setContactAllowed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [formKey, setFormKey] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const isSong = type === "song";
  const fe = result?.fieldErrors ?? {};

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "");
    setSubmitting(true);
    setResult(null);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type,
          nickname: get("nickname"),
          isAnonymous: anonymous,
          content: get("content"),
          songTitle: get("songTitle"),
          artist: get("artist"),
          contactAllowed,
          contactInfo: get("contactInfo"),
          privacyAgreed: f.get("privacyAgreed") === "on",
          website: get("website"),
          turnstileToken: get("cf-turnstile-response") || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({ ok: false }))) as Result;
      setResult(json.ok ? { ok: true } : { ok: false, error: json.error ?? "접수하지 못했어요. 잠시 후 다시 시도해 주세요.", fieldErrors: json.fieldErrors });
    } catch {
      setResult({ ok: false, error: "네트워크 연결을 확인한 뒤 다시 시도해 주세요." });
    } finally {
      setSubmitting(false);
    }
  }

  if (result?.ok) {
    return (
      <Card className="space-y-3 text-center" role="status">
        <p className="text-4xl" aria-hidden="true">
          💌
        </p>
        <h2 className="text-title font-bold">{SUBMISSION_TYPE_LABEL[type]} 접수 완료!</h2>
        <p className="text-body text-muted">방송국에서 확인 후 방송에 소개할게요.</p>
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => {
            setResult(null);
            setFormKey((k) => k + 1);
          }}
        >
          하나 더 보내기
        </Button>
      </Card>
    );
  }

  return (
    <form key={formKey} ref={formRef} onSubmit={onSubmit} className="relative space-y-5" noValidate>
      <fieldset>
        <legend className="mb-2 text-caption font-semibold">무엇을 보낼까요?</legend>
        <div className="flex flex-wrap gap-2">
          {SUBMISSION_TYPES.map((t) => (
            <label
              key={t}
              className={`touch-target flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-body font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand ${
                type === t ? "border-brand bg-brand text-white" : "border-line bg-surface text-muted"
              }`}
            >
              <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} className="sr-only" />
              {SUBMISSION_TYPE_LABEL[t]}
            </label>
          ))}
        </div>
      </fieldset>

      {result?.error && <Banner tone="danger">{result.error}</Banner>}

      <div className="space-y-2">
        <TextField label="이름 또는 닉네임" name="nickname" maxLength={30} disabled={anonymous} error={fe.nickname} autoComplete="nickname" />
        <CheckboxField name="isAnonymous" label="익명으로 보내기" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
      </div>

      {isSong && (
        <>
          <TextField label="곡 제목" name="songTitle" maxLength={200} required error={fe.songTitle} />
          <TextField label="가수명" name="artist" maxLength={100} required error={fe.artist} />
        </>
      )}

      <TextAreaField
        label={isSong ? "신청 메시지" : "내용"}
        name="content"
        maxLength={isSong ? 1000 : 2000}
        optional={isSong}
        required={!isSong}
        error={fe.content}
        placeholder={isSong ? "함께 전하고 싶은 말이 있다면 적어 주세요." : "방송에서 소개하고 싶은 이야기를 적어 주세요."}
      />

      <div className="space-y-2">
        <CheckboxField name="contactAllowed" label="방송국에서 연락해도 괜찮아요 (선택)" checked={contactAllowed} onChange={(e) => setContactAllowed(e.target.checked)} />
        {contactAllowed && (
          <TextField label="연락처" name="contactInfo" maxLength={100} optional error={fe.contactInfo} placeholder="전화번호, 인스타그램 아이디 등" />
        )}
      </div>

      <div className="rounded-control bg-background p-4 text-caption text-muted">
        <p className="font-semibold text-text">개인정보 수집·이용 안내</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-4">
          <li>수집 항목: 이름 또는 닉네임, 연락처(선택)</li>
          <li>이용 목적: 사연·신청곡 확인, 방송 소개, 필요 시 연락</li>
          <li>보관 기간: 접수일로부터 6개월 후 삭제</li>
        </ul>
        <a href="/privacy" target="_blank" rel="noopener" className="mt-2 inline-block font-semibold text-brand underline-offset-2 hover:underline">
          개인정보 처리방침 보기
        </a>
      </div>
      <CheckboxField name="privacyAgreed" label="개인정보 수집·이용에 동의합니다 (필수)" required error={fe.privacyAgreed} />

      <Honeypot />
      <Turnstile />

      <Button type="submit" className="w-full" disabled={submitting} aria-busy={submitting}>
        {submitting ? "보내는 중…" : `${SUBMISSION_TYPE_LABEL[type]} 보내기`}
      </Button>
    </form>
  );
}
