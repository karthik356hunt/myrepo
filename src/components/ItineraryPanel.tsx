import { useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  ExternalLink,
  MapPin,
  Route,
  Trash2,
} from "lucide-react";
import type { DaySlot, GroundedPlace, SavedStop } from "../types";

interface ItineraryPanelProps {
  activeTab: "plan" | "places";
  savedStops: SavedStop[];
  discoveredPlaces: GroundedPlace[];
  savedPlaceKeys: Set<string>;
  isStreaming: boolean;
  onChangeTab: (tab: "plan" | "places") => void;
  onToggleSavePlace: (place: GroundedPlace) => void;
  onUpdateStopDay: (stopId: string, day: DaySlot) => void;
  onUpdateStopNote: (stopId: string, note: string) => void;
  onRemoveStop: (stopId: string) => void;
  onOptimizeRoute: () => void;
}

const DAY_SLOTS: DaySlot[] = ["Friday", "Saturday", "Sunday"];

export function ItineraryPanel({
  activeTab,
  savedStops,
  discoveredPlaces,
  savedPlaceKeys,
  isStreaming,
  onChangeTab,
  onToggleSavePlace,
  onUpdateStopDay,
  onUpdateStopNote,
  onRemoveStop,
  onOptimizeRoute,
}: ItineraryPanelProps) {
  const [copied, setCopied] = useState(false);

  const placeKey = (p: GroundedPlace) => p.placeId || p.uri || p.title;

  const handleCopyItinerary = async () => {
    if (savedStops.length === 0) return;
    const lines: string[] = ["Weekend Plan (Weekender)"];
    for (const day of DAY_SLOTS) {
      const dayStops = savedStops.filter((s) => s.day === day);
      if (dayStops.length === 0) continue;
      lines.push(`\n${day}:`);
      for (const stop of dayStops) {
        const noteText = stop.note.trim() ? ` — ${stop.note.trim()}` : "";
        const linkText = stop.place.uri ? ` (${stop.place.uri})` : "";
        lines.push(`- ${stop.place.title}${noteText}${linkText}`);
      }
    }
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <aside className="flex h-full flex-col border-l border-slate-200 bg-white">
      <div className="border-b border-slate-200 p-4">
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => onChangeTab("plan")}
            className={`rounded-md py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900 ${
              activeTab === "plan"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Weekend Plan ({savedStops.length})
          </button>
          <button
            type="button"
            onClick={() => onChangeTab("places")}
            className={`rounded-md py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900 ${
              activeTab === "places"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Maps Places ({discoveredPlaces.length})
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === "plan" ? (
          savedStops.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-4 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-3 font-serif text-base font-semibold text-slate-900">
                Your weekend itinerary is empty
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Save any Google Maps place from the concierge thread to organize
                Friday through Sunday stops and optimize your route.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {DAY_SLOTS.map((day) => {
                const stops = savedStops.filter((s) => s.day === day);
                if (stops.length === 0) return null;
                return (
                  <div key={day} className="space-y-2.5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                      <h3 className="font-serif text-sm font-semibold text-slate-900">
                        {day}
                      </h3>
                      <span className="font-mono text-xs text-slate-400 tabular-nums">
                        {stops.length} {stops.length === 1 ? "stop" : "stops"}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {stops.map((stop) => (
                        <div
                          key={stop.id}
                          className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 leading-snug">
                                {stop.place.title}
                              </p>
                              {stop.place.uri && (
                                <a
                                  href={stop.place.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-blue-900 hover:underline underline-offset-2"
                                >
                                  <span>Google Maps</span>
                                  <ExternalLink
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                </a>
                              )}
                            </div>

                            <button
                              type="button"
                              aria-label={`Remove ${stop.place.title}`}
                              onClick={() => onRemoveStop(stop.id)}
                              className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <label
                              htmlFor={`day-${stop.id}`}
                              className="sr-only"
                            >
                              Day for {stop.place.title}
                            </label>
                            <select
                              id={`day-${stop.id}`}
                              value={stop.day}
                              onChange={(e) =>
                                onUpdateStopDay(
                                  stop.id,
                                  e.target.value as DaySlot
                                )
                              }
                              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-emerald-900 focus:outline-none"
                            >
                              {DAY_SLOTS.map((d) => (
                                <option key={d} value={d}>
                                  {d}
                                </option>
                              ))}
                            </select>

                            <input
                              type="text"
                              value={stop.note}
                              onChange={(e) =>
                                onUpdateStopNote(stop.id, e.target.value)
                              }
                              placeholder="Time or note (e.g. 11am)"
                              className="min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-900 focus:outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : discoveredPlaces.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-3 font-serif text-base font-semibold text-slate-900">
              No places discovered yet
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              As you chat with the concierge, every verified Google Maps
              restaurant, park, and activity appears here with direct links.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {discoveredPlaces.map((place) => {
              const key = placeKey(place);
              const isSaved = savedPlaceKeys.has(key);
              const snippet = place.reviewSnippets?.[0];
              return (
                <div
                  key={key}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                >
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      {place.title}
                    </h4>
                    {snippet?.text && (
                      <p className="mt-1 line-clamp-2 text-xs italic leading-relaxed text-slate-600">
                        “{snippet.text}”
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    {place.uri ? (
                      <a
                        href={place.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-900 hover:underline underline-offset-2"
                      >
                        <span>Open in Maps</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">
                        Maps verified
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onToggleSavePlace(place)}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isSaved
                          ? "bg-emerald-950 text-white"
                          : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <BookmarkCheck
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Saved</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Save</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {activeTab === "plan" && savedStops.length > 0 && (
        <div className="border-t border-slate-200 bg-slate-50/70 p-4 space-y-2">
          <button
            type="button"
            disabled={isStreaming}
            onClick={onOptimizeRoute}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-900 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Route className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ask Concierge to Sequence Route</span>
          </button>

          <button
            type="button"
            onClick={handleCopyItinerary}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-800" />
                <span>Copied to Clipboard</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Weekend Plan</span>
              </>
            )}
          </button>
        </div>
      )}
    </aside>
  );
}
