export const DESIGN_ASSETS = {
  logo: '/assets/3GPPVEPD293AZGGKDE4E663CQQ.png',
  plateHero: '/assets/3Y8D02V6PFNGCJDAT8JQ11F531.avif',
  plateEgg: '/assets/595K7VN99RKCBE2917Y8YK0WSE.avif',
  kitchenLoft: '/assets/411S3Q8BATPEGAJ5JFQKAP46W8.avif',
  diningRoom: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80',
  steakBoard: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=80',
  ribBoard: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=1200&q=80',
};

export const KITCHEN_ONBOARDING_STEPS = [
  {
    step: 1,
    imageUrl: DESIGN_ASSETS.plateHero,
    title: "See tomorrow's service at a glance.",
    description: 'Track new orders, prep load, and capacity before the cooking day starts.',
    buttonLabel: 'Next',
  },
  {
    step: 2,
    imageUrl: DESIGN_ASSETS.diningRoom,
    title: 'Manage your menu and daily limits.',
    description: 'Update dishes, prices, availability, and daily capacity without losing your flow.',
    buttonLabel: 'Next',
  },
  {
    step: 3,
    imageUrl: DESIGN_ASSETS.plateEgg,
    title: 'Plan prep, routes, and payouts.',
    description: 'Generate production summaries, optimize delivery stops, and follow your earnings.',
    buttonLabel: 'Get started',
  },
];

export const MENU_CATEGORY_OPTIONS = [
  { slug: 'trays', label: 'Trays' },
  { slug: 'chicken', label: 'Chicken' },
  { slug: 'dessert', label: 'Dessert' },
  { slug: 'grills', label: 'Grills' },
];
