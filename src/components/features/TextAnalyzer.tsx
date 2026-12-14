import { useState } from "react";
import { Loader2, Wand2, Volume2, Copy, Check, BookOpen, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type Result = {
  simplified?: string;
  summary?: string;
  keyPoints?: string[];
  difficultWords?: { word: string; meaning: string }[];
  stats?: { originalWords?: number; simplifiedWords?: number; readingLevel?: string };
};

const LEVELS = [
  { id: "simple", label: "Plain English" },
  { id: "child", label: "For a child" },
  { id: "eli5", label: "ELI5" },
];

export const TextAnalyzer = () => {
  const [input, setInput] = useState("");
  const [level, setLevel] = useState("simple");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState(false);

  const analyze = async () => {
    if (!input.trim()) {
      toast.error("Paste some text to analyze first.");
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("simplify-text", {
        body: { text: input, level },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      setResult(data as Result);
    } catch (e: any) {
      toast.error(e?.message ?? "Could not analyze the text.");
    } finally {
      setLoading(false);
    }
  };

  const speak = (text?: string) => {
    if (!text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  };

  const copy = async (text?: string) => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Copied!");
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-6">
      <div>
        <label className="text-sm font-semibold mb-2 block">Paste complex text</label>
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste a research abstract, legal clause, medical report, dense article…"
          className="min-h-[180px] text-base"
        />
        <div className="text-xs text-muted-foreground mt-1">{input.trim().split(/\s+/).filter(Boolean).length} words</div>
      </div>

      <div>
        <label className="text-sm font-semibold mb-2 block">Reading level</label>
        <div className="flex flex-wrap gap-2">
          {LEVELS.map((l) => (
            <button
              key={l.id}
              onClick={() => setLevel(l.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium border transition-smooth ${
                level === l.id ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border hover:border-primary/50"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <Button onClick={analyze} disabled={loading} size="lg" className="w-full">
        {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Wand2 className="w-4 h-4 mr-2" />}
        {loading ? "Analyzing…" : "Simplify & Analyze"}
      </Button>

      {result && (
        <div className="space-y-5 animate-fade-up">
          {result.summary && (
            <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5">
              <div className="flex items-center gap-2 mb-2 text-primary font-semibold">
                <FileText className="w-4 h-4" /> TL;DR
              </div>
              <p className="text-base leading-relaxed">{result.summary}</p>
            </div>
          )}

          {result.simplified && (
            <div className="rounded-2xl border border-border bg-secondary/30 p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 font-semibold">
                  <BookOpen className="w-4 h-4 text-primary" /> Simplified version
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => speak(result.simplified)}>
                    <Volume2 className="w-4 h-4" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => copy(result.simplified)}>
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
              <p className="text-base leading-relaxed whitespace-pre-wrap">{result.simplified}</p>
            </div>
          )}

          {result.keyPoints && result.keyPoints.length > 0 && (
            <div className="rounded-2xl border border-border p-5">
              <div className="font-semibold mb-3">Key points</div>
              <ul className="space-y-2">
                {result.keyPoints.map((p, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="text-primary font-bold">{i + 1}.</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.difficultWords && result.difficultWords.length > 0 && (
            <div className="rounded-2xl border border-border p-5">
              <div className="font-semibold mb-3">Tricky words explained</div>
              <div className="grid sm:grid-cols-2 gap-3">
                {result.difficultWords.map((w, i) => (
                  <div key={i} className="rounded-xl bg-secondary/40 p-3">
                    <div className="font-bold text-primary">{w.word}</div>
                    <div className="text-sm text-muted-foreground mt-0.5">{w.meaning}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.stats && (
            <div className="flex flex-wrap gap-2">
              {result.stats.originalWords != null && <Badge variant="secondary">Original: {result.stats.originalWords} words</Badge>}
              {result.stats.simplifiedWords != null && <Badge variant="secondary">Simplified: {result.stats.simplifiedWords} words</Badge>}
              {result.stats.readingLevel && <Badge>{result.stats.readingLevel} read</Badge>}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
