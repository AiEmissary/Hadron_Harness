# Hadron editable animation prototype

This package supplies the local Remotion/Three.js runtime, a separate demonstration preview and the native desktop bridge. The updated Hadron development build can display and export validated animation scenes returned by its agents in normal chat. The existing installer is unchanged. The runtime must be installed separately on this development PC; clean-PC installer distribution remains future work. No provider sign-in or paid rendering service is needed for the samples; conversations use the user's chosen signed-in AI provider.

## Run on the development PC

The installed prototype is `D:\Hadron-Video\runtime\animation`. Run `Start-Animation-Preview.ps1` there, then open <http://127.0.0.1:43128/>. This starts a hidden local Node process; it does not restart Hadron. The preview has ordinary playback controls and an MP4 export/save action. Stop export replaces that action while an export is active.

The scene-version selector contains:

1. Original 2D diagram: an orange dot moves through Describe, Refine, Create in six seconds.
2. First edit: make the dot blue and arrive sooner; preserve the background and labels.
3. Second edit: keep the faster blue movement, change Create to Ready and add a completion badge.
4. Three.js sample: a rotating cube and moving sphere, four seconds.

Scene source and revision records are data, not generated executable code. Revisions are immutable and each records its parent, scene identity, project and chat. The sample preview reads only its own demonstration chat. A local command interface accepts explicit project/chat IDs for testing or future tool integration. The current examples are authored fixtures, not proof of natural-language agent delivery.

## Reproduce the setup

Requires Windows and Node.js 22 with npm. From this source directory:

```powershell
.\Setup-Animation.ps1 -RuntimeRoot D:\Hadron-Video\runtime\animation
```

The setup copies this small source package into the isolated runtime, installs the exact locked dependencies, builds the preview and downloads Remotion's headless browser there. It does not install packages into Hadron or Andromeda, change drivers, alter account settings or rebuild the installer. `-NodePath` can name an existing Node interpreter; its npm is read, not modified. This development PC currently uses an existing Node 22 executable from PATH. A self-contained clean-PC runtime installer remains future work.

Dependencies/browser: `D:\Hadron-Video\runtime\animation`; scenes: `D:\Hadron-Video\projects\animation`; job receipts, logs and video: `D:\Hadron-Video\outputs\animation`. Set `HADRON_ANIMATION_DATA` before starting for another dedicated data root. The private data root and generated media are never included in the source export.

## Editing and rendering

`examples/scenes.mjs` illustrates scene JSON and object-level edits. Validated data supports 2D rectangles, circles, labels, shops and simple characters; numerical keyframe tracks; and 3D scenes with boxes, spheres, cylinders, cones, tori, ground planes, trees, houses, glowing lamps and jointed characters (walk/run cycles with knees and elbows, wave/jump/nod/clap gestures, clothing and skin colours, turning to face their path), material finishes, day/sunset/night/studio lighting with shadows and fog, and a moving camera (keyframed shots, orbit, follow an object). `examples/scenes.mjs` includes `parkStroll` and `playground` 3D samples. Maximum duration is 30 seconds, dimensions are even and between 240 and 1920, and supported frame rates are 24, 25, 30 and 60. The tested exports are 960×540, 30 fps, 4–6 seconds. A 30-second export is not yet benchmarked.

```powershell
node scripts/scene-command.mjs create MY_PROJECT MY_CHAT scene.json
node scripts/scene-command.mjs edit MY_PROJECT MY_CHAT edits.json BASE_REVISION_ID
node scripts/scene-command.mjs list MY_PROJECT MY_CHAT
```

An edit file is an array such as `[{"id":"moving-dot","set":{"color":"#3575b9"}}]`. It creates a child revision; it never replaces the parent. Object addition/removal is also supported. User-supplied code, remote URLs, filesystem asset paths, scripts and arbitrary imports are excluded from the scene vocabulary. Richer artwork, imported assets, audio and interactive camera editing are outside this first prototype.

Preview and export use the same frame-driven React components, with Remotion for composition/timing and Three.js through React Three Fiber for spatial scenes. Every export runs in its own hidden Node worker with progress, cancellation and H.264 MP4 output. Success requires metadata checks against the scene; failed/cancelled output is never offered as a completed download. Temporary files are retained for diagnosis. Only one export is admitted by this preview server at a time. Full crash/restart job recovery and app-level coordination are still integration work; do not start another preview instance/port while its worker is active.

The HTTP server binds only to 127.0.0.1, checks Host/Origin and uses an ephemeral session token for its API. Static access is restricted to the compiled preview assets. Rendering runs trusted installed components, not model code inside Hadron's Electron renderer. This is a developer prototype, not a remote hosting service.

## Checks

Run `node scripts/check-embedded-preview.mjs` after building to check the compiled catalogue's lamp attachment and visible feedback for an invalid scene. Vite writes `dist/preview-build.json` only after writing the build: it records source/schema/catalogue and compiled output hashes. The native bridge checks it before preparing a scene, so copying changed source files without rebuilding reports that the preview needs updating. Run `node node_modules/vite/bin/vite.js build` in the installed runtime after source updates; saved scenes and voice takes are not changed. Initial scene decode/validation errors are also caught inside the embedded React boundary and shown visibly.

```powershell
node --test test/*.test.mjs
node scripts/check-preview.mjs
```

The browser check requires the preview server and four fixtures. It exercises playback mounting, all four MP4 exports/downloads, duplicate-export refusal, cancellation, revision reload and unauthorised/cross-origin API rejection. Scene tests cover deterministic timing, preservation of unrelated content, successive edits, branching, reload, project/chat separation and malformed input. Validation outputs stay under the private data root.

## Record narration in Hadron

The desktop preview supports one mono microphone narration track. Record voice gives a three-second countdown, resets the scene and captures PCM using an AudioWorklet while its clock drives preview frames. Stop can finish early. Press Play to review; Record again keeps the previous take until a replacement saves successfully. Closing/cancelling while recording releases the microphone. Keep voice acknowledges a retained take after a timing/movement change. Save exports a verified MP4 with AAC audio. Microphone recording occurs in the trusted parent UI; the embedded scene receives only frame-control messages and cannot access the microphone.

WAV takes live under `D:\Hadron-Video\workspaces/<profile>/animation-voices/<artifact>/<take>.wav`. They are validated, immutable and hash-checked before playback/export. Related ancestor scenes within the same chat can retain a take; new/unrelated chats and text-only copies cannot. The voice is not automatically stretched, uploaded to an AI provider, backed up in Git or included in text-only chat archives. Retakes invalidate the active export without deleting earlier media. A missing/denied/disconnected microphone reports a clear error. The user must provide permission by pressing Record voice and allowing OS access; there is no automatic capture from model output.

Run the full synthetic-microphone desktop audit from the app directory with `node scripts/check-workspace-animation.mjs --voice`. It creates an isolated fake capture device and mutes its own playback; no real microphone or provider request is used. The normal audit without `--voice` remains available. Actual hardware latency, voice quality and clean-PC setup remain user acceptance checks. No installer has been rebuilt for this feature.

## Licences and next milestone

All Remotion packages are pinned to the same version. Remotion has its own free/company licence, not MIT; individuals and companies up to three people qualify for its free category, subject to the upstream terms. See <https://www.remotion.dev/license>. Three.js uses MIT: <https://github.com/mrdoob/three.js/blob/dev/LICENSE>. React, React Three Fiber, Vite and the rendering/browser dependencies retain their own licences. Installed packages keep their licence notices. `THIRD_PARTY_NOTICES.md` records the principal sources. No node_modules, browser binaries, model weights or private scenes belong in Git.

The desktop bridge accepts only validated recipes from saved, completed assistant messages authorised by the native archive. It uses private stdin/stdout control; its loopback HTTP listener serves opaque read-only preview capabilities, with no browser export/control API. Embedded scenes have no Electron API. The existing Save action renders a verified MP4, then opens the native destination picker. During rendering it becomes Stop export. On Windows the sidecar and all rendering/browser descendants run inside Hadron's existing native owned-worker boundary and shutdown waits for tree termination. Completed exports are reused; interrupted exports remain Not finished and are never automatically replayed. Artifact storage is scoped by account, project, chat, message and scene content under D:\Hadron-Video\workspaces. Saved replies retain the scene, so branches/copies can reconstruct previews without loading another chat's files.

Chat handovers replace older scene JSON with short descriptors and attach the latest selected-branch scene as a searchable document. Native provider history is rebuilt for animation continuations so older recipes are not silently retained. Each request receives the current animation instructions once; old host instructions are stripped from transmitted history. This does not change folder/coding permissions. How to use Hadron includes the feature. Full desktop checks use simulated provider replies and real local playback/export/native containment; live provider scene formatting remains a user acceptance check. Imported assets/prerecorded audio, audio mixing, advanced rigging, clean-PC setup and installer integration remain future work. Installer builds require separate authorisation.

## Models, paths and effects

`lib/models.mjs` catalogues 51 CC0 models by Quaternius: people (with walk, run, wave, clap, sit, jump, dance and more), a dragon and bat that fly, horses, wolves, deer, dogs, cats and birds, sea creatures, trees, rocks, buildings, a castle, vehicles and props. Scenes name a model and its actions; each model is sized realistically, faces +Z and blends between actions. `scripts/fetch-models.mjs` downloads missing files and checks every SHA-256; preview servers and exports serve only catalogue files whose hash matches, so scene data can never name a path or URL. Setup runs the fetch automatically.

Objects can follow smooth `path` curves or `circle` routes at steady speed and turn to face their travel. `attachTo` (with model anchors such as the dragon's `mouth`) carries one object with another. Deterministic particle effects provide fire (which also lights the scene), smoke, sparkles, splashes, rain and snow. `examples/scenes.mjs` includes `dragonValley`, which exercises all of these; its 8-second 960×540 export took about 20 seconds on the development PC.

## Picture quality and the AI self-check

A scene's `look` adds a physically based sky with built-in clouds (stars at night) that also lights and reflects in the scene, bloom, ground-contact ambient occlusion (GTAO), depth of field on an object or distance, softer shadows and an optional toon style. Plane, box, cylinder, sphere, cone and torus objects accept procedural seamless `texture`s: grass, dirt, sand, stone, rock, wood, brick, tiles, snow and water (water drifts and reflects). All of this uses modules already shipped with Three.js; nothing extra is downloaded. An 8-second 960×540 export with sky, clouds, AO and bloom took about 14 seconds on the development PC.

`check.mjs` renders the `HadronContactSheet` composition: four moments (12%, 38%, 62% and 88% of the clip) in a labelled 2×2 JPEG, about 12 seconds and 30-140 KB. The bridge's `check` operation runs one check at a time with a time limit and returns only a complete JPEG under 1 MB. In Hadron, Check with AI sends that picture beneath the answer with a fixed instruction asking the agent to fix visible problems or confirm briefly; Auto-check (on by default, remembered per computer) does this once after each new animation. Replies to a check are never checked again, the user's draft and attachments are untouched, and each check adds one picture to the branch (Hadron allows 20 per branch).

## Animation skills

`skills/skills.mjs` holds ten recipes, each with tips and a complete example scene: cinematic camera, characters acting (including sitting on a bench via its `seat` anchor), creatures in flight with fire breath, animals with a tracking camera, a rainy night street, a snowy forest, sunset by the sea, a campfire night, cartoon style and a 2D explainer. `skillsDocument()` turns them into "Hadron animation skills.md" (about 30,000 characters), which Hadron attaches to animation requests as a searchable document so agents read the closest recipe and adapt it. It never displaces the user's own documents or the current scene (Hadron allows five per request). Every example is validated by the tests and was rendered and inspected as a contact sheet. To add a skill, append an entry and run the tests.

Catalogue corrections found while building the skills: the bench faced -Z (now turned to face +Z) and gained a `seat` anchor; "sit" plays once and holds the seated pose; the sunset sky is dimmer and the sun disc is hidden; stars are hidden under overcast skies; firelight is stronger and snowflakes slightly larger.
