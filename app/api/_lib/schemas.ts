/**
 * JSON 본문을 받는 API(/api/match, /api/books)가 들어온 값을 검사하는 규칙.
 * 화면이 잘못된 모양을 보냈을 때 500 대신 400과 설명을 돌려주기 위한 것입니다.
 */
import { z } from "zod";

const traitKey = z.enum([
  "analytical",
  "exploratory",
  "systematic",
  "skeptical",
  "pragmatic",
  "relational",
]);

const traitScore = z.object({
  key: traitKey,
  score: z.number().min(0).max(100),
  confidence: z.number().min(0).max(1),
  rationale: z.string(),
});

const traitScores = z.object({
  analytical: traitScore,
  exploratory: traitScore,
  systematic: traitScore,
  skeptical: traitScore,
  pragmatic: traitScore,
  relational: traitScore,
});

/** ThinkingProfile 검사 규칙 */
export const profileSchema = z.object({
  traits: traitScores,
  interests: z.array(
    z.object({
      label: z.string(),
      weight: z.number(),
      keywords: z.array(z.string()),
    }),
  ),
  style: z.object({
    title: z.string(),
    summary: z.string(),
    questionPatterns: z.array(
      z.object({
        label: z.string(),
        share: z.number(),
        meaning: z.string(),
      }),
    ),
  }),
  confidence: z.number().min(0).max(1),
});

const insight = z.object({
  title: z.string(),
  observation: z.string(),
  cause: z.string(),
  response: z.string(),
  relatedTraits: z.array(traitKey),
});

/** StrengthsAndBlindSpots 검사 규칙 */
export const insightsSchema = z.object({
  strengths: z.array(insight),
  blindSpot: insight,
});

/** POST /api/match 본문 */
export const matchRequestSchema = z.object({
  profile: profileSchema,
  limit: z.number().int().min(1).max(10).optional(),
});

/** POST /api/books 본문 */
export const booksRequestSchema = z.object({
  profile: profileSchema,
  insights: insightsSchema,
});
