# V0.10.8 — native ultrawide artwork contract

Rich's V0.10.7 iPhone screenshots: battlefield area approximately 1536 × 579 = 2.65:1. The eight newer maps' 16:9 cover crop is unacceptable; preserve vertical composition and scenery. The older V4 panorama camera was very close to approved but slightly too close.

## Art deliverables (not yet generated)
- Eight source V5 originals remain intact: Crimson Colossus, Arcane Academy, Absolute Zero, Tokyo Beyond, Petrified Kingdom, Nether Court, Hollow Village, Ashen Expanse.
- Target 3072 × 1152 exact (8:3, 2.6667:1): preserve 2048 × 1152 center and add 512 real pixels on each side when outpainting. No stretching, mirroring, blurred wings, or top/bottom cropping. A fresh composition at this ratio is acceptable if the original identity and entire vertical composition are retained.
- Preserve large landmark, hard directional lighting, coherent cast shadows and broad unobstructed combat floor. Keep critical scenic landmarks inside central 2048 × 1152 safe composition; reserve outer edges for expendable scenery.
- Deliver lossless master and optimized WebP, no text/UI/sprites. Confirm actual pixel dimensions before integration.
- Place approved runtime art at assets/maps/experiments/cinematic-v5/<id>-panorama.webp and add map.wide={file:"cinematic-v5/<id>-panorama.webp",width:3072,height:1152}. Do not replace original map.file or declare unproduced art.
- The new master uses a 1440 × 540 logical landscape centered at world x=-240. No extra camera zoom. Preserve existing central walk bounds until individual map ground/shadow sampling and enemy formation are tested. Recalibrate directional shadow profile if artwork changes light direction.
- Older true V4 panoramas now use 1.012 instead of 1.035 framing multiplier (~2.2% less zoom). Existing old Ironveil layered map unchanged.
- Wide shadow mask uses full art width and centered origin; original 16:9 inputs use origin 0. Tests check central and left-wing shading, old and new map camera geometry, unchanged safe floor, and fallback.
