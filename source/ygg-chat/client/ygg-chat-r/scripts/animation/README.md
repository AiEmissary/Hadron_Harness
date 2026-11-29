# Hadron editable animation prototype

This is a separate, local preview and rendering prototype. It does not yet connect to Hadron's agent tools, saved chat UI or installer. No provider sign-in, API key or paid rendering service is required for the sample scenes. Natural-language scene authoring will use Hadron's existing agents when the chat bridge is implemented.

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

`examples/scenes.mjs` illustrates scene JSON and object-level edits. Validated data supports 2D rectangles, circles, labels, shops and simple characters; 3D boxes, spheres and simple figures; numerical keyframe tracks; and a fixed 3D camera. Maximum duration is 30 seconds, dimensions are even and between 240 and 1920, and supported frame rates are 24, 25, 30 and 60. The tested exports are 960×540, 30 fps, 4–6 seconds. A 30-second export is not yet benchmarked.

```powershell
node scripts/scene-command.mjs create MY_PROJECT MY_CHAT scene.json
node scripts/scene-command.mjs edit MY_PROJECT MY_CHAT edits.json BASE_REVISION_ID
node scripts/scene-command.mjs list MY_PROJECT MY_CHAT
```

An edit file is an array such as `[{"id":"moving-dot","set":{"color":"#3575b9"}}]`. It creates a child revision; it never replaces the parent. Object addition/removal is also supported. User-supplied code, remote URLs, filesystem asset paths, scripts and arbitrary imports are excluded from the scene vocabulary. Richer artwork, imported assets, audio and interactive camera editing are outside this first prototype.

Preview and export use the same frame-driven React components, with Remotion for composition/timing and Three.js through React Three Fiber for spatial scenes. Every export runs in its own hidden Node worker with progress, cancellation and H.264 MP4 output. Success requires metadata checks against the scene; failed/cancelled output is never offered as a completed download. Temporary files are retained for diagnosis. Only one export is admitted by this preview server at a time. Full crash/restart job recovery and app-level coordination are still integration work; do not start another preview instance/port while its worker is active.

The HTTP server binds only to 127.0.0.1, checks Host/Origin and uses an ephemeral session token for its API. Static access is restricted to the compiled preview assets. Rendering runs trusted installed components, not model code inside Hadron's Electron renderer. This is a developer prototype, not a remote hosting service.

## Checks

```powershell
node --test test/*.test.mjs
node scripts/check-preview.mjs
```

The browser check requires the preview server and four fixtures. It exercises playback mounting, all four MP4 exports/downloads, duplicate-export refusal, cancellation, revision reload and unauthorised/cross-origin API rejection. Scene tests cover deterministic timing, preservation of unrelated content, successive edits, branching, reload, project/chat separation and malformed input. Validation outputs stay under the private data root.

## Licences and next milestone

All Remotion packages are pinned to the same version. Remotion has its own free/company licence, not MIT; individuals and companies up to three people qualify for its free category, subject to the upstream terms. See <https://www.remotion.dev/license>. Three.js uses MIT: <https://github.com/mrdoob/three.js/blob/dev/LICENSE>. React, React Three Fiber, Vite and the rendering/browser dependencies retain their own licences. Installed packages keep their licence notices. `THIRD_PARTY_NOTICES.md` records the principal sources. No node_modules, browser binaries, model weights or private scenes belong in Git.

After user review: connect validated scene creation/editing to both Hadron agents, add durable animation references to the current visual preview and branches, add supervised app-level export/recovery, and update How to use Hadron. Preserve Chat/Agent permissions, chat isolation, sign-ins, drafts and existing visuals. The managed animation directory must not imply permission to read arbitrary user folders. Installer integration requires a separate authorised installer build.
