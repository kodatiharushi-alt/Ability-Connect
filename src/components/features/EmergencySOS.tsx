import { useEffect, useMemo, useState } from "react";
import {
  Plus, Phone, Trash2, MapPin, Send, AlertTriangle,
  MessageCircle, Copy, Check, PhoneCall, Share2, Siren,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

interface Contact { id: string; name: string; phone: string; }

const KEY = "ac:contacts";

// Normalize a phone number for tel:/sms:/wa.me links
const cleanPhone = (raw: string) => raw.replace(/[^\d+]/g, "");
const waPhone = (raw: string) => raw.replace(/[^\d]/g, ""); // wa.me wants digits only

export const EmergencySOS = () => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pulsing, setPulsing] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setContacts(JSON.parse(raw));
    } catch {/* ignore */}
  }, []);

  const persist = (next: Contact[]) => {
    setContacts(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };

  const add = () => {
    if (!name.trim() || !phone.trim()) {
      toast.error("Please enter both name and phone");
      return;
    }
    persist([...contacts, { id: crypto.randomUUID(), name: name.trim(), phone: phone.trim() }]);
    setName(""); setPhone("");
    toast.success(`${name.trim()} added to emergency contacts`);
  };

  const remove = (id: string) => {
    persist(contacts.filter((c) => c.id !== id));
    toast("Contact removed");
  };

  const locationLink = useMemo(
    () => coords ? `https://maps.google.com/?q=${coords.lat},${coords.lng}` : "",
    [coords]
  );

  const message = useMemo(() => {
    const loc = locationLink || "(location not captured)";
    return `🚨 EMERGENCY: I need help right now. My current location: ${loc}`;
  }, [locationLink]);

  const getLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Location is not supported on this device");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setCoords({ lat: p.coords.latitude, lng: p.coords.longitude });
        setLocating(false);
        toast.success("Location captured");
      },
      (err) => {
        setLocating(false);
        toast.error(err.message || "Could not get your location. Please allow location access.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const speak = (text: string) => {
    if (!("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1; u.pitch = 1; u.volume = 1;
      window.speechSynthesis.speak(u);
    } catch {/* ignore */}
  };

  const triggerPulse = () => {
    setPulsing(true);
    setTimeout(() => setPulsing(false), 1600);
  };

  const ensureContacts = () => {
    if (contacts.length === 0) {
      toast.error("Add at least one emergency contact first");
      return false;
    }
    return true;
  };

  // Open native SMS app to all contacts (works on mobile)
  const sendSMS = () => {
    if (!ensureContacts()) return;
    const numbers = contacts.map((c) => cleanPhone(c.phone)).join(",");
    const url = `sms:${numbers}?&body=${encodeURIComponent(message)}`;
    window.location.href = url;
    speak("Opening SMS to send your emergency alert");
    triggerPulse();
    toast.success("Opening SMS app…");
  };

  // WhatsApp – works on desktop & mobile (uses first contact)
  const sendWhatsApp = () => {
    if (!ensureContacts()) return;
    const first = contacts[0];
    const url = `https://wa.me/${waPhone(first.phone)}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    speak(`Opening WhatsApp to ${first.name}`);
    triggerPulse();
    toast.success(`Opening WhatsApp to ${first.name}`);
  };

  // One-tap call to first contact
  const callFirst = () => {
    if (!ensureContacts()) return;
    const first = contacts[0];
    window.location.href = `tel:${cleanPhone(first.phone)}`;
    speak(`Calling ${first.name}`);
    toast.success(`Calling ${first.name}…`);
  };

  // Copy alert message + link to clipboard
  const copyAlert = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      toast.success("Alert message copied to clipboard");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy. Long-press to copy manually.");
    }
  };

  // Native share sheet (mobile)
  const shareNative = async () => {
    if (!ensureContacts()) return;
    if (!navigator.share) {
      toast.error("Sharing not supported. Use SMS or WhatsApp instead.");
      return;
    }
    try {
      await navigator.share({ title: "Emergency", text: message });
      triggerPulse();
    } catch {/* user cancelled */}
  };

  // The big BIG button — runs everything in sequence
  const sendSOS = async () => {
    if (!ensureContacts()) return;
    triggerPulse();
    speak("Sending emergency alert to your contacts now");
    // Best-effort: copy first so user always has the message
    try { await navigator.clipboard.writeText(message); } catch {/* ignore */}
    // Try native share, otherwise fall back to SMS
    if (navigator.share) {
      try {
        await navigator.share({ title: "Emergency", text: message });
        toast.success("Alert shared!");
        return;
      } catch {/* fall through */}
    }
    // Mobile: open SMS, Desktop: open WhatsApp web
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile) {
      sendSMS();
    } else {
      sendWhatsApp();
    }
  };

  return (
    <div className="space-y-6">
      {/* HERO ALERT CARD */}
      <div className={`relative overflow-hidden rounded-2xl gradient-sos p-6 text-white shadow-elevate ${pulsing ? "animate-pulse" : ""}`}>
        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -left-8 -bottom-8 w-32 h-32 rounded-full bg-white/10 blur-2xl" />

        <div className="relative flex items-start gap-3 mb-4">
          <div className="p-2 rounded-xl bg-white/20 backdrop-blur">
            <Siren className="w-7 h-7" />
          </div>
          <div>
            <h3 className="font-display text-2xl font-bold">Emergency SOS</h3>
            <p className="text-sm opacity-95">One tap shares your live location with your trusted contacts.</p>
          </div>
        </div>

        <div className="relative flex flex-wrap gap-3">
          <Button
            onClick={getLocation}
            disabled={locating}
            variant="secondary"
            className="bg-white/20 hover:bg-white/30 text-white border-0 backdrop-blur"
          >
            <MapPin className="w-4 h-4 mr-2" />
            {locating ? "Locating…" : coords ? "Update location" : "Get my location"}
          </Button>

          <Button
            onClick={sendSOS}
            className="bg-white text-destructive hover:bg-white/90 font-bold shadow-lg"
          >
            <Send className="w-4 h-4 mr-2" /> Send SOS now
          </Button>
        </div>

        {coords && (
          <div className="relative mt-3 rounded-xl bg-white/15 backdrop-blur px-3 py-2 text-xs">
            <div className="flex items-center gap-2 mb-1 opacity-90">
              <MapPin className="w-3 h-3" /> Live location captured
            </div>
            <a href={locationLink} target="_blank" rel="noreferrer" className="underline break-all">
              {locationLink}
            </a>
          </div>
        )}
      </div>

      {/* QUICK ACTIONS */}
      <div className="rounded-2xl bg-card border border-border p-5">
        <h4 className="font-display font-semibold mb-4 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-destructive" /> Quick actions
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Button onClick={sendSMS} variant="outline" className="h-auto py-4 flex-col gap-2">
            <MessageCircle className="w-5 h-5" />
            <span className="text-xs font-semibold">SMS All</span>
          </Button>
          <Button onClick={sendWhatsApp} variant="outline" className="h-auto py-4 flex-col gap-2">
            <Send className="w-5 h-5" />
            <span className="text-xs font-semibold">WhatsApp</span>
          </Button>
          <Button onClick={callFirst} variant="outline" className="h-auto py-4 flex-col gap-2">
            <PhoneCall className="w-5 h-5" />
            <span className="text-xs font-semibold">Call first</span>
          </Button>
          <Button onClick={copyAlert} variant="outline" className="h-auto py-4 flex-col gap-2">
            {copied ? <Check className="w-5 h-5 text-primary" /> : <Copy className="w-5 h-5" />}
            <span className="text-xs font-semibold">{copied ? "Copied!" : "Copy alert"}</span>
          </Button>
        </div>

        {typeof navigator !== "undefined" && (navigator as any).share && (
          <Button onClick={shareNative} variant="ghost" className="mt-3 w-full">
            <Share2 className="w-4 h-4 mr-2" /> Share via system…
          </Button>
        )}

        <div className="mt-4 rounded-xl bg-muted/60 p-3 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">Preview:</span> {message}
        </div>
      </div>

      {/* CONTACTS */}
      <div className="rounded-2xl bg-card border border-border p-5">
        <h4 className="font-display font-semibold mb-4 flex items-center gap-2">
          <Phone className="w-4 h-4" /> Emergency contacts
        </h4>
        <div className="grid sm:grid-cols-2 gap-3 mb-3">
          <div>
            <Label className="text-xs">Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Mom" />
          </div>
          <div>
            <Label className="text-xs">Phone (with country code)</Label>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555 0100"
              inputMode="tel"
            />
          </div>
        </div>
        <Button onClick={add} className="gradient-hero text-primary-foreground border-0">
          <Plus className="w-4 h-4 mr-2" /> Add contact
        </Button>

        <div className="mt-5 space-y-2">
          {contacts.length === 0 && (
            <p className="text-sm text-muted-foreground">No contacts yet. Add one above to enable SOS.</p>
          )}
          {contacts.map((c, i) => (
            <div key={c.id} className="flex items-center justify-between bg-secondary rounded-xl px-4 py-3">
              <div className="min-w-0">
                <div className="font-semibold flex items-center gap-2">
                  {c.name}
                  {i === 0 && (
                    <span className="text-[10px] uppercase tracking-wide bg-primary/15 text-primary px-2 py-0.5 rounded-full">
                      Primary
                    </span>
                  )}
                </div>
                <a href={`tel:${cleanPhone(c.phone)}`} className="text-sm text-muted-foreground hover:text-primary">
                  {c.phone}
                </a>
              </div>
              <div className="flex items-center gap-1">
                <a
                  href={`tel:${cleanPhone(c.phone)}`}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-md hover:bg-background"
                  title="Call"
                >
                  <PhoneCall className="w-4 h-4" />
                </a>
                <a
                  href={`https://wa.me/${waPhone(c.phone)}?text=${encodeURIComponent(message)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-md hover:bg-background"
                  title="WhatsApp"
                >
                  <Send className="w-4 h-4" />
                </a>
                <Button onClick={() => remove(c.id)} size="icon" variant="ghost" title="Remove">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
