# Editable local animation — 29 November 2026

The user approved Remotion for 2D/video composition and Three.js for 3D, eventually using Hadron's existing chat and preview. Their company has one person; Remotion free-use eligibility was discussed. Upstream terms apply. No installer rebuild is authorised by this prototype step.

## First milestone completed

`ygg-chat/client/ygg-chat-r/scripts/animation` is an isolated, locked Node package with trusted frame-driven scene renderers, validated inert scene data, immutable project/chat-scoped revisions, an interactive local preview and cancellable H.264 MP4 export workers. It supports simple 2D shapes, labels, characters and shops, and basic 3D geometry/figures with a fixed camera. Model-authored JavaScript is never evaluated.

Installed runtime: `D:\Hadron-Video\runtime\animation`. Preview while its hidden local server is running: <http://127.0.0.1:43128/>. Dependencies, headless browser, private revisions and media stay on D:, outside Git. The existing Node 22 on PATH is used without modifying its owning installation. Setup/launcher instructions and third-party notices are included. Clean-PC setup is not yet acceptance-tested.

The four samples are an original six-second diagram, two successive edits and a four-second Three.js scene. These are authored fixtures, not a connected natural-language agent feature. The previous neural stick-man render had already finished when the user requested stopping; no further stick-man renders were launched.

## Validation

- Five Node tests passed: deterministic timing; edits preserving unrelated content; invalid code/assets/tracks/duration rejected; branching/reload and chat/project isolation; failed receipts for unavailable revisions.
- Vite preview build passed. The combined Three.js bundle produces a size advisory; code splitting remains integration work.
- Automated Chromium checks passed all four MP4 exports/downloads, duplicate-export refusal, cancellation, saved-revision reload, unauthorised/cross-origin rejection, with no browser page errors.
- All actual MP4s were decoded: 960×540 at 30 fps; 180 frames for each 2D sample and 120 for 3D. Motion and the faster revision were checked numerically; decoded contact sheets were visually inspected. Private evidence is under `D:\Hadron-Video\outputs\animation-validation`.
- PowerShell setup/launcher syntax and Git whitespace checks passed. Full setup reinstallation and 30-second rendering are not yet tested.

## Next milestone after user review

Connect scoped scene creation/editing to the agents and durable animation references to the existing preview/branches. For joint work use one scene writer with the other agent reviewing. Add app-level export supervision, restart/crash recovery, context summaries and updated help. The standalone preview currently expects its server to remain running during exports. Managed animation storage must not grant arbitrary user-folder access.

Preserve the existing auto-open/replace visuals, text-only return to the tree, chat permissions, sign-ins and drafts. Imported models/artwork, audio, detailed rigging and camera editing need further scoped work. FramePack remains optional for photographic experiments. Test integrated app changes with isolated data; rebuild an installer only after explicit authorisation.
