/**
 * 성향 6축을 육각형으로 그립니다.
 *
 * 축은 양쪽이 다 의미 있는 값이라(50이 가운데) 50 지점의 눈금을 눈에 띄게 그려서
 * "안쪽으로 들어간 것 = 부족한 것"으로 읽히지 않게 했습니다.
 */
import { TRAIT_KEYS, TRAIT_LABELS, type TraitScores } from "@/lib/types";

const SIZE = 320;
const CENTER = SIZE / 2;
const RADIUS = 96;

/** 점수(0~100)를 중심에서의 좌표로 바꿉니다 */
function pointAt(index: number, score: number): [number, number] {
  const angle = (-90 + index * 60) * (Math.PI / 180);
  const distance = (score / 100) * RADIUS;
  return [CENTER + Math.cos(angle) * distance, CENTER + Math.sin(angle) * distance];
}

/** 축 이름표를 놓을 자리 */
function labelAt(index: number): [number, number] {
  const angle = (-90 + index * 60) * (Math.PI / 180);
  return [CENTER + Math.cos(angle) * (RADIUS + 34), CENTER + Math.sin(angle) * (RADIUS + 34)];
}

function polygon(score: (index: number) => number): string {
  return TRAIT_KEYS.map((_, index) => pointAt(index, score(index)).join(",")).join(" ");
}

export function TraitRadar({ traits }: { traits: TraitScores }) {
  const shape = polygon((index) => traits[TRAIT_KEYS[index]].score);

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className="mx-auto h-auto w-full max-w-[320px]"
      role="img"
      aria-label={`성향 6축 그래프. ${TRAIT_KEYS.map((key) => {
        const label = TRAIT_LABELS[key];
        const score = traits[key].score;
        return `${score >= 50 ? label.highLabel : label.lowLabel} ${score}점`;
      }).join(", ")}`}
    >
      {/* 바깥 눈금 */}
      {[100, 75, 50, 25].map((ring) => (
        <polygon
          key={ring}
          points={polygon(() => ring)}
          fill="none"
          stroke="var(--line)"
          strokeWidth={ring === 50 ? 1.5 : 1}
          strokeDasharray={ring === 50 ? "3 3" : undefined}
        />
      ))}

      {/* 중심에서 각 꼭짓점으로 뻗는 선 */}
      {TRAIT_KEYS.map((key, index) => {
        const [x, y] = pointAt(index, 100);
        return (
          <line
            key={key}
            x1={CENTER}
            y1={CENTER}
            x2={x}
            y2={y}
            stroke="var(--line)"
            strokeWidth={1}
          />
        );
      })}

      {/* 실제 점수 */}
      <polygon
        points={shape}
        fill="var(--accent)"
        fillOpacity={0.16}
        stroke="var(--accent)"
        strokeWidth={2}
        strokeLinejoin="round"
      />

      {TRAIT_KEYS.map((key, index) => {
        const [x, y] = pointAt(index, traits[key].score);
        return <circle key={key} cx={x} cy={y} r={3.5} fill="var(--accent)" />;
      })}

      {/* 축 이름 */}
      {TRAIT_KEYS.map((key, index) => {
        const [x, y] = labelAt(index);
        const label = TRAIT_LABELS[key];
        const score = traits[key].score;
        const side = score >= 50 ? label.highLabel : label.lowLabel;
        // 위·아래 꼭짓점은 가운데, 좌우는 바깥쪽으로 정렬합니다.
        const anchor = index === 0 || index === 3 ? "middle" : x > CENTER ? "start" : "end";

        return (
          <text key={key} x={x} y={y} textAnchor={anchor} className="select-none">
            <tspan
              x={x}
              dy="-2"
              fill="var(--ink)"
              fontSize="12.5"
              fontWeight="600"
            >
              {side}
            </tspan>
            <tspan x={x} dy="15" fill="var(--faint)" fontSize="11.5">
              {score}
            </tspan>
          </text>
        );
      })}
    </svg>
  );
}
