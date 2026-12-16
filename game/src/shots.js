// shots.js — deterministic staging for the entry screenshots. Loading the
// game with ?shot=cover|menu|play|win freezes a representative moment
// (seeded differences, some already ringed, counter mid-hunt) so the
// screenshots are real renders of exactly what a player sees. Without the
// parameter the game plays normally.

const PLANS = {
  // Cover: Festival Night mid-hunt — 4 ringed, 7 still hiding, lens out.
  cover: {
    screen: 'play', scene: 3, seed: 1604, found: 4, score: 640, streak: 4,
    secondsLeft: 97, hintsLeft: 2, mistakes: 1, lens: [268, 306],
    message: 'Found: the small pumpkin grew a face! Streak ×4 — keep going!',
  },
  // The market menu with all four stall cards.
  menu: { screen: 'menu' },
  // Harbour hunt with the hint ring closing on a secret.
  play: {
    screen: 'play', scene: 1, seed: 721, found: 3, score: 410, streak: 2,
    secondsLeft: 112, hintsLeft: 2, mistakes: 0, hint: true, lens: [140, 338],
    message: 'The market sprite circles something… (−50)',
  },
  // Flower Arcade cleared: stars, score breakdown, confetti.
  win: {
    screen: 'play', scene: 2, seed: 915, found: 9, score: 2385, streak: 6,
    secondsLeft: 64, hintsLeft: 3, mistakes: 1, won: true,
    message: 'Every difference found — the twin stall melts away!',
  },
};

export function shotPlan() {
  try {
    const name = new URLSearchParams(window.location.search).get('shot');
    return PLANS[name] || null;
  } catch {
    return null;
  }
}
