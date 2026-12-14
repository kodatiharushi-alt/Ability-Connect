import { useEffect, useMemo, useRef, useState } from "react";
import { Hand, Play, Pause, SkipBack, SkipForward, Volume2, Mic, MicOff, Gauge } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

/**
 * SignLanguage (advanced):
 * - Type or speak text → tokenizes into words & letters
 * - Animated sign for each token (ASL fingerspelling for letters,
 *   curated common-word signs rendered with emoji + motion).
 * - Auto-play, scrub, speed, voice-input, and TTS sync.
 *
 * Visual signs are illustrative (educational), not a substitute for a
 * fluent interpreter. Letters use the ASL fingerspelling alphabet glyphs.
 */

// ASL fingerspelling — handshape emoji approximation per letter.
// Each letter is ALSO rendered with its actual letter character overlaid so
// every alphabet is visually distinct, even when handshapes look similar.
const LETTER_HAND: Record<string, string> = {
  A: "✊", B: "🖐️", C: "🤏", D: "☝️", E: "🤛", F: "👌", G: "👉", H: "✌️",
  I: "🤙", J: "🤙", K: "✌️", L: "🤟", M: "✊", N: "✊", O: "👌", P: "🤘",
  Q: "👇", R: "🤞", S: "✊", T: "👍", U: "✌️", V: "✌️", W: "🖖", X: "☝️",
  Y: "🤙", Z: "👆",
};

// Curated common-word signs (illustrative)
const WORD_SIGN: Record<string, { emoji: string; hint: string }> = {
  hello:    { emoji: "👋", hint: "Wave hand near forehead" },
  hi:       { emoji: "👋", hint: "Wave hand" },
  bye:      { emoji: "👋", hint: "Open-close fingers" },
  yes:      { emoji: "👍", hint: "Fist nods like head" },
  no:       { emoji: "🤏", hint: "Index+middle tap thumb" },
  please:   { emoji: "🤲", hint: "Flat hand circles chest" },
  thanks:   { emoji: "🙏", hint: "Fingers from chin outward" },
  "thank":  { emoji: "🙏", hint: "Fingers from chin outward" },
  you:      { emoji: "👉", hint: "Point at person" },
  i:        { emoji: "👈", hint: "Point at self" },
  me:       { emoji: "👈", hint: "Point at self" },
  love:     { emoji: "🤟", hint: "ILY handshape" },
  good:     { emoji: "👌", hint: "Flat hand from chin down" },
  bad:      { emoji: "👎", hint: "Flat hand flips down" },
  help:     { emoji: "🤝", hint: "Fist on flat palm, lift" },
  sorry:    { emoji: "✊", hint: "Fist circles chest" },
  eat:      { emoji: "🍽️", hint: "Fingers tap mouth" },
  drink:    { emoji: "🥤", hint: "C-hand to mouth" },
  water:    { emoji: "💧", hint: "W-hand taps chin" },
  family:   { emoji: "👨‍👩‍👧", hint: "F-hands form circle" },
  friend:   { emoji: "🫂", hint: "Index fingers hook twice" },
  home:     { emoji: "🏠", hint: "Flat O on cheek" },
  school:   { emoji: "🏫", hint: "Hands clap twice" },
  work:     { emoji: "🛠️", hint: "Fists tap on top" },
  happy:    { emoji: "😊", hint: "Hands brush up chest" },
  sad:      { emoji: "😢", hint: "Fingers slide down face" },
  more:     { emoji: "➕", hint: "Flat O hands tap" },
  stop:     { emoji: "✋", hint: "Edge of hand into palm" },
  go:       { emoji: "👉", hint: "Index fingers point forward" },
  come:     { emoji: "🫳", hint: "Beckon with fingers" },
  name:     { emoji: "🪪", hint: "H-hands tap" },
  sign:     { emoji: "🤟", hint: "Index fingers circle" },
  language: { emoji: "🗣️", hint: "L-hands move apart" },
};

type Token = { kind: "word" | "letter" | "space"; value: string };

const tokenize = (text: string): Token[] => {
  const out: Token[] = [];
  const words = text.trim().split(/\s+/).filter(Boolean);
  words.forEach((w, i) => {
    const clean = w.replace(/[^\p{L}\p{N}']/gu, "");
    const lower = clean.toLowerCase();
    if (WORD_SIGN[lower]) {
      out.push({ kind: "word", value: lower });
    } else {
      // fingerspell letters
      [...clean.toUpperCase()].forEach((ch) => {
        if (LETTER_HAND[ch]) out.push({ kind: "letter", value: ch });
      });
    }
    if (i < words.length - 1) out.push({ kind: "space", value: " " });
  });
  return out;
};

export const SignLanguage = () => {
  const [text, setText] = useState("Hello friend, please help me");
  const [tokens, setTokens] = useState<Token[]>(() => tokenize("Hello friend, please help me"));
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [listening, setListening] = useState(false);
  const recRef = useRef<any>(null);
  const timerRef = useRef<number | null>(null);

  // Build tokens whenever text changes
  useEffect(() => {
    const t = tokenize(text);
    setTokens(t);
    setIdx(0);
    setPlaying(false);
  }, [text]);

  // Auto-play step
  useEffect(() => {
    if (!playing) {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      return;
    }
    if (idx >= tokens.length - 1) {
      setPlaying(false);
      return;
    }
    const cur = tokens[idx];
    const base = cur?.kind === "word" ? 900 : cur?.kind === "space" ? 300 : 550;
    const ms = base / speed;
    timerRef.current = window.setTimeout(() => setIdx((i) => Math.min(i + 1, tokens.length - 1)), ms);
    return () => { if (timerRef.current) window.clearTimeout(timerRef.current); };
  }, [playing, idx, tokens, speed]);

  const current = tokens[idx];
  const display = useMemo(() => {
    if (!current) return { glyph: "🤟", label: "—", hint: "Type or speak something" };
    if (current.kind === "space") return { glyph: "·", label: "(pause)", hint: "Word break" };
    if (current.kind === "letter") return { glyph: LETTER_HAND[current.value] ?? "✋", label: current.value, hint: "ASL fingerspell" };
    const w = WORD_SIGN[current.value];
    return { glyph: w?.emoji ?? "🤟", label: current.value, hint: w?.hint ?? "" };
  }, [current]);

  const play = () => {
    if (!tokens.length) return;
    if (idx >= tokens.length - 1) setIdx(0);
    setPlaying(true);
  };
  const pause = () => setPlaying(false);
  const next = () => setIdx((i) => Math.min(i + 1, tokens.length - 1));
  const prev = () => setIdx((i) => Math.max(i - 1, 0));

  const speak = () => {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = speed;
    window.speechSynthesis.speak(u);
  };

  const toggleVoice = () => {
    const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      toast.error("Voice input not supported in this browser.");
      return;
    }
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e: any) => {
      const t = e.results[0][0].transcript;
      setText(t);
      toast.success("Captured: " + t);
    };
    rec.onerror = () => toast.error("Mic error");
    rec.onend = () => setListening(false);
    rec.start();
    recRef.current = rec;
    setListening(true);
  };

  const progress = tokens.length ? Math.round(((idx + 1) / tokens.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Stage */}
      <div className="relative rounded-3xl bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-pink-500/10 border border-border p-8 overflow-hidden">
        <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-primary/15 blur-3xl animate-blob" />
        <div className="absolute -bottom-20 -left-12 w-72 h-72 rounded-full bg-accent/15 blur-3xl animate-blob" style={{ animationDelay: "3s" }} />

        <div className="relative flex flex-col items-center text-center">
          <div
            key={idx + display.glyph}
            className="relative animate-scale-in select-none"
            aria-label={`Sign for ${display.label}`}
          >
            <div className="text-[140px] sm:text-[180px] leading-none">{display.glyph}</div>
            {current?.kind === "letter" && (
              <div className="absolute -bottom-2 -right-2 sm:-bottom-3 sm:-right-3 w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-primary text-primary-foreground border-4 border-background shadow-elevate flex items-center justify-center font-display font-black text-4xl sm:text-5xl">
                {current.value}
              </div>
            )}
          </div>
          <div className="mt-3 font-display text-3xl sm:text-4xl font-bold capitalize">{display.label}</div>
          {display.hint && <div className="text-sm text-muted-foreground mt-1">{display.hint}</div>}

          <div className="mt-5 flex items-center gap-2">
            <Badge variant={current?.kind === "word" ? "default" : "secondary"}>
              {current?.kind === "word" ? "Word sign" : current?.kind === "letter" ? "Fingerspell" : "Pause"}
            </Badge>
            <Badge variant="outline">{idx + 1} / {tokens.length || 1}</Badge>
          </div>
        </div>

        {/* progress bar */}
        <div className="relative mt-6 h-1.5 rounded-full bg-secondary overflow-hidden">
          <div className="h-full bg-gradient-to-r from-primary to-accent transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button variant="outline" size="icon" onClick={prev} aria-label="Previous"><SkipBack className="w-4 h-4" /></Button>
        {playing ? (
          <Button size="lg" onClick={pause} className="px-8"><Pause className="w-4 h-4 mr-2" /> Pause</Button>
        ) : (
          <Button size="lg" onClick={play} className="px-8"><Play className="w-4 h-4 mr-2" /> Play</Button>
        )}
        <Button variant="outline" size="icon" onClick={next} aria-label="Next"><SkipForward className="w-4 h-4" /></Button>
        <Button variant="outline" size="icon" onClick={speak} aria-label="Speak"><Volume2 className="w-4 h-4" /></Button>
      </div>

      <div className="flex items-center gap-3 max-w-md mx-auto">
        <Gauge className="w-4 h-4 text-muted-foreground" />
        <Slider value={[speed * 100]} min={50} max={200} step={10} onValueChange={(v) => setSpeed(v[0] / 100)} />
        <span className="text-xs font-semibold w-12 tabular-nums text-right">{speed.toFixed(1)}×</span>
      </div>

      {/* Input */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-semibold flex items-center gap-2"><Hand className="w-4 h-4 text-primary" /> Text to sign</label>
          <Button variant="ghost" size="sm" onClick={toggleVoice}>
            {listening ? <><MicOff className="w-4 h-4 mr-1.5" /> Stop</> : <><Mic className="w-4 h-4 mr-1.5" /> Speak</>}
          </Button>
        </div>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} className="min-h-[100px]" placeholder="Type a sentence to sign…" />
      </div>

      {/* Token strip */}
      <div className="rounded-2xl border border-border p-3 overflow-x-auto">
        <div className="flex gap-2 min-w-max">
          {tokens.map((t, i) => {
            const glyph = t.kind === "letter" ? LETTER_HAND[t.value] : t.kind === "word" ? WORD_SIGN[t.value]?.emoji : "·";
            const active = i === idx;
            return (
              <button
                key={i}
                onClick={() => { setIdx(i); setPlaying(false); }}
                className={`shrink-0 w-14 h-16 rounded-xl border flex flex-col items-center justify-center transition-smooth ${
                  active ? "bg-primary text-primary-foreground border-primary scale-105" : "bg-card border-border hover:border-primary/50"
                }`}
                title={t.value}
              >
                <span className="relative text-2xl leading-none">
                  {glyph || "·"}
                  {t.kind === "letter" && (
                    <span className="absolute -bottom-1 -right-2 text-[10px] font-black bg-background text-foreground border border-border rounded px-1 leading-none py-0.5">
                      {t.value}
                    </span>
                  )}
                </span>
                <span className="text-[10px] uppercase font-semibold mt-1 truncate max-w-[3rem]">{t.value || " "}</span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-muted-foreground text-center">
        Educational visual aid. Word signs are simplified illustrations; letters use ASL fingerspelling.
      </p>
    </div>
  );
};
