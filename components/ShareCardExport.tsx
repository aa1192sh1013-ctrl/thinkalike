"use client";

/**
 * 공유 카드를 그려 주고, 이미지(PNG)로 저장하게 해 줍니다.
 * 저장은 브라우저 안에서만 일어납니다 — 서버로 아무것도 보내지 않습니다.
 */
import { toPng } from "html-to-image";
import { useEffect, useRef, useState } from "react";
import type { Report } from "@/lib/types";
import { CARD_HEIGHT, CARD_WIDTH, ShareCard } from "./ShareCard";
import { cx } from "./ui";

type Status = "idle" | "working" | "done" | "failed";

/** 그림 만들기가 이 시간을 넘기면 실패로 봅니다 */
const TIMEOUT_MS = 15_000;

/**
 * 그림 만들기가 끝나지 않을 때를 대비합니다.
 *
 * 라이브러리가 마지막에 requestAnimationFrame 으로 결과를 넘겨주는데,
 * 브라우저는 **보이지 않는 탭에서 이 함수를 실행하지 않습니다.**
 * 그래서 저장을 누른 뒤 다른 탭으로 넘어가면 영영 끝나지 않습니다.
 * 이 장치가 없으면 버튼이 "만드는 중"에 갇혀 사용자가 아무것도 할 수 없습니다.
 */
function withTimeout<T>(promise: Promise<T>): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS),
    ),
  ]);
}

export function ShareCardExport({ report }: { report: Report }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [scale, setScale] = useState(1);

  // 좁은 화면에서는 카드가 화면 밖으로 나가므로 들어갈 만큼 줄입니다.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    const fit = () => {
      const available = frame.clientWidth;
      // 아직 자리를 못 잡았거나 숨겨져 있으면 0이 나옵니다.
      // 그대로 쓰면 배율이 0이 되어 카드가 아예 사라지므로 건드리지 않습니다.
      if (available <= 0) return;
      setScale(Math.min(1, available / CARD_WIDTH));
    };
    fit();

    const observer = new ResizeObserver(fit);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  async function save() {
    const node = cardRef.current;
    if (!node) return;

    setStatus("working");
    try {
      const dataUrl = await withTimeout(
        toPng(node, {
          // 화면 크기의 2배로 저장해 글자가 또렷하게 나오도록 합니다.
          pixelRatio: 2,
          width: CARD_WIDTH,
          height: CARD_HEIGHT,
          // 배경을 지정하지 않으면 투명하게 저장돼 검게 보일 수 있습니다.
          backgroundColor: "#16172e",
          // 카드는 기기에 있는 기본 글꼴만 쓰므로 글꼴을 내려받을 필요가 없습니다.
          skipFonts: true,
        }),
      );

      const link = document.createElement("a");
      link.download = `thinkalike-${report.shareCard.styleTitle.replace(/\s+/g, "-")}.png`;
      link.href = dataUrl;
      link.click();

      setStatus("done");
      setTimeout(() => setStatus("idle"), 2500);
    } catch (error) {
      console.error("[공유 카드] 그림 만들기 실패:", error);
      setStatus("failed");
    }
  }

  return (
    <div>
      {/*
        미리보기는 화면 폭에 맞춰 줄여 보여 주고, 저장되는 그림은 늘 원래 크기입니다.
        줄이는 transform 은 카드 **바깥**에 겁니다 —
        카드 자체에 걸면 저장한 그림까지 같이 줄어듭니다.
      */}
      <div ref={frameRef} className="w-full">
        <div
          className="mx-auto overflow-hidden rounded-2xl shadow-[var(--shadow)]"
          style={{ width: CARD_WIDTH * scale, height: CARD_HEIGHT * scale }}
        >
          <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
            <div ref={cardRef}>
              <ShareCard report={report} />
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={save}
        disabled={status === "working"}
        className={cx(
          "mx-auto mt-6 flex w-full max-w-[400px] items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-semibold transition",
          status === "working"
            ? "cursor-wait bg-surface-2 text-faint"
            : "bg-accent text-accent-ink hover:opacity-90",
        )}
      >
        {status === "working" ? "그림 만드는 중…" : "이미지로 저장하기"}
      </button>

      <p
        aria-live="polite"
        className="mt-3 text-center text-[13px] text-muted"
      >
        {status === "done" && "저장했습니다. 내려받기 폴더를 확인해 보세요."}
        {status === "failed" &&
          "저장하지 못했습니다. 이 창을 화면에 띄워 둔 채로 다시 눌러 주세요."}
        {(status === "idle" || status === "working") &&
          "PNG 파일로 저장됩니다. 대화 내용은 그림에 들어가지 않습니다."}
      </p>
    </div>
  );
}
