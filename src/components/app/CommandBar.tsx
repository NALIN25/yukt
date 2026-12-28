import { Sparkles } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CommandDialog, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useWorkspace } from "@/contexts/AuthContext";
import { openAssistant } from "@/lib/assistant";
import { navFor } from "./nav";

const STARTERS = ["What worked best for me this month?", "Plan three posts for next week", "Which format earns the most views?"];

/** Search and assistant in one box. Anything typed can be a page to open or a question to ask. */
export default function CommandBar({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const go = useNavigate();
  const { worksWithCreators } = useWorkspace();
  const [text, setText] = useState("");
  const ask = (question: string) => {
    onOpenChange(false);
    openAssistant(question);
  };
  const word = text.trim().toLowerCase();
  const pages = navFor(worksWithCreators).flat().filter((n) => !word || n.name.toLowerCase().includes(word));
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} shouldFilter={false} title="Search or ask">
      <CommandInput placeholder="Ask about your accounts, or find a page" value={text} onValueChange={setText} />
      <CommandList className="max-h-[60dvh]">
        <CommandGroup heading="Ask AI">
          {(word ? [text.trim()] : STARTERS).map((q) => <CommandItem key={q} value={`ask ${q}`} onSelect={() => ask(q)}><Sparkles className="mr-2 text-primary" />{q}</CommandItem>)}
        </CommandGroup>
        {pages.length > 0 && (
          <CommandGroup heading="Open">
            {pages.map((n) => <CommandItem key={n.to} value={`open ${n.to}`} onSelect={() => { onOpenChange(false); go(n.to); }}><n.icon className="mr-2" />{n.name}</CommandItem>)}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}
