export interface SheetModalConfig {
  breakpoints: [0, 1];
  initialBreakpoint: 1;
  handle: true;
  handleBehavior: 'cycle';
  backdropDismiss: true;
  animated: true;
  cssClass: 'khalty-sheet-modal';
}

export function buildSheetModalConfig(): SheetModalConfig {
  return {
    breakpoints: [0, 1],
    initialBreakpoint: 1,
    handle: true,
    handleBehavior: 'cycle',
    backdropDismiss: true,
    animated: true,
    cssClass: 'khalty-sheet-modal',
  };
}
