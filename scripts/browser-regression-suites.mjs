const boot = [
  'presentation-regression-browser-smoke', 'road-mobile-visibility-browser-smoke',
  'browser-smoke-v8', 'home-hud-browser-smoke', 'enemy-sprite-browser-smoke',
  'chain-attack-browser-smoke', 'road-prefight-browser-smoke', 'brush-font-browser-smoke',
  'battle-controls-browser-smoke', 'team-pair-browser-smoke', 'summon-cinematic-browser-smoke',
  'legendary-itachi-browser-smoke', 'itachi-battle-browser-smoke', 'legacy-shinobi-browser-smoke'
];
export const suites = {
  boot,
  legacy: [...boot, 'results-browser-smoke', 'unit-progression-browser-smoke',
    'player-profile-browser-smoke', 'road-browser-smoke', 'road-gameplay-browser-smoke',
    'battle-pause-browser-smoke', 'display-quality-smoke'],
  unified: ['unified-landscape-browser-smoke', 'encounter-loading-browser-smoke', 'summon-asset-loading-browser-smoke', 'common-fire-browser-smoke', 'roster-reset-qa-browser-smoke', 'animation-scale-browser-audit', 'v6-arena-browser-smoke']
};

