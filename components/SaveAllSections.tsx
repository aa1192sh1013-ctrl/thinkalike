"use client";

/**
 * 리포트 구획 7개를 한 번에 그림으로 저장합니다.
 * 하나씩 만들어 차례로 내려받습니다 (브라우저가 여러 개를 동시에 받지 못하므로).
 */
import { useState } from "react";
import { saveElementAsPng } from "./save-image";
import { cx } from "./ui";

/** 저장할 구획들 — ReportView 의 Section id 와 맞춰 둡니다 */
const SECTIONS = [
  { id: "report-section-01", name: "thinkalike-01-사고성향6축" },
  { id: "report-section-02", name: "thinkalike-02-관심사지도" },
  { id: "report-section-03", name: "thinkalike-03-사고스타일" },
  { id: "report-section-04", name: "thinkalike-04-닮은인물Top3" },
  { id: "report-section-05", name: "thinkalike-05-강점" },
  { id: "report-section-06", name: "thinkalike-06-맹점" },
  { id: "report-section-07", name: "thinkalike-07-추천도서" },
] as const;

export function SaveAllSections() {
  const [done, setDone] = useState(0);
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);

  async function saveAll() {
    setRunning(true);
    setDone(0);
    setFailed([]);

    const problems: string[] = [];
    for (const [index, section] of SECTIONS.entries()) {
      const target = document.getElementById(section.id);
      if (!target) {
        problems.push(section.name);
        continue;
      }
      try {
        await saveElementAsPng(target, section.name);
        setDone(index + 1);
        // 브라우저가 연달아 내려받기를 막지 않도록 잠깐 쉽니다.
        await new Promise((resolve) => setTimeout(resolve, 400));
      } catch (error) {
        console.error(`[구획 저장] ${section.name} 실패:`, error);
        problems.push(section.name);
      }
    }

    setFailed(problems);
    setRunning(false);
  }

  return (
    <div className="mt-16 rounded-2xl border border-line bg-surface p-6 text-center">
      <h2 className="text-[16px] font-semibold tracking-tight">
        구획별로 이미지 저장하기
      </h2>
      <p className="mx-auto mt-2 max-w-md text-[13.5px] leading-relaxed text-muted">
        위 일곱 구획을 각각 PNG 한 장씩, 모두 7장으로 저장합니다. 구획 제목 옆의
        작은 버튼을 누르면 그 구획만 따로 저장할 수도 있습니다.
      </p>

      <button
        type="button"
        onClick={saveAll}
        disabled={running}
        className={cx(
          "mt-5 rounded-full px-6 py-3 text-[14.5px] font-semibold transition",
          running
            ? "cursor-wait bg-surface-2 text-faint"
            : "bg-accent text-accent-ink hover:opacity-90",
        )}
      >
        {running ? `저장 중… (${done}/${SECTIONS.length})` : "7장 모두 저장"}
      </button>

      <p aria-live="polite" className="mt-3 text-[12.5px] text-muted">
        {!running && done === SECTIONS.length && failed.length === 0 &&
          "7장 모두 저장했습니다. 내려받기 폴더를 확인해 보세요."}
        {!running && failed.length > 0 &&
          `${failed.length}장을 저장하지 못했습니다. 이 창을 화면에 띄워 둔 채로 다시 눌러 주세요.`}
        {(running || done === 0) &&
          "브라우저 안에서 만들어집니다. 대화 내용은 그림에 들어가지 않습니다."}
      </p>
    </div>
  );
}
