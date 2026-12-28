import { ArrowLeft, MessageCircle, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { Empty, Face, Loading, PageHeader } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { ago, clock, shortDate } from "@/lib/format";
import { ROLES } from "@/lib/platforms";
import { store, useAction, useList } from "@/lib/store";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";

function Thread({ id, other, draft }: { id: string; other?: Profile; draft?: string }) {
  const { userId } = useAuth();
  const { run, busy } = useAction();
  const { rows, loading } = useList("messages", { eq: { conversation_id: id }, order: ["created_at", "desc"], limit: 200 });
  const [text, setText] = useState(draft || "");
  const box = useRef<HTMLDivElement>(null);
  const messages = [...rows].reverse();
  const last = messages[messages.length - 1]?.id;
  const unread = rows.some((m) => !m.read_at && m.sender_id !== userId);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, [last]);
  useEffect(() => { if (unread) void run(() => store().call("mark_conversation_read", { conversation: id })); }, [unread, id, run]);
  const send = async () => {
    const body = text.trim();
    if (!body || busy) return;
    if (await run(() => store().insert("messages", { conversation_id: id, sender_id: userId!, body }))) setText("");
  };
  return (
    <section aria-label={`Conversation with ${other?.name || "member"}`} className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex items-center gap-3 border-b px-4 py-3">
        <Button asChild variant="ghost" size="icon" className="md:hidden"><Link to="/dashboard/messages" aria-label="All conversations"><ArrowLeft /></Link></Button>
        <Face person={other} />
        <div className="min-w-0"><p className="truncate font-semibold">{other ? <Link className="rounded hover:underline" to={`/dashboard/people/${other.user_id}`}>{other.name}</Link> : "Member"}</p><p className="truncate text-sm text-muted-foreground">{other && ROLES[other.role].name}</p></div>
      </header>
      <div ref={box} className="flex-1 space-y-2 overflow-y-auto px-4 py-5" role="log" tabIndex={0} aria-label="Messages">
        {loading ? <Loading /> : !messages.length && <p className="py-10 text-center text-muted-foreground">Say hello. Mention what you would like to work on.</p>}
        {messages.map((m, i) => {
          const own = m.sender_id === userId;
          const day = shortDate(m.created_at);
          return (
            <div key={m.id}>
              {(!i || shortDate(messages[i - 1].created_at) !== day) && <p className="py-3 text-center text-sm text-muted-foreground">{day}</p>}
              <div className={cn("flex", own && "justify-end")}>
                <div className={cn("max-w-[82%] rounded-2xl px-4 py-2.5 sm:max-w-[70%]", own ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted")}><p className="whitespace-pre-line [overflow-wrap:anywhere]">{m.body}</p><p className={cn("mt-0.5 text-xs", own ? "opacity-85" : "text-muted-foreground")}>{clock(m.created_at)}{own && m.read_at ? ", read" : ""}</p></div>
              </div>
            </div>
          );
        })}
      </div>
      <form className="flex items-end gap-2 border-t p-3" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <Textarea aria-label="Write a message" rows={1} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message" className="max-h-48 min-h-10 resize-none [field-sizing:content]"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }} />
        <Button type="submit" size="icon" className="shrink-0" disabled={!text.trim() || busy} aria-label="Send"><Send /></Button>
      </form>
    </section>
  );
}

export default function Messages() {
  const { id } = useParams();
  const { userId } = useAuth();
  const draft = (useLocation().state as { draft?: string } | null)?.draft;
  const { rows, loading } = useList("conversations", { any: [["user_a", userId!], ["user_b", userId!]], order: ["last_message_at", "desc"] });
  const otherId = (c: { user_a: string; user_b: string }) => (c.user_a === userId ? c.user_b : c.user_a);
  const { rows: people } = useList("profiles", { in: ["user_id", rows.map(otherId)] });
  const { rows: recent } = useList("messages", { in: ["conversation_id", rows.map((c) => c.id)], order: ["created_at", "desc"], limit: 300 });
  const current = rows.find((c) => c.id === id);
  const person = (c: { user_a: string; user_b: string }) => people.find((p) => p.user_id === otherId(c));
  if (loading) return <Loading />;
  return (
    <>
      <div className={cn(id && "hidden md:block")}><PageHeader title="Messages" /></div>
      {!rows.length ? (
        <div className="panel"><Empty icon={MessageCircle} title="No conversations yet" action={<Button asChild><Link to="/dashboard/discover">Find someone</Link></Button>}>Open a profile in Discover and press Message.</Empty></div>
      ) : (
        <div className="panel flex h-[calc(100dvh-13rem)] min-h-[420px] overflow-hidden md:h-[calc(100dvh-15rem)]">
          <ul aria-label="Conversations" className={cn("w-full shrink-0 overflow-y-auto md:w-72 md:border-r", id && "hidden md:block")}>
            {rows.map((c) => {
              const p = person(c);
              const unread = recent.filter((m) => m.conversation_id === c.id && !m.read_at && m.sender_id !== userId).length;
              return (
                <li key={c.id}>
                  <Link to={`/dashboard/messages/${c.id}`} aria-current={c.id === id ? "true" : undefined} className={cn("flex gap-3 border-b px-4 py-3.5 hover:bg-accent focus-visible:ring-inset", c.id === id && "bg-accent")}>
                    <Face person={p} />
                    <span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-2"><span className="truncate font-medium">{p?.name || "Member"}</span><span className="shrink-0 text-xs text-muted-foreground">{ago(c.last_message_at)}</span></span><span className="flex items-center gap-2"><span className={cn("truncate text-sm", unread ? "font-medium" : "text-muted-foreground")}>{c.last_message || "No messages yet"}</span>{unread > 0 && <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-primary"><span className="sr-only">{unread} unread</span></span>}</span></span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {current ? <Thread key={current.id} id={current.id} other={person(current)} draft={draft} /> : <div className="hidden flex-1 place-items-center text-muted-foreground md:grid">Pick a conversation.</div>}
        </div>
      )}
    </>
  );
}
