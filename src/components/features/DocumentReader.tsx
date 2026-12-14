import { useRef, useState } from "react";
import { FileText, Volume2, Pause, Play, Square, Copy, Check, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type Simplified = {
  simplified?: string;
  summary?: string;
  keyPoints?: string[];
  difficultWords?: { word: string; meaning: string }[];
};

const readPdf = async (file: File): Promise<string> => {
  const pdfjs: any = await import("pdfjs-dist");
  // @ts-ignore - vite-friendly worker URL
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const buf = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  let out = "";
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    out += content.items.map((it: any) => it.str).join(" ") + "\n\n";
  }
  return out.trim();
};

const readDocx = async (file: File): Promise<string> => {
  const mammoth: any = await import("mammoth/mammoth.browser");
  const buf = await file.arrayBuffer();
  const r = await mammoth.extractRawText({ arrayBuffer: buf });
  return (r.value as string).trim();
};

const readTxt = (file: File) => file.text();

export const DocumentReader = () => {
  const [rawText, setRawText] = useState("");
  const [simple, setSimple] = useState<Simplified | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const onFile = async (f: File | null) => {
    if (!f) return;
    setLoading(true); setRawText(""); setSimple(null); setName(f.name); setStage("Reading document…");
    try {
      const ext = f.name.split(".").pop()?.toLowerCase();
      let result = "";
      if (ext === "pdf") result = await readPdf(f);
      else if (ext === "docx") result = await readDocx(f);
      else if (ext === "txt" || ext === "md") result = await readTxt(f);
      else { toast.error("Use PDF, DOCX, TXT, or MD"); return; }
      if (!result.trim()) { toast.error("Document appears to be empty"); return; }
      setRawText(result);

      // Simplify (cap to ~12k chars to keep latency reasonable)
      setStage("Analysing & simplifying with AI…");
      const truncated = result.length > 12000 ? result.slice(0, 12000) + "\n\n…[truncated for analysis]" : result;
      const { data, error } = await supabase.functions.invoke("simplify-text", {
        body: { text: truncated, level: "simple" },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      setSimple(data as Simplified);
      toast.success("Document analysed and simplified");
    } catch (e: any) {
      console.error(e);
      toast.error(e.message || "Could not read document");
    } finally {
      setLoading(false); setStage("");
    }
  };

  const speak = () => {
    const t = simple?.simplified || rawText;
    if (!t) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.onend = () => { setSpeaking(false); setPaused(false); };
    u.onerror = () => { setSpeaking(false); setPaused(false); };
    window.speechSynthesis.speak(u);
    setSpeaking(true); setPaused(false);
  };
  const togglePause = () => { paused ? (window.speechSynthesis.resume(), setPaused(false)) : (window.speechSynthesis.pause(), setPaused(true)); };
  const stop = () => { window.speechSynthesis.cancel(); setSpeaking(false); setPaused(false); };

  const copy = async () => {
    const t = simple?.simplified || rawText;
    await navigator.clipboard.writeText(t);
    setCopied(true); setTimeout(() => setCopied(false), 1500);
  };
  const reset = () => { setRawText(""); setSimple(null); setName(""); stop(); };

  return (
    <div className="space-y-5">
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files?.[0] ?? null); }}
        className="rounded-2xl border-2 border-dashed border-border hover:border-primary/60 hover:bg-primary/5 bg-secondary/40 p-8 text-center cursor-pointer transition-smooth"
      >
        <input ref={inputRef} type="file" accept=".pdf,.docx,.txt,.md" hidden onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
        <FileText className="w-10 h-10 mx-auto mb-3 text-primary" />
        <div className="font-semibold">Drop a document or click to upload</div>
        <div className="text-sm text-muted-foreground mt-1">PDF · DOCX · TXT · MD — runs entirely in your browser</div>
      </div>

      {loading && (
        <div className="rounded-2xl bg-secondary/60 border border-border p-6 flex items-center gap-3 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin" /> {stage || `Reading ${name}…`}
        </div>
      )}

      {(simple || rawText) && !loading && (
        <div className="space-y-3 animate-fade-up">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span className="font-medium truncate">{name}</span>
            <span>{rawText.length.toLocaleString()} chars</span>
          </div>
          <div className="rounded-2xl bg-secondary/60 border border-border p-5 space-y-4">
            {simple?.summary && (
              <div>
                <div className="text-xs uppercase tracking-wider font-semibold text-primary mb-1">Summary</div>
                <p className="text-base leading-relaxed">{simple.summary}</p>
              </div>
            )}
            {simple?.simplified && (
              <div>
                <div className="text-xs uppercase tracking-wider font-semibold text-primary mb-1">Simple version</div>
                <p className="text-base leading-relaxed whitespace-pre-wrap">{simple.simplified}</p>
              </div>
            )}
            {simple?.keyPoints && simple.keyPoints.length > 0 && (
              <div>
                <div className="text-xs uppercase tracking-wider font-semibold text-primary mb-1">Key points</div>
                <ul className="list-disc pl-5 space-y-1 text-base">
                  {simple.keyPoints.map((k, i) => <li key={i}>{k}</li>)}
                </ul>
              </div>
            )}
            {simple?.difficultWords && simple.difficultWords.length > 0 && (
              <div>
                <div className="text-xs uppercase tracking-wider font-semibold text-primary mb-1">Tricky words</div>
                <ul className="space-y-1 text-sm">
                  {simple.difficultWords.map((w, i) => (
                    <li key={i}><span className="font-semibold">{w.word}:</span> {w.meaning}</li>
                  ))}
                </ul>
              </div>
            )}
            {rawText && (
              <details open={showOriginal} onToggle={(e) => setShowOriginal((e.target as HTMLDetailsElement).open)}>
                <summary className="cursor-pointer text-xs uppercase tracking-wider font-semibold text-muted-foreground">
                  Show original document text
                </summary>
                <p className="text-sm mt-2 whitespace-pre-wrap text-muted-foreground max-h-80 overflow-auto">{rawText}</p>
              </details>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {!speaking ? (
              <Button onClick={speak} className="gradient-hero text-primary-foreground border-0"><Volume2 className="w-4 h-4 mr-2" /> Read aloud</Button>
            ) : (
              <Button onClick={togglePause} variant="secondary">
                {paused ? <Play className="w-4 h-4 mr-2" /> : <Pause className="w-4 h-4 mr-2" />}
                {paused ? "Resume" : "Pause"}
              </Button>
            )}
            <Button onClick={stop} variant="outline" disabled={!speaking}><Square className="w-4 h-4 mr-2" /> Stop</Button>
            <Button onClick={copy} variant="secondary">{copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}{copied ? "Copied" : "Copy"}</Button>
            <Button onClick={reset} variant="ghost"><Trash2 className="w-4 h-4 mr-2" /> Clear</Button>
          </div>
        </div>
      )}
    </div>
  );
};
