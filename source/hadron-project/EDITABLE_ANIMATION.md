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

## Desktop integration completed after user approval

The development app now recognises validated `hadron-animation` scene blocks in assistant replies, automatically opens/plays/replaces the current preview and returns to the tree on ordinary text answers. Invalid recipes explain the validation error and disable export rather than running code or showing a false Done badge. Tree labels show the human explanation rather than scene JSON. The native host authorises saved messages through the existing workspace archive. Per-account/project/chat/message/content hashes scope artifacts; a read-only opaque preview runs on a separate local origin without an Electron API. Save renders through the local runtime and then uses the native destination picker; Stop export cancels it. The native Windows worker host contains and joins the sidecar and all export/browser descendants, including on app exit or account logout. Completed exports survive restart without replay; interrupted work reports Not finished and retains the scene.

Handovers summarise older recipes and attach the current selected-branch scene as a document, including single-agent switches and joint work. Repeated historical animation instructions are removed. New chats and sibling branches cannot inherit another scene. Recipes stay in saved replies, so copied/branched content remains reconstructible. Animation requests work without an attached folder; managed animation files do not grant arbitrary filesystem access. The existing How to use Hadron popup is updated.

Validation includes all 230 collaboration renderer tests, 19 native/archive tests, the standalone scene/export tests and isolated desktop audits. The desktop audit uses simulated provider replies and actual local rendering: automatic preview, single-click export/save, A-to-B-to-joint continuation with the current scene document, 3D playback in chat, cancellation, interruption, restart reuse, cross-account refusal and text-only return to the tree. The still-image/tree audit passes; its zero-render drag measurement now waits for the preceding reset-zoom commit instead of counting that pending commit as drag work. Offscreen desktop screenshots were visually inspected. No real chats, sign-ins, drafts or user jobs were opened or replayed. Live provider scene formatting remains a user acceptance check.

The optional runtime is currently installed on D: on the development PC. Local microphone narration is now implemented; see VOICE_RECORDING.md. Clean-PC runtime setup/distribution, imported assets/prerecorded audio, advanced rigging and camera editing remain separate work. FramePack remains optional for photographic experiments. The installer has not been rebuilt; that requires explicit authorisation. Reopen the development app through the desktop shortcut after current work ends to load the update.

## Animated 3D scenes — 29 November 2026

The user chose animated scenes with objects and simple characters. The 3D vocabulary now adds cylinders, cones, tori, ground planes, trees, houses and lamp lights; matte/shiny/metal/glow finishes; tilt/roll and light-intensity tracks; jointed characters with walk and run cycles, wave/jump/nod/clap gestures, shirt/trouser/skin colours and facePath turning; lighting presets with shadows and fog; and camera keyframes, orbit and follow. Old scenes are unchanged (no lighting field keeps the original lights). Everything remains validated data; no model code runs. The agent instruction no longer asks for a fixed camera, and camera/orbit wording now attaches the animation instructions.

Validation: 11 runtime tests (including new validation, camera, gait, gesture and heading tests), 29 app animation tests, the isolated desktop animation audit and the development build passed. Two new samples were rendered through Remotion and inspected frame by frame; a 6-second 960×540 3D clip with shadows exported in about 8 seconds. Live provider authoring of the new fields remains a user acceptance check. The installer was not rebuilt.

## Models, paths and effects — 29 November 2026

At the user's request, 51 CC0 models by Quaternius were selected from Poly Pizza after reading each licence and animation list (CC-BY alternatives were excluded). They were downloaded with the user's approval, checked as self-contained glTF binaries and installed under `D:\Hadron-Video\runtime\animation\models` (about 34 MB, not in Git). The catalogue maps their 275 clips to plain action names, sets realistic sizes and records hashes; the agents' instructions are generated from it. Scenes add `model` objects with blended actions, `path`/`circle` movement with automatic facing, `attachTo` with anchors, and fire/smoke/sparkles/splash/rain/snow effects. Poly Pizza's exported metalness is neutralised and foliage renders as double-sided cut-outs.

Validation: 17 runtime tests (catalogue, actions, blending, paths, circles, attachments, hash refusal), the Hadron animation tests, renders inspected frame by frame (scale/facing lineups, foliage, effects, weather) and a verified 8-second export of `dragonValley` through the real worker, decoded and inspected. A bridge-level check opened the real embedded preview for that scene: all 11 models loaded through the hash-checked route, a path-escape request was refused, and model textures required allowing same-page blob: fetches in the preview CSP. Live provider use of the new vocabulary remains a user acceptance check. Birds have no flying clip. The installer was not rebuilt.

## Picture quality and AI self-check — 29 November 2026

At the user's request: scene `look` (sky with clouds/stars and sky-based lighting, bloom, ambient occlusion, depth of field, soft shadows, toon style) and procedural surface textures, all from modules already in Three.js. A sky brightness factor per preset keeps a high day sun from washing out the scene; the day sun sits behind the default camera and its disc is hidden. Renders of sunset, day, night, toon and focus variants were inspected; an 8-second export with sky, clouds, AO and bloom took about 14 seconds.

Agents can now see their own animations. The bridge renders a labelled 2×2 contact sheet of four moments; the desktop host validates it as a Hadron JPEG and the preview's Check with AI (or Auto-check, once per new animation) sends it beneath the answer as a clearly labelled Hadron message with the current scene document. The runner's follow-up path never changes the draft or attachments, and replies to a check are not checked again. The isolated desktop audit now covers a manual check (one picture, correct parent, draft kept) and an automatic check that does not loop. Live providers' judgement of the pictures remains a user acceptance check. The installer was not rebuilt.
