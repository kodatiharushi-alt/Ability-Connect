import { Eye } from "lucide-react";

const FILTERS = [
  { id: "none", name: "Normal", desc: "No filter", className: "" },
  { id: "filter-protanopia", name: "Protanopia", desc: "Red-blind", className: "filter-protanopia" },
  { id: "filter-deuteranopia", name: "Deuteranopia", desc: "Green-blind", className: "filter-deuteranopia" },
  { id: "filter-tritanopia", name: "Tritanopia", desc: "Blue-blind", className: "filter-tritanopia" },
  { id: "filter-grayscale", name: "Grayscale", desc: "No color", className: "filter-grayscale" },
  { id: "filter-high-contrast", name: "High Contrast", desc: "Boost clarity", className: "filter-high-contrast" },
];

const SWATCHES = [
  { name: "Red", bg: "bg-red-500" },
  { name: "Orange", bg: "bg-orange-500" },
  { name: "Yellow", bg: "bg-yellow-400" },
  { name: "Green", bg: "bg-green-500" },
  { name: "Blue", bg: "bg-blue-500" },
  { name: "Purple", bg: "bg-purple-500" },
];

interface Props {
  active: string;
  onChange: (id: string) => void;
}

export const ColorFilters = ({ active, onChange }: Props) => {
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        Apply a screen filter to simulate or assist with color vision differences. The filter applies to the entire app.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => onChange(f.id)}
            className={`p-4 rounded-2xl border-2 text-left transition-smooth ${
              active === f.id
                ? "border-primary bg-primary/10 shadow-soft"
                : "border-border hover:border-primary/40 bg-card"
            }`}
          >
            <Eye className={`w-5 h-5 mb-2 ${active === f.id ? "text-primary" : "text-muted-foreground"}`} />
            <div className="font-semibold text-sm">{f.name}</div>
            <div className="text-xs text-muted-foreground">{f.desc}</div>
          </button>
        ))}
      </div>

      <div>
        <h4 className="font-display font-semibold mb-3">Color preview</h4>
        <div className="grid grid-cols-6 gap-2">
          {SWATCHES.map((s) => (
            <div key={s.name} className="text-center">
              <div className={`h-14 rounded-xl ${s.bg} shadow-soft`} />
              <div className="text-xs mt-1 text-muted-foreground">{s.name}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
