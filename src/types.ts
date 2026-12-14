export type BudgetTier = "budget" | "moderate" | "splurge" | "any";

export type GroupVibe = "Solo" | "Couple" | "Friends" | "Family";

export type DaySlot = "Friday" | "Saturday" | "Sunday";

export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface WeekendProfile {
  neighborhood: string;
  groupSize: number;
  groupVibe: GroupVibe;
  budget: BudgetTier;
  categories: string[];
  timeWindow: string;
  dietaryOrNotes: string;
  latLng: LatLng | null;
}

export interface ReviewSnippet {
  uri?: string;
  title?: string;
  text?: string;
}

export interface GroundedPlace {
  id: string;
  title: string;
  uri: string;
  placeId?: string;
  text?: string;
  reviewSnippets: ReviewSnippet[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  places?: GroundedPlace[];
  createdAt: number;
  isStreaming?: boolean;
}

export interface SavedStop {
  id: string;
  place: GroundedPlace;
  day: DaySlot;
  note: string;
}
