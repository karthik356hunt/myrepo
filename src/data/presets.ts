import type { BudgetTier, GroupVibe } from "../types";

export interface NeighborhoodPreset {
  id: string;
  label: string;
  city: string;
  fullQuery: string;
  suggestedGroupSize: number;
  suggestedVibe: GroupVibe;
  suggestedBudget: BudgetTier;
  promptHint: string;
}

export const CATEGORY_OPTIONS = [
  "Restaurants",
  "Parks & Trails",
  "Coffee & Bakeries",
  "Museums & Culture",
  "Markets & Shops",
  "Evening Drinks",
] as const;

export const TIME_WINDOW_OPTIONS = [
  "Full Weekend (Fri–Sun)",
  "Saturday Day & Evening",
  "Sunday Slow Morning",
  "Friday Night Out",
] as const;

export const NEIGHBORHOOD_PRESETS: NeighborhoodPreset[] = [
  {
    id: "williamsburg",
    label: "Williamsburg",
    city: "Brooklyn, NY",
    fullQuery: "Williamsburg, Brooklyn, NY",
    suggestedGroupSize: 4,
    suggestedVibe: "Friends",
    suggestedBudget: "moderate",
    promptHint: "Waterfront park walk, bakery stop, and casual group dinner",
  },
  {
    id: "silver-lake",
    label: "Silver Lake",
    city: "Los Angeles, CA",
    fullQuery: "Silver Lake, Los Angeles, CA",
    suggestedGroupSize: 2,
    suggestedVibe: "Couple",
    suggestedBudget: "moderate",
    promptHint: "Reservoir loop, pour-over coffee, and patio dining",
  },
  {
    id: "mission",
    label: "Mission District",
    city: "San Francisco, CA",
    fullQuery: "Mission District, San Francisco, CA",
    suggestedGroupSize: 3,
    suggestedVibe: "Friends",
    suggestedBudget: "budget",
    promptHint: "Dolores Park afternoon, murals walk, and great tacos",
  },
  {
    id: "west-loop",
    label: "West Loop",
    city: "Chicago, IL",
    fullQuery: "West Loop, Chicago, IL",
    suggestedGroupSize: 6,
    suggestedVibe: "Friends",
    suggestedBudget: "splurge",
    promptHint: "Group-friendly tasting spots, galleries, and cocktails",
  },
  {
    id: "capitol-hill",
    label: "Capitol Hill",
    city: "Seattle, WA",
    fullQuery: "Capitol Hill, Seattle, WA",
    suggestedGroupSize: 2,
    suggestedVibe: "Couple",
    suggestedBudget: "moderate",
    promptHint: "Volunteer Park conservatory, indie bookshops, and ramen",
  },
  {
    id: "south-congress",
    label: "South Congress",
    city: "Austin, TX",
    fullQuery: "South Congress, Austin, TX",
    suggestedGroupSize: 4,
    suggestedVibe: "Family",
    suggestedBudget: "moderate",
    promptHint: "Barton Springs dip, shaded lunch patio, and live music",
  },
];

export const INSPIRATION_CARDS = [
  {
    id: "dining",
    title: "Neighborhood Dining & Patios",
    subtitle: "Matched to your group size & spend",
    image: "/src/assets/images/concierge_dining_1797244188422.jpg",
    alt: "Intimate neighborhood bistro patio with warm evening lighting and linen tables",
    buildPrompt: (neighborhood: string, groupSize: number, budgetLabel: string) =>
      `Recommend 3 great restaurants in ${neighborhood || "my neighborhood"} for a group of ${groupSize} at a ${budgetLabel} budget. Include one casual spot, one standout dinner option, and practical seating or reservation notes.`,
  },
  {
    id: "parks",
    title: "Parks, Trails & Open Air",
    subtitle: "Morning loops, lawns & scenic stops",
    image: "/src/assets/images/concierge_park_1797244189291.jpg",
    alt: "Sunlit urban park stone promenade lined with sycamore trees",
    buildPrompt: (neighborhood: string, groupSize: number, _budgetLabel: string) =>
      `What are the best parks, scenic walks, or outdoor green spaces in or near ${neighborhood || "my area"} for ${groupSize} ${groupSize === 1 ? "person" : "people"} this weekend? Suggest a nearby coffee or snack stop to pair with each.`,
  },
  {
    id: "culture",
    title: "Independent Shops & Activities",
    subtitle: "Bookshops, galleries & weekend energy",
    image: "/src/assets/images/concierge_culture_1797244189725.jpg",
    alt: "Independent neighborhood bookshop and sunlit café storefront",
    buildPrompt: (neighborhood: string, groupSize: number, budgetLabel: string) =>
      `Put together a half-day local itinerary in ${neighborhood || "my area"} for ${groupSize} ${groupSize === 1 ? "person" : "people"} (${budgetLabel} budget) combining an independent shop or cultural activity, a park break, and a great meal within walking distance.`,
  },
];
