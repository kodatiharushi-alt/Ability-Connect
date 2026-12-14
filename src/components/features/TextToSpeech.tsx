import { useEffect, useRef, useState } from "react";
import { Play, Pause, Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";

const SAMPLE = "Hello! Welcome to AbilityConnect. I will read any text you give me — out loud, clearly, and at your pace.";

export const TextToSpeech = () => {
  const [text, setText] = useState(SAMPLE);
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceName, setVoiceName] = useState<string>("");
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    const load = () => {
      const v = window.speechSynthesis.getVoices();
      setVoices(v);
      if (!voiceName && v.length) setVoiceName(v.find((x) => x.lang.startsWith("en"))?.name ?? v[0].name);
    };
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => window.speechSynthesis.cancel();
  }, [voiceName]);

  const speak = () => {
    if (!text.trim()) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = rate;
    u.pitch = pitch;
    const v = voices.find((x) => x.name === voiceName);
    if (v) u.voice = v;
    u.onend = () => { setSpeaking(false); setPaused(false); };
    u.onerror = () => { setSpeaking(false); setPaused(false); };
    utterRef.current = u;
    window.speechSynthesis.speak(u);
    setSpeaking(true);
    setPaused(false);
  };

  const togglePause = () => {
    if (paused) { window.speechSynthesis.resume(); setPaused(false); }
    else { window.speechSynthesis.pause(); setPaused(true); }
  };

  const stop = () => { window.speechSynthesis.cancel(); setSpeaking(false); setPaused(false); };

  return (
    <div className="space-y-5">
      <div>
        <Label className="text-sm font-medium mb-2 block">Your text</Label>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} className="resize-none text-base" />
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <Label className="text-sm font-medium mb-2 flex justify-between"><span>Speed</span><span className="text-primary font-bold">{rate.toFixed(1)}x</span></Label>
          <Slider value={[rate]} min={0.5} max={2} step={0.1} onValueChange={(v) => setRate(v[0])} />
        </div>
        <div>
          <Label className="text-sm font-medium mb-2 flex justify-between"><span>Pitch</span><span className="text-primary font-bold">{pitch.toFixed(1)}</span></Label>
          <Slider value={[pitch]} min={0.5} max={2} step={0.1} onValueChange={(v) => setPitch(v[0])} />
        </div>
      </div>

      {voices.length > 0 && (
        <div>
          <Label className="text-sm font-medium mb-2 block">Voice</Label>
          <select
            value={voiceName}
            onChange={(e) => setVoiceName(e.target.value)}
            className="w-full bg-secondary text-foreground rounded-lg px-4 py-3 border border-border outline-none focus:ring-2 focus:ring-ring"
          >
            {voices.map((v) => (
              <option key={v.name} value={v.name}>{v.name} — {v.lang}</option>
            ))}
          </select>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {!speaking ? (
          <Button onClick={speak} size="lg" className="gradient-hero text-primary-foreground border-0 shadow-glow">
            <Play className="w-4 h-4 mr-2" /> Speak
          </Button>
        ) : (
          <Button onClick={togglePause} size="lg" variant="secondary">
            {paused ? <Play className="w-4 h-4 mr-2" /> : <Pause className="w-4 h-4 mr-2" />}
            {paused ? "Resume" : "Pause"}
          </Button>
        )}
        <Button onClick={stop} size="lg" variant="outline" disabled={!speaking}>
          <Square className="w-4 h-4 mr-2" /> Stop
        </Button>
        <Button onClick={() => setText(SAMPLE)} size="lg" variant="ghost">
          <Volume2 className="w-4 h-4 mr-2" /> Sample
        </Button>
      </div>
    </div>
  );
};
