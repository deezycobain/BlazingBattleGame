"""Measure approved, unmodified candidates; --strict fails until ALL rules pass."""
import json
import sys
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
contract = json.loads((root / 'config/fighter-visual-standard.json').read_text())['source_frame']
unit = json.loads((root / 'assets/characters/sadao_maou_mgronald/data/unit.json').read_text())
base = root / 'assets/characters' / unit['id']
frames = []
for kind, spec in unit['animation_standard']['animations'].items():
    for rel in spec['frames']:
        image = Image.open(base / rel)
        alpha = image.getchannel('A')
        bounds = alpha.point(lambda a: 255 if a > 128 else 0).getbbox()
        assert bounds, rel
        left, top, right, bottom = bounds
        # "Transparent gutter" means zero alpha, including faint glow/edge pixels.
        ink_left, ink_top, ink_right, ink_bottom = alpha.getbbox()
        gutter = min(ink_left, ink_top, image.width - ink_right, image.height - ink_bottom)
        failures = []
        if image.size != (contract['width_px'], contract['height_px']) or image.mode != 'RGBA':
            failures.append('canvas/format')
        if abs(bottom - contract['feet_baseline_y_px']) > contract['feet_baseline_tolerance_px']:
            failures.append('baseline')
        if abs(bottom - top - contract['standard_body_height_px']) > contract['standard_body_height_tolerance_px']:
            failures.append('body_height')
        if gutter < contract['minimum_transparent_gutter_px']:
            failures.append('gutter')
        if kind == 'special':
            failures.append('baked_glow_visual_review')
        frames.append(dict(animation=kind, path=rel, bounds=bounds, body_height=bottom-top,
                           minimum_gutter=gutter, failures=failures))
report = dict(strict_pass=not any(f['failures'] for f in frames), frame_count=len(frames),
              threshold='body/baseline: alpha > 128 (package QA); transparent gutter: alpha > 0; edge coordinates exclusive',
              pixels_modified=False, per_pose_compensation=False, frames=frames,
              blockers=['Approved special contains baked hand glow and a hand switch; separate charge overlay suppressed.',
                        'Run frame 7 and special source cells already contact edges; original source detail cannot be restored.',
                        'Source registration and narrow gutters require revised approved source art for strict production approval.'])
destination = root / 'docs/sadao-maou/visual-contract-report.json'
destination.parent.mkdir(parents=True, exist_ok=True)
destination.write_text(json.dumps(report, indent=2) + '\n')
for kind in unit['animation_standard']['animations']:
    group = [f for f in frames if f['animation'] == kind]
    print(kind, 'heights', [f['body_height'] for f in group], 'min gutter', min(f['minimum_gutter'] for f in group),
          'failing', sum(bool(f['failures']) for f in group))
print('STRICT MAOU VISUAL CONTRACT:', 'PASS' if report['strict_pass'] else 'FAIL (isolated candidate only)')
if '--strict' in sys.argv and not report['strict_pass']:
    sys.exit(1)
