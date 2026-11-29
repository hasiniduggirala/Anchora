import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { FileSearch } from "lucide-react";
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
import { askOfferingMemorandum } from "@/lib/om-webhook";

type Turn = { id: string; role: string; content: string };

const SUGGESTIONS = [
  "What is the in-place occupancy?",
  "How is the rent roll described?",
  "What does the document say about operating expenses?",
  "Are there any deferred maintenance items?",
];

export function OmChat({
  dealId,
  omText,
  turns,
  onTurns,
  onPersist,
}: {
  dealId: string;
  omText: string;
  turns: Turn[];
  onTurns: (updater: (prev: Turn[]) => Turn[]) => void;
  onPersist?: (msgs: { role: string; content: string }[]) => void;
}) {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, [busy]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    setInput("");
    const userTurn: Turn = { id: `u-${Date.now()}`, role: "user", content: q };
    onTurns((t) => [...t, userTurn]);
    setBusy(true);
    try {
      const answer = await askOfferingMemorandum({ dealId, omText, question: q });
      const assistantTurn: Turn = { id: `a-${Date.now()}`, role: "assistant", content: answer };
      onTurns((t) => [...t, assistantTurn]);
      onPersist?.([
        { role: "user", content: q },
        { role: "assistant", content: answer },
      ]);
    } catch (e) {
      console.error("[Anchora] Ask the OM failed", e);
      toast.error((e as Error).message || "The analyst could not respond.");
    } finally {
      setBusy(false);
    }
  }


  return (
    <div className="surface-panel flex h-[70vh] min-h-[520px] flex-col overflow-hidden">
      <div className="flex items-start gap-3 border-b border-border px-5 py-4">
        <FileSearch className="mt-0.5 size-4 text-primary" />
        <div>
          <h3 className="text-base">Ask the OM</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Answers come only from the uploaded Offering Memorandum, with the relevant passage quoted
            where possible.
          </p>
        </div>
      </div>

      <Conversation className="flex-1">
        <ConversationContent className="space-y-4">
          {turns.length === 0 ? (
            <div className="px-2 py-8">
              <p className="text-sm text-muted-foreground">
                Ask anything about the document. If it isn't in the OM, I'll say so rather than guess.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => ask(s)}
                    className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {turns.map((t) => (
            <Message from={t.role === "assistant" ? "assistant" : "user"} key={t.id}>
              {t.role === "assistant" ? (
                <div className="prose prose-sm max-w-none text-sm leading-relaxed text-foreground/90 [&_a]:text-primary [&_blockquote]:border-l-2 [&_blockquote]:border-brass [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground [&_strong]:text-foreground">
                  <ReactMarkdown>{t.content}</ReactMarkdown>
                </div>
              ) : (
                <MessageContent>{t.content}</MessageContent>
              )}
            </Message>
          ))}

          {busy ? <Shimmer className="px-2 text-sm">Searching the Offering Memorandum…</Shimmer> : null}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="border-t border-border p-4">
        <PromptInput
          onSubmit={(_msg, e) => {
            e.preventDefault();
            ask(input);
          }}
        >
          <PromptInputTextarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about occupancy, rents, expenses, the market section…"
          />
          <PromptInputFooter className="justify-end">
            <PromptInputSubmit status={busy ? "submitted" : "ready"} disabled={!input.trim() || busy} />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  );
}
