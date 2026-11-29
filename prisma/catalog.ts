export const complexCatalog = {
  name: "Horizon Sports",
  slogan: "Jouer, nager, se retrouver.",
  sloganEn: "Play, swim, get together.",
  description:
    "Horizon Sports réunit une salle de gym, une piscine, deux terrains de football, un court de tennis, un terrain de basketball et un bar-restaurant.",
  descriptionEn:
    "Horizon Sports brings together a gym, a swimming pool, two football pitches, a tennis court, a basketball court and a bar-restaurant.",
}

export const facilityCatalog = [
  {
    category: "sport",
    code: "GYM",
    slug: "salle-de-gym",
    name: "Salle de gym",
    nameEn: "Gym",
    bookingMode: "NONE" as const,
    description:
      "La salle accueille les abonnements, les séances avec un coach et les cours collectifs. L’accès se fait avec une formule en cours, pas avec un créneau de terrain.",
    descriptionEn:
      "The gym hosts memberships, coaching sessions and group classes. Entry comes with an active plan rather than a booked slot.",
  },
  {
    category: "aquatique",
    code: "POOL",
    slug: "piscine",
    name: "Piscine",
    nameEn: "Swimming pool",
    bookingMode: "NONE" as const,
    description:
      "La piscine propose des entrées individuelles, des groupes et des événements. Elle ne se réserve pas comme un terrain.",
    descriptionEn:
      "The pool offers single entries, group visits and events. It works by entry, with no slot to book.",
  },
  {
    category: "sport",
    code: "FOOTBALL_LARGE",
    slug: "grand-terrain-de-football",
    name: "Grand terrain de football",
    nameEn: "Large football pitch",
    bookingMode: "EXCLUSIVE" as const,
    description:
      "Le grand terrain se réserve sur un créneau, pour un match ou un entraînement. Son calendrier est indépendant du petit terrain.",
    descriptionEn:
      "The large pitch is booked by the slot, for a match or a training session. It runs on its own calendar, separate from the small pitch.",
  },
  {
    category: "sport",
    code: "FOOTBALL_SMALL",
    slug: "petit-terrain-de-football",
    name: "Petit terrain de football",
    nameEn: "Small football pitch",
    bookingMode: "EXCLUSIVE" as const,
    description:
      "Le petit terrain se réserve sur son propre calendrier, séparément du grand terrain.",
    descriptionEn: "The small pitch is booked on its own calendar, separately from the large pitch.",
  },
  {
    category: "sport",
    code: "TENNIS",
    slug: "tennis",
    name: "Tennis",
    nameEn: "Tennis",
    bookingMode: "EXCLUSIVE" as const,
    description: "Le court de tennis dispose de son calendrier. Un créneau pris n’est plus proposé aux autres.",
    descriptionEn: "The tennis court has its own calendar. A booked slot is withdrawn for everyone else.",
  },
  {
    category: "sport",
    code: "BASKETBALL",
    slug: "basketball",
    name: "Basketball",
    nameEn: "Basketball",
    bookingMode: "EXCLUSIVE" as const,
    description: "Le terrain de basketball se réserve au créneau, indépendamment des autres installations.",
    descriptionEn: "The basketball court is booked by the slot, independently of the other facilities.",
  },
  {
    category: "restauration",
    code: "RESTAURANT",
    slug: "bar-restaurant",
    name: "Bar-restaurant",
    nameEn: "Bar & restaurant",
    bookingMode: "NONE" as const,
    description:
      "Le bar-restaurant prolonge la journée sur place. Il ne se réserve pas comme un terrain.",
    descriptionEn: "The bar & restaurant carries the day on, on site. Walk in, no booking needed.",
  },
]

export const categoryCatalog = [
  { code: "sport", name: "Sport", nameEn: "Sport", sortOrder: 1 },
  { code: "aquatique", name: "Aquatique", nameEn: "Aquatics", sortOrder: 2 },
  { code: "restauration", name: "Restauration", nameEn: "Food & drink", sortOrder: 3 },
]
