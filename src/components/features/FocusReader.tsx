import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Play, Pause } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { useEffect, useRef } from "react";

const DEFAULT = `Reading is easier when distractions fade away.
This focus reader highlights one line at a time.
Use the arrows or auto-play to move through the text.
Adjust the speed to match what feels comfortable.
You are doing great — take your time.`;

export const FocusReader = () => {
  const [text, setText] = useState(DEFAULT);
  const [idx, setIdx] = useState(0);
  const [auto, setAuto] = useState(false);
  const [wpm, setWpm] = useState(180);
  const lines = useMemo(() => text.split("\n").filter((l) => l.trim()), [text]);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (!auto) { if (timer.current) window.clearTimeout(timer.current); return; }
    if (idx >= lines.length - 1) { setAuto(false); return; }
    const words = lines[idx].split(/\s+/).length;
    const ms = (words / wpm) * 60_000;
    timer.current = window.setTimeout(() => setIdx((i) => i + 1), Math.max(800, ms));
    return () => { if (timer.current) window.clearTimeout(timer.current); };
  }, [auto, idx, lines, wpm]);

  return (
    <div className="space-y-5">
      <div>
        <Label className="text-sm font-medium mb-2 block">Paste or type your text</Label>
        <Textarea value={text} onChange={(e) => { setText(e.target.value); setIdx(0); }} rows={4} className="resize-none" />
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-secondary to-background border border-border p-6 min-h-[260px]">
        {lines.map((line, i) => (
          <button
            key={i}
            onClick={() => setIdx(i)}
            className={`block w-full text-left px-4 py-2 rounded-lg my-1 transition-smooth ${
              i === idx
                ? "bg-primary/10 border-2 border-primary text-foreground font-semibold text-lg"
                : "opacity-30 hover:opacity-70 text-muted-foreground"
            }`}
          >
            {line}
          </button>
        ))}
      </div>

      <div>
        <Label className="text-sm font-medium mb-2 flex justify-between"><span>Reading speed</span><span className="text-primary font-bold">{wpm} wpm</span></Label>
        <Slider value={[wpm]} min={60} max={400} step={10} onValueChange={(v) => setWpm(v[0])} />
      </div>

      <div className="flex items-center justify-between gap-3">
        <Button variant="outline" onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <Button onClick={() => setAuto((a) => !a)} className="gradient-hero text-primary-foreground border-0 flex-1">
          {auto ? <><Pause className="w-4 h-4 mr-2" /> Pause</> : <><Play className="w-4 h-4 mr-2" /> Auto-play</>}
        </Button>
        <span className="text-sm text-muted-foreground tabular-nums">{idx + 1} / {lines.length}</span>
        <Button variant="outline" onClick={() => setIdx((i) => Math.min(lines.length - 1, i + 1))} disabled={idx >= lines.length - 1}>
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};
