(() => {
  'use strict';

  const retained = Object.freeze({
    nio: 'combat-ready',
    johnny_fore: 'combat-ready',
    itachi: 'combat-ready',
    sadao_maou_mgronald: 'development',
    senku: 'development',
    tyler: 'development',
    mashle: 'development',
    lebee: 'development',
    obito: 'development',
    gaara: 'development',
    naruto_solar: 'development'
  });
  const generic = new Set(['ashbound', 'cinder_brute', 'onre', 'gotoku', 'yurei']);
  const params = new URLSearchParams(location.search);
  const normal = document.documentElement.hasAttribute('data-bb-unified') &&
    params.get('bbAnimationTest') !== '1' && params.get('bbMaouTest') !== '1';
  const units = () => Object.values(window.BLAZING_UNIT_DATA || {});
  const nameOf = name => name === 'Lebee' ? 'Labee' : name;
  const legacyName = name => name === 'Labee' ? 'Lebee' : name;
  const idOf = name => units().find(unit => unit.id === name || unit.display_name === nameOf(name))?.id || name;

  function status(name) {
    const id = idOf(name);
    if (id === 'crimson' || name === 'Crimson') return 'removed';
    if (generic.has(id) || window.BlazingBasicEnemySprites?.resolve(name)) return 'generic-enemy';
    return Object.hasOwn(retained, id) ? retained[id] : 'archived';
  }

  function combatNames(names) {
    return names.filter(name => status(name) === 'combat-ready');
  }

  function repairTeam(saved, available) {
    const team = Array(6).fill(null);
    const allowed = new Set(available);
    for (let i = 0; i < team.length; i++) {
      const name = nameOf(saved?.[i]);
      if (allowed.delete(name)) team[i] = name;
    }
    for (const i of [0, 2, 4]) {
      if (!team[i] && team[i + 1]) {
        team[i] = team[i + 1];
        team[i + 1] = null;
      }
      if (!team[i]) {
        const fallback = available.find(name => !team.includes(name));
        if (fallback) team[i] = fallback;
        else {
          const reserve = [1, 3, 5].find(slot => team[slot]);
          if (reserve !== undefined) {
            team[i] = team[reserve];
            team[reserve] = null;
          }
        }
      }
    }
    return team;
  }

  window.BlazingRosterEligibility = Object.freeze({ normal, retained, status, combatNames, repairTeam, nameOf, legacyName });
})();
