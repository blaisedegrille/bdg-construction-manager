---
name: feature-workflow
description: Delivery loop for bdg-construction-manager features. Use when starting, continuing or finishing a roadmap feature.
---

1. Read `docs/ROADMAP.md`; take the first feature that is not `done`, and the ADRs it touches.
2. Branch `feat/NN-slug` from an up-to-date `main`; set the feature `in-progress`.
3. Implement with tests. Conventional commits.
4. Verify locally: `pnpm lint && pnpm typecheck && pnpm build && pnpm test`, and run the app for UI changes.
5. Tick an acceptance criterion only after observing it work. A box ticked on intent is a bug.
6. Set the feature `done`, push, open a PR titled `feat(NN): summary`.
7. Review the full diff; fix findings. Wait for green CI (`gh pr checks --watch`).
8. `gh pr merge --squash --delete-branch`, then start the next feature.
