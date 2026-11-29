import { useCallback, useEffect, useRef, useState } from "react";

export type StoredMessage = { id: string; role: string; content: string };

const STALE_PATTERNS = [
  "={{",
  "{{ $json",
  "{{$json",
  "$json.output",
];

/** Drops placeholder/test rows such as `={{ $json.output }}` and empty turns. */
export function cleanMessages(msgs: StoredMessage[]): StoredMessage[] {
  const seen = new Set<string>();
  return msgs.filter((m) => {
    const content = (m?.content ?? "").trim();
    if (!content) return false;
    if (STALE_PATTERNS.some((p) => content.includes(p))) return false;
    const key = `${m.role}::${content}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const keyFor = (kind: string, dealId: string) => `anchora:chat:${kind}:${dealId}`;

/**
 * Chat history kept at the deal-page level and keyed by deal id, so it survives
 * tab switches / component unmounts and stays separate per deal.
 */
export function useDealChatHistory(kind: "askom" | "analyst", dealId: string, seed?: StoredMessage[]) {
  const [messages, setMessages] = useState<StoredMessage[]>([]);
  const loadedRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let stored: StoredMessage[] = [];
    try {
      const raw = window.localStorage.getItem(keyFor(kind, dealId));
      stored = raw ? (JSON.parse(raw) as StoredMessage[]) : [];
    } catch {
      stored = [];
    }
    loadedRef.current = dealId;
    setMessages(cleanMessages(stored));
  }, [kind, dealId]);

  // Seed from server-persisted history the first time it arrives for this deal.
  const seedLen = seed?.length ?? 0;
  useEffect(() => {
    if (!seedLen || loadedRef.current !== dealId) return;
    setMessages((prev) => (prev.length ? prev : cleanMessages(seed ?? [])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedLen, dealId]);

  const write = useCallback(
    (next: StoredMessage[] | ((prev: StoredMessage[]) => StoredMessage[])) => {
      setMessages((prev) => {
        const value = cleanMessages(typeof next === "function" ? next(prev) : next);
        try {
          window.localStorage.setItem(keyFor(kind, dealId), JSON.stringify(value));
        } catch {
          /* storage unavailable */
        }
        return value;
      });
    },
    [kind, dealId],
  );

  const clear = useCallback(() => {
    try {
      window.localStorage.removeItem(keyFor(kind, dealId));
    } catch {
      /* storage unavailable */
    }
    setMessages([]);
  }, [kind, dealId]);

  return { messages, setMessages: write, clear };
}
