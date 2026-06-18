const kitchenImages = [
  '/assets/411S3Q8BATPEGAJ5JFQKAP46W8.avif',
  '/assets/1HX91N9786QY0DJ4GBQHJPXHR8.avif',
  '/assets/4MC67BQC2DZ8VZRT9PWFW1ARNZ.avif',
  '/assets/165MA67ENHK0KJWNBW5F1BJG2F.avif',
];

const dishImages = [
  '/assets/3Y8D02V6PFNGCJDAT8JQ11F531.avif',
  '/assets/595K7VN99RKCBE2917Y8YK0WSE.avif',
  '/assets/0H81QTX7CW1E5FKT4QJT2J94TJ.avif',
  '/assets/6HCSNRH9CA3WE1JKPKJ2PH4SZ4.avif',
];

function hashSeed(seed) {
  return String(seed)
    .split('')
    .reduce((total, char) => total + char.charCodeAt(0), 0);
}

function pickBySeed(values, seed, offset = 0) {
  return values[(hashSeed(seed) + offset) % values.length];
}

function roundRating(value) {
  return Math.round(value * 10) / 10;
}

function buildFallbackRating(seed) {
  return roundRating(4.5 + (hashSeed(seed) % 4) * 0.1);
}

function buildKitchenImageUrl(seed, offset = 0) {
  return pickBySeed(kitchenImages, seed, offset);
}

function buildDishImageUrl(seed, offset = 0) {
  return pickBySeed(dishImages, seed, offset);
}

function buildCategoryIcon(slug, name) {
  const text = `${slug || ''} ${name || ''}`.toLowerCase();

  if (text.includes('dessert') || text.includes('sweet') || text.includes('cake')) {
    return 'dessert';
  }

  if (text.includes('grill') || text.includes('bbq') || text.includes('kofta')) {
    return 'grills';
  }

  if (text.includes('chicken')) {
    return 'chicken';
  }

  return 'trays';
}

function buildOrderSummary(primaryItemName, itemCount) {
  if (!primaryItemName) {
    return 'Kitchen order';
  }

  if (itemCount <= 1) {
    return primaryItemName;
  }

  return `${primaryItemName} + ${itemCount - 1} more`;
}

function buildStatusTone(status) {
  if (status === 'delivered') {
    return 'green';
  }

  if (status === 'out_for_delivery' || status === 'confirmed') {
    return 'gold';
  }

  return 'red';
}

module.exports = {
  buildCategoryIcon,
  buildDishImageUrl,
  buildFallbackRating,
  buildKitchenImageUrl,
  buildOrderSummary,
  buildStatusTone,
};
