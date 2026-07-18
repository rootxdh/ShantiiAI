"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useDict } from "@/i18n/lang-context";
import { LanguageToggle } from "@/components/language-toggle";
import { cn } from "@/lib/utils";

type ProtocolCard = {
  type: "protocol_card";
  condition: { id: string; slug: string; name: string };
  protocol: {
    title: string;
    overview: string;
    durationMins: number;
    frequency: string;
    expectedTimeline: string | null;
    precautions: string;
    level: string;
  };
  steps: {
    order: number;
    name: string;
    englishName: string | null;
    durationSec: number | null;
    reps: number | null;
    modification: string | null;
    instructions: string;
    breathingCues: string | null;
  }[];
  excludedCount: number;
};

type UiMessage = {
  id: string;
  role: "USER" | "ASSISTANT" | "SYSTEM_EVENT";
  content: string;
  redFlagFired?: boolean;
  card?: ProtocolCard | null;
  clarifyOptions?: { slug: string; name: string }[] | null;
};

function parseExtras(extractedJson: unknown): Pick<UiMessage, "card" | "clarifyOptions"> {
  if (!extractedJson || typeof extractedJson !== "object") return {};
  const j = extractedJson as Record<string, unknown>;
  if (j.type === "protocol_card") return { card: j as unknown as ProtocolCard };
  if (j.type === "clarify") {
    return { clarifyOptions: (j.options as { slug: string; name: string }[]) ?? null };
  }
  return {};
}

function StepCard({ step }: { step: ProtocolCard["steps"][number] }) {
  const t = useDict().chat;
  const [open, setOpen] = useState(false);
  const mins = step.durationSec ? Math.max(1, Math.round(step.durationSec / 60)) : null;
  return (
    <div className="rounded-md border bg-white/60 p-2 text-sm">
      <button className="flex w-full items-center gap-2 text-left" onClick={() => setOpen(!open)}>
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-medium text-emerald-800">
          {step.order}
        </span>
        <span className="font-medium">{step.name}</span>
        {step.englishName && <span className="text-muted-foreground">({step.englishName})</span>}
        <span className="ml-auto text-xs text-muted-foreground">
          {mins ? `${mins} ${t.mins}` : ""}
          {step.reps ? ` · ×${step.reps}` : ""}
          <span className="ml-1">{open ? "▲" : "▼"}</span>
        </span>
      </button>
      {open && (
        <div className="mt-2 space-y-1 whitespace-pre-line pl-8 text-muted-foreground">
          <p>{step.instructions}</p>
          {step.breathingCues && <p>🫁 {step.breathingCues}</p>}
          {step.modification && <p>💡 {step.modification}</p>}
        </div>
      )}
    </div>
  );
}

function ProtocolCardView({ card }: { card: ProtocolCard }) {
  const t = useDict().chat;
  const [started, setStarted] = useState(false);
  const [busy, setBusy] = useState(false);

  async function startRoutine() {
    setBusy(true);
    try {
      const res = await fetch("/api/routine/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conditionId: card.condition.id }),
      });
      if (res.ok) setStarted(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="border-emerald-200 bg-emerald-50/50">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{card.protocol.title}</CardTitle>
        <p className="text-sm text-muted-foreground">{card.protocol.overview}</p>
        <p className="text-xs text-muted-foreground">
          {t.perWeek}: {card.protocol.frequency} · {card.protocol.durationMins} {t.mins}
          {card.protocol.expectedTimeline ? ` · ${card.protocol.expectedTimeline}` : ""}
        </p>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-xs font-medium uppercase text-muted-foreground">{t.steps}</p>
        {card.steps.map((s) => (
          <StepCard key={s.order} step={s} />
        ))}
        <div className="rounded-md border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900">
          <span className="font-medium">{t.precautions}: </span>
          {card.protocol.precautions}
        </div>
        {started ? (
          <p className="text-sm text-emerald-800">
            {t.routineStarted}{" "}
            <a href="/routine" className="font-medium underline">
              {t.myRoutines}
            </a>
          </p>
        ) : (
          <Button size="sm" className="bg-emerald-700 hover:bg-emerald-800" disabled={busy} onClick={() => void startRoutine()}>
            {t.startRoutine}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export default function ChatPage() {
  const t = useDict().chat;
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conditionId, setConditionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/chat/history");
        if (res.ok) {
          const { conversation } = await res.json();
          if (conversation) {
            setConversationId(conversation.id);
            setConditionId(conversation.conditionId);
            setMessages(
              conversation.messages.map((m: UiMessage & { extractedJson?: unknown }) => ({
                id: m.id,
                role: m.role,
                content: m.content,
                redFlagFired: m.redFlagFired,
                ...parseExtras(m.extractedJson),
              }))
            );
          }
        }
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function push(msg: UiMessage) {
    setMessages((prev) => [...prev, msg]);
  }

  async function selectCondition(slug: string, name: string) {
    if (!conversationId || busy) return;
    setBusy(true);
    push({ id: `u${Date.now()}`, role: "USER", content: name });
    try {
      const res = await fetch("/api/chat/select-condition", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, slug }),
      });
      if (res.ok) {
        const data = await res.json();
        setConditionId(data.conditionId);
        push({ id: `a${Date.now()}`, role: "ASSISTANT", content: data.intro, card: data.card });
      }
    } finally {
      setBusy(false);
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setBusy(true);
    push({ id: `u${Date.now()}`, role: "USER", content: text });

    try {
      if (conditionId && conversationId) {
        // Follow-up Q&A: streaming grounded answer
        const res = await fetch("/api/chat/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ conversationId, text }),
        });
        const contentType = res.headers.get("Content-Type") ?? "";
        if (contentType.includes("application/json")) {
          const data = await res.json();
          if (data.outcome === "RED_FLAG") {
            push({
              id: `a${Date.now()}`,
              role: "ASSISTANT",
              content: data.redFlag.message,
              redFlagFired: true,
            });
          }
        } else if (res.body) {
          const id = `a${Date.now()}`;
          push({ id, role: "ASSISTANT", content: "" });
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            const delta = decoder.decode(value, { stream: true });
            setMessages((prev) =>
              prev.map((m) => (m.id === id ? { ...m, content: m.content + delta } : m))
            );
          }
        }
      } else {
        // First contact: extraction + routing
        const res = await fetch("/api/chat/message", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ conversationId: conversationId ?? undefined, text }),
        });
        if (res.status === 403) {
          window.location.href = "/intake";
          return;
        }
        const data = await res.json();
        setConversationId(data.conversationId);
        switch (data.outcome) {
          case "RED_FLAG":
            push({
              id: `a${Date.now()}`,
              role: "ASSISTANT",
              content: data.redFlag.message,
              redFlagFired: true,
            });
            break;
          case "MATCHED":
            setConditionId(data.conditionId);
            push({ id: `a${Date.now()}`, role: "ASSISTANT", content: data.intro, card: data.card });
            break;
          case "CLARIFY":
            push({
              id: `a${Date.now()}`,
              role: "ASSISTANT",
              content: data.prompt,
              clarifyOptions: data.options,
            });
            break;
          case "NO_PROTOCOL":
            push({ id: `a${Date.now()}`, role: "ASSISTANT", content: data.message });
            break;
          default:
            push({
              id: `a${Date.now()}`,
              role: "ASSISTANT",
              content: `${data.prompt}\n${(data.supported ?? [])
                .map((s: { name: string }) => `• ${s.name}`)
                .join("\n")}\n${data.footer ?? ""}`,
            });
        }
      }
    } finally {
      setBusy(false);
    }
  }

  function newChat() {
    setConversationId(null);
    setConditionId(null);
    setMessages([]);
  }

  return (
    <main className="mx-auto flex h-screen max-w-2xl flex-col bg-gradient-to-b from-emerald-50 to-white">
      <header className="flex items-center justify-between border-b bg-white/70 px-4 py-3 backdrop-blur">
        <h1 className="font-semibold text-emerald-900">{t.title}</h1>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <Button asChild variant="outline" size="sm">
            <a href="/routine">{t.myRoutines}</a>
          </Button>
          <Button variant="outline" size="sm" onClick={newChat}>
            {t.newChat}
          </Button>
        </div>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {loaded && messages.length === 0 && (
          <div className="rounded-lg bg-white p-3 text-sm shadow-sm">{t.greeting}</div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={cn("flex", m.role === "USER" ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[85%] space-y-2",
                m.role === "USER"
                  ? "rounded-2xl rounded-br-sm bg-emerald-700 px-3 py-2 text-sm text-white"
                  : "w-full"
              )}
            >
              {m.role === "USER" ? (
                m.content
              ) : (
                <>
                  {m.content && (
                    <div
                      className={cn(
                        "whitespace-pre-line rounded-lg p-3 text-sm shadow-sm",
                        m.redFlagFired
                          ? "border border-red-200 bg-red-50 text-red-900"
                          : "bg-white"
                      )}
                    >
                      {m.content}
                    </div>
                  )}
                  {m.card && <ProtocolCardView card={m.card} />}
                  {m.clarifyOptions && !conditionId && (
                    <div className="flex flex-wrap gap-2">
                      {m.clarifyOptions.map((o) => (
                        <Button
                          key={o.slug}
                          size="sm"
                          variant="outline"
                          className="border-emerald-300"
                          disabled={busy}
                          onClick={() => void selectCondition(o.slug, o.name)}
                        >
                          {o.name}
                        </Button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
        {busy && <p className="text-xs text-muted-foreground">{t.thinking}</p>}
        <div ref={bottomRef} />
      </div>

      <form
        className="flex gap-2 border-t bg-white p-3"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={conditionId ? t.followupPlaceholder : t.placeholder}
          disabled={busy}
        />
        <Button type="submit" disabled={busy || !input.trim()}>
          {t.send}
        </Button>
      </form>
    </main>
  );
}
