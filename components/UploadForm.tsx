"use client";

/**
 * 대화 파일 업로드 — 끌어다 놓기 + 직접 고르기.
 *
 * 서버로 보내기 전에 화면에서 먼저 걸러 냅니다. 확인하는 조건은
 * lib/types.ts 의 UPLOAD_LIMITS 로, 서버와 같은 값을 씁니다.
 */
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { UPLOAD_LIMITS } from "@/lib/types";
import { setPendingFile } from "./pending-file";
import { CheckIcon, cx } from "./ui";

/** 바이트를 사람이 읽는 크기로 */
function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  return `${Math.max(1, Math.round(bytes / 1024))}KB`;
}

const MAX_MB = Math.round(UPLOAD_LIMITS.maxFileBytes / (1024 * 1024));

/** 화면에서 먼저 거를 수 있는 것만 확인합니다. 문제가 없으면 null */
function validate(file: File): string | null {
  const name = file.name.toLowerCase();
  const allowed = UPLOAD_LIMITS.allowedExtensions.some((ext) => name.endsWith(ext));

  if (!allowed) {
    return "JSON 파일만 올릴 수 있습니다. 내려받은 압축파일을 풀고 그 안의 conversations.json 을 올려 주세요.";
  }
  if (file.size === 0) {
    return "빈 파일입니다. 다른 파일을 골라 주세요.";
  }
  if (file.size > UPLOAD_LIMITS.maxFileBytes) {
    return `파일이 너무 큽니다. ${MAX_MB}MB 이하만 올릴 수 있습니다. (고른 파일 ${formatSize(file.size)})`;
  }
  return null;
}

export function UploadForm() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [chosen, setChosen] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const accept = useCallback((file: File | undefined) => {
    if (!file) return;

    const problem = validate(file);
    if (problem) {
      setError(problem);
      setChosen(null);
      setPendingFile(null);
      return;
    }

    setError(null);
    setChosen(file);
    setPendingFile(file);
  }, []);

  return (
    <div>
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          accept(event.dataTransfer.files[0]);
        }}
        className={cx(
          "rounded-2xl border-2 border-dashed p-8 text-center transition sm:p-10",
          dragging
            ? "border-accent bg-accent-soft"
            : chosen
              ? "border-accent-line bg-surface"
              : "border-line-strong bg-surface",
        )}
      >
        {chosen ? (
          <>
            <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-accent-soft">
              <CheckIcon className="h-5 w-5 text-accent" />
            </div>
            <p className="mt-3.5 text-[15px] font-semibold">파일을 확인했습니다</p>
            <p className="mt-1 text-[13.5px] break-all text-muted">
              {chosen.name} · {formatSize(chosen.size)}
            </p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-3 text-[13px] font-medium text-accent underline underline-offset-4"
            >
              다른 파일 고르기
            </button>
          </>
        ) : (
          <>
            <p className="text-[16px] font-semibold">
              conversations.json 을 여기에 끌어다 놓으세요
            </p>
            <p className="mt-1.5 text-[13.5px] text-muted">
              JSON 파일 · 최대 {MAX_MB}MB
            </p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-4 rounded-full border border-line-strong px-5 py-2.5 text-[14px] font-medium transition hover:border-accent hover:text-accent"
            >
              파일 고르기
            </button>
          </>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={(event) => accept(event.target.files?.[0])}
        />
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-warm-soft px-4 py-3 text-[13.5px] leading-relaxed text-warm"
        >
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={!chosen}
        onClick={() => router.push("/analyzing")}
        className={cx(
          "mt-5 w-full rounded-full px-6 py-3.5 text-[15px] font-semibold transition",
          chosen
            ? "bg-accent text-accent-ink hover:opacity-90"
            : "cursor-not-allowed bg-surface-2 text-faint",
        )}
      >
        분석 시작하기
      </button>

      <p className="mt-3 text-center text-[12.5px] text-faint">
        회원가입 없이 바로 결과를 볼 수 있습니다
      </p>
    </div>
  );
}
