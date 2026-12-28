import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CommandDialog, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useWorkspace } from "@/contexts/AuthContext";
import { useAi } from "@/lib/ai";
import { summary } from "@/lib/summary";
import { Answer } from "./Answer";
import { NAV } from "./nav";

const STARTERS = ["What worked best for me this month?", "What should I post next week?", "Which format earns the most views?"];

/** Search and assistant in one box. Anything typed can be a page to open or a question to ask. */
export default function CommandBar({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const go = useNavigate();
  const ai = useAi();
  const { ownerId, canSeeMoney } = useWorkspace();
  const [text, setText] = useState("");
  const [asked, setAsked] = useState("");
  const { stop, setText: clear } = ai;
  useEffect(() => {
    if (open) return;
    stop();
    clear("");
    setAsked("");
    setText("");
  }, [open, stop, clear]);

  const ask = async (question: string) => {
    setAsked(question);
    const account = await summary(ownerId, canSeeMoney).catch(() => null);
    void ai.run("copilot", { question, account });
  };
  const word = text.trim().toLowerCase();
  const pages = NAV.flat().filter((n) => !word || n.name.toLowerCase().includes(word));
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} shouldFilter={false} title="Search or ask">
      <CommandInput placeholder="Ask about your accounts, or find a page" value={text} onValueChange={(v) => { setText(v); setAsked(""); }} />
      <CommandList className="max-h-[60dvh]">
        {asked ? (
          <div className="p-4"><p className="mb-3 font-medium">{asked}</p><Answer ai={ai} waiting="Reading your numbers" /></div>
        ) : (
          <>
            <CommandGroup heading="Ask AI">
              {(word ? [text.trim()] : STARTERS).map((q) => <CommandItem key={q} value={`ask ${q}`} onSelect={() => ask(q)}><Sparkles className="mr-2 text-primary" />{q}</CommandItem>)}
            </CommandGroup>
            {pages.length > 0 && (
              <CommandGroup heading="Open">
                {pages.map((n) => <CommandItem key={n.to} value={`open ${n.to}`} onSelect={() => { onOpenChange(false); go(n.to); }}><n.icon className="mr-2" />{n.name}</CommandItem>)}
              </CommandGroup>
            )}
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
