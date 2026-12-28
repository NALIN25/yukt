import { Check, Copy, Square } from "lucide-react";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { useAi } from "@/lib/ai";

export async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    toast.error("Your browser did not allow copying. Select the text instead.");
    return false;
  }
}
/** Shows an AI answer as it is written. Images are dropped so an answer can never load an outside address. */
export function Answer({ ai, waiting = "Thinking" }: { ai: ReturnType<typeof useAi>; waiting?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div aria-live="polite" aria-busy={ai.running}>
      {ai.running && !ai.text && <p className="animate-pulse text-muted-foreground">{waiting}…</p>}
      {ai.text && <div className="prose-yukt"><ReactMarkdown disallowedElements={["img"]}>{ai.text}</ReactMarkdown></div>}
      {ai.error && <p role="alert" className="mt-3 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{ai.error}</p>}
      {(ai.text || ai.running) && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {ai.running ? (
            <Button size="sm" variant="outline" type="button" onClick={ai.stop}><Square />Stop</Button>
          ) : (
            <Button
              size="sm" variant="outline" type="button"
              onClick={async () => {
                if (!(await copy(ai.text))) return;
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? <Check /> : <Copy />}{copied ? "Copied" : "Copy"}
            </Button>
          )}
          {!ai.running && <Button asChild size="sm" variant="ghost"><a href={`https://wa.me/?text=${encodeURIComponent(ai.text.slice(0, 1500))}`} target="_blank" rel="noreferrer">Share on WhatsApp</a></Button>}
          <span className="text-sm text-muted-foreground">AI can be wrong. Check it before you post.</span>
        </div>
      )}
    </div>
  );
}
