export const complexCatalog = {
  name: "Horizon Sports",
  slogan: "Jouer, nager, se retrouver.",
  sloganEn: "Play, swim, get together.",
  description:
    "Horizon Sports réunit une salle de gym, une piscine, deux terrains de football, un terrain de tennis, un terrain de basket-ball et un bar-restaurant.",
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
      "Le grand terrain se réserve sur un créneau, pour un match ou un entraînement. Son calendrier est indépendant du terrain de foot moins grand.",
    descriptionEn:
      "The large pitch is booked by the slot, for a match or a training session. It runs on its own calendar, separate from the smaller football pitch.",
  },
  {
    category: "sport",
    code: "FOOTBALL_SMALL",
    slug: "petit-terrain-de-football",
    name: "Terrain de foot moins grand",
    nameEn: "Smaller football pitch",
    bookingMode: "EXCLUSIVE" as const,
    description:
      "Le terrain de foot moins grand se réserve sur son propre calendrier, séparément du grand terrain.",
    descriptionEn: "The smaller football pitch is booked on its own calendar, separately from the large pitch.",
  },
  {
    category: "sport",
    code: "TENNIS",
    slug: "tennis",
    name: "Terrain de tennis",
    nameEn: "Tennis court",
    bookingMode: "EXCLUSIVE" as const,
    description: "Le terrain de tennis a son propre calendrier. Un créneau réservé n’est plus proposé aux autres.",
    descriptionEn: "The tennis court has its own calendar. A booked slot is withdrawn for everyone else.",
  },
  {
    category: "sport",
    code: "BASKETBALL",
    slug: "basketball",
    name: "Terrain de basket-ball",
    nameEn: "Basketball court",
    bookingMode: "EXCLUSIVE" as const,
    description: "Le terrain de basket-ball se réserve au créneau, indépendamment des autres installations.",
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

export const gymPlanCatalog = [
  {
    code: "GYM-SESSION",
    name: "Séance",
    nameEn: "Session",
    description: "Une entrée à la salle, sans abonnement.",
    descriptionEn: "One gym entry, without a membership.",
    price: 2000,
    durationDays: 1,
    sessionCount: 1,
  },
  {
    code: "GYM-COACH",
    name: "Séance avec coach",
    nameEn: "Session with a coach",
    description: "Une séance accompagnée par un coach.",
    descriptionEn: "One session with a coach.",
    price: 5000,
    durationDays: 1,
    sessionCount: 1,
  },
  {
    code: "GYM-MONTH",
    name: "Mensuel",
    nameEn: "Monthly",
    description: "Accès à la salle pendant 30 jours.",
    descriptionEn: "Gym access for 30 days.",
    price: 15000,
    durationDays: 30,
  },
  {
    code: "GYM-QUARTER",
    name: "Trimestriel",
    nameEn: "Quarterly",
    description: "Accès à la salle pendant 90 jours.",
    descriptionEn: "Gym access for 90 days.",
    price: 40000,
    durationDays: 90,
  },
  {
    code: "GYM-YEAR",
    name: "Annuel",
    nameEn: "Yearly",
    description: "Accès à la salle pendant un an.",
    descriptionEn: "Gym access for one year.",
    price: 140000,
    durationDays: 365,
  },
]

// Valeurs de départ des tarifs. Elles ne servent qu'à remplir une base neuve :
// ensuite les prix se modifient dans la table (PriceRule, SubscriptionPlan) et ne sont jamais réécrits depuis ce fichier.
export const pitchSlot = { label: "Créneau de 1 h 30", labelEn: "1 h 30 slot", durationMinutes: 90 }
export const defaultPitchPrice = 30000
export const pitchPriceByCode: Record<string, number> = { FOOTBALL_SMALL: 25000 }

// Activités de départ des terrains. Le prix n’est pas ici : le seed recopie le tarif déjà publié du lieu.
export const pitchActivityCatalog: Record<
  string,
  { code: string; name: string; nameEn: string; description: string; descriptionEn: string; durationMinutes: number }[]
> = {
  FOOTBALL_LARGE: [
    {
      code: "MATCH",
      name: "Match",
      nameEn: "Match",
      description: "Un match sur le grand terrain, au créneau de 1 h 30.",
      descriptionEn: "A match on the large pitch, on a 1 h 30 slot.",
      durationMinutes: 90,
    },
    {
      code: "TRAINING",
      name: "Entraînement",
      nameEn: "Training",
      description: "Une séance d’entraînement sur le grand terrain, au créneau de 1 h 30.",
      descriptionEn: "A training session on the large pitch, on a 1 h 30 slot.",
      durationMinutes: 90,
    },
  ],
  FOOTBALL_SMALL: [
    {
      code: "MATCH",
      name: "Match",
      nameEn: "Match",
      description: "Un match sur le terrain de foot moins grand, au créneau de 1 h 30.",
      descriptionEn: "A match on the smaller football pitch, on a 1 h 30 slot.",
      durationMinutes: 90,
    },
    {
      code: "TRAINING",
      name: "Entraînement",
      nameEn: "Training",
      description: "Une séance d’entraînement sur le terrain de foot moins grand, au créneau de 1 h 30.",
      descriptionEn: "A training session on the smaller football pitch, on a 1 h 30 slot.",
      durationMinutes: 90,
    },
  ],
  TENNIS: [
    {
      code: "SINGLES",
      name: "Simple",
      nameEn: "Singles",
      description: "Un jeu en simple sur le terrain de tennis, au créneau de 1 h 30.",
      descriptionEn: "A singles game on the tennis court, on a 1 h 30 slot.",
      durationMinutes: 90,
    },
    {
      code: "DOUBLES",
      name: "Double",
      nameEn: "Doubles",
      description: "Un jeu en double sur le terrain de tennis, au créneau de 1 h 30.",
      descriptionEn: "A doubles game on the tennis court, on a 1 h 30 slot.",
      durationMinutes: 90,
    },
  ],
  BASKETBALL: [
    {
      code: "MATCH",
      name: "Match",
      nameEn: "Match",
      description: "Un match sur le terrain de basket-ball, au créneau de 1 h 30.",
      descriptionEn: "A match on the basketball court, on a 1 h 30 slot.",
      durationMinutes: 90,
    },
  ],
}

export const poolOfferCatalog = [
  { code: "ADULT", label: "Entrée adulte", labelEn: "Adult entry", amount: 2000 },
  { code: "CHILD", label: "Entrée enfant", labelEn: "Child entry", amount: 1000 },
  { code: "GROUP", label: "Groupe", labelEn: "Group", amount: 15000 },
  { code: "EVENT", label: "Événement", labelEn: "Event", amount: 25000 },
]

export const categoryCatalog = [
  { code: "sport", name: "Sport", nameEn: "Sport", sortOrder: 1 },
  { code: "aquatique", name: "Aquatique", nameEn: "Aquatics", sortOrder: 2 },
  { code: "restauration", name: "Restauration", nameEn: "Food & drink", sortOrder: 3 },
]
