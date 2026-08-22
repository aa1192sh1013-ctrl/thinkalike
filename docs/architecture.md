# Thinkalike 설계 문서

> 이 문서는 🧠 설계 담당(architect)이 관리합니다.
> 다른 담당자는 읽고 따르되, 고쳐야 할 내용이 있으면 설계 담당에게 알려 주세요.

---

## 1. 이 서비스가 하는 일

사용자가 ChatGPT에서 내려받은 대화 기록(`conversations.json`)을 올리면,
그 사람의 **사고 프로필**을 만들어 보여 줍니다.

- 성향 점수 6개 (분석적 / 탐색적 / 체계적 / 검증적 / 실용적 / 관계중심)
- 관심사 지도
- 질문 패턴에서 뽑아낸 사고 스타일 설명
- 강점 3개, 맹점 1개 (관찰 → 원인 → 대응 구조)
- 닮은 인물 Top 3와 그 이유
- 추천 도서 3권 (강화 / 도전 / 탐색)
- 결과 요약을 이미지로 저장하는 공유 카드

**회원가입은 없습니다.** 올리기 → 결과까지 한 번에 이어집니다.

---

## 2. 개인정보 원칙 — 모두가 지킬 것

이 서비스는 사람의 사적인 대화 기록을 다룹니다. 아래 세 가지는 협상 대상이 아닙니다.

1. **대화 원문은 결과에 절대 넣지 않습니다.**
   근거가 필요하면 원문 인용 대신 요약·재서술과 숫자만 씁니다.
   (예: `"..라고 물으셨네요"` ❌ → `"근거를 되묻는 질문이 네 번에 한 번꼴이었습니다"` ✅)
2. **원문은 서버 메모리 안에서만, 요청 처리 중에만 존재합니다.**
   파일로 저장하지 않고, 데이터베이스에 넣지 않고, 로그로 출력하지 않습니다.
3. **화면에 이 사실을 사람 말로 적어 둡니다.**
   업로드 화면에 "대화 내용은 저장되지 않습니다"를 눈에 띄게 표시합니다.

`lib/types.ts` 는 이 원칙을 타입으로도 나눠 두었습니다.
`ParsedMessage.text` 처럼 원문을 담는 필드는 **서버 내부 전용**이고,
`Report` 아래로 내려가는 타입에는 원문이 들어갈 자리가 아예 없습니다.

---

## 3. 화면 목록과 흐름

```
[랜딩]  ──시작하기──▶  [업로드]  ──파일 선택──▶  [분석중]  ──완료──▶  [결과 리포트]
                          │                        │                      │
                    개인정보 안내                파일 오류 시            공유 카드 열기
                                                 업로드로 복귀                 │
                                                                          [공유 카드]
```

| # | 화면 | 경로 | 무엇을 보여주나 |
|---|------|------|----------------|
| 1 | 랜딩 | `/` | 핵심 문구, 예시 결과 미리보기, "시작하기" 버튼 |
| 2 | 업로드 | `/upload` | 드래그 앤 드롭 영역, 파일 내려받는 법 안내, 개인정보 보호 문구 |
| 3 | 분석중 | `/analyzing` | 분석 단계를 순서대로 표시 (아래 5단계) |
| 4 | 결과 리포트 | `/report` | 프로필 → 관심사 → 사고 스타일 → 닮은 인물 → 강점 → 맹점 → 추천 도서 |
| 5 | 공유 카드 | `/share` | 결과 요약 카드, 이미지로 저장 버튼 |

경로는 제안입니다. 🎨 화면 개발 담당이 한 페이지 안에서 상태로 전환하는 방식을
택해도 됩니다 — 다만 **새로고침 없이 이어지는 흐름**은 지켜 주세요.

### 분석중 화면의 단계

`lib/types.ts` 의 `ANALYSIS_STAGES` 를 그대로 쓰면 됩니다.

1. 대화 기록을 읽고 있어요
2. 사고 성향을 계산하고 있어요
3. 강점과 맹점을 찾고 있어요
4. 닮은 인물을 찾고 있어요
5. 추천 도서를 고르고 있어요
6. 리포트를 완성했어요

### 결과 리포트 화면의 순서

읽는 사람이 자기 이야기라고 느끼는 순서로 배치했습니다. 바꾸지 마세요.

1. **사고 스타일 한 줄 별명** — 가장 먼저 눈에 들어오는 자리
2. **성향 점수 6축** — 육각형 그래프 또는 막대
3. **관심사 지도** — 비중이 큰 순서대로
4. **사고 스타일 설명** — 질문 패턴과 함께
5. **닮은 인물 Top 3** — 1위를 크게, 2·3위는 나란히
6. **강점 3개** — 관찰 / 원인 / 대응을 각각 구분해서
7. **맹점 1개** — 강점 뒤에 와야 방어감이 덜합니다
8. **추천 도서 3권** — 강화 / 도전 / 탐색 이름표와 함께
9. **공유 카드 열기 버튼**

---

## 4. 데이터 구조

모든 형태는 **`lib/types.ts` 한 파일**에 있습니다. 이 파일이 유일한 기준입니다.
형태를 바꿔야 하면 코드에서 바꾸지 말고 설계 담당에게 먼저 말해 주세요.

### 데이터가 흘러가는 순서

```
conversations.json (원본 파일)
        │  RawConversationsFile
        ▼
  lib/parser/**            대화 트리를 펴서 정리
        │  ParsedConversation[] + ConversationStats
        │  ⚠️ 여기까지만 원문을 들고 있습니다 (서버 내부 전용)
        ▼
  lib/analysis/**          성향 점수 · 관심사 · 사고 스타일 · 강점/맹점
        │  ThinkingProfile + StrengthsAndBlindSpots
        ▼
  lib/matching/**          인물 비교 · 도서 선택
        │  PersonMatch[] + BookRecommendation[]
        ▼
      Report               화면이 받는 최종 모양 (원문 없음)
```

### 핵심 타입 요약

| 타입 | 무엇 | 만드는 사람 |
|------|------|------------|
| `RawConversation` | ChatGPT 내보내기 파일의 원래 모양 | (외부) |
| `ParsedConversation` | 정리된 대화 — **서버 내부 전용** | ⚙️ 기능 |
| `ConversationStats` | 대화 개수 · 기간 · 분량 | ⚙️ 기능 |
| `ThinkingProfile` | 성향 점수 6축 + 관심사 + 사고 스타일 | ⚙️ 기능 |
| `Insight` | 관찰 → 원인 → 대응 구조의 항목 | ⚙️ 기능 |
| `Person` | 인물 후보 한 명 (`data/persons.json`) | 🧠 설계 · ⚙️ 기능 |
| `PersonMatch` | 닮은 인물 + 이유 + 다른 점 | ⚙️ 기능 |
| `BookCatalogEntry` | 책 목록의 한 권 (`data/books.json`) | 🧠 설계 · ⚙️ 기능 |
| `BookRecommendation` | 이 사람에게 맞춘 추천 한 권 | ⚙️ 기능 |
| `Report` | 화면이 받는 최종 모양 | ⚙️ 기능 |

### 성향 축 6개

각 축은 0~100 점수 하나입니다. **높다/낮다 모두 의미가 있습니다** —
낮은 점수를 "부족함"으로 표현하지 마세요.

| 키 | 축 이름 | 높으면 | 낮으면 |
|----|--------|--------|--------|
| `analytical` | 사고 방식 | 분석적 | 직관적 |
| `exploratory` | 관심 폭 | 탐색적 | 수렴적 |
| `systematic` | 일하는 방식 | 체계적 | 즉흥적 |
| `skeptical` | 받아들이는 자세 | 검증적 | 수용적 |
| `pragmatic` | 목적 지향 | 실용적 | 이론적 |
| `relational` | 관심의 대상 | 관계중심 | 과업중심 |

화면에 쓸 한국어 이름표는 `TRAIT_LABELS` 에 들어 있습니다. 직접 적지 말고 가져다 쓰세요.

---

## 5. API 규격

실제 구현은 ⚙️ 기능 개발 담당이 `app/api/**` 에 만듭니다.
🎨 화면 개발 담당은 이 표만 보고 화면을 만들 수 있습니다.

모든 응답은 `{ ok: true, data: ... }` 또는 `{ ok: false, error: { code, message } }` 입니다.
`error.message` 는 **사용자에게 그대로 보여 줘도 되는 한국어 문장**으로 씁니다.

| 메서드 | 경로 | 보내는 것 | 받는 것 | 타입 |
|--------|------|----------|---------|------|
| POST | `/api/parse` | `multipart/form-data`, 필드 `file` | 대화 개수 · 기간 · 분량 | `ParseResponse` |
| POST | `/api/analyze` | `multipart/form-data`, 필드 `file` | **리포트 전체** | `AnalyzeResponse` |
| POST | `/api/match` | JSON `{ profile, limit? }` | 닮은 인물 3명 | `MatchResponse` |
| POST | `/api/books` | JSON `{ profile, insights }` | 추천 도서 3권 | `BooksResponse` |

**화면은 기본적으로 `/api/analyze` 하나만 호출하면 됩니다.**
나머지 셋은 부분을 다시 계산하거나 시험할 때 씁니다.

### 오류 코드

| 코드 | 언제 | 화면이 할 일 |
|------|------|-------------|
| `INVALID_FILE` | JSON이 아니거나 읽을 수 없음 | 업로드 화면으로 되돌리고 안내 |
| `FILE_TOO_LARGE` | 50MB 초과 | 크기 제한 안내 |
| `UNSUPPORTED_FORMAT` | ChatGPT 내보내기 형식이 아님 | 파일 내려받는 법 다시 안내 |
| `NOT_ENOUGH_DATA` | 분석할 대화가 너무 적음 | 최소 몇 개가 필요한지 안내 |
| `ANALYSIS_FAILED` | 분석 중 실패 | 다시 시도 버튼 |
| `INTERNAL_ERROR` | 그 외 | 다시 시도 버튼 |

업로드 한도는 `UPLOAD_LIMITS` 에 있습니다. 화면과 서버가 **같은 값**을 씁니다.

---

## 6. 폴더 구조와 담당

```
thinkalike/
├── app/
│   ├── layout.tsx           🎨 화면        (현재 설계 담당의 자리표시)
│   ├── page.tsx             🎨 화면        (현재 설계 담당의 자리표시)
│   ├── globals.css          🎨 화면        (현재 설계 담당의 자리표시)
│   ├── upload/ analyzing/ report/ share/   🎨 화면  (아직 없음)
│   └── api/
│       ├── parse/route.ts   ⚙️ 기능
│       ├── analyze/route.ts ⚙️ 기능
│       ├── match/route.ts   ⚙️ 기능
│       └── books/route.ts   ⚙️ 기능
├── components/              🎨 화면
├── lib/
│   ├── types.ts             🧠 설계  ← 모두가 읽는 기준 파일
│   ├── parser/              ⚙️ 기능
│   ├── analysis/            ⚙️ 기능
│   └── matching/            ⚙️ 기능
├── data/
│   ├── persons.json         🧠 설계 + ⚙️ 기능 (같이 씀)
│   ├── books.json           🧠 설계 + ⚙️ 기능 (같이 씀)
│   └── sample-report.json   🧠 설계  ← 화면 담당이 예시 데이터로 쓸 것
├── docs/
│   ├── architecture.md      🧠 설계  ← 이 문서
│   └── review-notes.md      🔍 검수  (아직 없음)
├── package.json             🧠 설계
├── tsconfig.json            🧠 설계
├── next.config.ts           🧠 설계
└── postcss.config.mjs       🧠 설계
```

### 담당자별로 만들 파일

**⚙️ 기능 개발 담당**

- `lib/parser/parse-conversations.ts` — 원본 파일 → `ParsedConversation[]`, `ConversationStats`
- `lib/analysis/traits.ts` — 성향 점수 6축
- `lib/analysis/interests.ts` — 관심사 비중
- `lib/analysis/style.ts` — 질문 패턴 → 사고 스타일 문장
- `lib/analysis/insights.ts` — 강점 3개 + 맹점 1개
- `lib/matching/match-persons.ts` — `data/persons.json` 과 비교
- `lib/matching/recommend-books.ts` — `data/books.json` 에서 3권 선택
- `app/api/parse/route.ts`, `app/api/analyze/route.ts`, `app/api/match/route.ts`, `app/api/books/route.ts`
- `.env.local` — AI 분석에 열쇠(키)를 쓴다면 여기에. **커밋 금지** (이미 `.gitignore` 에 있음)

**🎨 화면 개발 담당**

- `app/page.tsx` — 랜딩 (지금 자리표시를 교체)
- `app/layout.tsx`, `app/globals.css` — 지금 자리표시를 교체
- `app/upload/page.tsx` — 업로드
- `app/analyzing/page.tsx` — 분석중
- `app/report/page.tsx` — 결과 리포트
- `app/share/page.tsx` — 공유 카드
- `components/**` — 육각형 그래프, 관심사 막대, 인물 카드, 인사이트 카드, 도서 카드, 공유 카드 등

---

## 7. 함께 쓰는 데이터 파일

### `data/persons.json` — 인물 9명

`{ schemaVersion, note, persons: Person[] }` 모양입니다.
지금 들어 있는 인물은 성향 공간에 고르게 퍼지도록 골랐습니다.

| id | 이름 | 두드러진 축 |
|----|------|-----------|
| `richard-feynman` | 리처드 파인만 | 검증적 95 · 분석적 92 |
| `marie-curie` | 마리 퀴리 | 체계적 93 · 수렴적(탐색 28) |
| `leonardo-da-vinci` | 레오나르도 다 빈치 | 탐색적 98 · 즉흥적(체계 26) |
| `hannah-arendt` | 한나 아렌트 | 검증적 91 · 이론적(실용 24) |
| `steve-jobs` | 스티브 잡스 | 실용적 90 · 직관적(분석 38) |
| `jeong-yak-yong` | 정약용 | 체계적 96 · 실용적 94 |
| `alan-turing` | 앨런 튜링 | 분석적 97 · 과업중심(관계 22) |
| `virginia-woolf` | 버지니아 울프 | 관계중심 95 · 이론적(실용 20) |
| `charles-darwin` | 찰스 다윈 | 체계적 91 · 검증적 88 |

인물을 더 넣을 때 지켜 주세요.

- `traits` 6축을 **모두** 채웁니다. 하나라도 비면 매칭 계산이 깨집니다.
- 극단값을 두려워하지 마세요. 20이나 95가 있어야 매칭 결과가 갈립니다.
- `hallmark` 는 **인용문이 아니라 요약문**입니다. 실제 발언을 따옴표로 옮기지 마세요.

### `data/books.json` — 책 17권

`{ schemaVersion, note, books: BookCatalogEntry[] }` 모양입니다.
`traitAffinity` 는 **양수면 그 축이 높은 사람에게 맞고(강화), 음수면 반대쪽을 건드립니다(도전)**.
`suitablePurposes` 로 강화/도전/탐색 중 어디에 쓸 수 있는지 표시해 두었습니다.

### `data/sample-report.json` — 예시 리포트 1건

`Report` 타입을 그대로 따르는 완성된 예시입니다.
🎨 화면 개발 담당은 API가 아직 없어도 **이 파일만 불러오면 모든 화면을 만들 수 있습니다.**

```ts
import sample from "@/data/sample-report.json";
import type { Report } from "@/lib/types";

const report = sample as unknown as Report;
```

나중에 실제 API로 바꿀 때는 이 한 줄만 `fetch("/api/analyze")` 로 교체하면 됩니다.

---

## 8. 지금까지 만들어 둔 것

- Next.js 16 + React 19 + TypeScript + Tailwind CSS 4 프로젝트 뼈대
- `npm install` 완료, `npm run build` 통과, `npm run dev` 로 화면이 열리는 것 확인
- `lib/types.ts` — 모든 데이터 형태
- `data/persons.json` (9명), `data/books.json` (17권), `data/sample-report.json` (예시 1건)
- `app/layout.tsx`, `app/page.tsx`, `app/globals.css` — **자리표시**. 화면 담당이 교체할 것

### 실행하는 법

```bash
npm run dev
```

`http://localhost:3000` 을 여세요. 그 포트를 다른 프로그램이 쓰고 있으면
`npm run dev -- --port 3517` 처럼 포트를 바꿔서 여세요.

| 명령 | 하는 일 |
|------|--------|
| `npm run dev` | 개발용으로 실행 |
| `npm run build` | 배포용으로 만들기 (오류 확인용으로도 유용) |
| `npm run typecheck` | 타입만 검사 |

---

## 9. 알아 둘 점

- **`next dev` 를 돌리면 `AGENTS.md` 맨 아래에 Next.js가 자기 안내문을 덧붙입니다.**
  (`<!-- BEGIN:nextjs-agent-rules -->` 로 시작하는 부분)
  vibesquad가 쓴 위쪽 내용은 그대로 남으니 지우지 않아도 됩니다.
  지워도 다음 실행 때 다시 생깁니다.
- `tsconfig.json` 의 `jsx` 값은 `next build` 가 `react-jsx` 로 바꿔 놓습니다. 정상입니다.
- 업로드 파일이 클 수 있어 `next.config.ts` 에서 본문 크기 상한을 50MB로 잡아 두었습니다.
  `UPLOAD_LIMITS.maxFileBytes` 와 같은 값입니다. 한쪽만 바꾸지 마세요.
