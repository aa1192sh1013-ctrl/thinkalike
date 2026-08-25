"use client";

/**
 * 리포트 구획 하나를 그림으로 저장하는 버튼.
 * 구획 제목 오른쪽에 작게 붙습니다.
 */
import { useState } from "react";
import { saveElementAsPng } from "./save-image";
import { cx } from "./ui";

type Status = "idle" | "working" | "done" | "failed";

export function SaveSectionButton({
  targetId,
  fileName,
  label = "이미지",
}: {
  /** 저장할 구획의 id */
  targetId: string;
  /** 확장자 없는 파일 이름 */
  fileName: string;
  label?: string;
}) {
  const [status, setStatus] = useState<Status>("idle");

  async function save() {
    const target = document.getElementById(targetId);
    if (!target) return;

    setStatus("working");
    try {
      await saveElementAsPng(target, fileName);
      setStatus("done");
      setTimeout(() => setStatus("idle"), 2000);
    } catch (error) {
      console.error("[구획 저장] 실패:", error);
      setStatus("failed");
      setTimeout(() => setStatus("idle"), 3000);
    }
  }

  const text =
    status === "working"
      ? "만드는 중…"
      : status === "done"
        ? "저장됨"
        : status === "failed"
          ? "실패"
          : label;

  return (
    <button
      type="button"
      // 저장된 그림에 이 버튼이 찍히지 않도록 빼 둡니다
      data-export-hide
      onClick={save}
      disabled={status === "working"}
      aria-label={`${fileName} 구획을 이미지로 저장`}
      className={cx(
        "rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition",
        status === "done"
          ? "border-accent text-accent"
          : status === "failed"
            ? "border-warm text-warm"
            : "border-line text-faint hover:border-accent hover:text-accent",
      )}
    >
      {text}
    </button>
  );
}
