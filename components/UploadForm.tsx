"use client";

/**
 * 대화 파일 업로드 — 끌어다 놓기 + 직접 고르기.
 *
 * 대화가 많은 계정은 내보내기가 `conversations-000.json`, `conversations-001.json`
 * 처럼 여러 개로 쪼개져 나옵니다. 그래서 **여러 개를 한 번에** 고를 수 있어야 하고,
 * 하나만 올리면 대화의 일부만 분석되는 일이 생깁니다.
 *
 * 검사 조건은 lib/types.ts 의 UPLOAD_LIMITS 로, 분석 코드와 같은 값을 씁니다.
 */
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { UPLOAD_LIMITS } from "@/lib/types";
import { setPendingFiles } from "./pending-file";
import { CheckIcon, cx } from "./ui";

/** 바이트를 사람이 읽는 크기로 */
function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  return `${Math.max(1, Math.round(bytes / 1024))}KB`;
}

const MAX_MB = Math.round(UPLOAD_LIMITS.maxFileBytes / (1024 * 1024));

/** 화면에서 먼저 거를 수 있는 것만 확인합니다. 문제가 없으면 null */
function validate(files: File[]): string | null {
  if (files.length === 0) return null;

  const notJson = files.find(
    (file) =>
      !UPLOAD_LIMITS.allowedExtensions.some((ext) =>
        file.name.toLowerCase().endsWith(ext),
      ),
  );
  if (notJson) {
    return `JSON 파일만 올릴 수 있습니다. "${notJson.name}" 은 JSON이 아닙니다. 압축을 푼 폴더 안의 conversations 파일을 골라 주세요.`;
  }

  const total = files.reduce((sum, file) => sum + file.size, 0);
  if (total === 0) return "빈 파일입니다. 다른 파일을 골라 주세요.";
  if (total > UPLOAD_LIMITS.maxFileBytes) {
    return `파일이 너무 큽니다. 모두 합쳐 ${MAX_MB}MB 이하만 올릴 수 있습니다. (고른 파일 ${formatSize(total)})`;
  }
  return null;
}

/** conversations 로 시작하는 파일이 하나도 없으면 짚어 줍니다 */
function looksLikeWrongPick(files: File[]): boolean {
  return !files.some((file) => file.name.toLowerCase().includes("conversation"));
}

export function UploadForm() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [chosen, setChosen] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  const accept = useCallback((fileList: FileList | null) => {
    const files = Array.from(fileList ?? []);
    if (files.length === 0) return;

    const problem = validate(files);
    if (problem) {
      setError(problem);
      setHint(null);
      setChosen([]);
      setPendingFiles([]);
      return;
    }

    setError(null);
    setHint(
      looksLikeWrongPick(files)
        ? "고른 파일 이름에 conversations 가 없습니다. 대화 기록이 아닌 파일일 수 있어요."
        : null,
    );
    setChosen(files);
    setPendingFiles(files);
  }, []);

  const totalSize = chosen.reduce((sum, file) => sum + file.size, 0);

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
          accept(event.dataTransfer.files);
        }}
        className={cx(
          "rounded-2xl border-2 border-dashed p-8 text-center transition sm:p-10",
          dragging
            ? "border-accent bg-accent-soft"
            : chosen.length > 0
              ? "border-accent-line bg-surface"
              : "border-line-strong bg-surface",
        )}
      >
        {chosen.length > 0 ? (
          <>
            <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-accent-soft">
              <CheckIcon className="h-5 w-5 text-accent" />
            </div>
            <p className="mt-3.5 text-[15px] font-semibold">
              {chosen.length === 1
                ? "파일을 확인했습니다"
                : `${chosen.length}개 파일을 확인했습니다`}
            </p>

            <ul className="mx-auto mt-3 max-w-sm space-y-1 text-left">
              {chosen.map((file) => (
                <li
                  key={file.name}
                  className="flex items-baseline justify-between gap-3 text-[13px]"
                >
                  <span className="truncate text-muted">{file.name}</span>
                  <span className="shrink-0 tabular-nums text-faint">
                    {formatSize(file.size)}
                  </span>
                </li>
              ))}
            </ul>

            {chosen.length > 1 && (
              <p className="mt-2.5 text-[12.5px] text-faint">
                모두 합쳐 {formatSize(totalSize)} · 한 사람의 기록으로 합쳐 분석합니다
              </p>
            )}

            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-3 text-[13px] font-medium text-accent underline underline-offset-4"
            >
              다시 고르기
            </button>
          </>
        ) : (
          <>
            <p className="text-[16px] font-semibold">
              conversations 파일을 여기에 끌어다 놓으세요
            </p>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
              대화가 많으면 <code>conversations-000.json</code>,{" "}
              <code>conversations-001.json</code> 처럼 여러 개로 나뉘어 있습니다.
              <br />
              <strong className="font-semibold text-ink">
                그럴 땐 전부 함께 골라 주세요.
              </strong>
            </p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-4 rounded-full border border-line-strong px-5 py-2.5 text-[14px] font-medium transition hover:border-accent hover:text-accent"
            >
              파일 고르기
            </button>
            <p className="mt-2.5 text-[12.5px] text-faint">
              JSON 파일 · 모두 합쳐 최대 {MAX_MB}MB
            </p>
          </>
        )}

        <input
          ref={inputRef}
          type="file"
          multiple
          accept="application/json,.json"
          className="sr-only"
          onChange={(event) => accept(event.target.files)}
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

      {hint && !error && (
        <p className="mt-3 rounded-xl bg-surface-2 px-4 py-3 text-[13px] leading-relaxed text-muted">
          {hint}
        </p>
      )}

      <button
        type="button"
        disabled={chosen.length === 0}
        onClick={() => router.push("/analyzing")}
        className={cx(
          "mt-5 w-full rounded-full px-6 py-3.5 text-[15px] font-semibold transition",
          chosen.length > 0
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
