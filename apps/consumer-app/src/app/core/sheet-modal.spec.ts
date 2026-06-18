import { buildSheetModalConfig } from './sheet-modal';

describe('buildSheetModalConfig', () => {
  it('opens sheets at full height while keeping native sheet affordances', () => {
    const config = buildSheetModalConfig();

    expect(config.breakpoints).toEqual([0, 1]);
    expect(config.initialBreakpoint).toBe(1);
    expect(config.handle).toBeTrue();
    expect(config.handleBehavior).toBe('cycle');
    expect(config.backdropDismiss).toBeTrue();
    expect(config.animated).toBeTrue();
    expect(config.cssClass).toBe('khalty-sheet-modal');
  });
});
