import { RotateCcw } from "lucide-react";

export type MobilePane = "profile" | "concierge" | "plan" | "places";

interface TopBarProps {
  activeRightTab: "plan" | "places";
  mobilePane: MobilePane;
  savedCount: number;
  placesCount: number;
  onNavigate: (target: MobilePane) => void;
  onNewWeekend: () => void;
}

export function TopBar({
  activeRightTab,
  mobilePane,
  savedCount,
  placesCount,
  onNavigate,
  onNewWeekend,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-8 border-b border-slate-200 bg-white/95 px-6 py-3.5 backdrop-blur-sm">
      <a
        href="#concierge"
        onClick={(e) => {
          e.preventDefault();
          onNavigate("concierge");
        }}
        className="font-serif text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900 rounded-sm"
      >
        Weekender
      </a>

      <nav
        aria-label="Primary workspace navigation"
        className="flex items-center gap-6 overflow-x-auto text-sm font-medium text-slate-600"
      >
        <button
          type="button"
          onClick={() => onNavigate("concierge")}
          className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900 rounded-sm ${
            mobilePane === "concierge"
              ? "text-slate-950 underline decoration-emerald-900 decoration-2 underline-offset-4"
              : "hover:text-slate-900 hover:underline hover:underline-offset-4"
          }`}
        >
          Concierge
        </button>
        <button
          type="button"
          onClick={() => onNavigate("profile")}
          className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900 rounded-sm ${
            mobilePane === "profile"
              ? "text-slate-950 underline decoration-emerald-900 decoration-2 underline-offset-4"
              : "hover:text-slate-900 hover:underline hover:underline-offset-4"
          }`}
        >
          Profile
        </button>
        <button
          type="button"
          onClick={() => onNavigate("plan")}
          className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900 rounded-sm ${
            mobilePane === "plan" || activeRightTab === "plan"
              ? "text-slate-950 underline decoration-emerald-900 decoration-2 underline-offset-4"
              : "hover:text-slate-900 hover:underline hover:underline-offset-4"
          }`}
        >
          Saved Plan ({savedCount})
        </button>
        <button
          type="button"
          onClick={() => onNavigate("places")}
          className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900 rounded-sm ${
            mobilePane === "places" || activeRightTab === "places"
              ? "text-slate-950 underline decoration-emerald-900 decoration-2 underline-offset-4"
              : "hover:text-slate-900 hover:underline hover:underline-offset-4"
          }`}
        >
          Maps Places ({placesCount})
        </button>
      </nav>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onNewWeekend}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900 focus-visible:ring-offset-2"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>New Weekend</span>
        </button>
      </div>
    </header>
  );
}
