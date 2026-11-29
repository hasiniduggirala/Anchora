import { useEffect, useRef, useState } from "react";
import { FileText, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type StagedDoc = {
  name: string;
  docType: string;
  mimeType: string;
  size: number;
  text?: string;
  dataUrl?: string;
  file?: File;
};

const DOC_TYPES = ["Offering memorandum", "Rent roll", "Financial statement", "Supporting"];

const STAGES = [
  "Reading Offering Memorandum…",
  "Extracting Property Information…",
  "Evaluating Investment Risks…",
  "Generating Recommendation…",
];


function guessType(name: string) {
  const n = name.toLowerCase();
  if (n.includes("rent") || n.includes("roll")) return "Rent roll";
  if (n.includes("t12") || n.includes("t-12") || n.includes("p&l") || n.includes("financial"))
    return "Financial statement";
  if (n.includes("om") || n.includes("offering") || n.includes("memo")) return "Offering memorandum";
  return "Supporting";
}




function AnalysisProgress() {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 4200);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="mt-6 rounded-2xl border border-border bg-accent/40 p-6">
      <ol className="space-y-3">
        {STAGES.map((s, i) => (
          <li
            key={s}
            className={cn(
              "flex items-center gap-3 text-sm transition-colors duration-500",
              i < stage
                ? "text-muted-foreground"
                : i === stage
                  ? "text-foreground"
                  : "text-muted-foreground/50",
            )}
          >
            <span
              className={cn(
                "size-1.5 shrink-0 rounded-full transition-all duration-500",
                i < stage
                  ? "bg-signal"
                  : i === stage
                    ? "animate-pulse bg-primary ring-4 ring-primary/15"
                    : "bg-border",
              )}
            />
            {s}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function DocumentIntake({
  existing,
  onAnalyze,
  analyzing,
}: {
  existing: { id: string; name: string; doc_type: string }[];
  onAnalyze: (docs: StagedDoc[]) => void;
  analyzing: boolean;
}) {
  const [staged, setStaged] = useState<StagedDoc[]>([]);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function ingest(files: FileList | null) {
    if (!files?.length) return;
    const next: StagedDoc[] = [];
    for (const file of Array.from(files)) {
      const isText = /^(text\/|application\/json)/.test(file.type) || /\.(txt|csv|md|json)$/i.test(file.name);
      next.push({
        name: file.name,
        docType: guessType(file.name),
        mimeType: file.type || "application/octet-stream",
        size: file.size,
        text: isText ? await file.text() : undefined,
        file,
      });
    }
    setStaged((s) => [...s, ...next]);
  }


  return (
    <div className="surface-panel p-8">
      <p className="eyebrow">Step one</p>
      <h3 className="mt-3 text-2xl">Upload the Offering Memorandum</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Add the OM, rent roll, T-12 and any supporting documents — the analyst reads them together.
      </p>

      {existing.length > 0 ? (
        <div className="mt-6 space-y-2">
          {existing.map((d) => (
            <div
              key={d.id}
              className="flex items-center gap-3 rounded-xl border border-border bg-surface-raised/60 px-4 py-3"
            >
              <FileText className="size-4 text-primary" />
              <span className="min-w-0 flex-1 truncate text-sm">{d.name}</span>
              <Badge variant="secondary">{d.doc_type}</Badge>
            </div>
          ))}
        </div>
      ) : null}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          ingest(e.dataTransfer.files);
        }}
        className={cn(
          "mt-6 flex flex-col items-center gap-4 rounded-3xl border border-dashed border-input bg-accent/25 px-8 py-16 text-center shadow-[var(--shadow-soft)] transition-all duration-300",
          dragging && "-translate-y-0.5 border-primary bg-accent/60 shadow-[var(--shadow-lift)]",
        )}
      >
        <span className="flex size-14 items-center justify-center rounded-full bg-primary/10">
          <UploadCloud className="size-6 text-primary" />
        </span>
        <p className="text-base text-foreground">
          Drag and drop your documents here, or{" "}
          <button
            type="button"
            className="text-primary underline underline-offset-4 hover:text-signal"
            onClick={() => inputRef.current?.click()}
          >
            browse files
          </button>
        </p>
        <p className="text-xs tracking-wide text-muted-foreground">
          PDF, XLSX, CSV, TXT · up to 20MB each
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          accept=".pdf,.csv,.txt,.md,.json,.xlsx,.xls,.docx"
          onChange={(e) => ingest(e.target.files)}
        />
      </div>

      {staged.length > 0 ? (
        <div className="mt-5 space-y-2">
          {staged.map((d, i) => (
            <div
              key={`${d.name}-${i}`}
              className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3"
            >
              <FileText className="size-4 text-primary" />
              <span className="min-w-0 flex-1 truncate text-sm">{d.name}</span>
              <select
                value={d.docType}
                onChange={(e) =>
                  setStaged((s) =>
                    s.map((x, xi) => (xi === i ? { ...x, docType: e.target.value } : x)),
                  )
                }
                className="rounded-full border border-input bg-surface-raised px-3 py-1 text-xs text-foreground"
              >
                {DOC_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label={`Remove ${d.name}`}
                onClick={() => setStaged((s) => s.filter((_, xi) => xi !== i))}
                className="text-muted-foreground transition-colors hover:text-destructive"
              >
                <X className="size-4" />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {analyzing ? <AnalysisProgress /> : null}

      <Button
        size="lg"
        className="mt-6 w-full rounded-full"
        disabled={staged.length === 0 || analyzing}
        onClick={() => onAnalyze(staged)}
      >
        {analyzing ? "Anchora is working…" : "Analyze Offering Memorandum"}
      </Button>
    </div>
  );
}
