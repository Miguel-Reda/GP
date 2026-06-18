export const DESIGN_ASSETS = {
  logo: '/assets/3GPPVEPD293AZGGKDE4E663CQQ.png',
  plateHero: '/assets/3Y8D02V6PFNGCJDAT8JQ11F531.avif',
  plateEgg: '/assets/595K7VN99RKCBE2917Y8YK0WSE.avif',
  platePasta: '/assets/0H81QTX7CW1E5FKT4QJT2J94TJ.avif',
  kitchenLoft: '/assets/411S3Q8BATPEGAJ5JFQKAP46W8.avif',
  kitchenBowls: '/assets/1HX91N9786QY0DJ4GBQHJPXHR8.avif',
  kitchenPlating: '/assets/4MC67BQC2DZ8VZRT9PWFW1ARNZ.avif',
  grillBoard: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=80',
};

export const ONBOARDING_STEPS = [
  {
    step: 1,
    imageUrl: DESIGN_ASSETS.plateHero,
    title: "Homemade dishes, ready for tomorrow.",
    description: 'Order trays, comfort food, and desserts without the usual delivery-app overload.',
    buttonLabel: 'Next',
  },
  {
    step: 2,
    imageUrl: DESIGN_ASSETS.kitchenLoft,
    title: 'Discover nearby chefs and save your go-to picks.',
    description: 'See who is cooking near you, follow favorite kitchens, and come back faster next time.',
    buttonLabel: 'Next',
  },
  {
    step: 3,
    imageUrl: DESIGN_ASSETS.plateEgg,
    title: 'Set your address and preferences once.',
    description: 'Choose your delivery area, preferred cuisines, and dietary tags for a better feed from day one.',
    buttonLabel: 'Get started',
  },
];

export const QUICK_CATEGORY_ICONS: Record<string, string> = {
  trays: 'trays',
  chicken: 'chicken',
  dessert: 'dessert',
  grills: 'grills',
  breakfast: 'trays',
};

export const PREFERRED_CUISINES = ['Egyptian', 'Grills', 'Desserts', 'Comfort food'];
export const DIETARY_TAGS = ['Vegetarian', 'Halal', 'Low spice'];
