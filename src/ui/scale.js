// How big the menus and the HUD are: in proportion to the window, so text stays readable on a
// big screen, and a little smaller on a phone held sideways.
export function uiScale(cssW, cssH) {
  if (cssH < 500) return Math.max(0.8, Math.min(1, cssH / 420));
  return Math.max(1.1, Math.min(2.4, cssW / 900, cssH / 580));
}
