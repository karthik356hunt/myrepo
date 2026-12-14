import { Compass, MapPin, Minus, Plus, Sparkles, X } from "lucide-react";
import {
  CATEGORY_OPTIONS,
  NEIGHBORHOOD_PRESETS,
  TIME_WINDOW_OPTIONS,
} from "../data/presets";
import type { BudgetTier, GroupVibe, WeekendProfile } from "../types";

interface ProfileSidebarProps {
  profile: WeekendProfile;
  gpsStatus: "idle" | "locating" | "active" | "error";
  gpsError: string | null;
  isStreaming: boolean;
  neighborhoodInputRef: React.RefObject<HTMLInputElement | null>;
  onChangeProfile: (updater: (prev: WeekendProfile) => WeekendProfile) => void;
  onLocateMe: () => void;
  onClearGps: () => void;
  onRunConcierge: (customPrompt?: string) => void;
}

const BUDGET_OPTIONS: Array<{
  value: BudgetTier;
  symbol: string;
  caption: string;
}> = [
  { value: "budget", symbol: "$", caption: "Under $25" },
  { value: "moderate", symbol: "$$", caption: "$25–$60" },
  { value: "splurge", symbol: "$$$", caption: "$60+" },
  { value: "any", symbol: "Any", caption: "Flexible" },
];

const VIBE_OPTIONS: GroupVibe[] = ["Solo", "Couple", "Friends", "Family"];

export function ProfileSidebar({
  profile,
  gpsStatus,
  gpsError,
  isStreaming,
  neighborhoodInputRef,
  onChangeProfile,
  onLocateMe,
  onClearGps,
  onRunConcierge,
}: ProfileSidebarProps) {
  const toggleCategory = (cat: string) => {
    onChangeProfile((prev) => {
      const exists = prev.categories.includes(cat);
      if (exists && prev.categories.length === 1) {
        return prev;
      }
      return {
        ...prev,
        categories: exists
          ? prev.categories.filter((c) => c !== cat)
          : [...prev.categories, cat],
      };
    });
  };

  return (
    <aside className="flex h-full flex-col justify-between bg-white border-r border-slate-200 overflow-y-auto">
      <div className="p-5 space-y-6">
        <div>
          <h2 className="font-serif text-lg font-semibold text-slate-900">
            Weekend Profile
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Tailor Google Maps recommendations to your neighborhood, party, and spend.
          </p>
        </div>

        {/* Neighborhood & GPS */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="neighborhood-input"
              className="text-xs font-semibold text-slate-700"
            >
              Neighborhood or City
            </label>
            <button
              type="button"
              onClick={onLocateMe}
              disabled={gpsStatus === "locating"}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-900 hover:text-emerald-800 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900 rounded-sm"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {gpsStatus === "locating" ? "Locating..." : "Use my GPS"}
              </span>
            </button>
          </div>

          <div className="relative">
            <MapPin
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              ref={neighborhoodInputRef}
              id="neighborhood-input"
              type="text"
              value={profile.neighborhood}
              onChange={(e) =>
                onChangeProfile((prev) => ({
                  ...prev,
                  neighborhood: e.target.value,
                }))
              }
              placeholder="e.g. Williamsburg, Brooklyn"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-900/15"
            />
          </div>

          {gpsStatus === "active" && profile.latLng && (
            <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-xs text-emerald-950">
              <span className="font-mono tabular-nums">
                GPS active · {profile.latLng.latitude.toFixed(3)},{" "}
                {profile.latLng.longitude.toFixed(3)}
              </span>
              <button
                type="button"
                onClick={onClearGps}
                aria-label="Clear GPS coordinates"
                className="ml-2 rounded p-0.5 text-emerald-900 hover:bg-emerald-100 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {gpsStatus === "error" && gpsError && (
            <p className="text-xs text-red-700" role="alert">
              {gpsError}
            </p>
          )}

          <div className="pt-1">
            <p className="mb-1.5 text-xs text-slate-500">Quick neighborhoods</p>
            <div className="grid grid-cols-2 gap-1.5">
              {NEIGHBORHOOD_PRESETS.map((preset) => {
                const isSelected =
                  profile.neighborhood.toLowerCase() ===
                  preset.fullQuery.toLowerCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onChangeProfile((prev) => ({
                        ...prev,
                        neighborhood: preset.fullQuery,
                        groupSize: preset.suggestedGroupSize,
                        groupVibe: preset.suggestedVibe,
                        budget: preset.suggestedBudget,
                        latLng: null,
                      }))
                    }
                    className={`truncate rounded-md border px-2.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900 ${
                      isSelected
                        ? "border-emerald-900 bg-emerald-950 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <hr className="border-slate-100" />

        {/* Group Size & Dynamic */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">
              Group Size
            </span>
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                aria-label="Decrease group size"
                onClick={() =>
                  onChangeProfile((prev) => ({
                    ...prev,
                    groupSize: Math.max(1, prev.groupSize - 1),
                    groupVibe:
                      prev.groupSize - 1 === 1
                        ? "Solo"
                        : prev.groupVibe === "Solo"
                        ? "Couple"
                        : prev.groupVibe,
                  }))
                }
                className="flex h-8 w-8 items-center justify-center rounded-md text-slate-700 hover:bg-white hover:shadow-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-10 text-center font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {profile.groupSize}
              </span>
              <button
                type="button"
                aria-label="Increase group size"
                onClick={() =>
                  onChangeProfile((prev) => ({
                    ...prev,
                    groupSize: Math.min(20, prev.groupSize + 1),
                    groupVibe:
                      prev.groupSize + 1 > 1 && prev.groupVibe === "Solo"
                        ? prev.groupSize + 1 === 2
                          ? "Couple"
                          : "Friends"
                        : prev.groupVibe,
                  }))
                }
                className="flex h-8 w-8 items-center justify-center rounded-md text-slate-700 hover:bg-white hover:shadow-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1">
            {VIBE_OPTIONS.map((vibe) => {
              const active = profile.groupVibe === vibe;
              return (
                <button
                  key={vibe}
                  type="button"
                  onClick={() =>
                    onChangeProfile((prev) => ({
                      ...prev,
                      groupVibe: vibe,
                      groupSize:
                        vibe === "Solo"
                          ? 1
                          : vibe === "Couple"
                          ? 2
                          : prev.groupSize < 2
                          ? 4
                          : prev.groupSize,
                    }))
                  }
                  className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900 ${
                    active
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {vibe}
                </button>
              );
            })}
          </div>
        </section>

        <hr className="border-slate-100" />

        {/* Budget */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">
              Budget per Person
            </span>
            <span className="font-mono text-xs text-slate-500">
              {BUDGET_OPTIONS.find((b) => b.value === profile.budget)?.caption}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1">
            {BUDGET_OPTIONS.map((opt) => {
              const active = profile.budget === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    onChangeProfile((prev) => ({ ...prev, budget: opt.value }))
                  }
                  className={`rounded-md py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900 ${
                    active
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.symbol}
                </button>
              );
            })}
          </div>
        </section>

        <hr className="border-slate-100" />

        {/* Categories */}
        <section className="space-y-2.5">
          <span className="block text-xs font-semibold text-slate-700">
            What to Include
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {CATEGORY_OPTIONS.map((cat) => {
              const active = profile.categories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`truncate rounded-md border px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900 ${
                    active
                      ? "border-emerald-900 bg-emerald-950/5 text-emerald-950"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </section>

        {/* Timeframe & Notes */}
        <section className="space-y-3">
          <div>
            <label
              htmlFor="timeframe-select"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Timeframe
            </label>
            <select
              id="timeframe-select"
              value={profile.timeWindow}
              onChange={(e) =>
                onChangeProfile((prev) => ({
                  ...prev,
                  timeWindow: e.target.value,
                }))
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-900/15"
            >
              {TIME_WINDOW_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="notes-input"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Preferences or Constraints
            </label>
            <input
              id="notes-input"
              type="text"
              value={profile.dietaryOrNotes}
              onChange={(e) =>
                onChangeProfile((prev) => ({
                  ...prev,
                  dietaryOrNotes: e.target.value,
                }))
              }
              placeholder="Dog-friendly patio, vegan options..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-900/15"
            />
          </div>
        </section>
      </div>

      <div className="border-t border-slate-200 bg-slate-50/70 p-4">
        <button
          type="button"
          disabled={isStreaming}
          onClick={() => onRunConcierge()}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-950 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 disabled:opacity-50 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900 focus-visible:ring-offset-2"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>{isStreaming ? "Finding Places..." : "Generate Weekend Plan"}</span>
        </button>
      </div>
    </aside>
  );
}
