import { useRef, useState } from "react";
import { Upload, Image as ImageIcon, Volume2, Copy, Check, Loader2, Trash2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const fileToBase64 = (file: File): Promise<{ base64: string; mimeType: string }> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const [meta, b64] = result.split(",");
      const mimeType = meta.match(/data:(.*?);base64/)?.[1] || file.type || "image/png";
      resolve({ base64: b64, mimeType });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

type Simplified = {
  simplified?: string;
  summary?: string;
  keyPoints?: string[];
  difficultWords?: { word: string; meaning: string }[];
};

export const ImageReader = () => {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [rawText, setRawText] = useState("");
  const [simple, setSimple] = useState<Simplified | null>(null);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const onFile = (f: File | null) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) { toast.error("Please pick an image file"); return; }
    setFile(f); setRawText(""); setSimple(null); setStage("");
    setPreviewUrl(URL.createObjectURL(f));
  };

  const simplify = async (text: string) => {
    setStage("Simplifying with AI…");
    const { data, error } = await supabase.functions.invoke("simplify-text", {
      body: { text, level: "simple" },
    });
    if (error) throw error;
    if ((data as any)?.error) throw new Error((data as any).error);
    setSimple(data as Simplified);
  };

  const extract = async () => {
    if (!file) return;
    setLoading(true); setRawText(""); setSimple(null); setStage("Reading image with AI…");
    try {
      const { base64, mimeType } = await fileToBase64(file);
      const { data, error } = await supabase.functions.invoke("ocr-image", {
        body: { imageBase64: base64, mimeType },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);

      let aiText = ((data as any)?.text || "").trim();

      if (aiText.length < 3) {
        setStage("Refining with local OCR…");
        const Tesseract = (await import("tesseract.js")).default;
        const { data: tData } = await Tesseract.recognize(file, "eng", {
          logger: (m: any) => { if (m.status === "recognizing text") setStage(`Local OCR ${Math.round(m.progress * 100)}%`); },
        });
        const local = (tData.text || "").trim();
        if (local.length > aiText.length) aiText = local;
      }

      if (!aiText) { toast.error("No readable text found in this image"); return; }
      setRawText(aiText);
      await simplify(aiText);
      toast.success("Image analysed and simplified");
    } catch (e: any) {
      toast.error(e.message || "Could not read image");
    } finally {
      setLoading(false); setStage("");
    }
  };

  const speak = () => {
    const t = simple?.simplified || rawText;
    if (!t) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(t));
  };

  const copy = async () => {
    const t = simple?.simplified || rawText;
    await navigator.clipboard.writeText(t);
    setCopied(true); setTimeout(() => setCopied(false), 1500);
  };

  const reset = () => { setFile(null); setPreviewUrl(""); setRawText(""); setSimple(null); setStage(""); };

  return (
    <div className="space-y-5">
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files?.[0] ?? null); }}
        className="rounded-2xl border-2 border-dashed border-border hover:border-primary/60 hover:bg-primary/5 bg-secondary/40 p-8 text-center cursor-pointer transition-smooth"
      >
        <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
        <ImageIcon className="w-10 h-10 mx-auto mb-3 text-primary" />
        <div className="font-semibold">Drop an image or click to upload</div>
        <div className="text-sm text-muted-foreground mt-1">PNG, JPG, WEBP — photos of text, signs, screenshots, handwriting</div>
        <div className="text-xs text-muted-foreground mt-2 inline-flex items-center gap-1"><Sparkles className="w-3 h-3" /> Powered by AI Vision for high accuracy</div>
      </div>

      {previewUrl && (
        <div className="rounded-2xl bg-card border border-border p-4 space-y-3">
          <img src={previewUrl} alt="Preview" className="max-h-64 mx-auto rounded-xl" />
          <div className="flex flex-wrap gap-2">
            <Button onClick={extract} disabled={loading} className="gradient-hero text-primary-foreground border-0">
              {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> {stage || "Reading…"}</> :
                <><Upload className="w-4 h-4 mr-2" /> Extract text</>}
            </Button>
            <Button onClick={reset} variant="outline"><Trash2 className="w-4 h-4 mr-2" /> Reset</Button>
          </div>
        </div>
      )}

      {(simple || rawText) && (
        <div className="rounded-2xl bg-secondary/60 border border-border p-5 animate-fade-up space-y-4">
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
                Show original extracted text
              </summary>
              <p className="text-sm mt-2 whitespace-pre-wrap text-muted-foreground">{rawText}</p>
            </details>
          )}
          <div className="flex gap-2 pt-2">
            <Button onClick={speak} className="gradient-hero text-primary-foreground border-0"><Volume2 className="w-4 h-4 mr-2" /> Read aloud</Button>
            <Button onClick={copy} variant="secondary">{copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}{copied ? "Copied" : "Copy"}</Button>
          </div>
        </div>
      )}
    </div>
  );
};
