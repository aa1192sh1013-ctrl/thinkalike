/**
 * ChatGPT 내보내기 파일(conversations.json)을 읽어 정리합니다.
 *
 * 내보내기 형식은 예고 없이 바뀌므로 모든 필드를 방어적으로 읽습니다.
 * 여기서 나오는 ParsedConversation 은 대화 원문을 들고 있습니다 —
 * **서버 안에서만** 쓰고 API 응답에 절대 넣지 마세요.
 */
import type {
  ConversationStats,
  MessageAuthorRole,
  ParsedConversation,
  ParsedMessage,
  ParseWarning,
  RawConversation,
  RawMappingNode,
  RawMessage,
} from "@/lib/types";

/** 파서가 돌려주는 것 */
export interface ParseResult {
  /** 정리된 대화 (원문 포함 — 서버 내부 전용) */
  conversations: ParsedConversation[];
  /** 화면에 보여줘도 안전한 요약 */
  stats: ConversationStats;
  /** 읽는 중 있었던 사소한 문제들 */
  warnings: ParseWarning[];
}

/** 경고를 종류별로 모아 세는 도구 */
class WarningCollector {
  private counts = new Map<ParseWarning["code"], number>();

  add(code: ParseWarning["code"]): void {
    this.counts.set(code, (this.counts.get(code) ?? 0) + 1);
  }

  toArray(): ParseWarning[] {
    const messages: Record<ParseWarning["code"], string> = {
      UNKNOWN_FORMAT: "형식을 알아볼 수 없는 항목이 있어 건너뛰었습니다.",
      EMPTY_CONVERSATION: "내용이 없는 대화가 있어 분석에서 제외했습니다.",
      MISSING_TIMESTAMP: "일부 대화에 시각 정보가 없어 기간 계산에서 제외했습니다.",
      TRUNCATED: "일부 메시지가 너무 길어 분석에 쓸 만큼만 잘라 읽었습니다.",
    };
    return [...this.counts.entries()].map(([code, count]) => ({
      code,
      message: messages[code],
      count,
    }));
  }
}

/** 메시지 하나가 이 길이를 넘으면 잘라서 읽습니다 (메모리 보호) */
const MAX_MESSAGE_CHARS = 20_000;

/** 유닉스 초 → ISO 8601 문자열. 값이 이상하면 null */
function toIso(seconds: unknown): string | null {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) {
    return null;
  }
  const date = new Date(seconds * 1000);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** content.parts 안에서 글자만 뽑아냅니다. 이미지·코드 실행 결과 등은 건너뜁니다. */
function extractText(message: RawMessage): string {
  const parts = message.content?.parts;
  if (!Array.isArray(parts)) return "";

  const pieces: string[] = [];
  for (const part of parts) {
    if (typeof part === "string") {
      pieces.push(part);
    } else if (part && typeof part === "object" && "text" in part) {
      // 일부 형식은 { text: "..." } 모양으로 들어옵니다.
      const text = (part as { text?: unknown }).text;
      if (typeof text === "string") pieces.push(text);
    }
  }
  return pieces.join("\n").trim();
}

/** 원본 노드가 쓸 만한 메시지인지 확인하고 정리합니다. */
function toParsedMessage(
  node: RawMappingNode,
  warnings: WarningCollector,
): ParsedMessage | null {
  const message = node.message;
  if (!message) return null;

  const role = message.author?.role;
  if (role !== "user" && role !== "assistant" && role !== "system" && role !== "tool") {
    return null;
  }

  // 숨은 시스템 메시지는 분석 대상이 아닙니다.
  if (message.metadata && (message.metadata as { is_visually_hidden_from_conversation?: boolean }).is_visually_hidden_from_conversation) {
    return null;
  }

  let text = extractText(message);
  if (!text) return null;

  if (text.length > MAX_MESSAGE_CHARS) {
    text = text.slice(0, MAX_MESSAGE_CHARS);
    warnings.add("TRUNCATED");
  }

  return {
    role: role as MessageAuthorRole,
    text,
    createdAt: toIso(message.create_time),
    charCount: text.length,
  };
}

/** 대화 트리(mapping)를 시간순 메시지 목록으로 펴 줍니다. */
function flattenMapping(
  mapping: Record<string, RawMappingNode> | undefined,
  warnings: WarningCollector,
): ParsedMessage[] {
  if (!mapping || typeof mapping !== "object") return [];

  const messages: ParsedMessage[] = [];
  for (const node of Object.values(mapping)) {
    if (!node || typeof node !== "object") continue;
    const parsed = toParsedMessage(node, warnings);
    if (parsed) messages.push(parsed);
  }

  // 시각이 있는 것끼리는 시간순으로. 시각이 없는 것은 뒤로 보냅니다.
  messages.sort((a, b) => {
    if (a.createdAt && b.createdAt) return a.createdAt.localeCompare(b.createdAt);
    if (a.createdAt) return -1;
    if (b.createdAt) return 1;
    return 0;
  });

  return messages;
}

/**
 * 업로드된 JSON이 ChatGPT 내보내기 형식인지 확인하고 대화 배열을 꺼냅니다.
 * 배열이 바로 오는 형식과 { conversations: [...] } 로 감싸인 형식을 모두 받습니다.
 */
export function extractConversationArray(raw: unknown): RawConversation[] | null {
  if (Array.isArray(raw)) return raw as RawConversation[];

  if (raw && typeof raw === "object") {
    const wrapped = (raw as { conversations?: unknown }).conversations;
    if (Array.isArray(wrapped)) return wrapped as RawConversation[];
  }

  return null;
}

/** 대화 배열이 실제로 ChatGPT 형식처럼 보이는지 훑어봅니다. */
export function looksLikeChatGptExport(items: RawConversation[]): boolean {
  if (items.length === 0) return false;
  // 앞쪽 몇 개만 봐도 충분합니다.
  const sample = items.slice(0, 20);
  return sample.some(
    (item) =>
      item != null &&
      typeof item === "object" &&
      typeof (item as RawConversation).mapping === "object" &&
      (item as RawConversation).mapping !== null,
  );
}

/** 두 시각 사이가 며칠인지 (같은 날이면 0) */
function daysBetween(fromIso: string, toIso_: string): number {
  const from = new Date(fromIso).getTime();
  const to = new Date(toIso_).getTime();
  if (!Number.isFinite(from) || !Number.isFinite(to)) return 0;
  return Math.max(0, Math.floor((to - from) / 86_400_000));
}

/** 정리된 대화 목록에서 통계를 계산합니다. */
export function buildStats(conversations: ParsedConversation[]): ConversationStats {
  let messageCount = 0;
  let userMessageCount = 0;
  let userCharCount = 0;
  const timestamps: string[] = [];

  for (const conversation of conversations) {
    messageCount += conversation.messageCount;
    userMessageCount += conversation.userMessageCount;
    for (const message of conversation.messages) {
      if (message.role === "user") userCharCount += message.charCount;
    }
    if (conversation.createdAt) timestamps.push(conversation.createdAt);
    if (conversation.updatedAt) timestamps.push(conversation.updatedAt);
  }

  timestamps.sort();
  const firstConversationAt = timestamps[0] ?? null;
  const lastConversationAt = timestamps[timestamps.length - 1] ?? null;

  const spanDays =
    firstConversationAt && lastConversationAt
      ? daysBetween(firstConversationAt, lastConversationAt)
      : 0;

  const conversationCount = conversations.length;

  return {
    conversationCount,
    messageCount,
    userMessageCount,
    userCharCount,
    firstConversationAt,
    lastConversationAt,
    spanDays,
    averageUserMessageLength:
      userMessageCount > 0 ? Math.round(userCharCount / userMessageCount) : 0,
    conversationsPerDay:
      spanDays > 0
        ? Math.round((conversationCount / spanDays) * 100) / 100
        : conversationCount,
  };
}

/**
 * 원본 JSON을 정리된 대화 목록과 통계로 바꿉니다.
 * 형식이 아예 다르면 null 을 돌려줍니다 — 호출한 쪽에서 UNSUPPORTED_FORMAT 으로 처리하세요.
 */
export function parseConversations(raw: unknown): ParseResult | null {
  const items = extractConversationArray(raw);
  if (!items) return null;
  if (!looksLikeChatGptExport(items)) return null;

  const warnings = new WarningCollector();
  const conversations: ParsedConversation[] = [];

  for (const [index, item] of items.entries()) {
    if (!item || typeof item !== "object") {
      warnings.add("UNKNOWN_FORMAT");
      continue;
    }

    const messages = flattenMapping(item.mapping, warnings);
    if (messages.length === 0) {
      warnings.add("EMPTY_CONVERSATION");
      continue;
    }

    const createdAt = toIso(item.create_time);
    const updatedAt = toIso(item.update_time);
    if (!createdAt && !updatedAt) warnings.add("MISSING_TIMESTAMP");

    conversations.push({
      id: item.conversation_id ?? item.id ?? `conversation-${index}`,
      title: typeof item.title === "string" ? item.title : "",
      createdAt,
      updatedAt: updatedAt ?? createdAt,
      messages,
      userMessageCount: messages.filter((m) => m.role === "user").length,
      messageCount: messages.length,
    });
  }

  return {
    conversations,
    stats: buildStats(conversations),
    warnings: warnings.toArray(),
  };
}

/** 사용자가 쓴 메시지만 모아 줍니다. 분석은 전부 이것만 봅니다. */
export function collectUserMessages(conversations: ParsedConversation[]): ParsedMessage[] {
  const result: ParsedMessage[] = [];
  for (const conversation of conversations) {
    for (const message of conversation.messages) {
      if (message.role === "user") result.push(message);
    }
  }
  return result;
}
