import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Copy, Trash2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

// Web Speech API types
type SR = any;

export const SpeechToText = () => {
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [copied, setCopied] = useState(false);
  const recRef = useRef<SR>(null);

  useEffect(() => {
    const SRClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SRClass) { setSupported(false); return; }
    const r = new SRClass();
    r.continuous = true;
    r.interimResults = true;
    r.lang = "en-US";
    r.onresult = (e: any) => {
      let final = "";
      let inter = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += t + " ";
        else inter += t;
      }
      if (final) setTranscript((p) => (p + final).trim() + " ");
      setInterim(inter);
    };
    r.onend = () => setListening(false);
    r.onerror = (e: any) => {
      setListening(false);
      if (e.error !== "aborted") toast.error(`Mic error: ${e.error}`);
    };
    recRef.current = r;
    return () => { try { r.stop(); } catch {} };
  }, []);

  const toggle = () => {
    if (!recRef.current) return;
    if (listening) recRef.current.stop();
    else { setInterim(""); recRef.current.start(); setListening(true); }
  };

  const copyText = async () => {
    await navigator.clipboard.writeText(transcript.trim());
    setCopied(true);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(false), 1500);
  };

  if (!supported) {
    return (
      <div className="rounded-2xl bg-warning/10 border border-warning/30 p-6 text-center">
        <p className="text-foreground font-medium">Speech recognition isn't supported in this browser.</p>
        <p className="text-sm text-muted-foreground mt-1">Try Chrome, Edge, or Safari.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center py-6">
        <button
          onClick={toggle}
          className={`relative w-32 h-32 rounded-full flex items-center justify-center transition-smooth ${
            listening ? "gradient-sos animate-pulse-ring" : "gradient-hero shadow-glow hover:scale-105"
          }`}
          aria-label={listening ? "Stop listening" : "Start listening"}
        >
          {listening ? <MicOff className="w-12 h-12 text-white" /> : <Mic className="w-12 h-12 text-white" />}
        </button>
        <p className="mt-4 text-sm text-muted-foreground">
          {listening ? "Listening… speak clearly" : "Tap the mic to start"}
        </p>
      </div>

      <div className="bg-secondary/60 rounded-2xl p-5 min-h-[140px] border border-border">
        <p className="text-base leading-relaxed whitespace-pre-wrap">
          {transcript || <span className="text-muted-foreground">Your words will appear here…</span>}
          <span className="text-muted-foreground italic">{interim}</span>
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={copyText} disabled={!transcript.trim()} variant="secondary">
          {copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
          {copied ? "Copied" : "Copy"}
        </Button>
        <Button onClick={() => { setTranscript(""); setInterim(""); }} variant="outline" disabled={!transcript}>
          <Trash2 className="w-4 h-4 mr-2" /> Clear
        </Button>
      </div>
    </div>
  );
};
