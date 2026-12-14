import { useState } from "react";
import { Languages, Volume2, Copy, Check, ArrowRightLeft, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const LANGS = [
  "English", "Spanish", "French", "German", "Italian", "Portuguese",
  "Hindi", "Tamil", "Telugu", "Bengali", "Marathi", "Gujarati",
  "Arabic", "Chinese (Simplified)", "Japanese", "Korean", "Russian", "Turkish", "Dutch",
];

// Map our language names to BCP-47 codes used by SpeechSynthesis voices
const LANG_CODE: Record<string, string> = {
  English: "en-US", Spanish: "es-ES", French: "fr-FR", German: "de-DE", Italian: "it-IT",
  Portuguese: "pt-PT", Hindi: "hi-IN", Tamil: "ta-IN", Telugu: "te-IN", Bengali: "bn-IN",
  Marathi: "mr-IN", Gujarati: "gu-IN", Arabic: "ar-SA", "Chinese (Simplified)": "zh-CN",
  Japanese: "ja-JP", Korean: "ko-KR", Russian: "ru-RU", Turkish: "tr-TR", Dutch: "nl-NL",
};

const pickVoice = (langCode: string) => {
  const voices = window.speechSynthesis.getVoices();
  // Exact match first, then language prefix match
  return (
    voices.find((v) => v.lang.toLowerCase() === langCode.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(langCode.split("-")[0].toLowerCase()))
  );
};

export const Translator = () => {
  const [sourceLang, setSourceLang] = useState("English");
  const [source, setSource] = useState("Hello! How are you today?");
  const [target, setTarget] = useState("Spanish");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState<"source" | "target" | null>(null);

  const translate = async () => {
    if (!source.trim()) return;
    setLoading(true);
    setOutput("");
    try {
      const { data, error } = await supabase.functions.invoke("translate", {
        body: { text: source, target },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      setOutput((data as any).translated || "");
    } catch (e: any) {
      toast.error(e.message || "Translation failed");
    } finally {
      setLoading(false);
    }
  };

  const speak = (text: string, lang: string, which: "source" | "target") => {
    if (!text) return;
    // Toggle stop if already speaking the same side
    if (speaking === which) {
      window.speechSynthesis.cancel();
      setSpeaking(null);
      return;
    }
    window.speechSynthesis.cancel();

    const start = () => {
      const u = new SpeechSynthesisUtterance(text);
      const code = LANG_CODE[lang] || "en-US";
      u.lang = code;
      const v = pickVoice(code);
      if (v) u.voice = v;
      u.rate = 1; u.pitch = 1;
      u.onend = () => setSpeaking(null);
      u.onerror = () => { setSpeaking(null); toast.error("Speech failed — your browser may not support this language"); };
      setSpeaking(which);
      window.speechSynthesis.speak(u);
    };

    // Voices may load asynchronously on first call
    if (window.speechSynthesis.getVoices().length === 0) {
      window.speechSynthesis.onvoiceschanged = () => { start(); window.speechSynthesis.onvoiceschanged = null; };
    } else {
      start();
    }
  };

  const swap = () => {
    // Swap languages and content (use translated output as new source)
    const newSource = output || source;
    const newOutput = output ? source : "";
    const newSourceLang = target;
    const newTarget = sourceLang;
    setSourceLang(newSourceLang);
    setTarget(newTarget);
    setSource(newSource);
    setOutput(newOutput);
    window.speechSynthesis.cancel();
    setSpeaking(null);
  };

  const copy = async () => {
    await navigator.clipboard.writeText(output);
    setCopied(true); setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-[1fr_auto_1fr] gap-3 items-center">
        <select value={sourceLang} onChange={(e) => setSourceLang(e.target.value)}
          className="bg-secondary rounded-xl px-4 py-2.5 text-sm font-semibold border border-border outline-none focus:ring-2 focus:ring-ring">
          {LANGS.map((l) => <option key={l}>{l}</option>)}
        </select>
        <Button onClick={swap} variant="outline" size="icon" className="mx-auto rounded-full" aria-label="Swap languages" title="Swap languages">
          <ArrowRightLeft className="w-4 h-4" />
        </Button>
        <select value={target} onChange={(e) => setTarget(e.target.value)}
          className="bg-secondary rounded-xl px-4 py-2.5 text-sm font-semibold border border-border outline-none focus:ring-2 focus:ring-ring">
          {LANGS.map((l) => <option key={l}>{l}</option>)}
        </select>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <Label className="text-xs mb-1.5 block">From {sourceLang}</Label>
          <Textarea value={source} onChange={(e) => setSource(e.target.value)} rows={6} className="resize-none" />
          <Button onClick={() => speak(source, sourceLang, "source")} variant="ghost" size="sm" className="mt-2" disabled={!source}>
            {speaking === "source" ? <><Square className="w-4 h-4 mr-1.5" /> Stop</> : <><Volume2 className="w-4 h-4 mr-1.5" /> Listen</>}
          </Button>
        </div>
        <div>
          <Label className="text-xs mb-1.5 block">To {target}</Label>
          <div className="rounded-md border border-border bg-secondary/60 p-3 min-h-[152px] text-base whitespace-pre-wrap">
            {loading ? <span className="text-muted-foreground animate-pulse">Translating…</span> :
              output || <span className="text-muted-foreground">Translation appears here</span>}
          </div>
          <div className="flex gap-1 mt-2">
            <Button onClick={() => speak(output, target, "target")} variant="ghost" size="sm" disabled={!output}>
              {speaking === "target" ? <><Square className="w-4 h-4 mr-1.5" /> Stop</> : <><Volume2 className="w-4 h-4 mr-1.5" /> Listen</>}
            </Button>
            <Button onClick={copy} variant="ghost" size="sm" disabled={!output}>
              {copied ? <Check className="w-4 h-4 mr-1.5" /> : <Copy className="w-4 h-4 mr-1.5" />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
      </div>

      <Button onClick={translate} disabled={loading || !source.trim()} size="lg"
        className="gradient-hero text-primary-foreground border-0 shadow-glow w-full sm:w-auto">
        <Languages className="w-4 h-4 mr-2" /> {loading ? "Translating…" : "Translate"}
      </Button>
    </div>
  );
};
