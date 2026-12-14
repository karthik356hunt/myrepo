import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChatThread } from "./components/ChatThread";
import { ItineraryPanel } from "./components/ItineraryPanel";
import { ProfileSidebar } from "./components/ProfileSidebar";
import { TopBar, type MobilePane } from "./components/TopBar";
import type {
  ChatMessage,
  DaySlot,
  GroundedPlace,
  SavedStop,
  WeekendProfile,
} from "./types";

const PROFILE_STORAGE_KEY = "weekender_profile_v1";
const PLAN_STORAGE_KEY = "weekender_saved_plan_v1";

const DEFAULT_PROFILE: WeekendProfile = {
  neighborhood: "Williamsburg, Brooklyn, NY",
  groupSize: 4,
  groupVibe: "Friends",
  budget: "moderate",
  categories: ["Restaurants", "Parks & Trails", "Coffee & Bakeries"],
  timeWindow: "Full Weekend (Fri–Sun)",
  dietaryOrNotes: "",
  latLng: null,
};

function placeKey(p: GroundedPlace): string {
  return p.placeId || p.uri || p.title;
}

function formatBudgetWord(budget: WeekendProfile["budget"]): string {
  switch (budget) {
    case "budget":
      return "budget-friendly ($)";
    case "moderate":
      return "moderate ($$)";
    case "splurge":
      return "splurge ($$$)";
    default:
      return "flexible";
  }
}

export default function App() {
  const [profile, setProfile] = useState<WeekendProfile>(() => {
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (raw) {
        return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
      }
    } catch {
      // ignore storage parse failure
    }
    return DEFAULT_PROFILE;
  });

  const [savedStops, setSavedStops] = useState<SavedStop[]>(() => {
    try {
      const raw = localStorage.getItem(PLAN_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage parse failure
    }
    return [];
  });

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);

  const [gpsStatus, setGpsStatus] = useState<
    "idle" | "locating" | "active" | "error"
  >(() => (profile.latLng ? "active" : "idle"));
  const [gpsError, setGpsError] = useState<string | null>(null);

  const [activeRightTab, setActiveRightTab] = useState<"plan" | "places">(
    "plan"
  );
  const [mobilePane, setMobilePane] = useState<MobilePane>("concierge");

  const neighborhoodInputRef = useRef<HTMLInputElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore storage quota errors
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(savedStops));
    } catch {
      // ignore storage quota errors
    }
  }, [savedStops]);

  const savedPlaceKeys = useMemo(() => {
    return new Set(savedStops.map((s) => placeKey(s.place)));
  }, [savedStops]);

  const discoveredPlaces = useMemo(() => {
    const map = new Map<string, GroundedPlace>();
    for (const msg of messages) {
      if (!msg.places) continue;
      for (const p of msg.places) {
        const key = placeKey(p);
        if (!map.has(key)) {
          map.set(key, p);
        }
      }
    }
    return Array.from(map.values());
  }, [messages]);

  const handleLocateMe = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsStatus("error");
      setGpsError("Geolocation is not supported by your browser.");
      return;
    }

    setGpsStatus("locating");
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setProfile((prev) => ({
          ...prev,
          latLng: coords,
          neighborhood: prev.neighborhood.trim()
            ? prev.neighborhood
            : "Current GPS Location",
        }));
        setGpsStatus("active");
      },
      (err) => {
        setGpsStatus("error");
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied. Type a neighborhood above instead."
            : "Could not read your current coordinates. Type a neighborhood above."
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  }, []);

  const handleClearGps = useCallback(() => {
    setProfile((prev) => ({ ...prev, latLng: null }));
    setGpsStatus("idle");
    setGpsError(null);
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isStreaming) return;

      setError(null);
      setLastPrompt(trimmed);
      setMobilePane("concierge");

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        text: trimmed,
        createdAt: Date.now(),
      };

      const modelMsgId = `model-${Date.now() + 1}`;
      const modelPlaceholder: ChatMessage = {
        id: modelMsgId,
        role: "model",
        text: "",
        places: [],
        createdAt: Date.now() + 1,
        isStreaming: true,
      };

      const historyPayload = [...messages, userMsg].map((m) => ({
        role: m.role,
        text: m.text,
      }));

      setMessages((prev) => [...prev, userMsg, modelPlaceholder]);
      setIsStreaming(true);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const response = await fetch("/api/concierge/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: historyPayload,
            context: profile,
          }),
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          let errMsg = "Unable to reach the concierge service.";
          try {
            const errJson = await response.json();
            if (errJson?.error) errMsg = errJson.error;
          } catch {
            // ignore non-json error body
          }
          throw new Error(errMsg);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const rawEvents = buffer.split("\n\n");
          buffer = rawEvents.pop() ?? "";

          for (const rawEvent of rawEvents) {
            if (!rawEvent.trim()) continue;
            const lines = rawEvent.split("\n");
            let eventName = "message";
            let dataStr = "";

            for (const line of lines) {
              if (line.startsWith("event:")) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith("data:")) {
                dataStr += line.slice(5).trim();
              }
            }

            if (!dataStr) continue;
            let payload: Record<string, unknown>;
            try {
              payload = JSON.parse(dataStr);
            } catch {
              continue;
            }

            if (eventName === "delta" && typeof payload.text === "string") {
              const deltaText = payload.text;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === modelMsgId ? { ...m, text: m.text + deltaText } : m
                )
              );
            } else if (
              eventName === "grounding" &&
              Array.isArray(payload.places)
            ) {
              const places = payload.places as GroundedPlace[];
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === modelMsgId ? { ...m, places } : m
                )
              );
            } else if (eventName === "error") {
              const errText =
                typeof payload.error === "string"
                  ? payload.error
                  : "Something went wrong generating recommendations.";
              throw new Error(errText);
            }
          }
        }

        setMessages((prev) =>
          prev.map((m) =>
            m.id === modelMsgId ? { ...m, isStreaming: false } : m
          )
        );
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === "AbortError") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === modelMsgId ? { ...m, isStreaming: false } : m
            )
          );
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : "Failed to fetch concierge recommendations.";
        setError(message);
        setMessages((prev) =>
          prev.filter((m) => m.id !== modelMsgId || m.text.trim().length > 0)
        );
      } finally {
        setIsStreaming(false);
        abortControllerRef.current = null;
      }
    },
    [isStreaming, messages, profile]
  );

  const handleRunConciergeFromProfile = useCallback(
    (customPrompt?: string) => {
      if (customPrompt) {
        sendMessage(customPrompt);
        return;
      }
      const area =
        profile.neighborhood.trim() ||
        (profile.latLng ? "my current location" : "my neighborhood");
      const cats = profile.categories.join(", ");
      const budgetWord = formatBudgetWord(profile.budget);
      const notes = profile.dietaryOrNotes.trim()
        ? ` Keep in mind: ${profile.dietaryOrNotes.trim()}.`
        : "";
      const prompt = `Build a curated ${profile.timeWindow} plan for ${area} tailored to ${profile.groupSize} ${
        profile.groupSize === 1 ? "person" : "people"
      } (${profile.groupVibe}) on a ${budgetWord} budget. Focus on: ${cats}.${notes} Group recommendations by proximity with realistic timing.`;
      sendMessage(prompt);
    },
    [profile, sendMessage]
  );

  const handleRetryLast = useCallback(() => {
    if (!lastPrompt || isStreaming) return;
    // Remove trailing failed user prompt if there's no reply after it
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === "user" && last.text === lastPrompt) {
        return prev.slice(0, -1);
      }
      return prev;
    });
    setTimeout(() => {
      sendMessage(lastPrompt);
    }, 0);
  }, [isStreaming, lastPrompt, sendMessage]);

  const handleToggleSavePlace = useCallback((place: GroundedPlace) => {
    const key = placeKey(place);
    setSavedStops((prev) => {
      const exists = prev.some((s) => placeKey(s.place) === key);
      if (exists) {
        return prev.filter((s) => placeKey(s.place) !== key);
      }
      return [
        ...prev,
        {
          id: `stop-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          place,
          day: "Saturday",
          note: "",
        },
      ];
    });
  }, []);

  const handleUpdateStopDay = useCallback((stopId: string, day: DaySlot) => {
    setSavedStops((prev) =>
      prev.map((s) => (s.id === stopId ? { ...s, day } : s))
    );
  }, []);

  const handleUpdateStopNote = useCallback((stopId: string, note: string) => {
    setSavedStops((prev) =>
      prev.map((s) => (s.id === stopId ? { ...s, note } : s))
    );
  }, []);

  const handleRemoveStop = useCallback((stopId: string) => {
    setSavedStops((prev) => prev.filter((s) => s.id !== stopId));
  }, []);

  const handleOptimizeRoute = useCallback(() => {
    if (savedStops.length === 0 || isStreaming) return;
    const list = savedStops
      .map(
        (s) =>
          `- ${s.place.title} (planned for ${s.day}${
            s.note.trim() ? `, note: ${s.note.trim()}` : ""
          })`
      )
      .join("\n");
    const prompt = `Here are the places I've saved for my weekend:\n${list}\n\nPlease organize these into a smooth, low-backtracking route with suggested arrival times, travel or walking transitions between stops, and any booking or crowd tips.`;
    sendMessage(prompt);
  }, [isStreaming, savedStops, sendMessage]);

  const handleNewWeekend = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setMessages([]);
    setSavedStops([]);
    setError(null);
    setLastPrompt(null);
    setMobilePane("concierge");
  }, []);

  const handleNavigate = useCallback((target: MobilePane) => {
    setMobilePane(target);
    if (target === "plan") {
      setActiveRightTab("plan");
    } else if (target === "places") {
      setActiveRightTab("places");
    } else if (target === "profile") {
      setTimeout(() => neighborhoodInputRef.current?.focus(), 50);
    } else if (target === "concierge") {
      setTimeout(() => composerRef.current?.focus(), 50);
    }
  }, []);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50 text-slate-900">
      <TopBar
        activeRightTab={activeRightTab}
        mobilePane={mobilePane}
        savedCount={savedStops.length}
        placesCount={discoveredPlaces.length}
        onNavigate={handleNavigate}
        onNewWeekend={handleNewWeekend}
      />

      <main className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Rail: Weekend Profile */}
        <div
          className={`${
            mobilePane === "profile" ? "flex w-full" : "hidden"
          } lg:flex lg:w-[300px] xl:w-[310px] lg:shrink-0 h-full`}
        >
          <div className="w-full h-full">
            <ProfileSidebar
              profile={profile}
              gpsStatus={gpsStatus}
              gpsError={gpsError}
              isStreaming={isStreaming}
              neighborhoodInputRef={neighborhoodInputRef}
              onChangeProfile={setProfile}
              onLocateMe={handleLocateMe}
              onClearGps={handleClearGps}
              onRunConcierge={handleRunConciergeFromProfile}
            />
          </div>
        </div>

        {/* Center Stage: Conversational Concierge */}
        <div
          className={`${
            mobilePane === "concierge"
              ? "flex"
              : mobilePane === "profile"
              ? "hidden lg:flex"
              : "hidden xl:flex"
          } min-w-0 flex-1 h-full`}
        >
          <ChatThread
            messages={messages}
            profile={profile}
            isStreaming={isStreaming}
            error={error}
            savedPlaceKeys={savedPlaceKeys}
            composerRef={composerRef}
            onSendMessage={sendMessage}
            onRetryLast={handleRetryLast}
            onToggleSavePlace={handleToggleSavePlace}
          />
        </div>

        {/* Right Rail: Saved Plan & Grounded Places */}
        <div
          className={`${
            mobilePane === "plan" || mobilePane === "places"
              ? "flex w-full lg:flex-1"
              : "hidden"
          } xl:flex xl:w-[340px] xl:flex-none xl:shrink-0 h-full`}
        >
          <div className="w-full h-full">
            <ItineraryPanel
              activeTab={activeRightTab}
              savedStops={savedStops}
              discoveredPlaces={discoveredPlaces}
              savedPlaceKeys={savedPlaceKeys}
              isStreaming={isStreaming}
              onChangeTab={(tab) => {
                setActiveRightTab(tab);
                setMobilePane(tab);
              }}
              onToggleSavePlace={handleToggleSavePlace}
              onUpdateStopDay={handleUpdateStopDay}
              onUpdateStopNote={handleUpdateStopNote}
              onRemoveStop={handleRemoveStop}
              onOptimizeRoute={handleOptimizeRoute}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
