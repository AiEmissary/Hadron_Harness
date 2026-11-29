# Voice over animation — 29 November 2026

The user approved one local narration track, a small Record voice control in the existing preview, countdown, recording while the animation plays, playback/retakes and MP4 export. No installer rebuild was requested.

## Behaviour

Record voice requests the microphone only after the user presses it. The three-second countdown resets the scene to its first frame. An AudioWorklet captures mono PCM at scheduled sample boundaries while the audio clock drives the isolated preview's frame position. It stops after the scene duration or an early Stop. No microphone monitoring is routed to the speakers. Playback with a take starts paused and unmuted, so the user presses the existing Play control to review it.

The completed take is encoded as 16-bit WAV and sent once through the main-frame-only native IPC. The host authorises the saved scene, validates format/size/duration, writes a new immutable take under the profile's private D: data root and verifies its digest before publishing it. A retake replaces the active pointer only after its metadata is durably saved. Earlier WAV files remain intact. Cancelling/closing during recording, denied access and a disconnected microphone release the stream and preserve the earlier take.

Related ancestor scenes in the same account/project/chat can retain narration when their dimension and object IDs match. A movement/timing change marks the take for review; Keep voice acknowledges it, or Record again produces a new take. Audio is not stretched automatically. Shorter scenes trim the end during export; longer scenes may contain trailing silence. Unrelated/new chats and text-only copies do not acquire another chat's take. Microphone input is never included in AI context, scene JSON, source Git history or text-only chat exports. D: recordings need their own data backup.

The loopback preview serves only the current opaque capability's WAV, with range support. It has no microphone access or Electron API. Export validates the original WAV/digest again, copies it into the current job's private public-assets directory and includes it through Remotion's audio component. A new take invalidates the previous export for that artifact without deleting the earlier files. Rendering is supervised inside the existing Windows owned-worker tree. No provider request, paid service or extra API key is required for recording, playback or export.

## Validation

The isolated desktop test uses a synthetic microphone file and mutes its own output; it never opens the user's real microphone or plays test tones on their speakers. It exercises permission denial feedback, countdown cancellation, animation advancing during capture, exact six-second sample count, voice playback, microphone release, saved MP4 export, related-scene inheritance/review, cancelled retake preservation, successful early-stop retake, export cancellation/interruption, restart reuse and account isolation. Existing 2D/3D previews, agent/mode switches, text-only return to tree and malformed-scene feedback remain in that audit.

The actual exported MP4 was decoded again: 180 video frames at 30 fps; AAC audio from the 288,000-sample 48 kHz take. Waveform comparison with the source recording measured zero-sample offset and greater than 0.999 similarity in the synthetic test. This verifies encoding/timeline alignment; actual microphone hardware latency and sound quality remain user acceptance checks.

Runtime tests cover WAV format/duration bounds, sample encoding, changed-file digest rejection and timeline comparison. An AudioWorklet unit test changes processing-block sizes and verifies exact scheduled sample boundaries and single completion. The feature also runs through TypeScript checks, collaboration/archive tests, runtime build and desktop production build. Private recordings, media and test reports are excluded from the GitHub export.

## Remaining scope

One mono voice track only. Imported audio, music mixing, waveform editing, voice effects, noise cleanup controls, lip sync, transfer of takes in chat exports and installer/clean-PC runtime distribution are not part of this change. Real-provider scene formatting remains a separate acceptance check from the audio feature. The existing installer is unchanged; reopen the local development build after current work ends.
