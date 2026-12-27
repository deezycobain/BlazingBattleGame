# Build Integrity V1

Base: feature/ashbound-cinder-brute at 5d12997248e7dc9a8ce673e6db903174477dfdc3.
The existing build pipeline and Wrangler finalizer are unchanged. Run:
- `npm run build`
- `npm run verify:artifact` (read-only, hashes every final file before/after)
- `npm run test:artifact` (negative cases in an isolated hard-linked fixture; unlinks before writing)
- existing unified and Common Fire browser smokes against the final served dist.

The gate checks unified and QA entry files, references in active static markup and linked CSS, the canonical manifest, exact 16-map catalog and referenced map assets, unit registry/embedded unit IDs, Common Fire art and animation paths, selected route and QA markers. It does not claim to prove every dynamic JavaScript asset URL or actual behavior; browser smoke tests remain necessary.

Existing baseline warning: landscape-hub.css references the absent assets/characters/kakashi/cards/legacy_of_shinobi_card.webp. The exact CSS context/path is reported, not repaired. All other missing referenced files fail. Use `node scripts/verify-final-artifact.mjs --strict` to reject even this warning. Remove the waiver only after the missing asset/reference is resolved under separate approval.

CI adds the gate only on feature/build-integrity-v1 until reviewed. No deployment commands are added. Baseline GitHub Actions run 52050947343 build, Common Fire static and both Chromium/WebKit unified/Common Fire checks passed; paired-team, boot, and Itachi legacy checks failed. The existing legacy checks remain intact; do not treat their baseline failures as new verifier defects without comparing evidence.
