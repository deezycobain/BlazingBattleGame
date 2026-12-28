import { replaceOne } from './widescreen-preview-entry.mjs';

export function withRosterReset(entry, { unified = false } = {}) {
  const patch = (before, after) => { entry = replaceOne(entry, before, after); };
  patch('</head>', '<script src="runtime/core/roster-eligibility.js"></script>\n</head>');

  const unitTag = /(<script id="blazing-unit-data">window\.BLAZING_UNIT_DATA=)(\{.*?\})(;<\/script>)/s;
  if (!unitTag.test(entry)) throw Error('Roster reset: embedded registry missing');
  entry = entry.replace(unitTag, (_, open, body, close) => {
    const units = JSON.parse(body);
    delete units.crimson;
    return open + JSON.stringify(units) + close;
  });

  const active = entry.match(/^const ACTIVE_PLAYABLE_UNITS=Object\.freeze\((.*)\);$/m);
  if (!active) throw Error('Roster reset: active roster declaration missing');
  const candidates = active[1].replace("'Crimson',", '');
  patch(active[0], unified
    ? `const ACTIVE_PLAYABLE_UNITS=Object.freeze(window.BlazingRosterEligibility.normal ? window.BlazingRosterEligibility.combatNames(${candidates}) : ${candidates});`
    : `const ACTIVE_PLAYABLE_UNITS=Object.freeze(${candidates});`);

  const teamLoader = entry.match(/^function getActiveTeam\(\)\{[\s\S]*?^\}/m);
  if (!teamLoader) throw Error('Roster reset: team loader missing');
  const savedLoader = teamLoader[0].replace("const saved=JSON.parse(localStorage.getItem(TEAM_STORAGE_KEY)||'null');",
    "const raw=JSON.parse(localStorage.getItem(TEAM_STORAGE_KEY)||'null');\n   const saved=Array.isArray(raw)?raw.map(window.BlazingRosterEligibility.nameOf):raw;");
  patch(teamLoader[0], unified ? savedLoader.replace('function getActiveTeam(){', `function getActiveTeam(){
 if(window.BlazingRosterEligibility.normal){
  const available=ACTIVE_PLAYABLE_UNITS.filter(name=>window.BlazingCollection.owns(name));
  let saved=window.BLAZING_ACTIVE_TEAM;
  if(!saved){
   try{saved=JSON.parse(localStorage.getItem(TEAM_STORAGE_KEY)||'null')}catch(_){}
  }
  return window.BlazingRosterEligibility.repairTeam(saved||DEFAULT_ACTIVE_TEAM,available);
 }`) : savedLoader);

  const artTag = /(<script>window\.BLAZING_ASSETS=)(\{[^\n]*\})(;<\/script>)/;
  const art = entry.match(artTag);
  if (!art) throw Error('Roster reset: embedded art registry missing');
  const assets = JSON.parse(art[2]);
  const portrait = assets.ui.menuCrimsonPortrait;
  delete assets.ui.menuCrimsonPortrait;
  for (const key of ['sprites', 'cards', 'idle']) delete assets[key].Crimson;
  entry = entry.replace(artTag, (_, open, body, close) => open + JSON.stringify(assets) + close);
  if (portrait) entry = entry.replaceAll(portrait, 'assets/characters/itachi/art/itachi_full_art.png');

  // Earlier postprocessors still match the historical standalone template.
  // Remove its retired roster and art bindings from every assembled game entry.
  entry = entry
    .replaceAll("['crimson','subzero'", "['subzero'")
    .replaceAll("['Crimson','Sub-Zero'", "['Sub-Zero'")
    .replace(/^\s*'Crimson':'[^']+',\n/gm, '\n')
    .replace(/^\s*'Crimson':'crimson',/m, '\n ')
    .replace(/^\s*'Crimson':\{[\s\S]*?^\s{3}\},\n/m, '\n')
    .replace(/^  Crimson:\{[\s\S]*?^  \},\n/m, '')
    .replace(/^ATTACK_SPRITES\.Crimson=\{[\s\S]*?^\};\n/m, '')
    .replace(/^  Crimson:Object\.freeze\(\{[\s\S]*?^  \}\),\n/m, '')
    .replace(/<button class="unitTile legendary" data-unit="Crimson"[\s\S]*?<\/button>/, '')
    .replace(/^.*getElementById\('inventoryCrimsonThumb'\).*\n/m, '')
    .replaceAll("let selected='Crimson'", "let selected='Itachi'")
    .replaceAll("return ['Crimson']", "return ['Itachi']")
    .replaceAll('>CRIMSON<', '>ITACHI<')
    .replace('CRIMSON • FULL ART', 'ITACHI • FULL ART');

  if (unified) {
    const pools = entry.match(/^const FIGHTERS=.*SUMMON_FIGHTERS=.*;$/m);
    if (!pools) throw Error('Roster reset: summon pools missing');
    patch(pools[0], pools[0].replace(/SUMMON_FIGHTERS=(.*);$/, 'SUMMON_FIGHTERS=window.BlazingRosterEligibility.normal ? ACTIVE_PLAYABLE_UNITS : $1;'));
    // The existing Treasury banner stays available in the isolated animation QA mode.
    entry = entry.replace(/<section class="bb-treasury-banner"[^>]*>[\s\S]*?<\/section>/,
      banner => '${window.BlazingRosterEligibility.normal ? "" : `' + banner + '`}');
    entry = entry.replaceAll('LEGACY OF THE<br><span>SHINOBI</span>', 'BLAZING BATTLE<br><span>ROSTER</span>')
      .replaceAll('12 UNIT EVENT POOL', 'ACTIVE ROSTER')
      .replaceAll('Legacy of the Shinobi available fighters', 'Available fighters')
      .replace(/12 new fighters are live[^<]*/, 'Summon fighters for your collection.')
      .replace(/Legacy of the Shinobi contains[^<]*/, 'Development pulls are free and use equal odds.');
    patch(' let run=R.loadRun();', ` let run=R.loadRun();
 if(window.BlazingRosterEligibility.normal && run?.status==='active' &&
    run.fighters.some(fighter=>!ACTIVE_PLAYABLE_UNITS.some(name=>R.stateUnitId({name})===fighter.unit_id))){
  const replacement=R.createRun(fighters,{stage:run.stage});
  const carried=replacement.fighters.map(fighter=>
   run.fighters.find(saved=>saved.unit_id===fighter.unit_id)||fighter);
  run={...run,fighters:carried,status:carried.some(fighter=>fighter.hp>0)?'active':'failed'};
 }`);
  }

  return entry.replace(/\bLebee\b/g, 'Labee').replace(/\bLEBEE\b/g, 'LABEE');
}
