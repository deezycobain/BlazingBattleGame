# V0.10.7 — cinematic refinement / shuriken HUD

Based on Rich's V0.10.6 playtest (8/10): smooth movement/combat, natural adaptive lighting, floating HUD and chakra ring approved. Camera felt slightly close on newer 16:9 plates and older wide scenes somewhat distant. Shuriken hybrid preferred over circle and diamond alone.

- Default retains edge-to-edge authored art, reduces visual fighter scale by 5–7% on flat plates (Tokyo, Crimson Colossus, Nether Court and Ashen Expanse initial close profiles). Body and VFX presentation use the same depth-scale accessor; collision, aim and movement rules unchanged.
- Genuine older flat panoramas use a modest 3.5% closer framing with the existing live-actor guard, preserving real art and width. The old Ironveil layered master keeps its established camera. These profiles are initial calibration, not final art approval.
- A true zoom-out on an unchanged 16:9 plate cannot simultaneously cover a 2.3:1 field. QA comparison `?fit=balanced` blends toward contain by 22–38%, preserving art proportions, floor and shadow registration with small neutral side margins. `?fit=contain` retains original plate. No simulated/art-stretched side fill. Native panorama artwork remains the long-term fix. No image credits spent.
- Four-point dark-metal shuriken team seals, round art and real segmented chakra, active gold / armed teal; reserve and all existing accessible 44+ px interaction targets retained. Smaller diamond turn queue with upright face and understated gold stroke, dark lacquer wave tab, safe-area far-right pause, richer map wheel depth and material. No combat/lighting rewrite.
- V0.10.6 CI reached a legacy panorama test mock without documentElement. Renderer now guards optional mock features; legacy panorama tests and camera geometry checks retained and expanded. Full browser CI is required before production approval.
- Source of truth: feature/v105-floating-tactical, parent 3eb9ce3; main remains untouched.
