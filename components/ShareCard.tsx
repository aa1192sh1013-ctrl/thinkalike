/**
 * 공유 카드 — 이미지로 저장해서 남에게 보여 주는 요약본.
 *
 * 색을 토큰(var) 대신 값으로 직접 씁니다.
 * 저장한 그림은 보는 사람의 밝은/어두운 화면 설정과 무관하게 늘 같아야 하기 때문입니다.
 */
import { TRAIT_KEYS, TRAIT_LABELS, type Report } from "@/lib/types";

/** 저장될 그림의 크기 (실제 파일은 2배 해상도로 나갑니다) */
export const CARD_WIDTH = 400;
export const CARD_HEIGHT = 500;

const INK = "#f2f2f7";
const DIM = "#a8a7c4";
const ACCENT = "#8b87f5";

const HEX_SIZE = 128;
const HEX_CENTER = HEX_SIZE / 2;
const HEX_RADIUS = 46;

function hexPoint(index: number, score: number): string {
  const angle = (-90 + index * 60) * (Math.PI / 180);
  const distance = (score / 100) * HEX_RADIUS;
  return `${HEX_CENTER + Math.cos(angle) * distance},${
    HEX_CENTER + Math.sin(angle) * distance
  }`;
}

function hexPolygon(score: (index: number) => number): string {
  return TRAIT_KEYS.map((_, index) => hexPoint(index, score(index))).join(" ");
}

export function ShareCard({ report }: { report: Report }) {
  const { shareCard, profile } = report;

  return (
    <div
      style={{
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        background: "linear-gradient(160deg, #23234a 0%, #16172e 55%, #0e0f1d 100%)",
        color: INK,
        fontFamily:
          'ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
        display: "flex",
        flexDirection: "column",
        padding: "32px 30px",
        boxSizing: "border-box",
        wordBreak: "keep-all",
      }}
    >
      {/* 머리말 */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <div
          style={{
            width: 20,
            height: 20,
            borderRadius: 6,
            background: ACCENT,
            color: "#16172e",
            fontSize: 12,
            fontWeight: 700,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          T
        </div>
        <span style={{ fontSize: 12.5, fontWeight: 600, letterSpacing: "0.02em" }}>
          Thinkalike
        </span>
        <span style={{ marginLeft: "auto", fontSize: 11, color: DIM }}>
          내 사고 프로필
        </span>
      </div>

      {/* 별명 */}
      <div style={{ marginTop: 26 }}>
        <p style={{ margin: 0, fontSize: 11.5, color: ACCENT, fontWeight: 600 }}>
          나의 사고 스타일
        </p>
        <h1
          style={{
            margin: "8px 0 0",
            fontSize: 27,
            lineHeight: 1.28,
            fontWeight: 700,
            letterSpacing: "-0.02em",
          }}
        >
          {shareCard.styleTitle}
        </h1>
        <p style={{ margin: "8px 0 0", fontSize: 13.5, color: DIM, lineHeight: 1.5 }}>
          {shareCard.oneLiner}
        </p>
      </div>

      {/* 육각형 + 두드러진 성향 */}
      <div
        style={{
          marginTop: 20,
          display: "flex",
          alignItems: "center",
          gap: 18,
        }}
      >
        <svg width={HEX_SIZE} height={HEX_SIZE} style={{ flexShrink: 0 }}>
          <polygon
            points={hexPolygon(() => 100)}
            fill="none"
            stroke="rgba(255,255,255,0.13)"
          />
          <polygon
            points={hexPolygon(() => 50)}
            fill="none"
            stroke="rgba(255,255,255,0.09)"
          />
          <polygon
            points={hexPolygon((index) => profile.traits[TRAIT_KEYS[index]].score)}
            fill={ACCENT}
            fillOpacity={0.3}
            stroke={ACCENT}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </svg>

        <div style={{ flex: 1, minWidth: 0 }}>
          {shareCard.topTraits.map((trait) => (
            <div key={trait.key} style={{ marginBottom: 11 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 12.5,
                  marginBottom: 4,
                }}
              >
                <span style={{ fontWeight: 600 }}>{trait.label}</span>
                <span style={{ color: DIM }}>{trait.score}</span>
              </div>
              <div
                style={{
                  height: 4,
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.11)",
                }}
              >
                <div
                  style={{
                    width: `${trait.score}%`,
                    height: "100%",
                    borderRadius: 999,
                    background: ACCENT,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 닮은 인물 */}
      <div
        style={{
          marginTop: "auto",
          borderTop: "1px solid rgba(255,255,255,0.12)",
          paddingTop: 16,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 11.5, color: DIM }}>가장 닮은 인물</p>
          <p
            style={{
              margin: "4px 0 0",
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: "-0.01em",
            }}
          >
            {shareCard.topPersonName}
          </p>
        </div>
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <p
            style={{
              margin: 0,
              fontSize: 26,
              fontWeight: 700,
              color: ACCENT,
              lineHeight: 1,
            }}
          >
            {shareCard.topPersonScore}
            <span style={{ fontSize: 14 }}>%</span>
          </p>
          <p style={{ margin: "3px 0 0", fontSize: 11, color: DIM }}>일치</p>
        </div>
      </div>
    </div>
  );
}
