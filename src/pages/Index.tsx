import { useEffect, useState } from "react";
import {
  Sparkles, Mic, Volume2, BookOpen, Eye, Siren, Sun, Moon,
  Type, Zap, Heart, Accessibility, ArrowRight,
  Languages, Image as ImageIcon, FileText, MessageCircle, Hand, Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { Slider } from "@/components/ui/slider";
import { TextToSpeech } from "@/components/features/TextToSpeech";
import { SpeechToText } from "@/components/features/SpeechToText";
import { FocusReader } from "@/components/features/FocusReader";
import { ColorFilters } from "@/components/features/ColorFilters";
import { EmergencySOS } from "@/components/features/EmergencySOS";
import { Translator } from "@/components/features/Translator";
import { ImageReader } from "@/components/features/ImageReader";
import { DocumentReader } from "@/components/features/DocumentReader";
import { VoiceChat } from "@/components/features/VoiceChat";
import { SignLanguage } from "@/components/features/SignLanguage";
import { TextAnalyzer } from "@/components/features/TextAnalyzer";
import { ColorBlindnessFilters } from "@/components/ColorBlindnessFilters";
import { UserMenu } from "@/components/UserMenu";

type FeatureId = "tts" | "stt" | "focus" | "color" | "sos" | "translate" | "image" | "doc" | "chat" | "sign" | "analyze";

const FEATURES: { id: FeatureId; name: string; tagline: string; icon: any; gradient: string }[] = [
  { id: "chat",      name: "AI Voice Assistant", tagline: "Talk with a helpful AI",      icon: MessageCircle, gradient: "from-indigo-500 to-purple-600" },
  { id: "sign",      name: "Sign Language",      tagline: "Animated signs & fingerspell",icon: Hand,          gradient: "from-purple-500 to-pink-500" },
  { id: "analyze",   name: "Text Analyzer",      tagline: "Make complex text simple",    icon: Wand2,         gradient: "from-blue-500 to-cyan-500" },
  { id: "tts",       name: "Text to Speech",     tagline: "Listen to any text",          icon: Volume2,       gradient: "from-violet-500 to-fuchsia-500" },
  { id: "stt",       name: "Speech to Text",     tagline: "Type with your voice",        icon: Mic,           gradient: "from-pink-500 to-rose-500" },
  { id: "translate", name: "Translator",         tagline: "20+ languages, AI-powered",   icon: Languages,     gradient: "from-emerald-500 to-teal-500" },
  { id: "image",     name: "Image Reader",       tagline: "Read text from photos (OCR)", icon: ImageIcon,     gradient: "from-fuchsia-500 to-pink-500" },
  { id: "doc",       name: "Document Reader",    tagline: "PDF · DOCX · TXT",            icon: FileText,      gradient: "from-sky-500 to-indigo-500" },
  { id: "focus",     name: "Focus Reader",       tagline: "One line at a time",          icon: BookOpen,      gradient: "from-cyan-500 to-blue-500" },
  { id: "color",     name: "Color Vision",       tagline: "Filters for every eye",       icon: Eye,           gradient: "from-amber-500 to-orange-500" },
  { id: "sos",       name: "Emergency SOS",      tagline: "Help with one tap",           icon: Siren,         gradient: "from-red-500 to-orange-600" },
];

const Index = () => {
  const [active, setActive] = useState<FeatureId | "home">("home");
  const [dark, setDark] = useState(false);
  const [fontScale, setFontScale] = useState(100);
  const [colorFilter, setColorFilter] = useState("none");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  useEffect(() => {
    document.documentElement.style.fontSize = `${fontScale}%`;
    return () => { document.documentElement.style.fontSize = ""; };
  }, [fontScale]);

  const filterClass = colorFilter === "none" ? "" : colorFilter;
  const ActiveFeature = FEATURES.find((f) => f.id === active);

  return (
    <div className={`min-h-screen ${filterClass}`}>
      <ColorBlindnessFilters />

      {/* ── Top Bar ────────────────────────────────────── */}
      <header className="sticky top-0 z-50 glass">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button onClick={() => setActive("home")} className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl gradient-hero flex items-center justify-center shadow-glow group-hover:scale-105 transition-smooth">
              <Accessibility className="w-5 h-5 text-white" />
            </div>
            <div className="text-left">
              <div className="font-display font-bold text-lg leading-none">AbilityConnect</div>
              <div className="text-[10px] text-muted-foreground tracking-wider uppercase mt-0.5">Tech for everyone</div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-2 bg-secondary/80 rounded-full px-3 py-1.5">
              <Type className="w-3.5 h-3.5 text-muted-foreground" />
              <Slider value={[fontScale]} min={85} max={140} step={5} onValueChange={(v) => setFontScale(v[0])} className="w-24" />
              <span className="text-xs font-semibold w-9 text-right tabular-nums">{fontScale}%</span>
            </div>

            <Toggle pressed={dark} onPressedChange={setDark} aria-label="Toggle dark mode" className="rounded-full">
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Toggle>

            <Button onClick={() => setActive("sos")} className="gradient-sos text-white border-0 shadow-soft hover:shadow-elevate hidden sm:inline-flex">
              <Siren className="w-4 h-4 mr-1.5" /> SOS
            </Button>

            <UserMenu />
          </div>
        </div>
      </header>

      {/* ── Main ──────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {active === "home" ? (
          <Home onPick={setActive} />
        ) : (
          <FeaturePage
            featureId={active}
            onBack={() => setActive("home")}
            colorFilter={colorFilter}
            onColorFilterChange={setColorFilter}
          />
        )}
      </main>

    </div>
  );

  function Home({ onPick }: { onPick: (f: FeatureId) => void }) {
    return (
      <div className="space-y-12">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl p-8 sm:p-14 gradient-hero text-white shadow-elevate">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/10 blur-3xl animate-blob" />
          <div className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-accent/30 blur-3xl animate-blob" style={{ animationDelay: "4s" }} />
          <div className="relative max-w-3xl animate-fade-up">
            <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-full px-4 py-1.5 text-xs font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5" /> ACCESSIBILITY · REIMAGINED
            </div>
            <h1 className="font-display text-4xl sm:text-6xl font-bold leading-[1.05] mb-5">
              Technology that adapts to <span className="italic">you</span>.
            </h1>
            <p className="text-lg sm:text-xl opacity-90 mb-8 max-w-2xl">
              A toolkit of voice, vision, and reading helpers — designed for everyone, especially those who need a little extra support.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" onClick={() => onPick("chat")} className="bg-white text-foreground hover:bg-white/90 font-semibold">
                <MessageCircle className="w-4 h-4 mr-2" /> Chat with AI
              </Button>
              <Button size="lg" variant="outline" onClick={() => onPick("translate")} className="bg-transparent border-white/40 text-white hover:bg-white/10 hover:text-white">
                <Languages className="w-4 h-4 mr-2" /> Translate
              </Button>
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="grid grid-cols-3 gap-3 sm:gap-6">
          {[
            { label: "Helpful tools", value: "11", icon: Zap },
            { label: "Instant responses", value: "100%", icon: MessageCircle },
            { label: "For everyone", value: "All", icon: Heart },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl bg-card border border-border p-5 sm:p-6 shadow-soft animate-scale-in">
              <s.icon className="w-5 h-5 text-primary mb-2" />
              <div className="font-display text-3xl sm:text-4xl font-bold gradient-text">{s.value}</div>
              <div className="text-xs sm:text-sm text-muted-foreground mt-1">{s.label}</div>
            </div>
          ))}
        </section>

        {/* Feature grid */}
        <section>
          <div className="flex items-end justify-between mb-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">Pick your tool</h2>
              <p className="text-muted-foreground text-sm sm:text-base mt-1">Each one is designed for a real, everyday need.</p>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f, i) => (
              <button
                key={f.id}
                onClick={() => onPick(f.id)}
                className="group relative rounded-3xl bg-card border border-border p-6 text-left overflow-hidden hover:border-primary/50 hover:shadow-elevate transition-smooth animate-fade-up"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <div className={`absolute -top-12 -right-12 w-40 h-40 rounded-full bg-gradient-to-br ${f.gradient} opacity-15 group-hover:opacity-30 blur-2xl transition-smooth`} />
                <div className={`relative w-14 h-14 rounded-2xl bg-gradient-to-br ${f.gradient} flex items-center justify-center shadow-soft mb-4 group-hover:scale-110 transition-smooth`}>
                  <f.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="font-display font-bold text-xl mb-1">{f.name}</h3>
                <p className="text-sm text-muted-foreground mb-5">{f.tagline}</p>
                <div className="flex items-center gap-1.5 text-sm font-semibold text-primary">
                  Open <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-smooth" />
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  function FeaturePage({
    featureId,
    onBack,
    colorFilter,
    onColorFilterChange,
  }: {
    featureId: FeatureId;
    onBack: () => void;
    colorFilter: string;
    onColorFilterChange: (id: string) => void;
  }) {
    const f = FEATURES.find((x) => x.id === featureId)!;
    return (
      <div className="max-w-3xl mx-auto animate-fade-up">
        <button onClick={onBack} className="text-sm text-muted-foreground hover:text-primary mb-6 inline-flex items-center gap-1.5">
          ← Back to home
        </button>

        <div className="flex items-start gap-4 mb-8">
          <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${f.gradient} flex items-center justify-center shadow-soft shrink-0`}>
            <f.icon className="w-7 h-7 text-white" />
          </div>
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold">{f.name}</h2>
            <p className="text-muted-foreground mt-1">{f.tagline}</p>
          </div>
        </div>

        <div className="rounded-3xl bg-card border border-border p-6 sm:p-8 shadow-soft">
          {featureId === "tts"       && <TextToSpeech />}
          {featureId === "stt"       && <SpeechToText />}
          {featureId === "focus"     && <FocusReader />}
          {featureId === "color"     && <ColorFilters active={colorFilter} onChange={onColorFilterChange} />}
          {featureId === "sos"       && <EmergencySOS />}
          {featureId === "translate" && <Translator />}
          {featureId === "image"     && <ImageReader />}
          {featureId === "doc"       && <DocumentReader />}
          {featureId === "chat"      && <VoiceChat />}
          {featureId === "sign"      && <SignLanguage />}
          {featureId === "analyze"   && <TextAnalyzer />}
        </div>
      </div>
    );
  }
};

export default Index;
