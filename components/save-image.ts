"use client";

/**
 * 화면의 한 부분을 그림(PNG)으로 저장합니다.
 *
 * 저장은 브라우저 안에서만 일어납니다 — 서버로 아무것도 보내지 않습니다.
 * 리포트 구획을 하나씩 나눠 저장할 때 씁니다.
 */
import { toPng } from "html-to-image";

/** 이 시간을 넘기면 실패로 봅니다 */
const TIMEOUT_MS = 20_000;

/**
 * 그림 만들기가 끝나지 않을 때를 대비합니다.
 *
 * 라이브러리가 마지막에 requestAnimationFrame 으로 결과를 넘겨주는데,
 * 브라우저는 **보이지 않는 탭에서 이 함수를 실행하지 않습니다.**
 * 저장을 누른 뒤 다른 탭으로 넘어가면 영영 끝나지 않으므로 시간 제한을 둡니다.
 */
function withTimeout<T>(promise: Promise<T>): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS),
    ),
  ]);
}

/** 파일 이름에 쓸 수 없는 글자를 바꿉니다 */
function safeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, "-");
}

/**
 * 요소 하나를 PNG로 저장합니다.
 *
 * `data-export-hide` 가 붙은 것(저장 버튼 자신 등)은 그림에서 뺍니다 —
 * 안 그러면 저장된 그림에 "이미지로 저장" 버튼이 같이 찍힙니다.
 */
export async function saveElementAsPng(
  element: HTMLElement,
  fileName: string,
): Promise<void> {
  // 지금 보고 있는 화면(밝은/어두운)의 바탕색을 그대로 씁니다.
  // 지정하지 않으면 배경이 투명하게 저장돼 검게 보입니다.
  const background = getComputedStyle(document.body).backgroundColor;

  const dataUrl = await withTimeout(
    toPng(element, {
      pixelRatio: 2,
      backgroundColor: background,
      // 화면에 쓰는 글꼴은 기기에 있는 것뿐이라 내려받을 필요가 없습니다.
      skipFonts: true,
      filter: (node) =>
        !(node instanceof HTMLElement && node.dataset.exportHide !== undefined),
    }),
  );

  const link = document.createElement("a");
  link.download = `${safeFileName(fileName)}.png`;
  link.href = dataUrl;
  link.click();
}
