// Inspect the generated function where the canvas scale is applied.
export function fighterRendererIssues(html) {
  const renderer = html.match(/^function drawUnit\([^\n]+\)\{[\s\S]*?^\}/m)?.[0];
  if (!renderer) return ['generated drawUnit renderer missing'];
  const issues = [];
  for (const removed of ["name==='Mashle'?0.92", "name==='Scorpion'?1.38",
    'bbSeptember27Scale', 'bbRosterFootprintNormalization']) {
    if (renderer.includes(removed)) issues.push('legacy fighter scale in drawUnit: ' + removed);
  }
  if (!renderer.includes('bbFighterVisualScale=bbVisualContract.baseRendererScale*bbSizeClassScale*bbSourceCompensation;') ||
      !renderer.includes('bbRoadCameraCompensation*bbFighterVisualScale);ctx.translate(0,5);')) {
    issues.push('drawUnit does not apply the canonical fighter scale');
  }
  return issues;
}
