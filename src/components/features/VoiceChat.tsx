import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Volume2, VolumeX, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

type Msg = { role: "user" | "assistant"; content: string };
type SR = any;

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/voice-chat`;

const speak = (text: string, onDone: () => void) => {
  if (!text) { onDone(); return; }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.onend = onDone;
  u.onerror = onDone;
  window.speechSynthesis.speak(u);
};

export const VoiceChat = () => {
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "Hi! I'm your AbilityConnect assistant. Ask me anything — by typing or by tapping the mic." },
  ]);
  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [supported, setSupported] = useState(true);
  const recRef = useRef<SR>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const SRClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SRClass) { setSupported(false); return; }
    const r = new SRClass();
    r.continuous = false;
    r.interimResults = false;
    r.lang = "en-US";
    r.onresult = (e: any) => {
      const t = e.results[0][0].transcript;
      setListening(false);
      send(t);
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    recRef.current = r;
  }, []);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages, thinking]);

  const startListening = () => {
    if (!recRef.current) return;
    window.speechSynthesis.cancel();
    try { recRef.current.start(); setListening(true); } catch {}
  };
  const stopListening = () => { try { recRef.current?.stop(); } catch {} setListening(false); };

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || thinking) return;
    const userMsg: Msg = { role: "user", content: trimmed };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setThinking(true);

    let acc = "";
    const upsert = (chunk: string) => {
      acc += chunk;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant" && last.content !== userMsg.content) {
          return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: acc } : m);
        }
        return [...prev, { role: "assistant", content: acc }];
      });
    };

    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: next.map((m) => ({ role: m.role, content: m.content })) }),
      });

      if (resp.status === 429) { toast.error("Rate limit reached, try again shortly."); setThinking(false); return; }
      if (resp.status === 402) { toast.error("AI credits exhausted. Add credits in Settings → Workspace → Usage."); setThinking(false); return; }
      if (!resp.ok || !resp.body) throw new Error("Stream failed");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let done = false;
      while (!done) {
        const { done: d, value } = await reader.read();
        if (d) break;
        buffer += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const json = line.slice(6).trim();
          if (json === "[DONE]") { done = true; break; }
          try {
            const parsed = JSON.parse(json);
            const c = parsed.choices?.[0]?.delta?.content;
            if (c) upsert(c);
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }

      if (autoSpeak && acc) speak(acc, () => {});
    } catch (e: any) {
      toast.error(e.message || "Chat failed");
    } finally {
      setThinking(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); send(input); };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <Button onClick={() => setAutoSpeak((v) => !v)} variant="ghost" size="sm">
          {autoSpeak ? <Volume2 className="w-4 h-4 mr-1.5" /> : <VolumeX className="w-4 h-4 mr-1.5" />}
          Voice {autoSpeak ? "on" : "off"}
        </Button>
      </div>

      <div ref={scrollRef} className="rounded-2xl bg-secondary/40 border border-border p-4 h-80 overflow-y-auto space-y-3">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
              m.role === "user" ? "gradient-hero text-primary-foreground" : "bg-card border border-border"
            }`}>
              {m.content || <Loader2 className="w-4 h-4 animate-spin" />}
            </div>
          </div>
        ))}
        {thinking && messages[messages.length - 1]?.role === "user" && (
          <div className="flex justify-start"><div className="bg-card border border-border rounded-2xl px-4 py-2.5"><Loader2 className="w-4 h-4 animate-spin" /></div></div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type a message…" disabled={thinking} className="flex-1" />
        {supported && (
          <Button type="button" onClick={listening ? stopListening : startListening}
            className={listening ? "gradient-sos text-white border-0 animate-pulse-ring" : "gradient-hero text-primary-foreground border-0"}>
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </Button>
        )}
        <Button type="submit" disabled={thinking || !input.trim()} variant="secondary">Send</Button>
      </form>

      {!supported && <p className="text-xs text-muted-foreground">Voice input needs Chrome, Edge, or Safari. Typing still works.</p>}
    </div>
  );
};
