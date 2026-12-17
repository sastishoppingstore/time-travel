const item = (title, image, description, details = "", extra = {}) => ({
  title,
  image,
  description,
  details,
  ...extra,
});
export const site = {
  headline: "The world is",
  accent: "yours to explore.",
  intro:
    "From sacred journeys to weekend escapes, find flights, stays and tours with a team that knows your route.",
  phone: "",
  whatsapp: "",
  address: "",
  email: "",
  hours: "",
  instagram: "",
  facebook: "",
  logo: "",
  domain: "",
  footer: "Thank you for choosing Time Travel.",
  terms:
    "Fares and availability are subject to confirmation. Check the written change and cancellation terms before you pay.",
  about:
    "Start with a destination, a budget or just a few dates. We bring flights, accommodation and transfers into one clear plan. Review your quote with our team before you commit.",
  hero: [
    item("Cappadocia", 50, "Türkiye"),
    item("Maldives", 35, "Indian Ocean"),
    item("Dubai", 4, "United Arab Emirates"),
    item("Lago di Braies", 1, "Italy"),
    item("Santorini", 12, "Greece"),
  ],
  umrah: ["Economy", "Standard", "Premium"].map((t, i) =>
    item(
      t + " Umrah",
      [14, 15, 16][i],
      [
        "Shared rooms and group transfers",
        "A balanced stay in both holy cities",
        "Private transfers and flexible room options",
      ][i],
      [
        "Days 1–7 · Makkah. Days 8–10 · Madinah.",
        "Days 1–8 · Makkah. Days 9–14 · Madinah.",
        "Days 1–10 · Makkah. Days 11–21 · Madinah.",
      ][i] +
        "\nRequest a written quote for exact hotels, flights, visa support, meals and transport. No inclusions are guaranteed before confirmation.",
      {
        days: [10, 14, 21][i],
        price: "",
        departure: "Flexible dates",
        rooms: ["Quad", "Triple", "Double"][i],
        hotels: "To be confirmed",
        includes: "Itinerary planning",
        excludes: "Personal expenses",
      },
    ),
  ),
  tours: [
    item(
      "Istanbul & the Bosphorus",
      5,
      "Türkiye",
      "Day 1 · Arrival and Galata\nDay 2 · Old City\nDay 3 · Bosphorus cruise\nDay 4 · Depart",
      { days: 4 },
    ),
    item(
      "Hunza Valley",
      32,
      "Pakistan",
      "Day 1 · Drive north\nDay 2 · Karimabad\nDay 3 · Attabad Lake\nDay 4 · Passu\nDay 5 · Return",
      { days: 5 },
    ),
    item(
      "Dubai City Escape",
      13,
      "United Arab Emirates",
      "Day 1 · Marina\nDay 2 · Old Dubai\nDay 3 · Desert safari\nDay 4 · Downtown\nDay 5 · Depart",
      { days: 5 },
    ),
  ],
  services: [
    ["Flight tickets", 0, "Compare route and cabin options."],
    ["Umrah planning", 15, "Coordinate stays in both holy cities."],
    ["Holiday tours", 7, "Build an itinerary around your interests."],
    ["Group flights", 38, "Keep everyone on the same schedule."],
    ["Hotels", 23, "Find rooms that suit your party."],
    ["Airport transfers", 28, "Plan the ride from arrival to hotel."],
    ["Visa assistance", 9, "Ask for a destination-specific checklist."],
  ].map((x) => item(...x)),
  destinations: [
    item("Paris", 8, "France"),
    item("Venice", 37, "Italy"),
    item("Istanbul", 6, "Türkiye"),
    item("Dubai", 4, "UAE"),
  ],
  gallery: [
    item("Aegean coast", 12, ""),
    item("Island getaway", 22, ""),
    item("Alpine trails", 11, ""),
    item("Italian Riviera", 33, ""),
    item("Above the clouds", 21, ""),
    item("Balloon flight", 36, ""),
  ],
  offers: [],
  reviews: [],
  blog: [
    item(
      "A smoother airport morning",
      30,
      "Before you fly",
      "The evening before your trip, check your terminal and baggage allowance on the airline itinerary. Save a copy offline and keep your reservation code handy.\n\nPack the essentials in one accessible pocket. Check the airline’s latest arrival guidance and allow extra time for the whole group to clear check-in.",
    ),
    item(
      "Planning your first Umrah",
      19,
      "Pilgrim guide",
      "Choose a pace that suits the least mobile traveller in your party. Ask for the walking route from each hotel and check whether a shuttle is available.\n\nConfirm your room sharing, meal plan and the transfer between cities in writing. Check current entry requirements with official channels before departure.",
    ),
    item(
      "How to organise a group trip",
      25,
      "Travel together",
      "Pick one group coordinator. Agree on two possible departure dates and a budget per person before requesting a quote.\n\nKeep a list of names as shown on travel documents. Share any special seating or mobility requests early, using a private channel.",
    ),
  ],
  faq: [
    [
      "How do I get a confirmed fare?",
      "Send your route and travel dates. We will check availability and send a quote with an expiry time.",
    ],
    [
      "Can I pay in instalments?",
      "Ask for a payment schedule with your quote. Each recorded payment has its own receipt.",
    ],
    [
      "Which documents will I need?",
      "Requirements depend on your route and nationality. Confirm the latest requirements before travel. Do not upload passports here.",
    ],
    [
      "Can I change or cancel a booking?",
      "Fees and refund eligibility depend on the fare and supplier terms in your confirmed quote.",
    ],
    [
      "Can our group travel together?",
      "Send your group size and flexible dates. We will check available seats before confirming.",
    ],
  ].map(([title, description]) => ({ title, description })),
};
