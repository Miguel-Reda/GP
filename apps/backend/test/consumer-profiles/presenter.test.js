const {
  buildDishImageUrl,
  buildKitchenImageUrl,
} = require('../../src/modules/consumer-profiles/presenter');

describe('consumer profile presenter image assets', () => {
  it('uses app-local static asset paths for fallback kitchen and dish images', () => {
    const imageUrls = [
      buildKitchenImageUrl('kitchen-1'),
      buildKitchenImageUrl('kitchen-2', 1),
      buildDishImageUrl('dish-1'),
      buildDishImageUrl('dish-2', 1),
    ];

    expect(imageUrls).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^\/assets\/.+\.(avif|png)$/),
      ])
    );
    expect(imageUrls.every((url) => url.startsWith('/assets/'))).toBe(true);
    expect(imageUrls.every((url) => !url.includes('app.paper.design'))).toBe(true);
  });
});
