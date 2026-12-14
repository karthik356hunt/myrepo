import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  MapPin,
  Send,
} from "lucide-react";
import { INSPIRATION_CARDS } from "../data/presets";
import type { ChatMessage, GroundedPlace, WeekendProfile } from "../types";

interface ChatThreadProps {
  messages: ChatMessage[];
  profile: WeekendProfile;
  isStreaming: boolean;
  error: string | null;
  savedPlaceKeys: Set<string>;
  composerRef: React.RefObject<HTMLTextAreaElement | null>;
  onSendMessage: (text: string) => void;
  onRetryLast: () => void;
  onToggleSavePlace: (place: GroundedPlace) => void;
}

function getBudgetSummary(budget: WeekendProfile["budget"]): string {
  switch (budget) {
    case "budget":
      return "$ Budget";
    case "moderate":
      return "$$ Moderate";
    case "splurge":
      return "$$$ Splurge";
    default:
      return "Flexible budget";
  }
}

function InspirationCard({
  card,
  onSelect,
}: {
  card: (typeof INSPIRATION_CARDS)[number];
  onSelect: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <button
      type="button"
      onClick={onSelect}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition-colors hover:border-emerald-900/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900 cursor-pointer"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        {!imgFailed ? (
          <img
            src={card.image}
            alt={card.alt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 p-4 text-slate-500">
            <MapPin className="h-6 w-6 mb-2 text-emerald-900/60" />
            <span className="text-xs font-medium text-center">{card.title}</span>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <h3 className="font-serif text-base font-semibold text-slate-900 group-hover:text-emerald-950">
            {card.title}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            {card.subtitle}
          </p>
        </div>
        <span className="mt-3 text-xs font-semibold text-emerald-900 group-hover:underline underline-offset-4">
          Ask for recommendations
        </span>
      </div>
    </button>
  );
}

const FOLLOW_UP_SUGGESTIONS = [
  "Turn these into a walkable Saturday route",
  "Add a rainy-day indoor backup nearby",
  "Suggest casual breakfast & coffee spots nearby",
  "Give me one lower-cost alternative",
];

export function ChatThread({
  messages,
  profile,
  isStreaming,
  error,
  savedPlaceKeys,
  composerRef,
  onSendMessage,
  onRetryLast,
  onToggleSavePlace,
}: ChatThreadProps) {
  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, messages[messages.length - 1]?.text]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isStreaming) return;
    setDraft("");
    onSendMessage(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const trimmed = draft.trim();
      if (!trimmed || isStreaming) return;
      setDraft("");
      onSendMessage(trimmed);
    }
  };

  const placeKey = (p: GroundedPlace) => p.placeId || p.uri || p.title;
  const locationLabel =
    profile.neighborhood.trim() ||
    (profile.latLng ? "Current GPS Location" : "Your Neighborhood");
  const budgetLabel = getBudgetSummary(profile.budget);

  return (
    <section
      id="concierge"
      className="flex h-full min-w-0 flex-1 flex-col bg-slate-50"
    >
      {/* Active Context Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-6 py-2.5 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-slate-900">{locationLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {profile.groupSize} {profile.groupSize === 1 ? "guest" : "guests"} (
            {profile.groupVibe})
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">{budgetLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{profile.timeWindow}</span>
        </div>
        <span className="text-slate-400">Grounded via Google Maps</span>
      </div>

      {/* Scrollable Thread */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {messages.length === 0 ? (
          <div className="mx-auto flex max-w-3xl flex-col justify-center py-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-emerald-900">
                Local Weekend Concierge
              </p>
              <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl text-balance">
                Plan a weekend rooted in{" "}
                {profile.neighborhood.trim() || "your neighborhood"}.
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Ask for restaurant patios, sunlit parks, neighborhood walks, or a
                full Friday-to-Sunday route. Every venue is grounded in real-time
                Google Maps data for your group of{" "}
                <span className="font-mono tabular-nums">
                  {profile.groupSize}
                </span>
                .
              </p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {INSPIRATION_CARDS.map((card) => (
                <InspirationCard
                  key={card.id}
                  card={card}
                  onSelect={() =>
                    onSendMessage(
                      card.buildPrompt(
                        locationLabel,
                        profile.groupSize,
                        budgetLabel
                      )
                    )
                  }
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-6">
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              const isLastModel =
                !isUser && idx === messages.length - 1 && !msg.isStreaming;

              if (isUser) {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[82%] rounded-xl bg-slate-900 px-4 py-3 text-sm leading-relaxed text-white">
                      {msg.text}
                    </div>
                  </div>
                );
              }

              return (
                <article
                  key={msg.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                >
                  {msg.text ? (
                    <div className="concierge-prose max-w-prose text-[15px]">
                      <ReactMarkdown>{msg.text}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">
                      Checking Google Maps for{" "}
                      <span className="font-medium text-slate-800">
                        {locationLabel}
                      </span>
                      ...
                    </p>
                  )}

                  {msg.isStreaming && msg.text && (
                    <p className="mt-3 text-xs text-slate-400">
                      Updating recommendations...
                    </p>
                  )}

                  {/* Mandatory Google Maps Grounding Links & Review Snippets */}
                  {msg.places && msg.places.length > 0 && (
                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">
                          Google Maps Grounding
                        </span>
                        <span className="font-mono tabular-nums">
                          {msg.places.length}{" "}
                          {msg.places.length === 1 ? "place" : "places"}
                        </span>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {msg.places.map((place) => {
                          const key = placeKey(place);
                          const isSaved = savedPlaceKeys.has(key);
                          const firstSnippet = place.reviewSnippets?.[0];

                          return (
                            <div
                              key={key}
                              className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/70 p-3"
                            >
                              <div>
                                <div className="flex items-start justify-between gap-2">
                                  <h4 className="text-sm font-semibold text-slate-900 leading-snug">
                                    {place.title}
                                  </h4>
                                </div>
                                {firstSnippet?.text && (
                                  <p className="mt-1.5 line-clamp-2 text-xs italic leading-relaxed text-slate-600">
                                    “{firstSnippet.text}”
                                  </p>
                                )}
                              </div>

                              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5">
                                {place.uri ? (
                                  <a
                                    href={place.uri}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-900 hover:underline underline-offset-2 whitespace-nowrap"
                                  >
                                    <span>Open in Maps</span>
                                    <ExternalLink
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                  </a>
                                ) : (
                                  <span className="text-xs text-slate-400">
                                    Maps verified
                                  </span>
                                )}

                                <button
                                  type="button"
                                  onClick={() => onToggleSavePlace(place)}
                                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900 ${
                                    isSaved
                                      ? "bg-emerald-950 text-white"
                                      : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900"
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
                                      <Bookmark
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                      <span>Save</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {isLastModel && (
                    <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                      {FOLLOW_UP_SUGGESTIONS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          disabled={isStreaming}
                          onClick={() => onSendMessage(prompt)}
                          className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-emerald-900/40 hover:bg-white hover:text-slate-950 disabled:opacity-50 cursor-pointer"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <div
          role="alert"
          className="mx-6 mb-2 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-900"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onRetryLast}
            className="rounded-md bg-red-900 px-3 py-1 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Composer */}
      <div className="border-t border-slate-200 bg-white px-6 py-4">
        <form
          onSubmit={handleSubmit}
          className="mx-auto flex max-w-3xl items-end gap-3"
        >
          <div className="flex-1">
            <label htmlFor="concierge-composer" className="sr-only">
              Ask the weekend concierge
            </label>
            <textarea
              ref={composerRef}
              id="concierge-composer"
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Ask about restaurants, parks, or weekend plans in ${locationLabel}...`}
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-900/15"
            />
          </div>
          <button
            type="submit"
            disabled={isStreaming || !draft.trim()}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-950 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900 focus-visible:ring-offset-2"
          >
            <span>Send</span>
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </section>
  );
}
