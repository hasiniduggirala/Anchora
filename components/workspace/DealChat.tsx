import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import type { Metrics } from "@/lib/risk-engine";

const SUGGESTIONS = [
  "What would break this deal?",
  "Where is the rent roll weakest?",
  "How aggressive is this scenario?",
  "What should I ask the broker first?",
];

const textOf = (m: UIMessage) =>
  m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");

export function DealChat({
  dealId,
  initialMessages,
  scenarioLabel,
  metrics,
  onPersist,
  onHistoryChange,
}: {
  dealId: string;
  initialMessages: { id: string; role: string; content: string }[];
  scenarioLabel: string;
  metrics: Metrics;
  onPersist: (msgs: { role: string; content: string }[]) => void;
  onHistoryChange?: (msgs: { id: string; role: string; content: string }[]) => void;
}) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [input, setInput] = useState("");
  const contextRef = useRef({ scenarioLabel, metrics });
  contextRef.current = { scenarioLabel, metrics };
  const persistedRef = useRef(new Set<string>());
  const seedIdsRef = useRef(new Set(initialMessages.map((m) => m.id)));

  const seeded = useMemo<UIMessage[]>(
    () =>
      initialMessages.map((m) => ({
        id: m.id,
        role: m.role as UIMessage["role"],
        parts: [{ type: "text", text: m.content }],
      })),
    // Seed once per deal; later updates are owned by the page-level history.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dealId],
  );

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        prepareSendMessagesRequest: async ({ messages }) => {
          const { data } = await supabase.auth.getSession();
          return {
            headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` },
            body: {
              messages,
              dealId,
              scenarioLabel: contextRef.current.scenarioLabel,
              metrics: contextRef.current.metrics,
            },
          };
        },
      }),
    [dealId],
  );

  const { messages, sendMessage, status } = useChat({
    id: dealId,
    messages: seeded,
    transport,
    onError: (e) => toast.error(e.message || "The analyst could not respond."),
  });

  useEffect(() => {
    if (status !== "ready") return;
    onHistoryChange?.(messages.map((m) => ({ id: m.id, role: m.role, content: textOf(m) })));
    const unsaved = messages.filter(
      (m) => !persistedRef.current.has(m.id) && !seedIdsRef.current.has(m.id),
    );
    if (!unsaved.length) return;
    unsaved.forEach((m) => persistedRef.current.add(m.id));
    onPersist(unsaved.map((m) => ({ role: m.role, content: textOf(m) })));
  }, [messages, status, onPersist, onHistoryChange]);


  useEffect(() => {
    textareaRef.current?.focus();
  }, [dealId, status]);

  const busy = status === "submitted" || status === "streaming";

  function submit(text: string) {
    const value = text.trim();
    if (!value || busy) return;
    setInput("");
    sendMessage({ text: value });
  }

  return (
    <div className="surface-panel flex h-[70vh] min-h-[520px] flex-col overflow-hidden">
      <div className="border-b border-border px-5 py-4">
        <h3 className="text-base">AI Analyst</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Chat with your AI investment analyst about this deal, underwriting assumptions, risks, and uploaded documents.
        </p>
      </div>

      <Conversation className="flex-1">
        <ConversationContent className="space-y-4">
          {messages.length === 0 ? (
            <div className="px-2 py-8">
              <p className="text-sm text-muted-foreground">
                I've read the documents on this deal. Ask me anything — or start here:
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => submit(s)}
                    className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {messages.map((m) => (
            <Message from={m.role} key={m.id}>
              {m.role === "assistant" ? (
                <div className="prose prose-invert prose-sm max-w-none text-sm leading-relaxed text-foreground/90 [&_a]:text-primary [&_strong]:text-foreground">
                  <ReactMarkdown>{textOf(m)}</ReactMarkdown>
                </div>
              ) : (
                <MessageContent>{textOf(m)}</MessageContent>
              )}
            </Message>
          ))}

          {status === "submitted" ? (
            <Shimmer className="px-2 text-sm">Reading the deal…</Shimmer>
          ) : null}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="border-t border-border p-4">
        <PromptInput
          onSubmit={(_msg, e) => {
            e.preventDefault();
            submit(input);
          }}
        >
          <PromptInputTextarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about the rent roll, the downside case, the broker's assumptions…"
          />
          <PromptInputFooter className="justify-end">
            <PromptInputSubmit status={status} disabled={!input.trim() || busy} />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  );
}
