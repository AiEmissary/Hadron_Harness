# Test 11 long-session stall diagnosed, fixed and re-run - 19 December 2026

Why: Test 11 (50-turn continuous conversation on the other PC) stopped after 27 good replies when Agent B request 28 failed with turn_failed_no_retry. Development notes list diagnosing that failure as the first open item, and the long-session check could not be ticked without it. The other PC's logs were never recovered, so diagnosis used saved sessions on this PC.

Diagnosis: session fbf383cb (22 Nov 2026, Sonnet A / GPT-6.1 Sol B) stalled at turn 20 on a summary turn. Provider request 6c6eebe2 is completed in local-sync.db with no error and an 8,436-byte summary. The 8,000-byte summary cap in continuousChat.ts raised "Invalid continuous conversation text"; continuousMemory.ts did not recognise it and fell back to turn_failed_no_retry (only 429/503 retry). The job log ends at "Status: bound", consistent with rejection after arrival. The provider and context length were not the cause (prompt ~41,000 characters, under 64 KB). Current code already fits oversized summaries (fitContinuousMemory). Normal replies (12,000-byte cap) had no fitting. Other failed sessions: 6a79f979 (20 Nov) was a turn-1 reply marked unfinished, already handled by current code; ea0eb8cb (7 Nov) stopped at turn 51 with no error, probably the old 600-second limit (unconfirmed).

Fix (source/ only): continuousMemory.ts adds fitContinuousReply and CONTINUOUS_REPLY_MAX_BYTES = 12000. Over-long replies keep their opening and end, insert a visible omission note and never split a UTF-8 character; summaries share the same logic unchanged. The rejection message is now labelled unusable_reply. continuousChat.ts fits replies before saving and appends the consensus/final-check line after fitting, with room reserved. New tests in server/__tests__/hadronContinuousChat.test.ts. Passed: npx vitest run server/__tests__/hadronContinuousChat.test.ts (51/51) and npx tsc --noEmit -p server/tsconfig.json (no errors). Seven edit-tool backup files were deleted. The full text of a shortened reply is not retained. github-backup/source was not updated because its copies already differed from source/ before this edit; re-sync it deliberately.

Live re-run, 19 Dec 2026: an adapted live-memory script on the development profile, Claude Sonnet A and ChatGPT gpt-6.2-sol B, 3,600-second limit, 150-400-word planning replies. Result (test11-result.json): paused/turn_budget, 50 replies, 9 summaries, 0 failed turns, 59 paid requests, about 17 minutes, no provider errors, handover marker CEDAR-47 retained. All 9 summaries exceeded 8,000 bytes (9,255-12,114 bytes; the first was request 8 at 10,537 bytes) and were fitted, so under the 22 Nov code the run would have stalled at its first summary. Largest prompt was 35,573 bytes, under 64 KB. Longest normal reply was 4,433 bytes, so reply fitting was not exercised live; the unit test covers it.

Limits: the original Test 11 models are unknown; B was GPT-6.2 Sol, not 6.1. The script used the real scheduler and providers, but not desktop-app run tracking, and ran on this PC. The other-PC cause is strongly supported but not proven. Evidence: %TEMP%\hadron-diag\test11\ (test11-result.json, test11-progress.log); run database AppData\Roaming\Hadron-Harness-Development\validation-test11-85fc03cd-...; run script in %TEMP%\hadron-diag\ with a copy in source\ygg-chat\client\ygg-chat-r\node_modules\.cache\hadron\. TEST_FIXES_AND_RESEARCH.md is not yet updated. Installer and EXE are unchanged.

Next: Claude-only, ChatGPT-only and in-app 50-turn runs; re-sync github-backup; record this in TEST_FIXES_AND_RESEARCH.md if wanted.

Earlier checkpoints below are historical.

---

# Two-pane redesign ready for local acceptance - 10 November 2026

Desktop route/data integration, actual file tools, saved histories and transactional chat transfers are connected. The hidden desktop integration passed 100 visible continuous replies, a real disposable file edit/test, destination append and saved reload. A copied-profile audit preserved all 204 original messages without inference. Real-account acceptance remains. Close Hadron after saving drafts and use Test Hadron.cmd in Desktop/Hadron-Harness; it backs up databases and opens the new source build with the existing profile. The installed shortcut, EXE and installer remain unchanged. See REDESIGN_IMPLEMENTATION_2026-11-10.md for evidence and limits.

Earlier checkpoints below are historical.

---

# Two-pane redesign implementation underway - 10 November 2026

The new borderless two-pane surface, pop-up-only setup, common Send/Stop/session logic, history adapters and native Agent permission/tool path are implemented in source and tested in isolated fixtures. Desktop route/data integration and authoritative branch copy/move/notes/bin operations remain unfinished. The installed application and installer remain unchanged. See REDESIGN_IMPLEMENTATION_2026-11-10.md for precise evidence and next steps; HADRON_REDESIGN_2026-11-10.md remains the user-approved specification. Do not activate an incomplete replacement or describe fixture actions as saved real work.

Earlier checkpoints below are historical.

---

# User-directed two-pane redesign specified - 10 November 2026

The user's annotated Examples 1-3 and clarification replace the previous three-pane workflow design. Use HADRON_REDESIGN_2026-11-10.md as the implementation specification. Fixed layout: chronological transcript left, branch tree right, one bottom-left composer in every mode. Work type, Chat/Agent permissions, A/B switching and setup controls belong in the three-dot pop-up; the main page retains the compact strip and requested help/attachment/send controls. Chat/Agent controls permissions for Work together too. Do not introduce any additional buttons/features without asking.

This checkpoint records the design and implementation sequence; the installed app has not been redesigned or replaced. Reuse the original chat/composer/tree, preserve all saved records, migrate old mode histories through adapters, and implement actual coding capability behind Agent mode. Next: implement the unified shell and pop-up using the specified control inventory, then connect individual/together/continuous execution and branch operations. No installer update until local acceptance. Original Graviton remains untouched.

Earlier checkpoints below are historical.

---

# Bounded source-read correction active - 9 November 2026

The reported Agent B task retained its selected folder and conversation, listed/searched successfully, then stopped without reading a matching source. It returned no changes because hashes were not yet available. Folder-based file work now requires a relevant source-read attempt before accepting a final answer without frozen source. The existing one-correction host protocol directs an actual matched-file read within the same maximum-eight-request budget. Empty root listings still permit new-project work. Inspected projects may legitimately yield no justified changes; no permission or write scope was added.

Empty proposals now say no changes were proposed/applied, preserve the explanation and offer continuation/Try again. Errors name the actual actor; ended stages that never ran say so. The original failed task remains saved and was not automatically rerun.

95 coordinator/protocol tests, 17 client tests, production builds/typechecks and the five-task native coding/handoff audit passed. The native audit explicitly reproduces search then premature empty response, observes correction and actual source read before applying its disposable fix. Installed startup passed with zero model requests; all 1,529 baseline logical rows across 51 tables survived and all three integrity checks passed. Normal installed Hadron is reopened. No paid task or trading project was rerun/edited by validation. Active archive: 39a7aee5ac1ec8eeda8dce01bc555b3b7e8307c95ca33967e5b12538904da968. EXE, installer and source ZIP remain frozen.

Next user step: Try again on the saved task, reselect the Andromeda2 folder after restart, then Go. Source inspection can still conclude that no defect is established; the host must not manufacture a patch. See validation/local-source-read/README.md.

Earlier checkpoints below are historical.

---

# Task feedback fix active - 9 November 2026

With the user's explicit reopen approval, the tested feedback resources are installed and the normal Hadron app is open. Task update at the top of the left Project build pane lists the actual agent, saved files and test/build states. It and the full conclusion remain visible during file/stage inspection. No tests run is stated explicitly. Read task report returns to the summary. Help is updated.

Seven receipt/outcome tests, production renderer build, Electron typecheck and the five-task native coding/handoff audit passed, including visible Agent B receipt during file/stage inspection. Installed startup passed with zero model requests. All 1,508 baseline logical rows across 51 non-search tables survived; all three DB integrity checks passed. User-approved unsent draft loss was the only expected effect of reopening. No user task or paid provider request was rerun.

Active local archive: 2ec9993d0abaf6abe4246396fe683bfef556e485c06941600f890710fc65ffd4. EXE, desktop installer and source ZIP remain unchanged/frozen. Next user step: choose Project build in the left tabs and read Task update. See validation/local-task-feedback/README.md and activation.json.

Earlier checkpoints below are historical.

---

# Simple conversation-to-work flow active - 9 November 2026

The installed local app now offers Continue with Agent A, Agent B, both agents, and Work on this beside answers. Work on this chooses who acts, an instruction and Go, carrying the selected bounded conversation, provider/models and current live folder. Work on files in the other modes and Build from scratch also use Go. A single agent implements and self-checks; both uses A to implement and B to check. The old required preparation handoff and duplicate conclusion selector are removed. File approval and supported checks occur at execution. How to use Hadron is updated.

99 backend tests, 20 focused client tests, production builds/typechecks, the five-task native coding/handoff test and the native XML/folder/regeneration regression passed. Actual temporary code changes and Node checks passed using synthetic model responses. The five-task fixture exceeded its original 55-second process deadline once; a test-only 180-second deadline allowed the full rerun to complete. No user project or paid provider task was run. Actual installed startup passed with zero model requests; all 1,486 baseline logical rows across the three databases survived and integrity passed. The installed app reopened with its normal profile. Local archive: 50460ee298c241b3aad1ad36bd49a7c81ba800b9f0f615b6daf2d6b84b6fd1c0.

Installer/EXE/source ZIP remain frozen until user acceptance. Built-in automatic checks support Node tests/build scripts; arbitrary shell execution was not added. The separate existing saved-history loading issues remain a follow-up if reproducible; saved records are intact. Next acceptance: open a saved completed answer, Work on this, choose A/B/both, instruction and Go; approve when ready. Continue buttons return to discussion without starting requests. See validation/local-conversation-actions/README.md.

Earlier checkpoints below are historical.

---

# Four-mode folder/access check active - 9 November 2026

Installed local resources now preserve reviewed access when adding a folder in Independent jobs, Work together and Automatic conversation. Independent regeneration/editing keeps the current live folder and access choice. The left instructions explain Send blockers and offer Read files or the reviewed-edit handoff. Help is updated. Build retains its goal/models/access when choosing a folder. Restart and Remove folder still revoke permissions; no saved history grants access automatically.

All four modes passed the native folder/access test, plus 12 focused tests, production builds/typechecks and installed startup. All existing logical DB records and all three integrity checks passed. No paid task was rerun, no project edits occurred, and EXE/installer/source ZIP remain unchanged. The installed app reopened. Next: regenerate the saved report question, add its folder once after restart, choose Read files and Send to Agent A. See validation/local-folder-choice/README.md. Keep installer updates frozen until the user says ready.

Earlier checkpoints below are historical.

---

# Native tool-format fix active - 9 November 2026

Installer freeze continues: no EXE or source ZIP rebuild. The latest single Claude Sonnet job returned raw XML tool markup and was incorrectly marked completed. The shared host loop now requests one bounded JSON-protocol correction instead of treating that markup as an answer or executing XML. Repeated malformed output stops clearly. Old affected individual replies show an explanation and collapsed technical text; original history is preserved.

55 focused tests, production builds/typechecks, native single-agent selected-folder recovery and installed startup passed. All baseline logical database rows survived and all three integrity checks passed. The installed app reopened; no paid task was rerun. Next user step: Regenerate answer on the bad response, Add folder again and Send to Agent A. This prepares and then explicitly submits the original task. See validation/local-tool-markup/README.md. Desktop installer still lacks these local fixes and must remain unchanged until user acceptance.

Earlier checkpoints below are historical.

---

# Local shared-continuation fix active — 9 November 2026

Installer freeze remains. Only local installed resources were updated; no EXE or installer/source ZIP rebuild. The user explicitly approved reopening and clearing the unsent question. Completed shared-task history remains intact.

Continue with both agents is above the answer, keeps it visible and preserves text typed before choosing continuation. The left composer now identifies the follow-up, labels Send follow-up to both agents and explains an Edit and test block with a Use Read files action. Read mode still requires a current folder grant. Reopen last saved answer restores the newest completed answer without inference; saved sessions now paginate by creation order instead of random IDs. Help is updated. This does not add restart-persistent unsent draft storage.

49 focused tests, production builds/typechecks, full native two-agent follow-up/fork/recovery and actual installed startup passed. All pre-update logical DB rows are preserved and integrity passed. No paid request was started. The installed app is reopened. User next: Reopen last saved answer in the left composer → Continue with both agents above the answer → write follow-up → Send follow-up to both agents. Read files and the folder must be selected for research. See validation/local-shared-continuation/README.md. Current Desktop installer remains its pre-local-fix baseline; do not update until the user says ready.

Earlier checkpoints below are historical.

---

# Local collaboration failure repair â€” 9 November 2026

Installer freeze remains: test the installed programme here; do not rebuild EXE installers or source ZIPs until the user says ready. The app's local resources have been updated and reopened; installed EXE and Desktop installer are unchanged.

The failed folder test exhausted eight research requests before an agent gave its final answer, cancelling the other proposal. The last request is now reserved for the answer. If ignored, Hadron preserves bounded partial evidence with a clear warning, without another tool operation or a higher request budget. Structured edit proposals still fail safely. Old failures show a useful explanation, and trees refresh after failed/interrupted tasks as well as success. Original failed sessions remain saved; no paid task was rerun.

92 focused tests, production builds/typechecks, a full native two-provider research-limit/review/synthesis test and actual installed startup passed. All baseline database records are intact and integrity passed. User acceptance is next: select folder again after restart, choose New collaboration and repeat test one explicitly. See validation/local-research-finish/README.md. Desktop 0.4.17 installer does not yet contain the local access/excerpt or research-limit fixes. Mac remains deferred.

Earlier checkpoints below are historical.

---

# Current local resource test â€” file access and excerpts, 9 November 2026

TEST LOCALLY FIRST. Do not rebuild/update EXE installers or source ZIPs until the user explicitly says ready. Installed executable remains 0.4.17 and is unchanged; source revision 53a86b8 updates only its application resources for this test. Desktop installer remains the earlier 0.4.17 baseline and does not contain these local changes. Do not start the development version for normal use or use the desktop inspection tool that caused the fuzzy cursor overlay.

Access controls are present in all four modes: Chat only, Read files, Edit and test. Add folder enables scoped read/search, including both agents in Automatic conversation. Editing from other modes prepares a Build a project draft; it does not grant writes or run requests. Build applies only approved reviewed changes and approved checks. Attachment input supports 8 MiB files and an explicit line-excerpt picker; shared context stays bounded at 16,000 characters. Folder reads support files up to 16 MiB with 200-line/8,000-character excerpts. Content search remains bounded to 8 MiB per operation. Permissions expire at restart. Help is updated.

Passed: 14 renderer and 40 server tests, production builds/typechecks, native access/excerpt/automatic-folder-read/edit-handoff tests, shared-folder collaboration regression, continuous-conversation regression, and startup diagnostic of the actual installed local resources. All existing logical database rows survived, integrity passed, and saved history has 3 projects, 56 conversations including bin and 158 messages. The user app has reopened for testing. No paid inference or installer build. See FILE_ACCESS_AND_EXCERPTS.md and validation/local-file-access/README.md for exact boundaries, evidence and private rollback locations.

Next: user tests Access choices, large file excerpts and reviewed-edit handoffs here. Fresh-PC acceptance, signing and distribution review remain external. Mac deferred. Original Graviton untouched.

Earlier checkpoints below are historical.

---

# Current local test: 0.4.17 â€” 9 November 2026

USER INSTRUCTION: Test programme changes on this computer first. Do not rebuild, replace or update EXE installers again until the user explicitly says they are ready. Do not launch the development version for normal use. Do not use the desktop inspection tool: its cursor/highlight effect annoyed the user; resetting its session removed it.

The provider-choice repair was already packaged and its local upgrade started before this instruction arrived. That in-flight 0.4.16â†’0.4.17 upgrade completed safely. Installed archive matched the build; all baseline logical rows and message content/parent links remain unchanged, with 3 projects, 54 conversations including bin and 149 messages. Desktop/Start menu/pinned shortcuts point to installed Hadron with no development arguments. The app was reopened for the user's local testing. Original Graviton is untouched.

The model menus previously held stale disconnected availability despite both account cards showing connected. Account refresh/polling now notifies the workflow; providers load independently, and Refresh providers and models is available above Subscription connections. All four modes were tested for both providers/model selections, retaining an unsent task and selections, with no inference. Nine focused renderer tests, production builds/typechecks, full shared-folder regression, sidebar toggle regression and packaged startup passed. Help includes recovery instructions. See validation/revision117/README.md and installed-upgrade-result.json.

The 0.4.17 source/installer files and Desktop packet had already been created before the user's instruction. They are pending the user's local acceptance, not recommended yet for the other PC. Installer SHA-256 ad2334f42f30c4ddab9c0fceeb38dcb3413da99ca8619f6c97be6c752e2bae32; source revision 440f7c79a37e146cb0895e199188ca16380757c9 and ZIP SHA-256 8a69c3618d5d4aaa8db9adca89293ca7c44820c1fbc4a43965183a484f61091d. Future installer work is paused by explicit user request. Do not regenerate these files during local UI fixes without authorization.

Next: let the user test Work together provider/model selection in installed 0.4.17. Folder permissions expire at restart and must be selected again. Continue necessary local app fixes with the user's testing-first preference. Fresh-PC acceptance, signing and publisher/provider distribution review remain open; Mac deferred.

Earlier sections below are historical.

---

# Windows 0.4.16 installed â€” 9 November 2026

Current installed app: C:/Users/rajka/AppData/Local/Programs/Hadron-Harness/The Hadron Harness.exe. Desktop, current-user Start menu and pinned shortcut point to this installed app with no development arguments. The update preserves all saved history: 3 projects, 54 conversations including bin and 149 messages; all baseline logical records and message parent links were verified unchanged. Original Graviton remains untouched.

The folder gap is closed: Work together has shared Add folder read/search for proposals, cross-reviews and verification. Independent jobs has visible per-agent Add folder. Helpers inherit only the same folder scope. No edits or commands in these modes; permissions expire at restart. Choose mode â†’ folder/files â†’ models on the right, then instructions/start/send on the left; responses appear above and trees/plans stay in the middle. How to use Hadron has updated flowcharts. Automatic conversation remains text-only. The left Projects button now toggles open and closed; a full-screen overlay was intercepting the second click and is fixed.

Current USB packet: C:/Users/rajka/Desktop/Hadron Release 0.4.16. Installer SHA-256 94bba1acc195624b34a66ba576b7b4d490fa508e815d960db089801253007f21. Source revision fb81243d524ad206ca6edf78ffd2e9e5fa72144d; source ZIP SHA-256 97d121c0e76cfd3371321e19726cefabcbfb43b7d73ac078d21971b17023b234. It contains the one current installer, matching source/notices, test checklist and hashes. Previous Desktop release packets are archived under Documents/Hadron Desktop Archive/2026-11-09. The source workspace remains for maintenance; it is not the app launcher.

Validation: 116 focused tests, production builds/typechecks, native folder/workflow/sidebar/build/continuous/jobs regressions, real ChatGPT and Claude fixture search/read, packaged startup and actual installed upgrade. Evidence and qualifications: validation/revision116/README.md. Preliminary lightweight-model probe failures are recorded there; the final main-model probe passed. Tool evidence is not a guarantee of whole-answer correctness.

Remaining external acceptance: separate fresh Windows PC testing, publisher/provider distribution review and signing. This private testing build is unsigned. Mac remains deferred. User feedback on the new workflow may identify further polish. No claim of fresh-PC acceptance is made.

Earlier sections below are historical and may describe older versions or gaps now fixed.

---

# Windows 0.4.15 installed â€” 9 November 2026

The installed app is C:/Users/rajka/AppData/Local/Programs/Hadron-Harness/The Hadron Harness.exe. Desktop, pinned taskbar and current-user Start menu shortcuts all point there with no development arguments. The old pinned PowerShell development launcher caused the wrong-version launches and was repaired; obsolete common/Desktop shortcuts and old release files are archived in Documents/Hadron Desktop Archive/2026-11-09. The development checkout remains in Hadron-Harness for maintenance and is not the normal app launcher.

Latest development-profile work was handed over after verifying all installed logical rows were an unchanged subset, with both profiles backed up. The installed profile now has 3 projects, 54 conversations including bin entries, and 149 messages. Existing messages and parent links remained identical across the actual 0.4.14-to-0.4.15 upgrade. Andromeda_profitability already contained separate A and B references plus a second A copy; no copy was overwritten. No credentials or account stores were transferred, and original Graviton is untouched.

Copy into project now has a direct New project button and deferred name-field focus, plus Add more chats for up to 20 separate reference chats in one destination. Batch copies are atomic and retry-safe; the confirmation lists each copied chat. Help is updated. The initial inability to type was not reproduced after explicitly clicking the field; native keyboard tests now check focus/typing after choosing a destination as well as the direct-button route.

Desktop USB folder: C:/Users/rajka/Desktop/Hadron Release 0.4.15. Installer bytes 370844103, SHA-256 9a9915a08b291fa16dc280abbaa2e671012ceefc703cc10bcf9bc25d6c26db52. Source revision ee8cee4bec44ac9e779bc9894dffb5281dcac772; source ZIP SHA-256 6263d93e35f5698681368b337588cb18e2f7f00b6de5992a2ace5ebbc996d345. The folder contains the installer, source/notices, current checklist and checksums, with no nested old installer. The standalone duplicate installer was not put back on Desktop.

Passed this change: 9 context-copy tests, production renderer/main/mobile builds and typechecks, native desktop regression using real keyboard/mouse input and multi-chat copy assertions, packaged 0.4.15 startup, and actual installed upgrade/archive equality/history preservation. Evidence: validation/revision115/README.md. No new paid inference was needed.

Pending functional gap: folder search is currently available only in Build a project. Independent jobs and Work together still accept Add files; neither has an Add folder button. Next design/implementation must give each job an explicit read-only folder grant, reuse bounded list/search/read and lightweight helper access within that root, show activity, isolate A/B permissions, and expire access on restart; collaboration reviews must identify supplied folder evidence. Do not claim this is already delivered. Mac remains deferred. Fresh-PC acceptance, publisher permissions and signing remain open; the private-testing installer is unsigned.

Older sections below are historical.

---

# Windows 0.4.14 delivered and installed â€” 9 November 2026

The normal Hadron Desktop shortcut now opens the installed 0.4.14 application. Saved history was preserved exactly, with verified private recovery backups. The current installer is C:/Users/rajka/Desktop/Hadron-Harness-0.4.14-win-x64.exe. The USB-ready folder is C:/Users/rajka/Desktop/Hadron Release 0.4.14 and includes the matching source, checksums, instructions and separate-PC checklist.

Installer: 370850039 bytes; SHA-256 188d3e6517ef64421d2963cf813bc7e9b11e5c2a768f4dd548394d1173f753fe.
Source: Hadron-Harness-0.4.14-source.zip; revision b4e819e857634976c04224d0ce7a9f423c5e0dee; SHA-256 afe624a6b2bafb4b4551ac0d5f925e16ebca6f871f108579efcefdec3d15fd30.

New: portable chat backup/import in Settings â†’ Saved data; safe Edit question / Regenerate answer drafts; whole-agent-conversation bin controls; updated Help. The existing 30-day bin policy remains. Source revision 8ac92be includes the installer-path backport; b4e819e adds acceptance tooling only.

The isolated 0.4.13 installer checks passed but actual Desktop launches crashed in NSIS System.dll. That package was withdrawn. The 0.4.14 upstream-backed folder-detection fix passed 50 fresh-path launches, default-mode Desktop install/repair/recovery/uninstall, an in-use refusal without termination, and actual installation into the userâ€™s normal program folder with unchanged chats. This was not merely another portable-copy fallback.

Passed: 41 focused tests, full production builds/typecheck, native branch/archive and broad chat regressions, packaged startup, and an additional 18-request real mixed-provider memory run. Results and limits: validation/revision114/README.md and its JSON receipts. The installer is unsigned. Fresh-PC confirmation and publisher permissions/signing remain external release checks; Mac is not started. The original application and development account profile were not changed. Reconnect providers in the packaged application if prompted; account credentials were not copied.

This section is the current checkpoint. Older sections below are historical.

---

# Release 0.4.12 delivered - 8 November 2026

Verified Desktop installer: Hadron-Harness-0.4.12-win-x64.exe (370839796 bytes).
SHA-256: 05deca65e4c3e57fa6196e664ec3a7bfbe73e2304f900d0c90a8430ee573506c
Source archive revision: 7cdb9c0d675687732d90a02cdc9c1945d9291c72; SHA-256: dcdfb2741c43dedb377e1cf17d39dbf785ca4fa090e23cb0004c029a454f427e.

Saved agent histories now open in bounded pages beyond the previous 256-job / 128-proposal rejection. Agent trees -> All workspace chats offers More saved chats and First page, with loading status. Selected ancestry remains visible and complete. Large answers reduce the page size; browsing does not start an AI request. Help explains the controls. Individual branch/context limits remain separate.

Passed: 40 focused service/HTTP/renderer tests; production renderer/main/mobile builds; actual desktop paging and full branching/shared-review/sidebar/project-copy/bin/palette regressions; final packaged startup with matching diagnostic trace and unchanged sign-in registration. The Windows native installation comparison passed install/repair, backup/recovery, interrupted-helper non-replay, saved messages and uninstall. The 0.4.11 -> 0.4.12 native upgrade passed with both saved messages retained and original shortcuts restored. These are existing-host checks, not fresh-Windows acceptance.

Direct Node installer launches still returned 0xC0000005; those failures remain recorded, alongside successful normal Windows launches. This release does not claim their underlying cause is fixed. Investigation and exact results: validation/revision112/INSTALLER_INVESTIGATION.md and artifacts.json. The source archive adds acceptance tooling after the product build cbd2bda; bundled application code is unchanged by those later records.

The Desktop USB checklist and distribution instructions are updated. Original Graviton and personal profiles were untouched; the user's running Hadron was not forcibly closed. Remaining work is tracked in REMAINING_WORK.md and TEST_FIXES_AND_RESEARCH.md.

---

# Release 0.4.11 delivered â€” 8 November 2026



The verified installer is on Desktop: Hadron-Harness-0.4.11-win-x64.exe (370851431 bytes).

SHA-256: 381ce0feb9ba2070b7429f6f499980ba9874d958f2cf8675edf59d7e41cd98d0

Corresponding source archive revision: 75933c1df6426373d19738b7aef9c0a0ebc8a366; SHA-256: 3ffcca09af0a10f7649ff585ba3d543ad13e25cb45ced948a3bce170c8ca3fdd.



The exact final installer passed installation, repair installation, saved-message preservation, backup/recovery after simulated corruption, interrupted-helper non-replay and uninstall. Original shortcuts were restored. Final packaged startup and desktop fixtures also confirm that private test launches preserve the sign-in URL handler. These checks used this existing Windows computer, not a fresh system. The intermittent earlier NSIS baseline crash remains unresolved; the repeated upgrade pass and failed attempt are both retained. Full evidence: validation/revision111/artifacts.json and installer-final-result.json.



The Desktop test checklist is updated. The running user app was not closed. Large agent-history pagination is the next implementation item.



---





Diagnostic isolation follow-up: code inspection found that diagnostic and desktop fixture launches still called setAsDefaultProtocolClient. These private test profiles now skip global OAuth-protocol registration. Both desktop and packaged checkers take read-only before/after snapshots of Hadron's own URL-handler registration, persisting equality only; the actual command is not exported. The final 40-request desktop regression and packaged startup pass with signInProtocolPreserved=true. Normal Hadron launches retain their normal protocol registration. The final program was rebuilt and repackaged with this guard; exact final installer acceptance is recorded separately.



Installer evidence: the initial 0.4.10 baseline invocation exited 0xC0000005 before installing. Direct 0.4.11 install/reinstall/backup-recovery/uninstall passed; an explicit repeated 0.4.10 -> 0.4.11 upgrade also passed with both saved messages preserved and original shortcuts restored. Retain the failed attempt as an unresolved intermittent NSIS launch problem, not a successful first attempt or a root-cause fix. Windows event/WER lookups produced no matching crash details in this pass. The final diagnostic-isolation candidate uses the same installer configuration; its final installer check is separate.



# Revision 111 - startup checkpoints and truthful saved-session status (8 November 2026)



Windows preview 0.4.11 fixes the Automatic conversation saved dropdown retaining an old running status after live polling has paused or finished the selected session. The desktop fixture checks that the saved option agrees with the actual paused state.



A lightweight diagnostic bootstrap now runs before the normal host bootstrap. In an explicit private --hadron-diagnose profile only, it records bounded, atomic startup checkpoints with a unique invocation ID: bootstrap/profile/main, instance lock, app ready, server ready, window/renderer load and terminal diagnostic state. Known startup/renderer failures and an early normal quit produce a matching failure report. Normal application launches do not enable this recorder or change their profile.



Abrupt Electron exits can bypass JavaScript exit/quit callbacks: a native test establishes this. The durable last checkpoint still remains, and the diagnostic launchers preserve the exit code and last stage when a complete report is absent. A fresh result must match the invocation trace; old success reports are not sufficient. Portable ZIPs now include startup-trace.json alongside the existing allowlisted reports/screenshots, never an account store, normal chat database or raw process log. This improves future diagnosis; it does not establish or fix the cause of the earlier unexplained startup exit or old NSIS crashes.



The Windows worker build now reuses an existing binary only when source, compiler, build recipe and binary hashes all match its manifest. This avoids rewriting an unchanged executable while it is in use. Changed builds still require compilation and never kill an active worker to gain access. The existing manifest schema stays compatible with the protected runtime. Actual Windows worker containment tests passed after the change.



Validation: four focused recorder tests; native Electron checks for abrupt exit, early quit, simulated lock refusal and successful completion; renderer/main/mobile typechecks and builds; actual desktop 40-budgeted-request memory/injection/Pause/Stop/sidebar regression and truthful saved-state label. The first native test harness incorrectly awaited app readiness at module top level; corrected to a nonblocking readiness callback before acceptance. An initial build tried to overwrite a worker still used by this pass's live test and failed; after verified reuse and the live worker's clean join, the successful build completed. Failed attempts are not counted as product passes.



A longer standalone real-account scheduler test passed 36 requests: 31 conversational replies plus five memory summaries, using ChatGPT Luna and Claude Haiku. The handover marker/rollback requirement survived, latest replies used memory, every original reply was retained, and workers ended at the chosen budget. This passes the earlier 27-reply count, but uses deliberately short checklist replies; it is not an unlimited-service or maximum-context stress claim. Prior synthetic large-history tests cover bounded long ancestry. No personal project files or original Graviton application/profile were modified.



Packaged-startup, final installer/source hashes and upgrade results are appended here once complete. The broader fresh-Windows checklist and public redistribution/signing qualifications remain open; Mac/remote work stays deferred.



---

# Release 0.4.10 delivery - 8 November 2026



Verified Desktop installer: C:\Users\rajka\Desktop\Hadron-Harness-0.4.10-win-x64.exe

Installer: 370841253 bytes; SHA-256 7e2258dd5dded50bc068d2928a6188b96ca9494129d5955413bffb92f3c96200

Corresponding source: distribution/Hadron-Harness-0.4.10-source.zip; 8081733 bytes; SHA-256 5f9509ee7257c081f4383070a4979f37d0d50aa1d319f8d53c2fd420ffb5c199

Binary build revision 0efaad43502c22811f6f35df35713ce0724abf91; source archive revision 03dae56 adds the completed acceptance scripts/records without changing the bundled program. Source archive entry hashes and ZIP integrity passed.



Conversation compaction and preserved originals, real ChatGPT/Claude memory and second-opinion checks, real mixed-provider task-list fix with three passing Node tests, and real Windows upgrade/recovery passed. Full evidence: validation/revision110. Current unresolved work: REMAINING_WORK.md and TEST_FIXES_AND_RESEARCH.md. Startup reliability and fresh-PC/licensing qualifications remain explicitly open. Research notes: RESEARCH_FOLLOWUPS.md.



---





Final release checks: packaged 0.4.10 startup passed with zero model requests. Actual 0.4.9 installation, same-version reinstall, 0.4.9 -> 0.4.10 upgrade, two saved messages retained, SQLite backup/restore after simulated corruption, interrupted helper not replayed, uninstall and original shortcut restoration all passed on this existing Windows host. This is not fresh-Windows acceptance.



The portable-report script passed and its ZIP contains only the five allowlisted report/screenshot files. One earlier diagnostic invocation exited without a report; a repeat passed. Its cause is unconfirmed and is retained as an outstanding startup reliability observation. The script now exports a failure manifest if a diagnostic exits without producing a report.



Installer and corresponding source package are built and checksummed; the verified installer is on Desktop and in distribution/clean-pc-test. Binary build revision: 0efaad43502c22811f6f35df35713ce0724abf91. Exact sizes/hashes are in validation/revision110/artifacts.json. Fully quit/reopen the development shortcut for new code; an installed copy needs the new installer. The running user app was not forcibly closed.



# Revision 110 - durable conversation compaction (8 November 2026)



Windows preview 0.4.10 adds saved AI memory for Automatic conversation. After five older completed replies accumulate (keeping two recent replies in full), the scheduler reserves a normal durable request to summarise them. Large history triggers smaller batches sooner. The full transcript is unchanged. Memory carries source reply ranges, is labelled as a lossy AI summary, and is included with recent replies in later prompts. Original goal and user messages remain explicit. A summary can omit details; it is not independent verification.



Memory generation uses the existing bound provider worker lifecycle, request/time budgets, cancellation and join requirements. It has a separate visible request kind and a compaction working indicator. Saving the completed summary and advancing memory is atomic. Failed/interrupted summaries do not replace earlier memory or become peer replies; no ambiguous request is automatically replayed. Cold continuation inherits saved memory and preserves the correct speaker. The full originals remain available in transcript/history. The limit is now labelled Maximum requests (including summaries).



Known runtime errors are mapped to redacted context-limit, rate-limit, authentication, timeout, connection or service-unavailable categories; unknown failures remain unknown. The existing narrow, bounded automatic retry for explicit ChatGPT 429/503 rejections is retained. A conservative lexical-overlap check pauses long, strongly repetitive exchanges; it does not claim to understand task completion or detect all semantic repetition. A new user direction can be added before Resume.



Validation: 25 focused service tests pass, including 100 budgeted requests, bounded large-ancestry compaction, early size triggers, durable continuation, failed summary preservation and Stop during compaction. Production renderer/main/mobile builds pass. The actual Electron fixture passes 40 budgeted synthetic requests, visible memory, full transcript retention, user injection, Pause/Stop and sidebar navigation. A separate real-account check made exactly nine requests using ChatGPT Luna and Claude Haiku: eight replies and one summary. The summary preserved the test marker and rollback constraint; the next reply received the saved memory and two recent replies. This standalone real-engine adapter uses controlled run bindings; the Electron fixture covers full desktop run-service bindings. It does not establish that the other-PC failure was definitely context exhaustion, or prove unlimited provider reliability.



The separate-PC diagnostic now exports only startup JSON, Windows version information, diagnostic screenshots and executable identity into a ZIP under the test checklist's Results folder. It does not bundle the profile, chats, databases, logs or account stores. The installer fixture accepts an explicit baseline so the current release can be upgraded from 0.4.9 without depending on the intermittently crashing older baseline.



Cold-reopen, packaged startup and install/upgrade results are recorded in this folder when completed. Earlier licence/signing qualifications and incomplete full fresh-PC checklist acceptance remain. Mac/remote work stays deferred. No original Graviton application/profile was modified.



---

# Current build checkpoint - revision 109, 8 November 2026



Windows preview 0.4.9 fixes mouse-wheel scrolling in Hadron Settings. The previous page was taller than its hidden-overflow app shell without owning a scroll area; section links could move the hidden shell while the wheel could not recover it. Settings now owns a bounded, keyboard-focusable scrolling region with a visible scrollbar. The header, section buttons, Back to workspace and new Back to top stay outside the scrolling content. Section jumps scroll only that content. A palette-aware solid Settings backdrop keeps labels readable.



The startup logo now has the exact text "Where AI's Collide" directly below it. The four-second minimum display remains. How to use Hadron and the separate-PC checklist explain the updated behaviour.



Passed: production renderer/main/mobile typechecks and builds; actual Chromium mouse-wheel down/up, visible scrollbar, persistent navigation, Setup/Appearance jumps, keyboard End and Back to top in a resized 1100x700 window with font/background options expanded; entry-logo/tagline positioning and a 4037 ms startup transition; final packaged 0.4.9 startup/native bridge/Settings scroll checks. Zero real provider requests. The clean-PC test on the user's other computer, full installed upgrade and real-account checks were not repeated here. Existing preview/licensing qualifications remain.



The final installer was copied to C:\Users\rajka\Desktop\Hadron-Harness-0.4.9-win-x64.exe, distribution and the clean-PC kit, with matching SHA-256 checks. A small Hadron-Test-Checklist folder is on the Desktop alongside it. The source archive is refreshed from revision 89717ca0d00ebe24bbc5d9abe418a65fe879081b. The user's running development app was not closed, nor were any personal profile rows or original application files modified.



Hadron-Harness-0.4.9-win-x64.exe: 370850358 bytes; SHA-256 20b247a4de25a9b9748cf4cf9588ce77a1db3e46611913d84598d178d192fe7d

Hadron-Harness-0.4.9-source.zip: 8063005 bytes; SHA-256 521c44bf82cb04347e17011739f785384302b4497581a04a6cec443a928e4771

---


Diagnostic isolation follow-up: code inspection found that diagnostic and desktop fixture launches still called setAsDefaultProtocolClient. These private test profiles now skip global OAuth-protocol registration. Both desktop and packaged checkers take read-only before/after snapshots of Hadron's own URL-handler registration, persisting equality only; the actual command is not exported. The final 40-request desktop regression and packaged startup pass with signInProtocolPreserved=true. Normal Hadron launches retain their normal protocol registration. The final program was rebuilt and repackaged with this guard; exact final installer acceptance is recorded separately.

Installer evidence: the initial 0.4.10 baseline invocation exited 0xC0000005 before installing. Direct 0.4.11 install/reinstall/backup-recovery/uninstall passed; an explicit repeated 0.4.10 -> 0.4.11 upgrade also passed with both saved messages preserved and original shortcuts restored. Retain the failed attempt as an unresolved intermittent NSIS launch problem, not a successful first attempt or a root-cause fix. Windows event/WER lookups produced no matching crash details in this pass. The final diagnostic-isolation candidate uses the same installer configuration; its final installer check is separate.


# Revision 111 - startup checkpoints and truthful saved-session status (8 November 2026)

Windows preview 0.4.11 fixes the Automatic conversation saved dropdown retaining an old running status after live polling has paused or finished the selected session. The desktop fixture checks that the saved option agrees with the actual paused state.

A lightweight diagnostic bootstrap now runs before the normal host bootstrap. In an explicit private --hadron-diagnose profile only, it records bounded, atomic startup checkpoints with a unique invocation ID: bootstrap/profile/main, instance lock, app ready, server ready, window/renderer load and terminal diagnostic state. Known startup/renderer failures and an early normal quit produce a matching failure report. Normal application launches do not enable this recorder or change their profile.

Abrupt Electron exits can bypass JavaScript exit/quit callbacks: a native test establishes this. The durable last checkpoint still remains, and the diagnostic launchers preserve the exit code and last stage when a complete report is absent. A fresh result must match the invocation trace; old success reports are not sufficient. Portable ZIPs now include startup-trace.json alongside the existing allowlisted reports/screenshots, never an account store, normal chat database or raw process log. This improves future diagnosis; it does not establish or fix the cause of the earlier unexplained startup exit or old NSIS crashes.

The Windows worker build now reuses an existing binary only when source, compiler, build recipe and binary hashes all match its manifest. This avoids rewriting an unchanged executable while it is in use. Changed builds still require compilation and never kill an active worker to gain access. The existing manifest schema stays compatible with the protected runtime. Actual Windows worker containment tests passed after the change.

Validation: four focused recorder tests; native Electron checks for abrupt exit, early quit, simulated lock refusal and successful completion; renderer/main/mobile typechecks and builds; actual desktop 40-budgeted-request memory/injection/Pause/Stop/sidebar regression and truthful saved-state label. The first native test harness incorrectly awaited app readiness at module top level; corrected to a nonblocking readiness callback before acceptance. An initial build tried to overwrite a worker still used by this pass's live test and failed; after verified reuse and the live worker's clean join, the successful build completed. Failed attempts are not counted as product passes.

A longer standalone real-account scheduler test passed 36 requests: 31 conversational replies plus five memory summaries, using ChatGPT Luna and Claude Haiku. The handover marker/rollback requirement survived, latest replies used memory, every original reply was retained, and workers ended at the chosen budget. This passes the earlier 27-reply count, but uses deliberately short checklist replies; it is not an unlimited-service or maximum-context stress claim. Prior synthetic large-history tests cover bounded long ancestry. No personal project files or original Graviton application/profile were modified.

Packaged-startup, final installer/source hashes and upgrade results are appended here once complete. The broader fresh-Windows checklist and public redistribution/signing qualifications remain open; Mac/remote work stays deferred.


---

# Release 0.4.10 delivery - 8 November 2026

Verified Desktop installer: C:\Users\rajka\Desktop\Hadron-Harness-0.4.10-win-x64.exe
Installer: 370841253 bytes; SHA-256 7e2258dd5dded50bc068d2928a6188b96ca9494129d5955413bffb92f3c96200
Corresponding source: distribution/Hadron-Harness-0.4.10-source.zip; 8081733 bytes; SHA-256 5f9509ee7257c081f4383070a4979f37d0d50aa1d319f8d53c2fd420ffb5c199
Binary build revision 0efaad43502c22811f6f35df35713ce0724abf91; source archive revision 03dae56 adds the completed acceptance scripts/records without changing the bundled program. Source archive entry hashes and ZIP integrity passed.

Conversation compaction and preserved originals, real ChatGPT/Claude memory and second-opinion checks, real mixed-provider task-list fix with three passing Node tests, and real Windows upgrade/recovery passed. Full evidence: validation/revision110. Current unresolved work: REMAINING_WORK.md and TEST_FIXES_AND_RESEARCH.md. Startup reliability and fresh-PC/licensing qualifications remain explicitly open. Research notes: RESEARCH_FOLLOWUPS.md.

---



Final release checks: packaged 0.4.10 startup passed with zero model requests. Actual 0.4.9 installation, same-version reinstall, 0.4.9 -> 0.4.10 upgrade, two saved messages retained, SQLite backup/restore after simulated corruption, interrupted helper not replayed, uninstall and original shortcut restoration all passed on this existing Windows host. This is not fresh-Windows acceptance.

The portable-report script passed and its ZIP contains only the five allowlisted report/screenshot files. One earlier diagnostic invocation exited without a report; a repeat passed. Its cause is unconfirmed and is retained as an outstanding startup reliability observation. The script now exports a failure manifest if a diagnostic exits without producing a report.

Installer and corresponding source package are built and checksummed; the verified installer is on Desktop and in distribution/clean-pc-test. Binary build revision: 0efaad43502c22811f6f35df35713ce0724abf91. Exact sizes/hashes are in validation/revision110/artifacts.json. Fully quit/reopen the development shortcut for new code; an installed copy needs the new installer. The running user app was not forcibly closed.


# Revision 110 - durable conversation compaction (8 November 2026)

Windows preview 0.4.10 adds saved AI memory for Automatic conversation. After five older completed replies accumulate (keeping two recent replies in full), the scheduler reserves a normal durable request to summarise them. Large history triggers smaller batches sooner. The full transcript is unchanged. Memory carries source reply ranges, is labelled as a lossy AI summary, and is included with recent replies in later prompts. Original goal and user messages remain explicit. A summary can omit details; it is not independent verification.

Memory generation uses the existing bound provider worker lifecycle, request/time budgets, cancellation and join requirements. It has a separate visible request kind and a compaction working indicator. Saving the completed summary and advancing memory is atomic. Failed/interrupted summaries do not replace earlier memory or become peer replies; no ambiguous request is automatically replayed. Cold continuation inherits saved memory and preserves the correct speaker. The full originals remain available in transcript/history. The limit is now labelled Maximum requests (including summaries).

Known runtime errors are mapped to redacted context-limit, rate-limit, authentication, timeout, connection or service-unavailable categories; unknown failures remain unknown. The existing narrow, bounded automatic retry for explicit ChatGPT 429/503 rejections is retained. A conservative lexical-overlap check pauses long, strongly repetitive exchanges; it does not claim to understand task completion or detect all semantic repetition. A new user direction can be added before Resume.

Validation: 25 focused service tests pass, including 100 budgeted requests, bounded large-ancestry compaction, early size triggers, durable continuation, failed summary preservation and Stop during compaction. Production renderer/main/mobile builds pass. The actual Electron fixture passes 40 budgeted synthetic requests, visible memory, full transcript retention, user injection, Pause/Stop and sidebar navigation. A separate real-account check made exactly nine requests using ChatGPT Luna and Claude Haiku: eight replies and one summary. The summary preserved the test marker and rollback constraint; the next reply received the saved memory and two recent replies. This standalone real-engine adapter uses controlled run bindings; the Electron fixture covers full desktop run-service bindings. It does not establish that the other-PC failure was definitely context exhaustion, or prove unlimited provider reliability.

The separate-PC diagnostic now exports only startup JSON, Windows version information, diagnostic screenshots and executable identity into a ZIP under the test checklist's Results folder. It does not bundle the profile, chats, databases, logs or account stores. The installer fixture accepts an explicit baseline so the current release can be upgraded from 0.4.9 without depending on the intermittently crashing older baseline.

Cold-reopen, packaged startup and install/upgrade results are recorded in this folder when completed. Earlier licence/signing qualifications and incomplete full fresh-PC checklist acceptance remain. Mac/remote work stays deferred. No original Graviton application/profile was modified.


---

# Revision 109 - Settings scrolling, startup tagline and Desktop installer (2026-11-08)

Windows preview 0.4.9 fixes mouse-wheel scrolling in Hadron Settings. The previous page was taller than its hidden-overflow app shell without owning a scroll area; section links could move the hidden shell while the wheel could not recover it. Settings now owns a bounded, keyboard-focusable scrolling region with a visible scrollbar. The header, section buttons, Back to workspace and new Back to top stay outside the scrolling content. Section jumps scroll only that content. A palette-aware solid Settings backdrop keeps labels readable.

The startup logo now has the exact text "Where AI's Collide" directly below it. The four-second minimum display remains. How to use Hadron and the separate-PC checklist explain the updated behaviour.

Passed: production renderer/main/mobile typechecks and builds; actual Chromium mouse-wheel down/up, visible scrollbar, persistent navigation, Setup/Appearance jumps, keyboard End and Back to top in a resized 1100x700 window with font/background options expanded; entry-logo/tagline positioning and a 4037 ms startup transition; final packaged 0.4.9 startup/native bridge/Settings scroll checks. Zero real provider requests. The clean-PC test on the user's other computer, full installed upgrade and real-account checks were not repeated here. Existing preview/licensing qualifications remain.

The final installer was copied to C:\Users\rajka\Desktop\Hadron-Harness-0.4.9-win-x64.exe, distribution and the clean-PC kit, with matching SHA-256 checks. A small Hadron-Test-Checklist folder is on the Desktop alongside it. The source archive is refreshed from revision 89717ca0d00ebe24bbc5d9abe418a65fe879081b. The user's running development app was not closed, nor were any personal profile rows or original application files modified.

Hadron-Harness-0.4.9-win-x64.exe: 370850358 bytes; SHA-256 20b247a4de25a9b9748cf4cf9588ce77a1db3e46611913d84598d178d192fe7d
Hadron-Harness-0.4.9-source.zip: 8063005 bytes; SHA-256 521c44bf82cb04347e17011739f785384302b4497581a04a6cec443a928e4771

# Revision 108 - Hadron Settings and quick second opinions (2026-11-08)

Windows preview 0.4.8 replaces inherited desktop Settings with five actual Hadron groups: Appearance, Connections, Agents and tools, Saved data, and Setup. Inapplicable Chat/Agent prompt modes, legacy providers/defaults, memory/LM Studio, context/timeouts, HTML cache, browser DevTools, remote access and ownership migration controls are absent. The legacy component never mounts in Hadron. Actual subscription controls, bounded helper preference, tool library, optional secure Brave Search key, 30-day Recycle Bin and local setup checks remain. No stored accounts, preferences or chats were deleted.

Appearance groups palette, light/dark/system mode, automatic/high-contrast/custom workspace text colours, fonts and backgrounds. The right-pane palette dropdown is removed. Display mode now follows subsequent system changes. Uploading a video selects video mode; resetting restores actual backdrop colours; asynchronous gallery removals are awaited and failures surfaced. The inherited giant theme editor for unused widgets is not exposed. Detailed decisions: SETTINGS_REVIEW.md.

Independent jobs now offer Get a second opinion beside a completed answer. A modal asks the other agent for a brief text evaluation, shows a working indicator, saves it separately and closes back to the original agent without changing its draft or branch. Opening/reopening does not dispatch inference; review recovery identities are separate from the other agent's normal job. Only a bounded, explicitly excerpted text snapshot is shared; no sibling chats, attached files or tool/folder authority. This is not independent verification or an instruction to implement changes.

Passed: 14 focused renderer/controller tests; renderer/main/mobile typechecks and production builds; a native Settings audit including palette/text/display persistence, actual helper preference, library read, secure-key status/form without secret writes, 30-day bin, setup, font validation/application and backdrop reset; a separate actual modal test with two synthetic requests confirming waiting status, original draft/branch retention and no resend on reopen; packaged 0.4.8 startup/Settings/native-bridge checks. Paid provider calls, live search/credential writes, full installed-upgrade and separate clean-PC testing were not repeated. Earlier release qualifications remain.

Installer, source archive, How to use Hadron and clean-PC kit are updated. Source revision: 59192e78d3d65ae74346443a3cdc0bb2e2d3fac3. Tests used private fixture profiles; the user's app was not forcibly closed. Completely quit and reopen the development shortcut, or install the new executable for an installed copy.

Hadron-Harness-0.4.8-win-x64.exe: 370850170 bytes; SHA-256 f99872774da2e49515b9dc26846d22124906e18350cf5a3bb1e2665083283205
Hadron-Harness-0.4.8-source.zip: 8059610 bytes; SHA-256 1f2748a1009ef370beb2ab5f3498d36c8e5915e562c580875d44fdabc9b2bc0a

# Revision 107 - historical saved chat reopening (2026-11-08)

Windows preview 0.4.7 fixes older sidebar proposal chats failing to reopen when their original agent-session records are absent. The saved messages remain available and now open in Main chat with a historical-session notice. Existing intact session/branch navigation is retained; old jobs are never recreated or replayed.

A read-only check of the Hadron development profile accepted all 48 conversations: 34 normal and 14 historical-only, zero failed. No personal chat rows were modified. Root cause was the reopening code requiring an old session ledger even to read retained owned messages. Hash/owner checks and denials for foreign, forged or unfinished records remain.

Passed: 3 focused server authorization/history tests, 8 client tests, production renderer/main/typechecks, actual native desktop missing-ledger history display in the left chat pane with zero model requests, and final packaged 0.4.7 startup with native IPC/palette checks. The unrelated broad synthetic job run timed out in its early Clarify A flow and was not counted as passing. Clean-PC/full installed-upgrade checks were not repeated. Existing release qualifications remain.

Installer, source archive, hashes and test-pack executable are refreshed. Source revision: 56c27328f55a25db3794a69072b6a3970869dc66. Completely quit and reopen the development shortcut; for the installed application use the new installer. No user data migration or original Graviton changes. Unsigned-preview/licensing qualifications remain.

Hadron-Harness-0.4.7-win-x64.exe: 370837122 bytes; SHA-256 e349b8ee540e304adb9415a56d9e4fb4c88ca6b599c2fcd0810c11e2d2005a33
Hadron-Harness-0.4.7-source.zip: 8038933 bytes; SHA-256 624c9d45cec36659ba824b024d14e0b11ffb688ed809650fd90aa940c0fad5c6

---

# Revision 106 - new-project copy, recycle bin and colour palettes (2026-11-08)

Windows preview 0.4.6 adds Create new project to Copy into project, a recoverable Hadron Recycle Bin for local projects/chats, and four additional Hadron colour palettes. Source revision: 7714b5a679a56536c9d9ddedfddfad915bdad7e0. Local Git only.

Copying can create a named local project and reference conversation atomically; failures roll back and matching retries do not duplicate it. The original stays saved, and copying starts no AI request. Help and the separate-PC checklist explain the option.

Deleting a local sidebar project/chat now moves it to Hadron's Recycle Bin for 30 days. Restore is available in the expanded left Projects pane. Project restoration preserves chats; separately deleted chats stay in the bin. Duplicate deletes do not extend retention. Expired items cannot be restored. Cleanup runs at startup, hourly and on bin list/restore; if Hadron is closed, expiry is processed when it next starts. Normal lists/searches exclude recycled items, and startup does not reopen them. External folder files are unaffected. This is not secure erasure of historical diagnostics or backups; previously permanent deletions cannot be reconstructed by this feature.

Hadron colours is available in the right-pane header and Settings theme controls: Hadron Violet, Cream & Honey, Cocoa & Caramel, Rose Red, Ocean Blue. Palettes persist locally and affect shared pane/button tokens, with matching dark surfaces. Selecting an advanced custom theme clears the palette override; old theme files remain available. How to use Hadron explains both colours and recovery.

Passed: 10 focused storage/retention tests and 8 renderer tests, Electron/mobile typechecks, renderer/main production builds, full actual desktop fixture for copy/new-project/restore/colours and existing agent branches/reviews/history, and final packaged 0.4.6 startup with actual recycle-bin IPC and five palette options. All provider transport was synthetic; zero paid requests. No personal project folders, accounts, chats or original Graviton were changed by validation. Full clean-PC/installed-upgrade checks were not repeated; prior qualifications remain.

Installer, source archive, hashes and clean-PC pack are refreshed. Completely quit/reopen the development shortcut, or install the new .exe for the installed release. A renderer refresh alone cannot replace the updated host/preload. Installed and development profiles remain separate. Unsigned-preview/licensing qualifications remain.

Hadron-Harness-0.4.6-win-x64.exe: 370837583 bytes; SHA-256 5858e44d56108d17540e18db39b3439bd0b6ceb8485781cab6be7a3bb1762856
Hadron-Harness-0.4.6-source.zip: 8036188 bytes; SHA-256 cb9a697361cfa4a8a93dbace98f974a8fc73be2b29c88a0a9c10a6956354dc2b

---

# Revision 105 - project conclusion and workflow handoffs (2026-11-08)

Windows preview 0.4.5 adds Project conclusion at the top of the project result and a matching middle-pane shortcut. It shows the saved goal, Agent A recommendation, Agent B review, actual file/check states and next step. It distinguishes reviewed proposals from applied changes, passing checks and user acceptance.

Continue in another workflow creates an editable draft for Work together or either independent agent. Main chat appends to its existing draft/branch. Only bounded summary text crosses modes; no files, folder grants, tools or approvals transfer. Existing unsent agent drafts require confirmation; active/uncertain jobs retain their admission guards. Nothing sends until the user presses Start or Send. The original proposal stays saved. Help and PROJECT_CONCLUSIONS.md explain the flow.

Passed: seven focused renderer tests, Electron/mobile typechecks, production renderer/main builds, full desktop four-destination handoff/history/retry/source/monitor fixture, and final packaged 0.4.5 native/provider startup with actual milestone IPC. Synthetic provider transport only; zero paid requests. Test fixture form changes now flush before Prepare to avoid a timing race; two concurrent-packaging runs had timed out at Stop before this fixture adjustment. Personal projects/profiles and original Graviton were untouched.

Installer and source package are refreshed. Source revision: c61f03d36eff924fa06091c06c7ec4816b579e9f. No fresh installed-upgrade or separate clean-PC run was claimed for this renderer change; prior qualifications, unsigned-preview status and licensing qualifications remain. Completely quit and reopen the development shortcut for the new UI, or install the updated .exe for the installed release. The two Hadron profiles remain separate.

Hadron-Harness-0.4.5-win-x64.exe: 370843419 bytes; SHA-256 dc20ffb76b6fc0ebca162fdb78fc3a0f7cd9b2ae232612e89953b253b3ac5493
Hadron-Harness-0.4.5-source.zip: 8022722 bytes; SHA-256 ccbdf850c4d051546aae7db9638e1a46a24a9701cf68666c890329269b1b4213


---

## Revision104 - milestone desktop bridge fix (2026-11-08)

Windows preview 0.4.4 fixes the reported we.milestones is not a function error. Source revision: 8257110e45d648b698bd865d0e89430ac46e0240. Local Git only.

Root cause: electron/preload.ts omitted milestones, accept and nextMilestone, although the renderer/shared API and host handlers already used them. Added the three IPC forwards and a static satisfies ProjectDraftApi check so future omissions fail Electron typechecking. A compiled-real-preload regression checks method availability and exact IPC arguments. The project screen reports a clear full-restart instruction when an old bridge remains loaded.

Passed: regression test, Electron/mobile typechecks, renderer/main builds, actual desktop folder search/read/review using real milestone IPC, final packaged 0.4.4 native/provider checks and actual milestone-list IPC. Packaged report requires projectBridgeReady=true. New tests used synthetic model transport with zero paid requests. No personal chats, project files, credentials or original Graviton were changed.

Installer/source are built and checksummed; clean-PC and version-upgrade reliability qualifications remain as recorded in revision103. This hotfix rechecked the final unpacked packaged application, not a new full installed upgrade cycle. Prior 0.4.3 install/reinstall/recovery evidence remains available.

Hadron-Harness-0.4.4-win-x64.exe: 370831551 bytes; SHA-256 8e29c2bb39c0cadb7bdf05a77b9efbe9eecf46cf8efb88a367a56f14ce8ba5b0
Hadron-Harness-0.4.4-source.zip: 8014680 bytes; SHA-256 e95a947b70d1d7d478d3783bf4198b533b96d602f2ff9b290f7c3618eaea0a63

Quit Hadron completely and reopen to load the new preload; refreshing the renderer alone cannot replace it. The 0.4.4 installer and separate-PC test pack are refreshed. Installed and development profiles remain separate. Existing licensing/signing qualifications remain.

---
## Revision103 - folder search and lightweight scanning helpers (2026-11-08)

Windows preview 0.4.3 adds folder search and same-provider lightweight scanning helpers. Source revision: 2b08b082c2fedaa093f5c264d6547fdf2397733c. Local Git only.

Build a project -> Choose project folder -> leave folder search enabled -> select A/B providers/models -> describe goal/plan/deliverables -> Prepare proposal. Individual source-file picks are optional hints. Agent A can recursively search/list/read relevant files and use helper_search/helper_read for bounded lightweight analysis; Agent B independently reviews the frozen original files and exact changes. The folder is used in place, not copied. Existing file replacement requires a frozen read, not merely a search hit. File writes and tests still require the existing approvals.

Project folder activity is visible on the left, including Relevant files found. Help describes the new mode. Existing monitor close/reopen and project retry controls remain.

Limits: each search scans up to 2000 entries / 100 content files / 8 MiB with bounded matches; reports truncation and skips generated/dependency folders, links and common credentials. Narrow tasks/subfolders when needed. Cumulative frozen context remains 20 files / 128 KiB. Folder proposals/reviews allow up to 18 parent requests plus two Agent A lightweight helpers, same provider, no nested child tools or writes. Global helper opt-out remains effective. Automatic build/test/fix repairs disable extra exploration/helpers to retain the existing approved model budget.

Passed: 100 focused server tests, 37 tool protocol/library tests, 9 focused renderer tests, main/renderer builds, actual desktop folder-only nested search/read/review with no manual file selections, manual-file/retry/monitor/history regression and clean Stop/Quit joining workers. Protected-engine folder tests cover both provider admissions. New model transports were synthetic; no new paid calls or personal project changes. Final packaged 0.4.3 startup/native/provider checks passed. Installer upgrade result is recorded below once complete.

Hadron-Harness-0.4.3-win-x64.exe: 370831638 bytes; SHA-256 e3ae5bade9b90ffabc53e3691788188328582cc939c522111e560ccc65b26018
Hadron-Harness-0.4.3-source.zip: 8013137 bytes; SHA-256 5e39ee7b26618e06829cc4c114dfe0b3b4309840a8eb5009d054886aca43c72c

Separate clean-PC acceptance remains pending. The test pack is refreshed to 0.4.3. Installed/development profiles remain separate. Existing licensing qualifications and unsigned status remain. Original Graviton and personal accounts/chats were not modified.

---
## Revision102 - project retry and monitor closure (2026-11-08)

Windows preview 0.4.2 fixes project retry/new-task visibility and floating-agent monitor closure. Source revision: 652fc9f30274d58881ff3a2269f56d806eb3f339. Local Git only.

Use X to close the monitor completely; Agent monitor in the top bar reopens it. Minimize keeps the compact pill. Jobs continue independently of this viewer.

Project setup/results now offer Try again and New project task at the top. Try again keeps the goal, plan, deliverables, models and files. New task clears the goal/deliverables with a keep-files option; Choose project can select another folder. Prepare proposal explicitly submits the edited form. Saved failures remain in history. Failed-task polling continues until actual worker termination; host recovery/ownership guards remain enforced.

Passed: 19 focused renderer tests, renderer/main builds, actual desktop monitor close/reopen/minimize and failed empty-proposal retry/new-task/file-selection/Stop/history flow. Clean Quit joined workers and released execution. Final packaged startup (version 0.4.2), native modules and both provider engines passed. Fixtures used no paid requests. Installation/upgrade recheck recorded separately when complete.

Hadron-Harness-0.4.2-win-x64.exe: 370828700 bytes; SHA-256 e9f5b7ef9b16763ee36421a1747f131d4c889adc0376ac4edd270ae1618e25e1
Hadron-Harness-0.4.2-source.zip: 8007716 bytes; SHA-256 4fa231ce08dbd23149c266cc37a35cce7c995d22b4b0187f51aa27417bb45ac4

Separate clean-PC test remains pending with the user. The test-pack folder contains the new installer. Existing installed and development profiles remain separate; no chat/account migration was added. Prior live helper/recovery evidence remains in revision101. Public-release licensing qualifications and unsigned status remain unchanged. Original Graviton and personal project/account files were not modified.

---
## Revision101 - release validation and separate-PC test pack (2026-11-08)

Windows preview 0.4.1 is packaged. Source revision: 7a903e587a29015ab2a5a616cdb4312786001afb. Local Git only, no public upload.

Installer: distribution/Hadron-Harness-0.4.1-win-x64.exe (370828255 bytes).
SHA-256: 43fed88af55341e7b8d3ae5b58a624cb8a52e16f3be3905059151f10562fcf3c
Source: distribution/Hadron-Harness-0.4.1-source.zip (1,968 entries, CRC and individual SHA-256 hashes verified).
SHA-256: da63f7262f94c5475cc41307d957f057f22c260a517312375b97a67df1d38662

Passed: live ChatGPT Sol/Luna and Claude Sonnet/Haiku helpers (six successful physical requests); actual existing-host installation, same-version reinstall, 0.4.0 -> 0.4.1 upgrade, two saved synthetic messages preserved, SQLite backup/restore after simulated corruption, interrupted helper without replay, whole disposable profile recovery, uninstall/shortcut restoration. Packaged native modules/provider engines and final startup diagnostic passed. Full earlier regressions: 559 server, 894 headless, 1182 renderer, six helper tests; 24 additional recovery tests passed.

Source archive, build guide and 593-package notice inventory supplied. Two publisher licence-text provenance qualifications are documented. Claude Code product/preinstallation conditions need confirmation before public redistribution. Installer unsigned. The older 0.4.0 installer crashed again before installation during the final repeat check; earlier upgrade runs passed; separate-PC reliability testing remains necessary.

Next: user will run distribution/clean-pc-test on their separate Windows PC. This is not claimed passed. No Node, Electron or VS Code installation is required for Hadron itself. See REMAINING_WORK.md and RELEASE_VALIDATION.md for limits. Original Graviton and personal accounts/chats were not modified. Installed and development Hadron profiles remain separate.

---
## Revision100 - explicit Copy into project help (2026-11-07)

Added a prominent Copy into project topic to How to use Hadron, with four ordered arrow steps, location of the actual command, destination selection and precise text-only/128 KiB limitations. Renderer build and built mixed desktop help/jobs/copy acceptance passed. Refreshed the Windows preview installer. Added REMAINING_WORK.md as a current prioritised checklist so historical unchecked TODO entries are not confused with current state. User subsequently authorised the listed release-validation work; proceed autonomously without altering their personal projects/accounts.

---
## Revision99 - helpers, milestones, reference copies and Windows release (2026-11-07)

Implemented Copy into project across saved main, independent, collaborative, automatic and project modes. Copies create ordinary historical text chats in owned local projects, preserve originals, are idempotent and bounded to 128 KiB, and transfer no active jobs, attachments, authority or approvals. Added same-provider known-lightweight helpers with a durable two-helper agent/job budget, one-level delegation, parent-linked visible activity/history and Markdown checkpoints. Parent Stop aborts/joins children; restart marks unfinished work interrupted without replay. Automatic conversation remains text only; automatic repair stages disable helpers to preserve existing approval budgets.

Project proposals can include safe nested new files/folders, created only on reviewed application. Added explicit milestone deliverable acceptance, test/build gates and preparation of the next milestone without inference. A complete small Node project with nested source/tests was created and tested by the host fixture. Mixed desktop build/test/fix fixture demonstrated a real failing test, independently reviewed repair, then passing test and build.

Removed the Electron remote title-bar button, gated inherited marketing/legal routes, disabled upstream cloud auth configuration in Hadron builds and blocked upstream app domains in external launch. Larger centered project title added. Help includes optional setup inventory and official optional download links; Electron/Node, provider engines, worker controller and tool capability are bundled. No changes to original Graviton, user chats, credentials or running user app.

Regressions passed: 559 server tests, 894 headless tests, 1182 renderer tests; six focused helper tests passed including cancellation/join and restart. Actual built UI fixtures passed mixed jobs/branches/reopen/help/reference copying (zero navigation inference), both same-provider helper children and the real Node repair cycle. Provider fixture output is synthetic, not fresh paid acceptance. Electron/main/mobile and server typechecks passed.

Windows NSIS packaging now verifies target native SQLite/vector, keytar and PTY dependencies, includes curated hoisted runtime packages and both pinned vendor binaries, and probes packaged native modules plus vendor versions before installer creation. Missing VS Spectre libraries were avoided using the working official PTY prebuild. Windows signing-tool cache was extracted without irrelevant macOS symlinks; no OS developer-mode setting was changed. Release is unsigned. Final artifact/evidence checkpoint: CURRENT_BUILD.md and WINDOWS_RELEASE.md. Installed and development profiles remain separate; no automatic profile/account migration.

Deferred: Mac, remote access, extra providers/primary agents, arbitrary language/package/shell runners, configurable helper roles/budgets and fresh paid-model release acceptance. Do not describe this as unlimited autonomous all-language coding. The installer has not been installed into the user's active profile.

---
## Revision98 - Claude across Hadron modes and visual help guide (2026-11-07)



User accepted mixed Automatic conversation and authorized Claude in Work together, Independent jobs and Build a project. Implemented shared ChatGPT/Claude provider selection, strict provider-specific model admission and provider-preserving execution, reviews, branch history and journals. Independent jobs now send the selected provider instead of hard-coding ChatGPT. Shared proposal/review/synthesis use each frozen participant's provider; verifier and final use Agent A's selection. Project configurations optionally persist providers per role; legacy configurations without the field retain ChatGPT semantics and unchanged serialized hashes. A proposes, B reviews, and the existing coordinator still owns approved file application/tests/repair.



Claude CLI stays restricted, text-only and without native tools. Trusted Hadron tool sessions now use the same bounded text/JSON broker as ChatGPT: the host executes only the admitted web/project/custom-tool capability, returns evidence to subsequent text requests, and stops within the existing request budget. Untrusted cloned capabilities reject. Cancellation/shutdown abort and join broker jobs and owned native captures. No automatic provider fallback, new account storage or installed Graviton dependency was introduced.



Added How to use Hadron beside Collapse in the workspace header. The accessible modal has four mode choices, a numbered arrow flowchart for each, steps for saved work/branching/connections/tools, and buttons that open the selected mode. In-page flowchart navigation does not change the app route or dispatch inference. Native modal focus/escape behavior is used. User clarified each agent and asked why helpers were unavailable: inherited sub-agent run infrastructure remains, but delegation is explicitly disabled in A/B jobs. New SUBAGENT_PLAN.md records optional per-agent helpers, ownership/budgets, visible activity, cancellation and no-replay restart work; no helpers are enabled in this increment.



Validation: server typecheck, renderer build, Electron/main/mobile build pass. 59 focused runtime/routing/collaboration/independent tests, 99 project/build/tool-protocol tests and 79 renderer collaboration tests pass (237). New cases cover mixed providers through reviews/synthesis/journals, separate Claude admission, exact project review, and trusted Claude host-tool protocol with native tools still absent. Built disposable desktop UI ran mixed independent jobs and shared collaboration/follow-ups, with 4 actual native Claude-adapter calls to synthetic inference, help flowchart/navigation checks and zero inference when reopening views. Mixed project UI proposed/reviewed, stopped, inspected diffs and reopened saved proposals; cold restart made zero provider requests. No real paid inference was repeated; previous actual subscription generation was already accepted by the user. Evidence: validation/revision98. Models remain official Sonnet/Haiku/Opus aliases; account limits remain vendor-controlled.



Next user action: quit/reopen Hadron to load the new main/renderer. In any mode choose each agent's provider/model (either can be Claude). How to use Hadron opens the guide. Next implementation item: per-agent sub-agent support per SUBAGENT_PLAN.md, after this increment's user acceptance. Mac remains deferred. No user chat/project data or installed Graviton profile was changed by these fixture tests.



---

## Revision97 - reopen saved agent conversations from the sidebar (2026-11-07)



User reported losing the automatic chat when opening the project/sidebar view, and could not find it in the sidebar. Read-only inspection confirmed their latest paused session still had 6 completed replies; prior stopped/failed sessions retained 16/50 completed replies. The sidebar indexed the containing ordinary chat (testing project Conversation), while automatic transcripts live in the separate Hadron continuous-session store. No chat data was deleted or repaired in this pass.



Added saved automatic conversation task links beneath each local workspace chat and in its hover preview. Links show goal, saved state and a short session identifier, so identical goals can be distinguished. Clicking selects the containing chat, opens the agent dock and Conversation view, and loads the exact saved session using workspace-checked read-only IPC. Repeated selection within the same workspace is supported. Route state carries navigation only; opening does not resume, replay, continue or dispatch a model. Selection remains remembered for the next launch. Existing project/individual/shared modes retain their behavior; other saved task types are not newly indexed by this feature.



Validation: renderer build and 43 focused chat-selection/workspace tests passed. Built desktop fixture exchanged 40 synthetic mixed-provider turns, exercised Pause/Stop, switched from Independent jobs to a saved 40-reply conversation through the actual sidebar, then selected the 2-reply conversation in the same workspace. Request-count assertion remained 43 (no navigation inference). Cold reopen restored the selected conversation with zero requests. No real provider calls or personal database mutations. Evidence: validation/revision97.



The user's fuzzy screen border/mouse glow cleared after resetting the computer-control session. No Windows display settings were changed. Screen control is left off. Their already-running app has not been force-reloaded or closed; the rebuilt renderer is ready for their next reopen. To recover their view: sidebar -> testing project -> testing project Conversation -> Agent conversations -> choose the paused saved task. Inspection alone is safe; use Continue this saved conversation only when they want new replies.



Next: user verifies their actual saved task via the new sidebar link and accepts Claude model selection/mixed conversation. Continue Windows MVP work in order; Claude in other modes and later project autonomy remain pending. No installed Graviton program/profile was accessed or changed in this increment.



---

## Revision96 - Claude subscription in Automatic conversation (2026-11-07)

User confirmed saved continuation works, then connected Claude via their Google-login subscription and requested Claude model selection. Read-only official status confirmed Hadron's own Claude profile connected with authMethod claude.ai. Implemented separate per-agent Provider and Model selectors in Automatic conversation: ChatGPT plus Claude subscription, with Claude Sonnet/Haiku/Opus aliases. Provider and model are frozen per role, persisted, checked at admission/run binding and displayed in the transcript. Saved continuation can explicitly switch either role's provider/model. Older sessions without providers keep their original ChatGPT meaning.

Scope: Claude is enabled for Automatic conversation only. Work together, Independent jobs and Build a project keep their existing ChatGPT-only admission. Do not claim all Claude modes or project coding are finished. Next: user accepts mixed native UI, then extend the proven runtime to the other modes with provider-aware config/history/reviews and model admission, in order.

Official Claude Code2.1.318 now has contained Windows text generation. Uses safe-mode (not bare, which explicitly disables subscription OAuth), restricted mode, empty tools, deny-all tool rules, strict empty MCP, disabled skills/Chrome/persistence, fixed model aliases and one CLI turn. Only completed text with no tool-bearing frames, empty tool/MCP init and no permission denials is published. Unknown/error/incomplete results do not get a host retry or ChatGPT fallback. Native Windows job containment and actual close join apply to status/login/generation; Quit cancels and joins both runtimes. Private account/profile remain separate; credentials are handled by the vendor runtime, not read/copied by Hadron. This is tool-free execution, not an OS filesystem sandbox. Alias versions and subscription quotas remain vendor-controlled; Opus was not exercised live.

Validation:24 focused conversation/bridge tests,15 Claude-runtime/provider-router tests and52 existing subagent tests pass (91 total). Renderer/main/mobile builds and server typecheck pass. Built three-pane synthetic desktop fixture exchanged40 mixed turns, asserting21 actual calls through the native Claude adapter, exercised model selection, Pause/Stop and cold reopen with zero inference. Screenshot inspected. These fixture responses are synthetic.

Real-account acceptance: Claude Haiku independently returned the exact connection-check reply, native exit0/tools0/joined. A separate real scheduler/native-engine run used GPT-6-Luna then Claude Sonnet for2 subscription jobs, with the first reply included in the second prompt and quoted by Claude. Both completed and joined; no personal project edits or sign-in/out. Standalone live adapter run IDs are controlled test bindings; actual durable subagent bindings are covered by the built desktop fixture. Explicit live scripts require --run-live and an idle Hadron scope. One earlier bare-mode attempt failed before usable subscription auth and was corrected, not counted as a successful test. Evidence:validation/revision96; details:CLAUDE_SUBSCRIPTION.md.

User next action: fully quit/reopen, Automatic conversation -> Continue this saved conversation (or New conversation), choose Agent A ChatGPT/model and Agent B Claude subscription/model, choose a short initial turn budget and Start. Subscriptions remain signed in. Mac remains deferred. No installed Graviton or its profile was accessed/changed in this increment.

---
## Revision95 - continue a saved automatic conversation (2026-11-07)

User asked to continue the task after closing Hadron. Implemented the native Continue this saved conversation action, followed by an optional next-direction field, fresh model/request/time choices and Start continuation. It explicitly creates a new session carrying frozen completed A/B replies and user messages, while leaving the original session and actual old run bindings unchanged. Original failed/pending requests are not replayed or adopted. Opening saved work alone still sends no requests. Inherited replies have cards in both transcript and middle turn view. Current-session explicit Resume remains separate.

Host derives owner, original workspace/anchor/goal and ancestry from the owned saved record. New model choices are checked. New session, flattened context snapshot and optional next instruction are committed atomically before any dispatch. Repeated continuation IDs with identical configuration only return the existing child; changed inputs are refused. Live source workers must settle first. Completed ancestry determines the next speaker; failed attempts do not count as replies. Continuation chains retain earlier completed ancestry and user directions. Oversized history is refused before generation without silent truncation; the64KiB prompt limit remains. Each continuation gets fresh bounded requests/time, no inherited tools or execution rights, and job logs identify its source session.

Validated22 focused server/bridge tests (15 conversation,7 bridge), renderer/main/mobile builds and server typecheck. Built native desktop cold-open test explicitly continued2 saved replies into2 fresh synthetic replies and displayed all4 turn cards. A second cold reopen restored inherited history and new replies with zero inference. Screenshots inspected. Synthetic tests consume no provider inference; no actual account sign-in or real conversation requests were made in this pass.

Claude update: user now has a Claude subscription via their Google login and is ready to connect. Both fresh isolated readiness probe and a sanitized status probe of Hadron's own profile report bundled Claude Code2.1.318 installed; Hadron profile is signed_out. Browser Claude login does not by itself connect Hadron's separate official runtime profile. Connect Claude exists; actual browser authentication requires the user. Subscription job generation/admission for Claude is not yet implemented, so do not claim that Claude can already execute A/B jobs. Next: user connects the subscription, then implement/validate contained tool-free Claude inference and mixed-provider admission in order. No API key required for the intended subscription route. Installed Graviton and its profile were not accessed or changed.

---
## Revision94 - live acceptance and conversation recovery (2026-11-07)

User screenshots confirm a real A proposal/B exact review and native-approved README application (Replacement: applied; Files changed: yes). Their automatic conversation then completed 50 real replies; request51 failed. Read-only inspection of Hadron's last-job-diagnostic.json identified upstream_http_503, one request, incomplete response. This was a temporary provider rejection, not the context cap (the frozen prompt was24378 characters).

Changes: animated working indicator, observed elapsed seconds and active-agent/stage labels for conversation/project work. Failed or historical empty turns no longer misleadingly say Waiting. Failed status polling replaces animation with a stale-status warning. No claim of token progress or actual model thinking is made.

Conversation recovery: only exact host-generated classifications of explicit HTTP429/503 rejections, with one request and no output/completion, allow automatic fresh attempts. The previous actual worker must join first. Up to two fresh attempts per consecutive failure sequence and six scheduled recoveries per conversation, within the configured100-request/time limits; backoff3s then6s, Stop cancels it. Each attempt gets its own durable ordinal/run binding and error code. Failed attempts remain visible but do not enter peer reply history or advance the A/B speaker. Unknown transport failures do not auto retry. Current-host joined failed sessions offer explicit Continue after failure; historical sessions remain inspection-only.

Limits remain: no guarantee of uninterrupted provider service; context cap pauses without silent truncation; exact-text repetition detection does not detect semantically repetitive paraphrases (seen in the live50-turn run). Better convergence/stagnation detection and fresh historical continuation remain TODO. Automatic conversation remains text-only. Agent A proposes project code/fixes, Agent B reviews, and Hadron applies/runs selected checks through host approval.

Validation results are recorded in validation/revision94. Installed Graviton was not accessed or modified in this pass.

---



Validated:35 focused server tests, project renderer check, renderer/main/mobile builds and server typecheck passed. Built desktop synthetic generation exchanged40 turns, confirmed active-agent spinner/elapsed time and no stale Waiting text after Stop; no real provider requests were spent in this pass. The user's50-turn run was real, distinct from synthetic validation.



## Current state - revision93 (2026-11-07)

The user explicitly prioritised reviewed file application, builds/tests with a repair loop, and automatic back-and-forth conversation, with Mac deferred and testing performed autonomously. These features now have native desktop implementations for the supported Windows/Node scope. This section supersedes earlier statements that all canonical application or all automatic conversation is disabled; the older entries below are historical records.

Build a project: exact native-approved current-session file application; actual contained Node tests and JavaScript build scripts; separate test/build output and exit codes; stale pre-application results; a manual repair action; and an opt-in bounded build/test/fix run. One native scope approval covers the initial reviewed change plus at most two freshly reviewed repairs within the original editable paths, fixed test/build scripts, at most eight additional model calls and three applications/checks per kind. Stop, changed scripts, rejected reviews, conflicts and exhausted budgets stop progression. No token is serialized or granted to models. See BUILD_TEST_FIX.md.

Automatic conversation: an additional three-pane mode with shared goal, independent A/B ChatGPT model choices, automatic alternating turns, ordered turn cards, transcript, budget extension, boundary user messages, Pause and Stop. Durable request/run binding prevents duplicate dispatch; per-agent Markdown logs checkpoint preparation, binding and completion. Cold reopen sends no requests and historical sessions cannot adopt old workers. Text only; no project/tool capabilities. See AUTOMATIC_CONVERSATION.md.

Validation uses synthetic model replies and approvals in disposable profiles, but actual Windows replacements/backups, native process jobs, Node test/build execution, SQLite persistence and built main/preload/UI. The full server suite passes533 tests with5 skipped; renderer/main/mobile builds and checks pass. A manual calculator fixture failed, was actually corrected, passed its retest and produced a build output file. The automatic fixture deliberately starts with a faulty implementation and independently reviews a fresh repair. A separate conversation fixture exchanged40 turns, injected a user message, exercised Pause/Stop and reopened with zero inference replay. Final results are under validation/revision93. No real credentials or provider inference requests are used by these fixtures.

Remaining: end-user native UI acceptance and real-account multi-repair/continuous sessions, Claude integration/acceptance, arbitrary package/native/Python commands, directory creation/deletes/moves, general project milestone completion, safe historical conversation branching/resumption, cross-process write-lock retirement, remaining private-store/enterprise-metadata assessment, and Windows distribution packaging. Mac remains deferred. Passing selected checks is not proof of all project requirements. No installed Graviton program/profile was changed by this increment. Continue from this state; do not redo the completed preview-only acceptance or ask the user to repeat synthetic fixture checks.

Final acceptance:533 full server tests pass with5 skipped;1182 renderer tests pass with1 skipped. The final focused application/repair/approval run passes24 tests. The one-scope desktop loop includes an actual optional build script and passes after one reviewed repair. Cold reopen retains the additional test source added to the repair snapshot, preserves the original native source selection for the next task, and starts no inference. A stale renderer wording assertion and a cold-fixture assumption of exactly two sources were corrected; neither was treated as a product pass before its successful rerun.

A separate explicit live acceptance used Hadron's existing ChatGPT connection for2 actual gpt-6-luna requests: a real proposal and independent exact review, followed by actual reviewed application to a disposable calculator project and passing Node tests. The tests were preserved. No personal project, sign-in setting or Graviton profile was changed, and no raw credentials were read or copied by the test harness. The normal official runtime handled authentication. Live evidence is in validation/revision93/live-project.txt and Hadron's private validation-live folder. Multi-repair and40-turn desktop tests remain synthetic generation, with actual host/storage/Windows operations.
---
# The Hadron Harness â€” where are we?

**Start here in every new chat.** Last updated: 2026-11-07 (revision 91).

## 1. Current position

CURRENT WORKER UPDATE (revision91): Codex capture now joins actual process close on all completion/failure paths; graceful Quit also joins status/login/provider workers without signing out, and repeated Quit cannot bypass it. Prior crashed-epoch/descendant proof is still unfinished. See WORKER_LIFECYCLE.md and the revision91 entry.

CURRENT EXECUTION UPDATE (revision90): native browser/file handoffs and generic OAuth windows now check project-session/execution admission; dedicated fixed host ChatGPT sign-in remains distinct. Standard links remain available. This does not prove earlier external-process termination or enable edits. See EXTERNAL_LAUNCH_POLICY.md and the revision90 entry.

CURRENT CONTINUITY UPDATE (revision89): user accepted saved-state inspection and Before/Proposed after rendering after reopening the actual saved proposal. Advanced app-registration encrypted storage and its mutation lock now use pinned private paths and bounded ownership checks. Official Codex credential storage and other activation gates remain separately pending. See the revision89 entry.

CURRENT CONTINUITY UPDATE (revision88): automatic job logs now use pinned private paths, bounded verified reads and identified exclusive temporary files. Missing durable logs are not hidden by an in-memory duplicate cache. The new saved-state inspection UI is available for user review; actual apply/commands/restart unlock remain gated. See PRIVATE_STORAGE_POLICY.md and the revision88 entry.

CURRENT RECOVERY UI (revision87): Inspect saved state is available beside a project response. It performs explicit fresh read-only file comparisons and truthful current/historical worker reporting, with no inference, writes, resume or unlock. Cross-process recovery and actual application are still gated. See the revision87 entry.

CURRENT STORAGE UPDATE (revision86): theme initialization/CRUD now remain inside the pinned actual private profile and refuse linked/hard-linked/replaced paths. Normal private themes remain usable during a held project scope. This closes one activation gap; actual project editing remains disabled. See the revision86 entry.

CURRENT UPDATE (revision84): real A/B proposal preview accepted; two actual completed stages/B approval and unchanged sources confirmed read-only. Opening logo holds for four seconds, and Hadron starts maximized. Continuous-chat plan expanded; editing activation audit records remaining blockers. See the revision84 entry and PROJECT_ACTIVATION_AUDIT.md.

CURRENT FILE PICKER FIX (revision83): Add source files now keeps previous selections across picker visits/folders, shows the complete selected list and count, and retains Clear files as an explicit reset. See the revision83 entry.

CURRENT UI FIX (revision82): Prepare proposal now explains missing Agent A/B choices, goal, plan and deliverables beside the disabled button. Folder selection and source-file selection are separate dialogs. See the revision82 entry and MVP_ACCEPTANCE.md.

CURRENT PROJECT UPDATE (revision81): the separate Build a project entry now supports native-selected source files, A proposals, exact B review, three-pane diffs, Stop, saved proposals and cold reopen. This is a read-only preview; no project files are changed and no commands/tests run. Real subscription preview acceptance is next. See PROJECT_DRAFTS.md and the revision81 entry. Continuous automatic A/B conversation is now explicitly planned in CONTINUOUS_CHAT_PLAN.md.

CURRENT PROJECT UPDATE (revision80): canonical execution startup is now configured across hosts, and a launch-only project session holds inherited work. The host coordinator supports exact-review/consent-bound apply, Stop between files and actual operation logs, but application is still unavailable in the live UI. Restart unlock/native grants/remaining execution audits and command containment are unfinished. See PROJECT_EXECUTION_STARTUP.md and the revision80 entry; this supersedes earlier backend-only activation descriptions below.

PROJECT RECOVERY UPDATE (revision79): actual Windows replacement now preserves and verifies tested NTFS access-control metadata and retains original backups. Same-host explicit recovery uses fresh observations and confirmed actual worker termination; restart inspection stays read-only. Default canonical apply refuses missing execution admission. Live writer startup/native UI wiring and previous-process termination proof remain gated. See PROJECT_RECOVERY.md and the revision79 entry below.

PROJECT EXECUTION UPDATE (revision78): the shared execution gate now guards inherited execution entry points and the host-only project coordinator; ambiguous legacy running jobs no longer replay at startup. Live project scopes remain disabled until trusted startup/recovery and Windows metadata policy are complete. See the revision78 entry and PROJECT_EXECUTION_BOUNDARIES.md.

PROJECT BUILD UPDATE (revision77): the host-only authenticated A proposal/B review coordinator, frozen source/hash packets, one correction, no-replay recovery views and automatic per-agent Markdown logs are implemented and tested. Canonical project writes and the live Build a project entry remain gated on inherited execution exclusion, recovery and metadata policy. See the revision77 entry below; existing accepted two-agent chats remain the live baseline.

ChatGPT subscription text conversations and branches are enabled through Hadron's own official Codex 0.166.0 runtime/profile. Real native sign-in, Agent A/B independent chats and the shared initial proposals were confirmed by the user. The user requested the missing review and combined-answer stages; those are now built and automatically tested. Claude remains deferred until the user is ready. Independent jobs now optionally support controlled public-web research, creation/testing of sandboxed JavaScript tools and explicitly selected read-only project folders. Native shell, arbitrary project edits, package installation and subagent spawning remain unavailable. Shared collaborations optionally support Review + verification: after both text-only critiques, a verifier uses public-web and user-enabled tools before synthesis. Cross-review mode retains the original five-request path. New Work together sessions now run proposals, one cross-review round and one combined answer; The user has now confirmed saved chats reopen and supplied a real completed combined-answer screenshot, including remaining uncertainties.

CURRENT UI (revision74): left pane shows the selected Agent A/B conversation and an always-available follow-up composer after completion; middle pane shows separate branching trees with small question/answer preview cards, connecting fork lines, zoom controls and Current task / All workspace chats buttons; right pane holds provider/model selection, New task, status, Stop and logs. Select an earlier question/answer to branch from it. New task explicitly starts a separate conversation root. Shared task displays the combined answer first, expandable Agent A/B reviews, both initial proposals, separate stage logs and Save combined answer (.md). Initial proposals can still be continued privately through Continue with Agent A/B or their tree cards. The inherited main-chat provider menu remains available under Main chat and is not wired to native subscription auth.

Follow-ups share the same owned agent conversation and use canonical selected ancestry, including original file text. They no longer rely on a short log excerpt. Sibling paths and the other agent's work are excluded. Existing single-turn jobs remain readable as roots; no invented historical parent links. Questions/answers and parent-child links use existing messages/meta storage; schema is11; shared continuation uses frozen config references without a new migration. Each response owns a protected job and an automatic Markdown log with branch reference; text mode allows one model request and tool mode at most eight. Switching views, collapsing setup, and reopening never relaunch inference. Selected branch IDs/view preferences persist without task text/files/credentials in localStorage.

IMPORTANT GRAVITON INCIDENT: revision64 fixed a confirmed Windows localhost port collision. The old Hadron process on127.0.0.1:3002 was shadowing installed Graviton's0.0.0.0:3002 listener, causing an empty chat list despite intact stored chats. Read-only inspection found63 projects,356 conversations and58,244 messages. Original service could return325 local chats via127.0.0.2 throughout. The old Hadron listener has now CLOSED; a final read-only GET to the NORMAL127.0.0.1:3002 address again returned325 local chats. UI restoration still needs user confirmation/refresh. No database repair, reassignment, deletion, installed-binary edit or Graviton process stop was performed. Hadron now enforces an OS-assigned loopback port and verifies appId+PID. Final built app used63638 and its own database. Do not repeat blanket historical isolation claims: revision46 records an earlier separate routing issue, and revision64 corrected a real operational interference defect.

Revision65 validation:18 focused headless tests +19 renderer tests +8 identity tests passed; renderer/Electron/mobile builds and server typecheck passed. Full built desktop synthetic test completed9 independent turns, nested/sibling/question branches, a shared task, and private continuation of a shared proposal;11 journals saved,9 with explicit branch references. Reopening the same profile restored ALL trees AND the selected earlier alternative branch with ZERO inference requests. Isolated UI fixture passed file/PDF/DOCX extraction, draft/file preservation across mode/collapse, focus, mobile layout and sign-in controls with zero fetches. Screenshots inspected. These UI tests use synthetic inference, not a fresh real-account acceptance. Evidence: validation/revision65 (mirrored in Git).

PRIOR USER CHECK (completed; see revision75 below): fully quit Hadron normally and reopen its shortcut; no sign-out is needed. In Work together choose both ChatGPT models and Review mode: Review + verification. Ask a question with a supplied public source URL and inspect the combined answer, Verification report, Tool evidence and activity. Real native ChatGPT public-URL acceptance passed; personal shared UI acceptance and configured Brave search remain. Cross-review is the simpler five-request alternative. Independent Web research/Create and test tools remain available. Continue with both agents is implemented beside combined answers, with a previous-context/files checkbox and shared-tree forks. See MVP_ACCEPTANCE.md. See VERIFICATION_PLAN.md and TOOLS.md.

Bounds: at most2 active jobs per owner; selected history64000 characters and120 previous turns, normal task/context/file limits retained; display256 turns including imported proposals per agent workspace, up to512 nodes/4million text characters. Larger branches fail closed; no silent history truncation. Display scroll/zoom controls handle wider trees. Node editing/regeneration/deletion menus are not yet the full inherited Graviton feature set.

Theme finding: inherited custom themes mainly affect chat; consistent three-pane theming and an explicit Hadron preset/reset remain future UI work. User restored default successfully by disabling Enable custom theme in Saved Custom Themes.

Historical entries below are retained and superseded by this current position.

## 2. User request and confirmed choices

The user wants **The Hadron Harness**, based on the already-built open-source Graviton harness. Preserve its branching/workspace/tool foundations, host two separate AI sessions and add purposeful collaboration on one task. Support more agents later if practical.

Confirmed by the user:
- Save the project on the Desktop (interpreted as a project folder containing Markdown documents, not an executable shortcut).
- Use the recommended two workflows: general independent proposals/cross-review/synthesis and coding with one implementer plus an independent read-only reviewer.
- Current model access is ChatGPT through Graviton. Reuse Graviton's provider integrations; Anthropic is expected later. The user reports DeepSeek is planned for a future Graviton update; this is not verified upstream functionality.
- Requested deliverables: plan, todo list and transportable `wherearewe.md` containing progress/fix updates and resumption context.

User accepted the plan and requested starting the safe feasibility work. Source checkout, locked dependency installation and mocked test work have begun. Paid/live provider smoke tests still require explicit limits/approval. Do not modify installed Graviton, personal credentials or its live database.

## 3. Portable project map

Local documentation root at creation:
`C:/Users/rajka/Desktop/Hadron-Harness/`

| File | Purpose |
| --- | --- |
| [wherearewe.md](wherearewe.md) | Current state, decisions, evidence, risks, work/fix log and new-chat instructions. |
| [PLAN.md](PLAN.md) | Architecture, phases/contracts, before/after flow, migration, test plan and release risks. |
| [TODO.md](TODO.md) | Ordered project checklist; only one IN PROGRESS item. |

Actual development checkout: `source/` under this folder (shallow clone, SHA matches pinned baseline). Added documents: [PROJECT_MAP.md](PROJECT_MAP.md) for module/UI/export requirements and [FEASIBILITY.md](FEASIBILITY.md) for P0 commands/results/open gates. Within the upstream repo the application root is `ygg-chat/`, and most runtime source is under `ygg-chat/client/ygg-chat-r/`.

The original tool workspace was `C:/Users/rajka/AppData/Local/Programs/graviton/` â€” the **installed binary directory**, not the source project. Do not mistake it for the future checkout. Paths above are historical location hints; use relative links and rediscover paths if this folder is moved.

## 4. Upstream identity and evidence

- Correct repo: https://github.com/zayr0-9/Graviton
- Inspected branch: `main`.
- Inspected commit: `44a142fc5be3af5ae963a58fe20ceedcba9223c1`.
- Upstream commit date reported by GitHub: `2026-10-18T18:45:23Z`.
- Inspection date: 2026-11-02.
- GitHub metadata reports `AGPL-3.0`; full license/modified distribution requirements still need review before release.
- Repository tree API reported no truncation. No root `AGENTS.md`, `CLAUDE.md` or `context.md` was found in that tree search; upstream operational instructions are in `ygg-chat/docs/agent_context/AGENT.md` and linked subsystem files. Search again in the actual checkout because upstream can change.

Pinned evidence (these URLs survive new chat sessions):

- [Agent context index / desktop scope / migration rules](https://github.com/zayr0-9/Graviton/blob/44a142fc5be3af5ae963a58fe20ceedcba9223c1/ygg-chat/docs/agent_context/AGENT.md)
- [Branch resolver source](https://github.com/zayr0-9/Graviton/blob/44a142fc5be3af5ae963a58fe20ceedcba9223c1/ygg-chat/client/ygg-chat-r/server/headlessServer/services/branchOrchestrator.ts)
- [Main chat orchestrator source](https://github.com/zayr0-9/Graviton/blob/44a142fc5be3af5ae963a58fe20ceedcba9223c1/ygg-chat/client/ygg-chat-r/server/headlessServer/services/chatOrchestrator.ts)
- [Provider router source](https://github.com/zayr0-9/Graviton/blob/44a142fc5be3af5ae963a58fe20ceedcba9223c1/ygg-chat/client/ygg-chat-r/server/headlessServer/services/providerRouter.ts)
- [Subagent orchestration context](https://github.com/zayr0-9/Graviton/blob/44a142fc5be3af5ae963a58fe20ceedcba9223c1/ygg-chat/docs/agent_context/agent_subagents_orchestration.md)
- [Branch semantics / lineage context](https://github.com/zayr0-9/Graviton/blob/44a142fc5be3af5ae963a58fe20ceedcba9223c1/ygg-chat/docs/agent_context/agent_branch.md)
- [Streaming and Redux context](https://github.com/zayr0-9/Graviton/blob/44a142fc5be3af5ae963a58fe20ceedcba9223c1/ygg-chat/docs/agent_context/agent_chat_streaming_state.md)
- [Main chat pipeline context](https://github.com/zayr0-9/Graviton/blob/44a142fc5be3af5ae963a58fe20ceedcba9223c1/ygg-chat/docs/agent_context/agent_chat_pipeline.md)
- [Package scripts](https://github.com/zayr0-9/Graviton/blob/44a142fc5be3af5ae963a58fe20ceedcba9223c1/ygg-chat/client/ygg-chat-r/package.json)
- [Migration conventions](https://github.com/zayr0-9/Graviton/blob/44a142fc5be3af5ae963a58fe20ceedcba9223c1/ygg-chat/client/ygg-chat-r/server/MIGRATIONS.md)

### Verified source facts vs proposed behavior

- **Verified source:** `BranchOrchestrator.resolve` returns branch history/assistant anchors; branch creates a child user turn, edit-branch a sibling, repeat reuses the nearest user anchor.
- **Verified inspected main-loop ranges:** `ChatOrchestrator.runMessage` transactionally resolves a source lineage, creates/materializes pending forks, emits server-assigned stream/lineage IDs and assembles inference history via `ConversationRepo.listPathToMessage`. At the inspected revision these are around lines 1103â€“1259 and 1335â€“1356; line numbers may drift.
- **Verified source:** `ProviderRouter` enumerates `openrouter`, `openaichatgpt`, `lmstudio`, `zai`, `bedrock`; unknown provider names silently map to ChatGPT. No standalone Anthropic/DeepSeek route in that file. This does not prove their models are absent through a routed service.
- **Documented architecture:** renderer projects server SSE onto Redux multi-stream state; shared ToolLoopService serves main chat and subagents. Subagents have transcript storage/static approval gates rather than normal chat branches/interactive pauses. Detached manager children survive parent cancellation. These statements need runtime confirmation for Hadron.
- **Revision 4 implemented internally only:** tool-free proposal barrier/Stop controller and transactional checkpoint publisher using existing fork receipts. Not wired into the app. Still proposed/unimplemented: full durable coordinator/session records/routes, strict role boundary, write lease, cross-review/exchange, budgets, UI and recovery behavior in PLAN.

A bounded read-only delegate reviewed branch/provider source and orchestration docs and agreed with the direction. Its fresh remote source requests were blocked/failed, so that review did not independently prove main-loop concurrency/auth behavior. Parent inspection read selected main-loop ranges; neither inspection is a runtime concurrency test.

## 5. Architecture decisions and invariants

Plan accepted; implementation recommendations and confirmed invariants:
1. Adapt Graviton in a separate development fork/check-out; do not rebuild chat, branching, providers or tool execution from scratch.
2. Add a deterministic coordinator over existing services: subagents for read-only phases, main-chat branches for the permission-gated implementer. Keep ToolLoopService single-sourced; checkpoint branch nodes reference canonical child transcripts. Do not use model conversation as the authoritative state machine.
3. First-class A/B branches from a frozen anchor, separate inference/provider sessions, explicit session/attempt/stream/lineage identities. Same-provider ChatGPT/ChatGPT is supported as a first target; separate sessions do not imply independent training/biases.
4. Show both live streams, exchange only committed checkpoint artifacts. Do not forward every token and do not assume access to private model reasoning.
5. General: independent proposals â†’ bounded cross-review â†’ verify claims â†’ synthesis branch. Coding: independent read-only analysis â†’ single implementer â†’ read-only review â†’ bounded fixes/tests â†’ synthesis.
6. No concurrent writers to the same coding workspace. Reviewer restrictions are enforced by server capabilities, including composite tools, REPL, shell, MCP/custom, hooks and mode/delegation escape paths. Plan-mode text alone is not sufficient.
7. Existing message/lineage tables remain transcript truth. Add collaboration session/attempt/checkpoint records referencing those IDs; no new multi-parent chat graph.
8. Use in-process calls/SQLite/existing HTTP-SSE patterns. No vector DB/message broker/A2A deployment needed for MVP.
9. Cancel owns all streams/tool jobs and fences late events. Process restart yields interrupted/explicit recovery, not blind re-execution of paid requests or writes.
10. Proposed defaults: two participants, one cross-review round, one coding fix/recheck round, concurrency two and a visible adjustable deadline. More participants later, not all-to-all now.
11. Agreement is not verification. Preserve evidence, dissent, real test outcomes and partial-failure labels.
12. Keep new behavior feature-flagged; single-agent flows must remain unchanged when disabled. Electron only; web-mode redesign out of scope.

## 6. Open gates / risks

| ID | Open item | Required next evidence / mitigation |
| --- | --- | --- |
| G1 | Same-conversation concurrent chat runs may share provider sessions/caches or view state | Spike separate branch/session keys; prove no cross-history or focus/permission leakage. |
| G2 | Strict read-only reviewer is not established by existing Plan mode | Tool-execution role gate plus nested/composite/hooks tests; no hidden plan/todo writes or mode escalation. |
| G3 | Cancellation/reattach/restart differs across routes and tools | Inventory owned jobs; test Stop, late events, ambiguous external requests and restart checkpoints. |
| G4 | Future provider availability/auth/rate limits | Use actual configured provider/model capability checks; no undocumented route names or fallback. |
| G5 | Live user-data contamination during development | Separate dev app identity/profile/data/credentials and mirroring setup before first Electron launch. |
| G6 | Independent proposals can observe mutable workspace/shared state | Freeze context/file manifests; prevent writes in independent phases; detect external changes and shared-memory leaks. |
| G7 | Uncertain spending/correlated mistakes | Enforce rounds/turns/tokens/time; show unknown pricing; compare with single-model baseline. |
| G8 | License/distribution/upstream drift | Read full license, retain notices, pin/reconcile actual checkout SHA and plan update strategy. |

No production runtime fix yet. P0 confirms separate provider session keys for existing subagents and shared keys in normal-chat siblings; neither proves live-provider leakage/safety. New subagent tests use fake repositories/provider/session registry, not production SQLite. Existing shared-lineage REPL test also passes: child/parent/sibling bindings are deliberately shared, so provider identity alone is not an independence boundary. Disable shared tools until the proposal barrier or prove separate scopes. Provider fallback, strict roles, native persistence and real-provider/UI/recovery gates remain open.

## 7. Immediate next action

**Keep the passing internal spike unwired; next formalize P1 contracts/durable session admission and fail-closed capability/provider policy.** Read FEASIBILITY.md revision 4 and `source/ygg-chat/client/ygg-chat-r/server/headlessServer/services/collaboration/README.md`. Cover pre-dispatch Stop/crash and actual registry empty-tool resolution before any live-provider/UI path; no shared REPL/delegation during independence. User approved staged implementation; do not ask to repeat settled design choices. Remaining safety steps:

1. Verify this folder, read PLAN/TODO, locate any actual source checkout and inspect its git status/instructions.
2. If none exists, set up the approved separate `source/` checkout and record upstream SHA. Read latest instructions and compare changed runtime code before editing.
3. Configure isolated development data/auth/app identity; do not launch a dev build against production data.
4. Establish baseline tests, then execute P0's two-branch concurrency/permission/cancellation spike before full feature work.
5. Update this handoff and TODO with exact changed paths, commands/results, new risks and next action.

Do not ask the user to re-explain the concept or choose already-confirmed workflows/providers. Ask only about a new material decision or required credential/budget approval. Never ask them to paste secrets into these documents.

## 8. Validation status

Performed for planning: remote repository metadata/tree inspection, pinned source/doc reads and existing package-script inspection. Documentation validation passed using read-only PowerShell checks: all three files exist; code fences are balanced; relative document links resolve; required plan sections and both flow diagrams are present; TODO has exactly one active item; all 10 pinned source links match paths in the upstream tree. An initial heading check failed because Windows PowerShell's default file decoding misread Unicode headings; rerunning with explicit UTF-8 passed. These checks validate the documentation package, not the proposed runtime.

Historical revision 3 validation (superseded by revision 4 below): combined branch/subagent focused suite passed (103 tests passed/20 native skips across 5 files); separate route/repository suite passed (13 passed/12 native skips). New subagent matrix 4/4 passed; baseline subagent suites 66/66 passed before edits. Exact commands/limitations in FEASIBILITY.md. Git diff --check and documentation link/fence/single-active-TODO checks passed. Not run: full suites, typechecks/builds, native Electron tests/UI launch, real provider runs, migrations or benchmarks. No complete collaboration or quality improvement claim.

Planned commands, from future `<checkout>/ygg-chat/`:

```text
npm --prefix client/ygg-chat-r run test:headless
npm --prefix client/ygg-chat-r run test:server
npm --prefix client/ygg-chat-r run test:renderer
npm --prefix client/ygg-chat-r run test:tools
npm --prefix client/ygg-chat-r run typecheck:server
npm --prefix client/ygg-chat-r run build:electron
npm --prefix client/ygg-chat-r run build:electron:main
```

Use focused suite filters first, then impacted regression suites. Commands exist at the inspected upstream revision; revalidate them in the checkout. The initial planning session ran no installs/builds; accepted P0 follow-up ran `npm ci --ignore-scripts --no-audit --no-fund`, but no build.

## 9. Work and fix log â€” append after every work session

### 2026-11-02 â€” Planning / handoff revision 1

- Request: design Hadron around Graviton's existing foundations; provide plan, todo and portable state file.
- User decisions: Desktop project folder, recommended general + coding workflows, current ChatGPT with later other Graviton providers.
- Work: inspected remote revision and architectural surfaces; obtained bounded independent source-review evidence; wrote PLAN.md, TODO.md, wherearewe.md.
- Source changes/fixes: **none**. No checkout, test execution, build, install or runtime mutation.
- Planning correction: initial workspace inspection identified an installed app, not a source checkout; all project documents were kept separately on Desktop. Initial Bash syntax failed in the Windows shell; read-only source inspection used PowerShell instead.
- Evidence limitations: cached bulk JSON read was malformed for whole-document parsing; important files/ranges were read directly with bounded read-only requests. Runtime claims remain untested.
- Next: user plan review, then P0 safe checkout/isolation/concurrency feasibility gate.

### 2026-11-02 â€” Accepted requirements / P0 revision 2

- User accepted the plan, modular file ownership, bundled exportable Windows .exe, clean Graviton/ChatGPT-style UI and colourful Heimdall branches.
- Cloned upstream into source/ at the same pinned SHA; installed locked dependencies with scripts disabled. No production/runtime configuration changes.
- Added two Hadron P0 cases in `source/ygg-chat/client/ygg-chat-r/server/headlessServer/services/__tests__/chatOrchestrator.phase2.test.ts`, reusing real SQLite fixture and fake-provider barrier.
- Initial 2 failures were test adjacency assumptions; corrected to canonical ancestry including mode/context notices. Final focused run: exit 0, 33 passed/20 skipped across 3 files. Skips explained in FEASIBILITY.md.
- Open gate: both provider inputs still carry conversation key c1. Existing ToolLoopService railwaySessionId override is a candidate seam, not yet wired/fixed for Hadron.
- Created PROJECT_MAP.md and FEASIBILITY.md; updated PLAN/TODO/handoff. No executable built. Build/package config still has upstream identity/update URLs and must not be released unchanged.
- Next: narrow server-owned provider-session isolation design/test, then remaining P0 permissions/cancel/recovery gates. No live provider call without budget approval.

### 2026-11-02 â€” Existing subagent comparison / revision 3

- User requested reuse of existing subagents and approved the comparison spike.
- Added four mocked detached dual-channel cases in `source/ygg-chat/client/ygg-chat-r/server/headlessServer/services/__tests__/subagentRunService.test.ts`; corrected its fake streaming repository to return unique stream IDs (production already uses UUIDs). Prior branch test changes preserved.
- Baseline subagent suites: 66 passed, exit 0. New cases: 4 passed/36 filtered. Combined five-file regression: 103 passed/20 existing native skips, exit 0. Separate route/repo run: 13 passed/12 native skips, exit 0. No real model requests, Electron launch, typecheck/build, native rebuild or data changes.
- Verified unique `subagent:<runId>` provider keys, model forwarding, independent prompt histories/transcripts/events and cancel-one/cancel-both primitives. New tests use fake persistence; real repository suite skipped.
- Source/existing tests confirm same-lineage REPL sharing, prompt-only child initial history, inherited generic tool model selection and direct OpenRouter route restriction. Do not treat isolated provider keys as full memory/capability isolation.
- Decision: hybrid reuse is preferred: existing subagents for read-only phases, normal chat for permission-gated coding implementation, branch checkpoints referencing canonical transcripts. Updated PLAN/TODO/PROJECT_MAP/FEASIBILITY and handoff.
- Next: checkpoint-to-branch mapping/barrier/idempotency/Stop integration spike. Full collaboration, strict policy and release gates still open.

### 2026-11-02 â€” Checkpoint-to-branch proof / revision 4

- Added internal/unregistered `services/collaboration/proposalSpike.ts`, `proposalCheckpoints.ts`, README, `services/__tests__/proposalSpike.test.ts` and `fixtures/proposalSqlite.ts`. Existing runtime entry points/schema unchanged; previous test edits preserved.
- Existing SubagentRunService runs two tool-free proposals with identical frozen packets. Existing real repos persist canonical transcripts and atomically materialize two normal branch checkpoints with run/attempt/context/result provenance and unverified labels. Fork-operation receipts deduplicate publication without extra inference.
- 12 integration cases pass: barrier/frozen input, bounded sibling ancestry/provenance/replay, Stop before/one/both/late-preparation, provider/second-spawn failure cleanup, second-write rollback/retry, conflict/stale attempt/scope rejection, overlong IDs. Real in-memory Node SQLite, fake provider/stream recorder; native Electron schema parity not claimed.
- Review CP-1 found uncapped participant headings/metadata; fixed ID validation at coordinator and publisher boundaries with rejection regression. Session/model selection lengths bounded too.
- Final focused six-file run: 115 passed, 20 existing native skips, exit 0. `npm --prefix client/ygg-chat-r run typecheck:server` passed, excluding test files per upstream config. No real model call, Electron launch/native rebuild, migration or executable.
- Limitations: per-instance launch idempotency only; durable checkpoint receipts are not durable paid-launch recovery. Stop after async child preparation cancels/drains returned handle but may not prevent already-dispatched provider request; synchronous committed publication cannot be undone by Stop. Actual resolver/role/admission/budget/HTTP auth still unimplemented.
- Next: P1 durable contracts/admission and fail-closed capability/provider policy; close pre-dispatch Stop/crash and registry semantics before wiring. Isolated Electron profile/data still required.

### Template for the next update

```text
Date / handoff revision:
Goal and user authorization:
Starting source commit / ending working-tree status:
Work completed and exact changed files/symbols:
Bug ID: symptom â†’ cause â†’ fix â†’ regression test (or still open):
Commands/tests actually run, cwd, exit codes, results:
Skipped checks and why:
Migrations/data effects/credential handling (no secret values):
Decisions made / remaining questions:
Next exact action and active TODO item:
```

Keep evidence append-only; correct stale current-state sections when needed and retain historical logs. Mark TODO items done only when their exit evidence exists. Update plan contracts when implementation materially changes, rather than letting this document describe a design the code no longer follows.

## 10. Ready-to-paste new-chat prompt

> We are building The Hadron Harness, a two-AI collaboration layer based on zayr0-9/Graviton. Read `wherearewe.md`, `PLAN.md` and `TODO.md` in the project folder before doing anything. Plan accepted; revision 3 confirms existing subagents already isolate provider session keys. Preferred hybrid: subagents for read-only phases, normal chat for permission-gated implementation, branch checkpoints referencing child transcripts. Revision 4 checkpoint-to-branch/barrier/idempotency/Stop proof passes in an unregistered internal module (12 new tests, total 115 passed/20 native skips; server typecheck passed). Next: durable P1 admission/contracts/policy and pre-dispatch Stop/crash coverage, keeping live-provider/UI paths unwired (FEASIBILITY.md). No shared REPL during independence. Source checkout and internal prototype modules exist; no enabled collaboration UI/API or .exe yet. See PROJECT_MAP.md for bundled tools, modular code and clean UI/colourful branches requirements. Preserve Graviton's branching and existing provider/tool runtime. Both general proposal/cross-review/synthesis and coding single-implementer/read-only-reviewer workflows were chosen. ChatGPT first; other providers only when actually supported. Do not modify the installed Graviton or live user database. Verify the checkout/commit and establish isolated dev data before implementing. Report the current active TODO and next exact step, then proceed only within my requested scope. Update the handoff and work/fix log after each session.

## 11. Transportability rules

Copy this entire folder to move the planning package. No conversation history, tool handles or volatile REPL variables are required to understand this state. Pinned upstream evidence is linked above. If source/code is later added, also carry its git changes/patches, dependency manifests and required redacted test artifacts. A Markdown handoff cannot reconstruct uncommitted code that was not copied. Do not transport secrets, provider tokens, personal chat databases or raw private workspace content by default. Check repository access and revalidate old assumptions after moving/resuming.

### 2026-11-02 â€” Durable admission review and recovery fix / revision 5

- User authorized continuing from the handoff. HEAD remains 44a142fc5be3af5ae963a58fe20ceedcba9223c1; changes remain uncommitted.
- Starting working tree already included unrecorded P1 work: shared/collaboration.ts; persistence/collaborationSchema.ts, collaborationRepo.ts and __tests__/collaborationRepo.test.ts; services/collaboration/proposalSessionService.ts and __tests__/proposalSessionService.test.ts; trusted admission changes in subagentRunService.ts and its tests; localServer.ts fresh DDL/migration 7 and MIGRATIONS.md. Preserved and reviewed these changes rather than attributing them to this session.
- Verified strict unknown-field/provider/model rejection, durable competing claims, exact config replay, scope/owner checks, pre-inference participant binding, Stop from a second service instance during preparation and interrupted claims refusing automatic rerun. Existing-service tests exercise token-refresh failure and tool-free execution denial using injected resolvers.
- Bug REC-1: reconcileInterrupted updated reserved/running participants even when their session was terminal. Restricted participant UPDATE to unfinished session IDs; added assertion preserving completed-session participants in collaborationRepo.test.ts. No schema change required by this fix.
- Validation from source/ygg-chat: npm --prefix client/ygg-chat-r run test:headless -- server/headlessServer/persistence/__tests__/collaborationRepo.test.ts server/headlessServer/services/__tests__/proposalSessionService.test.ts server/headlessServer/services/__tests__/proposalSpike.test.ts server/headlessServer/services/__tests__/subagentRunService.test.ts server/headlessServer/services/__tests__/subagentToolExecutor.test.ts server/headlessServer/services/__tests__/chatOrchestrator.phase2.test.ts server/headlessServer/services/__tests__/decisionBroker.test.ts server/headlessServer/services/__tests__/branchOrchestrator.test.ts
- Result: exit 0, eight files passed, 138 tests passed/20 existing native-addon skips. Earlier four-file run: 75 passed. npm --prefix client/ygg-chat-r run typecheck:server: exit 0 (tests excluded by upstream config). git -C source diff --check: exit 0, CRLF conversion warnings only.
- Updated collaboration README, TODO and current-state handoff. Feature remains internal/unregistered. Migration source exists but native Electron/fresh-upgrade runner parity was not exercised. No app launch, native rebuild, executable, real requests, credentials/live database changes or runtime migration executed.
- Next exact action: production registry integration test (injected resolver tests are not actual registry proof), migration runner parity on isolated fresh/legacy databases, startup-only recovery wiring, then request/deadline budgets. Full contracts/artifacts/events/retry policy and isolated desktop setup remain open.

### 2026-11-02 â€” Registry/migration/recovery gate / revision 6

- Continued approved staged implementation at unchanged pinned HEAD. Added fixtures/productionToolResolver.ts to execute the actual index.ts resolver source with real built-in definitions, explicit all-available host policy and empty custom registry, avoiding worker/auth startup. Five admission cases cover read_file, multi_call, repl, subagent and mcp_manager; ordinary [] resolves multi_call/repl while admitted provider input is empty and leaf execution never occurs. This is resolver-source integration, not Electron host discovery or custom/MCP loading validation.
- Added persistence/__tests__/collaborationMigration.test.ts: actual production migration registry/runner executed against Node SQLite; fresh-helper/v6-upgrade Hadron DDL parity, legacy chat preservation, idempotence, partial DDL failure leaving version unstamped/retry, and recovery placement/interrupted-state checks. Minimal parent tables are fixtures; full native production-schema parity remains open.
- Wired CollaborationRepo.reconcileInterrupted in localServer.ts immediately after runSchemaMigrations, before routes. No provider retry/adoption occurs. Initialization failure remains visible.
- Fixed test harness compatibility in server/__tests__/conversationCwdsMigration.test.ts and services/__tests__/compactionPersistence.test.ts: isolated VM migration contexts needed imported createCollaborationSchema after adding v7. No runtime behavior changed by these harness fixes.
- Final command from source/ygg-chat: npm --prefix client/ygg-chat-r run test:headless -- server/headlessServer/persistence/__tests__/collaborationMigration.test.ts server/headlessServer/persistence/__tests__/collaborationRepo.test.ts server/headlessServer/services/__tests__/proposalSessionService.test.ts server/headlessServer/services/__tests__/subagentRunService.test.ts server/headlessServer/services/__tests__/compactionPersistence.test.ts â€” exit 0, 72 passed/0 skipped across five files.
- Separate npm --prefix client/ygg-chat-r run test:server -- server/__tests__/conversationCwdsMigration.test.ts â€” exit 0, five passed. typecheck:server exit 0 (test sources excluded). Earlier three-file focused run: 52 passed, superseded by final run. No live providers, launch, native rebuild, live DB migration, credentials changes or executable.
- Next exact action: add bounded server-owned request budgets/deadlines to the internal proposal admission path, including transient retries and Stop/timeout cleanup tests; keep API/UI unregistered. Native Electron/schema/host discovery and isolated profile gates remain open.


### 2026-11-02 â€” Work log revision 7

Changed subagentRunService.ts, collaboration/proposalSessionService.ts, and their two test files; preserved earlier uncommitted changes. HEAD remains pinned upstream. Updated plan/feasibility/module README/TODO/handoff. User authorized next staged step.
## Revision 7 checkpoint â€” proposal request/deadline limits

Internal trusted proposals now have one ToolLoopService provider-router generate call per participant: maxTurns is forced to one, compaction and empty/error/finalization retries are disabled, and an empty result fails. Ordinary subagents keep their existing retry behavior. This is a loop-level request bound, not a token/currency guarantee: OpenAiChatgptProvider.generate can retry a pre-stream 401 after credential refresh; transport internals are not yet audited.

ProposalSessionService validates a server-owned deadline (default 120000ms, maximum 600000ms), persists effective limits in the exact admission config, checks expiry before child binding/publication and aborts owned children on timeout. Failed deadline sessions record the reason after cleanup; explicit Stop still yields cancelled. Config replay rejects changed limits. A previously stored internal pre-limit config will conflict rather than silently acquire a new policy. No automatic recovery/re-dispatch.

Deadline fences work/publication; it does not promise an uncooperative authentication/provider operation returns by that instant. Cleanup waits for owned work to settle, preserving honest state. Native/provider timeout behavior still needs validation. No new schema or live database mutation occurred.

Validation from source/ygg-chat: final test:headless run used collaborationRepo.test.ts, collaborationMigration.test.ts, proposalSessionService.test.ts, proposalSpike.test.ts, subagentRunService.test.ts, subagentToolExecutor.test.ts, chatOrchestrator.phase2.test.ts, decisionBroker.test.ts, branchOrchestrator.test.ts and compactionPersistence.test.ts at their existing persistence/services test paths. Result: ten files passed, 157 passed/20 existing native skips, exit 0. Focused three-file run: 79 passed. typecheck:server and git diff --check exit 0. Ten new cases cover empty/transient no-retry, running timeout cancellation, preparation timeout fencing and six invalid deadlines. No live provider calls, Electron launch/build, credentials or installed Graviton changes.

Next exact action: provider/transport retry and abort audit with mocked coverage; cap/label request usage at the appropriate boundary, then complete remaining artifact/event/recovery contracts and isolated desktop setup before route/UI exposure.


### 2026-11-02 â€” Work log revision 8

## Revision 8 â€” provider request policy and streaming cancellation

Trusted proposals now forward requestPolicy: single_attempt from SubagentRunService through ToolLoopService/ProviderGenerateInput to ChatGPT/Codex. This suppresses pre-stream 401 auth replay, pre-first-byte HTTP retries and auto WebSocket-to-HTTP fallback. Ordinary callers omit it and retain existing retries. One proposal permits at most one inference transport attempt; this is not a token/currency cap, and credential refresh is separate from inference. Explicit WebSocket transport still needs live/native validation; fallback suppression is tested at the mocked transport method boundary.

Bug CANCEL-2: streamResilience unlinks the parent signal after returning the first byte, so later stalled SSE reads could outlive Stop/deadline. Codex SSE parser now owns an abort listener for its whole read lifetime, cancels its reader, rechecks the signal and preserves partial output. Listener is removed at terminal exit. No shared retry engine or installed-app changes.

Changed runtime files: providers/openRouterProvider.ts; providers/openaiChatgptProvider.ts; providers/codex/codexResponsesProvider.ts, codexSse.ts, types.ts; services/toolLoopService.ts and subagentRunService.ts. Added providers/__tests__/proposalProviderPolicy.test.ts (nine cases), extended services/__tests__/subagentRunService.test.ts forwarding assertion, and updated docs/agent_context/agent_subagents_orchestration.md. All paths relative to source/ygg-chat/client/ygg-chat-r/server/headlessServer except the docs path under source/ygg-chat.

Validation from source/ygg-chat: npm --prefix client/ygg-chat-r run test:headless -- server/headlessServer/providers/__tests__/proposalProviderPolicy.test.ts server/headlessServer/providers/__tests__/openaiChatgptProvider.test.ts server/headlessServer/providers/__tests__/codexWebsocket.test.ts server/headlessServer/services/__tests__/proposalSessionService.test.ts server/headlessServer/services/__tests__/proposalSpike.test.ts server/headlessServer/services/__tests__/subagentRunService.test.ts server/headlessServer/services/__tests__/toolLoopService.test.ts
Result: seven files passed, 155 passed/16 existing skips, exit 0. Initial three-file run: 88 passed. typecheck:server exit 0 (test files excluded); git diff --check exit 0 with CRLF warnings. An extra attempted streamResilience.test.ts filter exited 1 because no such test exists; no runtime/test assertion failure. Existing provider suite covers normal HTTP retries and new tests cover auth retry compatibility, 401/429/503/network single-attempt failures, abort during auth/open/read, partial retention and fallback denial.

No live provider request, Electron launch/build, native addon rebuild, schema/data/credentials mutation or executable produced. HEAD remains pinned upstream with accumulated uncommitted changes. API/UI remains unregistered. Next: establish isolated Hadron development app/data/auth/update namespaces and non-production defaults before any Electron launch; finish P1 artifact/event contracts and native schema parity before feature exposure. Provider spending approval remains required for live smoke tests.


### 2026-11-02 â€” Work log revision 9

## Revision 9 â€” desktop identity isolation and dual-provider UI contract

Added electron/hadronBootstrap.ts as main.ts first import. Sets separate Hadron release/development userData and Chromium session directories beneath Electron appData, explicit app name/ID, Hadron settings path and loopback-only binding before importing server singletons. server/runtimeIdentity.ts centralizes Conf options and development cloud denial. Main/adapter, LSP, custom tool settings and fallback settings stores use these options. Hadron Conf refuses a missing initialized directory rather than opening Graviton settings. envLoader skips parent .env discovery for Hadron desktop. No environment file or personal store read during this work.

CredentialVault uses Hadron service/account and no legacy-service migration, with a separate credential lock directory. electron-builder.json now has com.hadron.harness, The Hadron Harness, Hadron artifact names and publish:null. Main protocol is hadron-harness instead of yggchat; app cloud login is explicitly blocked pending a separate backend plan. Main updater setup and install IPC cannot use the upstream feed. Central RailwayClient rejects requests before token refresh/network in Hadron; other direct network paths still need auditing. Package npm identity/internal icon assets remain upstream; no release-readiness claim.

New server/__tests__/hadronIdentity.test.ts covers bootstrap with mocked Electron/filesystem, distinct packaged/development paths, fail-closed settings, separate mocked vault/no legacy migration, disabled builder publishing and GET/POST/PATCH/DELETE cloud rejection before auth/network. Final server run: keytarSecrets.test.ts, hadronIdentity.test.ts, credentialVaultLock.test.ts â€” 21 passed, three files, exit 0. Separate headless railwayClient.test.ts: 12 passed, exit 0. Both typecheck:electron and typecheck:server passed; diff --check passed (CRLF warnings). Earlier bootstrap test run: eight passed, superseded by final suites. No native API or real credentials were used.

User confirmed two independent provider entry points in UI. Added UI_DESIGN.md: Agent A/B each get provider/model selectors and own connection status, shared composer, two live panes, session Stop, compact phases, coloured branch/transcript links, explicit implementer/read-only reviewer and permission attribution. Separate selectors mean distinct execution sessions, not automatically separate provider accounts. Current internal support remains ChatGPT-only; unsupported choices disabled with reasons. Specification only, no collaboration renderer/API implemented.

No Electron launch/build, native rebuild, real provider requests, installed Graviton/database/credential changes or .exe. Isolation is incomplete: hooks/resources/workspace defaults, inherited environment/direct cloud paths, renderer localhost fallback and OAuth callback-port coexistence require audit before launch. Updated PROJECT_MAP links UI_DESIGN; current source HEAD unchanged at pinned upstream with uncommitted changes.

Next exact action: finish no-launch isolation audit for hooks/resources and renderer server selection (no fallback to Graviton's port), direct cloud/credential paths and callback coexistence. Then validate an isolated desktop build and complete remaining P1 API/event contracts before enabling collaboration UI.


### 2026-11-02 â€” Work log revision 10

## Revision 10 â€” renderer endpoint, hooks/resources and auth boundaries

Fixed cross-instance endpoint hazard: desktop getLocalServerOrigin/getCachedLocalServerOrigin now reject missing, foreign, failed or stale IPC discovery rather than guessing port 3002 or reusing a stale endpoint. Removed unused static LOCAL_API_BASE export. localServer health reports process.pid; Electron accepts only an exact own-process match, including rejection of legacy health responses without a PID. Async/sync origin tests cover failure, foreign status, absent IPC/configured override, timeout, cache expiry and verified custom port. Native browser/health coexistence has not been launched.

Hadron bootstrap now overrides inherited managed custom-tool/hook/theme directories into its own profile. hookStorage skips upstream bundled hook/settings seeding under Hadron; builder omits .ygg/settings.local.json and .ygg/hooks resources. Themes remain upstream read-only assets pending release audit. Project/workspace context hooks and all context-loading defaults still require inspection before launch. No personal files were read/changed.

Hadron Electron config disables automatic OAuth callback listener, avoiding a startup claim on Graviton's port 1455. Existing manual code exchange routes remain, but usability/coexistence is not verified and no login was performed. Direct upstream app session acceptance, code exchange and app credential refresh now use the same cloud-access denial as central RailwayClient; ChatGPT auth remains separately supported. Other direct remote clients still need review.

Changed paths under source/ygg-chat/client/ygg-chat-r: src/utils/api.ts and new api.isolation.test.ts; electron/main.ts, hadronBootstrap.ts, electronHostAdapter.ts; electron-builder.json; server/localServer.ts, hooks/hookStorage.ts, auth/runtime.ts, appLogin.ts, refreshAdapters.ts; server/__tests__/hadronIdentity.test.ts and hookStorage.test.ts. Updated Electron agent-context docs.

Validation from source/ygg-chat (separate runs, not one combined suite): test:renderer -- src/utils/api.isolation.test.ts src/features/chats/subagentClient.test.ts: 23 passed/two files, exit 0. test:server -- server/__tests__/hadronIdentity.test.ts server/__tests__/hookStorage.test.ts: final 17 passed/two files, exit 0. test:headless -- server/headlessServer/services/__tests__/authMigration.test.ts server/headlessServer/services/__tests__/railwayClient.test.ts: 17 passed/two files, exit 0. Total 57 passing cases across these separate commands, no skips. typecheck:electron and typecheck:server passed; diff --check passed with CRLF warnings. Mocked Electron/filesystem bootstrap, temporary hook fixture, synthetic credentials/fetch only; native Electron/full renderer build untested.

Next: finish context/project hook and direct remote-client audit, review manual OAuth and renderer startup behavior after fail-closed origins, then perform an isolated build (without production data/login). P1 artifact/event routes/UI remain unwired. UI_DESIGN.md dual Agent A/B provider controls remain the accepted direction. No Electron launch, real AI/network call, native rebuild, installed-app data mutation or .exe.


### 2026-11-02 â€” Work log revision 11

## Revision 11 â€” context isolation and first successful desktop bundles

Closed HOOK-3: an empty Hadron managed hook directory previously triggered hookRunner's ancestor/home search. Under Hadron it now returns only managed profile settings, including an empty list, so a project .ygg/settings.json command is never adopted implicitly. Added hadronHookIsolation.test.ts with a synthetic project command and mocked bash executor; no command ran.

Added runtimeContextHome() and used it for default home scope in context/instructionFiles.ts, skillsDiscovery.ts, agentsLoader.ts and contextLoader.ts. Hadron global instructions/skills/agents default to <userData>/context-home. Explicit caller homeDir remains respected. Project and ancestor instructions remain workspace context when that root is selected; this is not a claim that project files are ignored. Bootstrap clears inherited YGG_AUTO_MEMORY_DIRECTORY; explicit future user context/memory sharing remains a separate setting. Context metadata docs updated.

Validation from source/ygg-chat: test:server -- server/__tests__/hadronHookIsolation.test.ts server/__tests__/hadronIdentity.test.ts server/__tests__/hookStorage.test.ts: 18 passed/three files, exit 0. Separate test:headless -- server/headlessServer/services/__tests__/contextLoading.test.ts: 22 passed, exit 0. Both are synthetic/temp/mock tests. No real provider requests or app sign-in.

FIRST BUILDS: npm --prefix client/ygg-chat-r run build:electron:main passed, exit 0 (includes typecheck:electron, typecheck:mobile, esbuild main/preload/tool utility/analytics worker/mobile UI). npm --prefix client/ygg-chat-r run build:electron passed, exit 0 (project TypeScript build and Vite Electron renderer; 7442 transformed modules, Vite reports 1m4s for its stage). Warnings: api.ts mixed static/dynamic imports and large chunks. Built outputs are electron/main.mjs, preload.mjs, toolRuntimeUtility.mjs, localAnalyticsWorker.mjs and dist-electron/ plus mobile assets, all in the development checkout. Static bundle inspection confirmed bootstrap HADRON_DESKTOP assignment precedes credential-vault namespace initialization. This is not execution of the bundles.

Build-generated tracked vite.config.js/.d.ts were restored to their starting upstream state; no original local edits existed in those paths. Fixed extra EOF blank lines introduced by editing context source. Final git diff --check exit 0 (CRLF conversion warnings only). HEAD remains pinned upstream; accumulated source work remains uncommitted. Lockfiles unchanged.

No Electron launch, native addon rebuild, .exe packaging, personal profile/credential/database mutation or live network inference. Dependencies were originally installed with scripts disabled; native Electron loadability remains unverified. Direct network audit covered central cloud and app auth boundaries, not every inherited tool's intentional web access; do not declare a network-isolated app. UI_DESIGN dual selectors remain specified, not implemented.

Next exact action: check native dependency/runtime readiness and isolated startup behavior (no login/paid requests), then finish versioned P1 artifact/event/status contracts and authenticated local API before rendering Agent A/B controls. Packaging, full provider login/coexistence and clean-Windows .exe acceptance remain open.


### 2026-11-03 â€” Work log revision 12

## Revision 12 â€” native runtime probe and compiler prerequisite (2026-11-03)

Installed the pinned Electron 38.8.4 executable by running source/ygg-chat/node_modules/electron/install.js (exit 0). Downloaded keytar 7.9.0 N-API prebuild using node ../prebuild-install/bin.js --runtime=napi --verbose from its hoisted node_modules directory (exit 0). Only checkout dependencies and normal download caches changed; no installed Graviton files or credentials accessed. No lockfile changes.

Important workspace correction: dependencies are hoisted into source/ygg-chat/node_modules, while @electron/rebuild is in the client node_modules. Early checks against client node_modules/electron incorrectly suggested the package itself was absent; actual require.resolve revealed the hoist. Two broad rebuild API calls exited 0 without generating SQLite's binding; they are not evidence of native readiness. A direct rebuild targeting the hoisted better-sqlite3 directory gave the actionable failure below.

Pinned better-sqlite3 11.10.0 has no Electron-v139 Windows-x64 prebuild: direct prebuild-install --runtime=electron --target=38.8.4 returned HTTP 404, exit 1. Direct @electron/rebuild at that module directory failed, exit 1: Could not find any Visual Studio installation to use. Kept pinned dependency version; did not install system-wide compilers or change upstream dependency versions.

Added scripts/check-hadron-native.mjs and npm check:hadron-native. It starts pinned electron.exe with ELECTRON_RUN_AS_NODE=1 and windowsHide, loads required modules and probes SQLite only in memory. It does NOT start the Electron app, create a profile, call credential APIs, create a PTY/shell, or make provider requests. Observed output: Electron 38.8.4/ABI139, keytar ready, node-pty ready, better-sqlite3 missing binding; exits 1 intentionally. This is the real current runtime readiness result, overriding broad rebuild success messages. git diff --check passed with CRLF warnings; no tests/build re-run for the diagnostic script/package script addition.

Compiler candidate inspected read-only: winget show --id Microsoft.VisualStudio.2022.BuildTools --exact --source winget --disable-interactivity reports Microsoft Visual Studio BuildTools 2022 version 17.14.44. Proposed next action requires C++ Build Tools/Windows SDK installation outside the checkout, potentially administrative rights and substantial disk space. User has not yet approved this system-wide prerequisite. Alternative is continue API/UI work while native startup remains gated; changing the pinned SQLite version is a separate dependency decision, not a silent workaround.

Next: obtain user choice on installing the C++ build prerequisite, then direct native rebuild and check:hadron-native before isolated app startup. Keep no live-provider/no-login limits. Collaboration API/UI remains unregistered; dual provider selector specification unchanged. Bundles from revision 11 remain the last successful JS builds; no installer or normal Electron application launch yet.


### 2026-11-03 â€” Work log revision 13

## Revision 13 â€” approved C++ tools and passing native readiness (2026-11-03)

User explicitly approved installing Visual Studio Build Tools 2022 with C++ support after the revision-12 prerequisite question. Executed winget install --id Microsoft.VisualStudio.2022.BuildTools --exact --source winget --accept-source-agreements --accept-package-agreements --silent --disable-interactivity --override "--wait --quiet --norestart --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended". Winget verified the installer hash, completed successfully, exit 0. This authorized system-wide developer tooling change is separate from the checkout; no forced reboot requested. vswhere confirms VC.Tools.x86.x64 at C:/Program Files (x86)/Microsoft Visual Studio/2022/BuildTools; installationVersion 17.14.37827.9 (winget package label was 17.14.44).

Direct @electron/rebuild targeting the hoisted source/ygg-chat/node_modules/better-sqlite3, Electron 38.8.4 and force:true completed, exit 0. npm --prefix client/ygg-chat-r run check:hadron-native from source/ygg-chat now exits 0: Electron 38.8.4, ABI139, better-sqlite3 ready, keytar ready, node-pty ready. SQLite check opens only :memory: and executes SELECT 1. No credential API calls or PTY/shell creation. Native bindings now target Electron; plain Node native tests may still skip on ABI mismatch, so do not treat this as a Node-ABI rebuild.

Added NATIVE_SETUP.md with approved installer command, workspace-hoist warning, direct rebuild/native-check instructions and observed success. No app runtime source changed in this session. Final diff --check exit 0 (CRLF warnings); dependency manifests/lockfiles unchanged from revision 12. Earlier JS builds remain the last successful builds. Installed tooling/native compilation changed host developer tools and checkout node_modules/build/download caches as authorized.

No normal Hadron/Graviton application launch, app profile/database creation, provider login/inference, installer packaging or installed Graviton modification. Native readiness does not prove production migrations, startup/shutdown, renderer interaction, tools or the collaboration UI work.

Next exact action: controlled isolated startup/native schema smoke with no login/live providers, checking own profile/server PID and shutdown before UI exposure. Remaining P1 artifact/event/status contracts, authenticated collaboration API and Agent A/B selector renderer remain to implement. Do not ask again for the already approved compiler installation.


### 2026-11-03 â€” Work log revision 14

## Revision 14 â€” native production-server startup smoke (2026-11-03)

Added electron/hadronStartupSmoke.ts, scripts/check-hadron-startup.mjs and npm check:hadron-startup. Dedicated windowless Electron entry dynamically imports the production server factory only after configuring a fresh temp profile. Shared configureHadronEnvironment(dataDir) extracted to runtimeIdentity.ts and reused by normal bootstrap and smoke; synthetic in-memory settings, disabled secrets/tool-execution ports, no BrowserWindow, no callback listener, ephemeral loopback port. Global fetch is denied; health requests alone use a captured fetch directly against the returned own-server origin. This is not a comprehensive raw-socket/network sandbox and not an interactive app launch.

Actual final smoke passed, exit 0: Electron 38.8.4, native better-sqlite3, sqlite-vec enabled, migrations v1â€“v7 applied, both hadron tables present, health PID matched, custom tool guide copied into the new profile, double close succeeded and the listener stopped. blockedNetwork empty (zero intercepted fetch attempts). Fresh profile C:/Users/rajka/AppData/Local/Temp/hadron-startup-oKUNvO; portable report copied to validation/native-startup-2026-11-03.json. No credentials, live AI requests or personal/Graviton database used. Native production fresh-schema creation is now exercised, but upgrade of a real legacy production schema still needs its own fixture.

Fixed resource issue discovered by smoke: customToolLoader.resolveGuideSourcePath now prefers injected resourcesDir instead of the test bundle's app path. Fixed upstream builder typo CUSTOM_TOOLS_GUIIDE.md to existing CUSTOM_TOOLS_GUIDE.md for both source and destination. Expected sqlite-vec optional-candidate warning remains: @sqlite/vec unavailable, then installed sqlite-vec loads successfully.

Harness corrections recorded: first run failed before initialization due to duplicate createRequire in bundle banner; renamed banner import alias. Second harness waited for app.whenReady via top-level await, preventing main module startup completion; moved async lifecycle into a non-awaited runSmoke function. Initial typecheck also caught missing toolSandbox host port; supplied a disabled stub. Two failed smoke processes were stopped by exact checkout executable and startup-smoke command-line match; did not target installed Graviton. Final typecheck and native smoke pass. Early failed fresh temporary profiles remain diagnostic-only.

Validation from source/ygg-chat: npm --prefix client/ygg-chat-r run check:hadron-startup exit 0; typecheck:electron exit 0; test:server -- server/__tests__/hadronIdentity.test.ts server/__tests__/hadronHookIsolation.test.ts: eight passed/exit 0; separate test:tools -- server/tools/__tests__/customToolLoader.test.ts: two passed/exit 0. git diff --check exit 0 (CRLF warnings). Last complete renderer/main development builds remain revision 11; smoke bundles are built from current source each run. No release installer generated and no normal main/renderer launched.

Updated NATIVE_SETUP.md and Electron subsystem docs. Source HEAD still pinned upstream, accumulated changes uncommitted. Next: finish versioned P1 session status/artifact/event contracts and owner-authorized local API plus fake-provider route tests, then implement UI_DESIGN.md's Agent A/B provider/model controls and dual panes. Interactive renderer startup/login/coexistence, native upgrade parity and .exe acceptance remain gates. Keep all live-provider requests behind explicit user limits/approval.


### 2026-11-03 â€” Work log revision 15

## Revision 15 â€” internal proposal HTTP/status API (2026-11-03)

Added shared ProposalSessionStatus schemaVersion1 projection; ProposalSessionService.status rechecks owner/workspace access and returns phase, state/revision, effective limits, selected models, canonical run/stream references and proposal checkpoint references labelled verified:false. It omits private child handles, task/context packet and provider diagnostics. Stored limits must validate; legacy/malformed configs require explicit recovery. Added typed CollaborationOwnerMismatch/ProposalAccessDenied errors; start/read/Stop access failures can map consistently without leaking diagnostics. Stop now rechecks workspace access.

Added unregistered routes/collaborationRoutes.ts: POST /api/collaboration/proposals admits synchronously then returns 202 while observing completion rejection; GET /:sessionId returns status; POST /:sessionId/stop fences owned work. Explicit enabled flag and injected authenticatedOwner are mandatory. Disabled=404, unauthenticated=401, malformed=400, owner/access denied=403, admission conflict/rejection=409, unexpected read/Stop=generic500. Requests never supply authoritative owner/capabilities. HTTP disconnect does not cancel admitted work; explicit Stop does.

Added routes/__tests__/collaborationRoutes.test.ts (seven cases), using actual ProposalSessionService/repositories and Node SQLite with fake providers through local HTTP. Test principal header is synthetic transport only, NOT production auth. Covers immediate acceptance/two streams, duplicate admission/completed replay, sanitized artifacts/status, disabled/unauthenticated routes, unsupported provider/authority fields, changed config, cross-owner read/Stop, revoked workspace access, durable cancellation and async provider failure/no automatic retry. Production composition root does not import/register this module, so no new live inference entry point exists.

Added collaboration/API.md and updated README with exact implemented scope: proposal-only phase; completed means proposal checkpoint completion, not full collaboration success. Polling status is not an append-only event log; revision is session-transition revision, not token sequence. Existing stream references require separate owner-checked streaming access before UI live integration. Full versioned artifacts/evidence/events and cross-review/synthesis remain unfinished.

Validation from source/ygg-chat: npm --prefix client/ygg-chat-r run test:headless -- server/headlessServer/routes/__tests__/collaborationRoutes.test.ts server/headlessServer/services/__tests__/proposalSessionService.test.ts server/headlessServer/services/__tests__/proposalSpike.test.ts server/headlessServer/persistence/__tests__/collaborationRepo.test.ts: four files, 46 passed/0 skipped, exit 0. Earlier two-file run 23 passed; final supersedes it. typecheck:server and typecheck:electron passed; diff --check passed with CRLF warnings. No migrations, normal app launch, login/live AI or installer this session.

Next exact action: provide a production-trusted desktop principal and stream-access boundary behind a disabled feature flag; build renderer client/setup state and dual Agent A/B provider/model controls against fake API fixtures. Do not use test headers, request-body user IDs or unvalidated provider defaults as production authority. Native/JS startup evidence remains revisions 11â€“14; renderer visible interaction, real login/coexistence and .exe are still open gates. No user action required for these development steps.


### 2026-11-03 â€” Work log revision 16

## Revision 16 â€” setup panel, client and desktop capability candidate (2026-11-03)

Implemented src/components/CollaborationPanel/CollaborationPanel.tsx (not mounted): independent Agent A/B provider/model fieldsets, connection labels, shared task, gated Start and session Stop callbacks, locked active configuration, generic errors and proposal-only labels. No fixed provider catalog or live auth status is invented; props carry server-validated options later. Separate A/B state helpers in src/features/collaboration/setup.ts reset only the changed agent model, validate availability and copy frozen admission input. General/coding selector, live panes, cross-review/synthesis UI and branch navigation still pending.

Added renderer client.ts using verified getLocalServerOrigin and caller-supplied trusted capability, bearer header only, encoded IDs and no automatic retries. Rejects unsupported status version/phase/limits/participant/artifact shapes. This UI client currently targets A/B IDs; it is not an arbitrary participant client. No trusted IPC getter is supplied in the running app yet, so client/panel cannot launch inference.

Added server/headlessServer/services/collaboration/desktopAccess.ts capability candidate: process-local 32-byte grant, loopback request validation, constant-time bearer comparison, owner AND auth-session binding, explicit revoke and stable issuance within the same principal/session for concurrent requests. Account/session changes deny old grants. Candidate is not connected to main-frame IPC, production principal provider, stream authorization or route registration. Do not claim the test header becomes production authentication. Follow existing trusted-main-frame IPC guard when wiring.

New tests: desktopCollaborationAccess.test.ts (two), setup.test.ts (two), client.test.ts (three), CollaborationPanel.test.tsx (one static-render case). Final renderer run also includes api.isolation.test.ts: 12 passed/four files, exit 0. Headless run with desktopCollaborationAccess.test.ts and existing collaborationRoutes.test.ts: nine passed/two files, exit 0; later rerun of the two access tests passed after stable issuance/session-binding refinements. Total distinct final suite counts 21 across separate renderer/headless runs; do not add repeated tests. Server/Electron typechecks pass.

npm --prefix client/ygg-chat-r run build:electron passed (tsc -b and Vite; 7442 modules, Vite stage 1m17s; existing mixed-import/large-chunk warnings). Latest unmounted client-validation edits occurred after that build's initial TypeScript stage, so ran full tsc -b again via the client-resolved typescript/bin/tsc module; exit 0. First guessed hoisted compiler path failed MODULE_NOT_FOUND, corrected using client dependency resolution. Unmounted modules are statically checked/tested, not claimed present in the active app bundle/tree. Generated tracked vite.config.js/.d.ts restored; last diff --check passed with CRLF warnings.

Updated module README, collaboration API notes and PROJECT_MAP. No live provider requests, visible window, migrations, native rebuild, login or installer this session. Source HEAD remains pinned with uncommitted changes. Next exact action: wire trusted main-frame capability issuance and server principal/stream checks behind an explicit disabled feature gate; mount setup in a fixture/demo-only integration and implement dual stream panes with cancellation/reattach tests. No user action needed. Do not enable live inference until approved provider test limits and auth/safety gates are satisfied.



### 2026-11-03 â€” Work log revision 17

## Revision 17 â€” guarded IPC and mounted fixture preview (2026-11-03)

Added shared HADRON_LIVE_COLLABORATION_ENABLED=false, guarded collaboration:availability/capability handlers in electron/main.ts, preload methods and ElectronAPI declarations. They use the existing mainWindow/mainFrame authHandle guard. Availability reports preview true/live false; capability issuance throws while disabled. Dormant principal callback binds current local owner, process/app auth generation and Codex session; auth notifications revoke grants. No production collaboration routes or authorized stream route are wired, so no inference entry point is enabled. Do not flip the shared constant without completing backend grant registration and live-test approval.

Added CollaborationPreview.tsx and CollaborationStreams.tsx, mounted as the separate /hadron-preview route in App.tsx. In Electron its hash URL is #/hadron-preview after the app is running. Two independently selected simulated models, shared task, two labelled response panes, explicit simulation/no-account/no-branch banner and Stop-both behavior. Fixture route has no collaboration API/provider imports, no credentials or chat writes. Timers are cleaned up on effect teardown; previewState reducer owns separate A/B text/cursors, rejects duplicate/reordered/old-session/post-Stop frames and resets on new session. These are fixture projection semantics, not tested real SSE replay/reattach. Normal Chat integration remains unmounted. Added connectionLabel to distinguish simulated connection from real account status.

ProposalSessionService.ownsStream adds an owner/workspace-checked stream-membership predicate, covered in existing service test. No streaming HTTP endpoint currently consumes it. Existing generic upstream stream route is unchanged; collaboration must not rely on it as the completed scoped authorization boundary.

Tests from source/ygg-chat: test:renderer -- src/features/collaboration/previewState.test.ts src/features/collaboration/setup.test.ts src/features/collaboration/client.test.ts src/components/CollaborationPanel/CollaborationPanel.test.tsx: nine passed/four files, exit0. test:headless -- services/__tests__/proposalSessionService.test.ts and desktopCollaborationAccess.test.ts at their existing full paths: 19 passed/two files, exit0. test:server -- server/__tests__/hadronDesktopBridge.test.ts: two passed, exit0. Bridge test executes actual main.ts guard/registration source in a synthetic VM: false gate denies grant; test-only true gate rejects foreign windows/subframes. Total separate suite counts 30; static-render/reducer tests do not prove visible keyboard/layout interaction.

build:electron:main passed with Electron/mobile typechecks and main/preload/tool utility/analytics/mobile bundles. build:electron passed (project TS + Vite, Vite stage57.68s, existing large-chunk/mixed-import warnings). Renderer build output retained at validation/renderer-build-r17.log. Generated tracked vite.config.js/.d.ts restored after build. diff --check passed before restoration with CRLF warnings. UI_DESIGN and renderer README updated. No login, paid/live AI request, normal window launch or installer this session.

Next exact action: build the owner-authorized collaboration stream replay route and real client stream lifecycle with disconnect/reconnect/cancel tests, then connect backend principal/capability registration while the live gate stays disabled. Integrate setup and panes into normal chat only after scoped stream/provenance/feature-off checks. Cross-review/verification/synthesis, coding role/write-lease, real provider/login/coexistence and release gates still remain. No user action is needed for the next development steps.


### 2026-11-03 â€” Work log revision 18

## Revision 18 â€” scoped replay endpoint and client reader (2026-11-03)

Added GET /api/collaboration/proposals/:sessionId/streams/:streamId?fromSeq=N to the still-unregistered internal route module. Requires enabled flag, authenticated owner, current workspace access, stream membership in the durable session and matching registry conversation. Cursor validation rejects malformed/unsafe/negative values, unavailable retained history (including zero after truncation) and future cursors. Missing replay stream=410; out-of-range history=409. RunSession.canReplayFrom adds strict scoped admission without changing legacy attach behavior.

Before every response data frame, route rechecks owner/workspace/feature access. One-second idle checks close revoked viewers too. access_revoked closes only the subscriber, never the underlying inference. HTTP disconnect detaches; explicit session Stop still owns cancellation. Terminal buffered replay works without new inference. Replay remains in-memory and cannot survive process loss; persisted transcript/status recovery stays explicit.

Added renderer stream.ts and client.stream: header-only capability, scoped URL and cursor, incremental UTF-8/CRLF SSE parsing, per-frame/pending-buffer bounds, strict contiguous sequence, duplicate replay suppression, terminal fencing, abort cancellation/release and structured cursor-bearing errors. A disconnect requires explicit GET reattachment, never an inference launch. No reconnect supervisor or normal Chat integration yet. Regression refinement ensures a large batch of valid frames is not rejected as one oversized frame.

Expanded real-service/SQLite HTTP tests from seven to14: owner/stream/cursor checks, truncation, disconnect/reconnect without new launches, revoked access before a frame and while idle, explicit Stop with terminal replay, wrong registry conversation. Registry tests retain all15 existing passes. Renderer reader tests cover split bytes/CRLF, comments, cursor replay/gaps, invalid/null frames, revoked access, stalled-read detach and large valid batch versus oversized frame. Client transport test confirms scoped header-auth replay.

Final validation from source/ygg-chat: test:headless -- server/headlessServer/routes/__tests__/collaborationRoutes.test.ts server/headlessServer/services/__tests__/runSessionRegistry.test.ts: 29 passed/two files, exit0. Separate test:renderer -- src/features/collaboration/stream.test.ts src/features/collaboration/client.test.ts src/features/collaboration/previewState.test.ts: 14 passed/three files, exit0 (supersedes earlier13 run). Total43 across separate suites, no skips. typecheck:electron and client-resolved tsc -b passed. Last tiny frame-bound placement change was runtime-tested in final renderer suite. diff --check passed; generated tracked Vite config outputs restored. No full Vite rebuild this session; last full builds revision17. No normal app launch/login/live providers/native rebuild/installer or installed Graviton changes.

Updated collaboration API/renderer README. Production integration remains disabled/unregistered. Security gate: upstream generic /api/streams/:id route is unchanged and would bypass scoped collaboration authorization if live streams were registered; close that path for collaboration-owned streams BEFORE enabling/registering real collaboration. Add registry provenance/guard integration without changing ordinary single-agent behavior. Next exact action: generic stream read/abort bypass fencing plus server principal/grant registration under false live gate, then real stream supervisor/Chat pane integration and permission/workflow gates. No user action required.


### 2026-11-03 â€” Work log revision 19

## Revision 19 â€” generic stream bypass fence (2026-11-03)

Added readonly chat/collaboration RunSession accessScope (ordinary scope remains default). Trusted SubagentRunService.prepareRun marks admitted streams collaboration BEFORE started/publication/provider dispatch; actual registry test checks scope in onPrepared. Scoped collaboration SSE now also requires that registry scope. Resume preparation remains ordinary scope and is explicitly pending ownership audit before live use.

Generic GET /api/streams/:id, POST /api/streams/:id/abort, and duplicate client-stream chat POST now reject protected IDs with403 before replay, cancellation or inference, including the legacy non-resumable chat-post path. Generic registry replace/create cannot recycle collaboration IDs or abort their owner before rejection. Process-local scope tombstones survive delete/reaper eviction. Added CollaborationRepo.ownsStreamId indexed lookup and injected it into production headless registry to fence saved IDs after restart; no config/transcript returned by lookup.

Added collaborationStreamFence.test.ts: generic read/abort/duplicate POST denial without cancellation/subscriber/inference, ordinary replay/abort retained, scope replacement denied before abort, eviction tombstone and simulated persisted lookup protection. Expanded real repository binding test for persisted lookup, actual SubagentRunService/RunSessionRegistry scope-before-dispatch test, and scoped route tests to use trusted scope.

Final test command from source/ygg-chat: npm --prefix client/ygg-chat-r run test:headless -- server/headlessServer/routes/__tests__/collaborationStreamFence.test.ts server/headlessServer/routes/__tests__/chatRoutes.resumable.test.ts server/headlessServer/routes/__tests__/chatRoutes.test.ts server/headlessServer/routes/__tests__/collaborationRoutes.test.ts server/headlessServer/services/__tests__/runSessionRegistry.test.ts server/headlessServer/services/__tests__/subagentRunService.test.ts server/headlessServer/persistence/__tests__/collaborationRepo.test.ts
Result: seven files,106 passed/0 skipped, exit0. Initial five-file run45 passed, superseded. typecheck:electron passed. Native check:hadron-startup passed against current bundled source, fresh profile and production schema/registry query wiring: health own PID, generic unowned stream returns410, migrations7, both Hadron tables, guide, double close and listener shutdown verified; zero intercepted fetch attempts. Portable report validation/native-startup-r19-2026-11-03.json. No normal visible app/login/provider requests/installer this session. diff --check passed with CRLF warnings. No full main/renderer build this session; smoke separately bundles current source.

Live gate remains false and collaboration routes unregistered. Stream bypass is closed for registered/saved collaboration IDs, not a claim of full subagent API security: generic transcript read/list/mutation and manager resume/send/cancel entry points require audit/fencing before enabling real sessions. Plain native legacy-upgrade fixtures/full interaction/release tests remain open. Installed Graviton files/data/settings/credentials unchanged.

Next exact action: fence canonical collaboration transcript and manager control/resume paths using durable run ownership, preserve ordinary subagent behavior, then backend principal/grant integration under false gate and real Chat stream supervisor/panes. No user action required; do not re-ask settled isolation/compiler/provider choices or launch paid/live tests without limits.



### 2026-11-03 â€” Work log revision 20

Added CollaborationRepo.ownsRunId and production SubagentRunService durable ownership callback. Trusted admissions also record process-local protected run IDs immediately after row creation, before started events. Generic getRunByHandle returns null for protected runs, lineage/tool-call transcript lists filter them, and generic latest-stream lookup returns null when a tool call includes protected runs. All manager status/wait/send/cancel/resume actions resolve through getRunByHandle before control; internal coordinator cancellation remains available. resumeDetached additionally refuses protected run IDs before CAS reopen, transcript repair or provider preparation. This preserves the trusted session Stop path.

Validation: subagentRunService (52), subagentToolExecutor (30), collaborationRepo (10): 92 passed, zero skipped. New regression covers persisted handle/list hiding, mixed tool-call results, stream-reference suppression and resume rejection before any reopen. Real SQLite binding regression checks run ownership before/after bind. Electron typecheck passed before final test-only additions and moving the same protected-run insertion earlier; final typecheck rerun below. No live AI, window, login, native rebuild or installer. Installed Graviton untouched.

Remaining: broader generic CRUD/branch transcript mutation audit (including parent deletion/export behavior), route-level boundary tests and backend principal/grant integration under false gate; then real Chat stream supervisor/panes. These guards do not constitute a completed full API authorization audit. Production collaboration routes remain unregistered and live gate false.


### 2026-11-03 â€” Work log revision 21

Audit found legacy server/routes/runStateRoutes.ts directly bypassed the headless manager guards. Added production durable CollaborationRepo callbacks to its registration in localServer. Protected run IDs now reject generic create/upsert, transcript append and status mutation before repository access (403); parent/conversation transcript lists filter protected runs. Protected stream IDs reject durable ledger GET/POST/PATCH before record reads/writes, and mixed conversation ledger lists omit them. Repository cache is now per registration rather than a module singleton, avoiding cross-database instance reuse.

Also found insertSubagentMessage ON CONFLICT(id) could overwrite a different run's message via an ordinary run ID. Production SQL now updates only when existing and incoming run_id match. Regression executes the extracted production prepared SQL in real in-memory Node SQLite, checks cross-run overwrite is ignored and same-run updates still work. No schema migration needed for this prepared-statement change.

Validation: test:server runStateRoutes.test.ts seven passed. test:headless subagentRoutes (13), collaborationStreamFence (3), subagentRunService (52), subagentToolExecutor (30), collaborationRepo (10): 108 passed; total115 distinct tests, zero skipped. typecheck:electron passed. check:hadron-startup passed on fresh isolated profile with production registration/DB callbacks, schema7, own health PID, clean double-close, zero blocked network attempts. Report validation/native-startup-r21-2026-11-03.json. No full renderer build or visible app/login/live providers/installer this turn. Installed Graviton remains untouched.

Audit scope: canonical subagent table access is through runStateRoutes/SubagentRunRepo and the protected headless service. Main messages/branch exports intentionally contain checkpoint excerpts, not private canonical transcripts. Source anchor/conversation deletion cascades canonical runs; collaboration session/participant references also cascade. Deletion during active work, lineage cascade effects and surviving stream-ledger provenance across parent deletion/restart still require explicit lifecycle/retention tests before enabling live collaboration. Do not claim the entire deletion/export audit completed.

Next: resolve deletion/retention provenance and active-session cancellation on parent removal, then bind backend principal/grants under the existing false live gate and build the real Chat stream supervisor/panes. Routes remain unregistered/live AI disabled; user action unnecessary.


### 2026-11-03 â€” Work log revision 22

Added append-only schema migration8 hadron_collaboration_deletion_guards and shared fresh-install trigger setup. BEFORE DELETE session guard aborts deletion (including anchor/lineage/conversation foreign-key cascades) while session is created/running/stopping. User must Stop and await cancellation before retrying deletion; no automatic cancellation/deletion flow is claimed. A terminal-session cleanup trigger removes owned streaming_runs, subagent_messages and subagent_runs before durable participant references disappear. Ordinary run records remain untouched. Process-local replay protection still retains tombstones after deletion.

Tests: CollaborationRepo now15 cases (five new lifecycle cases): populated-v7 trigger install/reinstall, all four parent/direct deletion paths, atomic refusal for all three active states, all four terminal states, unrelated deletion and ordinary records preserved. ProposalSessionService now18 cases (one new real-service test): while both mocked providers run, delete is blocked; Stop remains blocked until promise drains, then terminal deletion clears canonical transcripts/runs and no checkpoints publish. Initial fixture revealed no message FK in that minimal schema; cleanup now explicitly deletes messages too, tested both with/without FKs.

Validation: final headless two-file run33 passed/zero skipped. Server migration/legacy route tests12 passed/zero skipped. Total45 distinct tests. Electron typecheck passed. Native startup smoke passed against current source, fresh isolated profile, migrations1..8, own health PID, zero blocked fetch attempts and clean shutdown; report validation/native-startup-r22-2026-11-03.json. No normal window, login, live provider requests, full renderer rebuild or installer. Installed Graviton untouched. Full interactive deletion error UX is pending normal Chat integration; legacy routes currently surface generic errors on database refusal.

Next exact action: bind trusted main-process principal/capability to backend collaboration routes behind false gate, then implement real renderer stream supervisor and dual Chat panes. Keep paid/live inference disabled until approved bounded tests and remaining workflow/auth/release checks. No user action required.


### 2026-11-03 - Work log revision 23

Connected main-process capability authentication to backend via new desktopHost module. Main installs existing authenticator; trusted main-frame IPC alone issues tokens. Backend never uses body/query identity. Production now registers all four proposal routes behind shared HADRON_LIVE_COLLABORATION_ENABLED=false (supersedes earlier unregistered claims). Exact local conversation user ownership and project user ownership required. Production model allowlist explicitly EMPTY; changing feature flag alone cannot dispatch paid work. Coordinator forwards trusted owner as provider userId to both children. Real standalone local identity/login/account/model admission remain unvalidated; current principal depends on publicAuthState.user. Do not enable live inference yet.

Validation: main-frame bridge3 tests, headless proposalSessionService18 + collaborationRoutes14 + desktopAccess2: total37 distinct passes/zero skips. Electron typecheck passes. Registering route exposes its SSE payload typing to Electron graph; fixed explicit Record typing without changing wire format. Native isolated startup passes schema8, own health PID and clean shutdown; all four proposal endpoints explicitly return404 with forged Bearer headers while feature is false. Zero intercepted network attempts. Report validation/native-startup-r23-2026-11-03.json. No visible normal app, login, live AI, full renderer build or installer; installed Graviton untouched. Windows legacy/mixed text encodings encountered in editing; source edits use UTF-8, handoff log appended as ASCII without rewriting existing bytes.

Next: renderer A/B stream supervisor, separate cursors, status polling, explicit replay reconnect, unmount detach without Stop, explicit Stop-both and session replacement fencing; then normal Chat dual-pane integration under false gate. Local identity/model policy plus full general/coding/review/verification/synthesis and release checks remain. No user action needed.


### 2026-11-03 - Work log revision 24

User requested a quick desktop launch shortcut for later. Configured NSIS createDesktopShortcut=true, shortcutName='The Hadron Harness' in existing independent builder config. This is future installer behavior, not a shortcut created now or a completed installer test. Installed Graviton unchanged.

Implemented renderer CollaborationSupervisor: observation/replay only (no Start method), independent A/B text/cursors/stream identities, status polling, explicit reconnect GET from saved cursor, per-stream errors, generation fencing for late status/frames/Stop acknowledgments, response size bound, terminal fencing, explicit Stop call, and detach/abort on dispose or session replacement without automatic Stop. Client status accepts AbortSignal. Stream failures do not auto-retry inference or automatically reconnect; user explicitly requests replay/status recovery. Status polling pauses on errors and terminal state.

Added CollaborationSessionView wired to supervisor and trusted Electron capability getter, disabled by shared false live gate. Includes independent response labels/status, reconnect buttons, session error recovery and explicit Stop-both; previous-session text hidden immediately on prop replacement. It is reusable but NOT mounted in normal Chat yet. CollaborationStreams now supports individual status and optional reconnect; existing simulation route unchanged. Existing setup stays separate from observing an existing session.

Validation: renderer supervisor7 + reader8 + client4 + component static3 =22 passed/zero skipped. Includes independent replay positions, no implicit Stop, late status/Stop/frames on replacement, terminal no-reopen, polling/status failure, duplicate/gap fencing and disabled viewer markup/no fetch. Full client-resolved tsc -b passed; no generated tracked Vite config changes. diff --check passes (existing CRLF warnings). No full Vite build, visual interaction/window, live AI, native startup rerun or installer this turn. SSR does not prove mounted effect or keyboard/layout behavior. Initial test assertion used unsupported Vitest matcher, replaced with supported count/arguments checks and rerun.

Next exact action: integrate collapsed setup/session view into normal Chat without disturbing Heimdall or transcript virtualizer geometry, wire explicit admission context/selection under false gate, then mounted effect/interaction and visible layout checks. Backend local identity/login/model allowlist still pending (production model allowlist empty). Full workflows and release gates remain. No user action required.


### 2026-11-03 - Work log revision 25

Mounted a desktop-only Work together action in normal Chat's ConversationToolbar. Opens CollaborationWorkspace using native modal dialog/portal outside transcript virtualizer/Heimdall geometry. Dialog starts closed, focuses Close, supports Escape/Close with native focus restoration, owns separate A/B provider/model controls and shared task, and shows CollaborationSessionView response panes. Workspace keyed by conversation; closure uses identity guard to avoid an old dialog clearing a new conversation's state. Desktop-only entry/mount; ordinary web toolbar unchanged.

This is a DISABLED integration: unavailable ChatGPT collaboration option, empty models, Start disabled. No account connectivity is invented. No source anchor/context/admission wiring or real saved session selector is implemented yet; sessionId is null and status remains setup-only. Do not claim live admission or live text works through the mounted Chat entry. Existing reusable supervisor/view supports actual sessions but production allowlist remains empty/feature false. Same provider/model and independent sessions versus accounts are explained in dialog. Future desktop shortcut stays configured only; no installer/shortcut changes executed.

Added check:hadron-ui script: bundles actual workspace component into an isolated fixture, launches hidden pinned Electron BrowserWindow with fresh temp userData, sandbox/context isolation/no Node renderer, blocks non-file resource loads and replaces fetch to fail. Checks four labelled selectors, disabled Start, initial keyboard focus, Close, focus restoration, reopen/Escape, narrow dialog overflow, no fetches. Saves desktop/dark/mobile screenshots and JSON. Final run success; copied artifacts validation/collaboration-*-r25*. Inspected desktop/mobile captures: side-by-side A/B on desktop, stacked mobile, scrollable constrained modal. This is a real mounted component test, not a normal app/login/full chat/tree interaction test.

Validation: renderer collaboration tests22 passed plus toolbar6 passed =28 distinct passes/zero skips. Full build:electron passed tsc -b and Vite7453 modules,1m10s Vite stage with existing mixed-import/large-chunk warnings. Initial build caught prior-turn deferred Stop test's overly narrow inferred return type, fixed mock annotation then build passed. Initial UI test looked in wrong dist path; corrected to production dist-electron/assets and reran successfully. Final minor Chat desktop/closure guards followed build; final tsc -b rerun tracked separately. Initial final tsc invocation from docs root could not resolve TypeScript; corrected client cwd. No native startup rerun/main bundle/login/live providers/installer; installed Graviton untouched.

Next: wire explicit frozen-anchor/context and trusted provider/model metadata to workspace under false gate; resolve local desktop principal in standalone Hadron without upstream app login, and add saved-session selection/status with safe ownership checks. No approved models or live calls until explicit bounded tests. Full review/verification/synthesis/coding and release tests remain. No user action required.
Revision25 final verification: client-cwd tsc -b passed after final desktop mount/closure guard changes. No generated tracked Vite config differences.


### 2026-11-03 - Work log revision 26

Connected normal Chat selectedPath/conversationMessages/currentLineageId to captureCollaborationAnchor. On dialog open, freezes exact saved tip/lineage and text JSON from selected user/assistant/ex_agent messages only. Rejects missing/duplicate/cross-conversation path and context over28000 characters without silent truncation. Sibling branches, files, tool results/system messages excluded. Product dialog shows selected text-message count and expandable Review shared context. Still no Start request; production feature false, model allowlist empty, workspace admission remains unavailable.

Added guarded read-only collaboration:setup IPC in main/preload/types: schemaVersion, liveEnabled, ownerAvailable, ChatGPT ready boolean and empty models only. No credential/capability/email/account values. Workspace fetches on open, fences late close/conversation responses and accurately labels connection/model approval state. Existing local_login_enabled path supplies publicAuthState.user without upstream app/provider login. Source-backed runtime test confirms local enable/disable returns/removes local principal while app/provider remain signed out. Isolated Hadron settings/profile remain boundary; no auth runtime behavior changed.

Validation: renderer context2 + supervisor7 + static components3 =12 passes; server main-frame bridge4 + local principal1 =5 passes; total17 distinct/zero skipped. Full client tsc -b passes. build:electron:main passes Electron/mobile typechecks and main/preload/tool utility/analytics/mobile bundles. Isolated mounted Electron UI test now uses real context capture and fixture read-only metadata, verifies correct selected text/no tool output, four selectors, Start disabled, focus/Close/Escape/restoration/mobile overflow and zero fetches. JSON validation/collaboration-ui-r26-2026-11-03.json; desktop screenshot validation/collaboration-desktop-r26.png inspected. UI fixture uses existing r25 production CSS and current esbuild component; no full Vite build this turn, no normal app/login/live provider/native startup/installer. Installed Graviton untouched. diff --check passes with existing CRLF warnings.

Next: implement owned saved-session discovery/selection and persist selected session reference per conversation, connect to actual session viewer under false gate, and wire explicit frozen snapshot admission callback once approved model metadata exists. Production models remain empty; cannot enable live Start just by toggling frontend. Full review/verification/synthesis/coding, provider login/coexistence and installer/release tests still pending. No user action needed for next internal development.


### 2026-11-03 - Work log revision 27

User explicitly wants a say in UI design when ready; existing layout remains provisional. Continue backend/session work without treating current UI as final. Added owner/conversation-authorized saved-session discovery GET /api/collaboration/proposals?conversationId=...&limit=1..50&before=... behind same false feature gate. Repository bounds deterministic descending session-ID pages (not chronological order); service requires explicit conversation authorization before querying, then rechecks each session/workspace via status. Public summaries include session/conversation/phase/status/revision and A/B provider/model labels only; no packet, private handles or stream/run refs. nextBefore cursor; default20. No timestamps/schema changes.

Production uses same strict exact local owner/project authorization for discovery and individual sessions. Renderer client list method uses header-only trusted grant, encoded query, optional AbortSignal, bounded versioned page validation and rejects cross-conversation results without retry. No UI layout changed or session picker mounted this round. Saved session references must still be reauthorized on reopen; no auto Start/resume.

Validation: headless HTTP16 + service18 + repository16 and renderer client6 =56 distinct passes/zero skipped. Electron typecheck and full client tsc -b pass (last added client negative runtime-only test after tsc pass). Native isolated startup schema8 passes with all FIVE endpoints, including discovery, returning404 behind false gate; own health PID, zero intercepted network, clean shutdown. Report validation/native-startup-r27-2026-11-03.json. No normal visible app, login/live AI, full Vite/main rebuild, installer or Graviton modifications. diff --check passes with existing CRLF warnings.

Next: backend/session selection controller with conversation/owner fencing, explicit paging, saved-session reauthorization and connect existing observer, keeping UI provisional. Gatefalse/modelsempty. User subsequently asked to continue autonomously without stopping until user input required; honor that and do not end after each small revision. UI design review and live paid test limits need user involvement later, not now.


### 2026-11-03 - Work log revision 28 (continuing autonomously)

Added SavedSessionsController: explicit bounded paging, every selection reauthorized through status, discovered IDs only, conversation/generation/abort fences, refresh clears selected authority, no Start/Stop/resume methods. SavedCollaborationSessions provisional functional selector wired to workspace -> existing CollaborationSessionView; hidden while live flag false. No persistent selection cache/auto reopening; caller must explicitly choose a discovered session. UI design remains subject to user input.

Added owned participant saved transcript GET /:sessionId/participants/:participantId/transcript. Rechecks session/workspace/owner, binding and run conversation, returns only settled completed/aborted/error visible output, verified=false, max1Mchars. No prompt/user packet/thinking/raw errors/tool output; no resume. Missing/unsettled record404. Client validates scoped identities/version/size/status. Supervisor only falls back on live replay410; ordinary disconnect/auth errors do not trigger fallback. Fallback completion is generation-fenced, terminal and labelled partial when noncompleted. This supports re-opening output after process replay buffers disappear without new AI calls.

Tests: renderer session browser4/supervisor10/client7/static components3=24 pass. HTTP routes17 pass (includes settled-only transcript recovery, foreign owner, revocation, feature-off and no extra provider requests). Electron typecheck passed; full client tsc-b passed before final test-only additions. Native startup schema8 and all SIX endpoints404 under false gate, clean shutdown, zero intercepted network; report validation/native-startup-r28-2026-11-03.json. Isolated mounted UI gate-off checks pass/no fetch, report collaboration-ui-r28-2026-11-03.json. No live provider calls/login/installer/Graviton changes. Production approved models empty.

User explicitly requested continue without stopping until needed. Do not end after routine revision; continue toward remaining admission/workflow/auth/release gates, preserving user UI design review and explicit paid-test approval. Next: wire explicit frozen admission with ambiguous-response/retry safety, then broaden targeted integration regressions and address remaining workflow phases.


### 2026-11-03 - Work log revision 29 (continuing autonomously)

Added CollaborationAdmission once-only POST coordinator and wired frozen snapshot callbacks into provisional workspace behind false gate. Saves identity-only recovery marker BEFORE POST; if storage unavailable, no request. Unknown replies cannot resubmit; GET status recovery coalesces and validates exact session/conversation; even404 keeps duplicate fence. Fresh controller instance reads saved marker and requires recovery. Only confirmed terminal status permits explicit Prepare another task and clears marker. Marker contains session/conversation/version only, never task/context/token. Closing/disposal detaches callbacks only. Production models still empty; no paid dispatch possible. Showing a different saved session no longer exposes Stop for another admission session in setup panel.

Fixed context-preview max mismatch: shared PROPOSAL_CONTEXT_MAX_CHARS=16000 now drives both parser and renderer snapshot capture (previous28000 preview limit could prepare context rejected by server). No silent truncation. Added initial unregistered reviewPacket data builder: requires completed proposal barrier, exact owner/workspace, two durable bindings, canonical model/provider/anchor/prompt hash, fork receipt attempt/result hash and existing checkpoint paths. Bounded excerpts6000chars each explicitly marked truncated/unverified; packet64KiB limit, immutable output. No review provider calls or phase scheduling yet. Real SQLite test rejects early/foreign/tampered proposals and prepares reciprocal packets without extra inference.

Broader validation: renderer collaboration/toolbar50 passed10files; headless proposal/manager/ownership148 passed7files. New reviewPacket test later increases proposalSessionService18->19 (19 passed final module run). Full build:electron passed7457modules/Vite56.3sec, existing chunk/import warnings; context constant was changed while build was running, final typecheck/test rerun still needed for final source. No live AI/login/installer/Graviton changes. UI gate-off smoke passes/current workspace, JSON validation/collaboration-ui-r29-2026-11-03.json. Production source is independent; no normal app launched.

Next: complete review packet/admission validation, remaining durable workflow phase/artifact/evidence contracts and scheduling. User UI design review is required before final appearance; user approved continuing autonomously until input needed. Do not stop after each small revision.


### 2026-11-03 - Work log revision 30

Added generalWorkflowPolicy.ts (internal, not scheduled/registered): immutable plan for2 proposals+2 cross-reviews+0 provider verification+1 chosen synthesis, one review round, toolPolicy none, derived per-participant request maxima3/2. This is NOT approved production spend or an executing workflow; current production proposal policy remains1 per participant, model allowlist empty/livefalse. Evidence projection keeps claims unverified absent explicit trusted server-observed/human-attested sources, retains contradictions and rejects model-assertion provenance. Actual trusted evidence adapters/durable artifact ledger/phased dispatch still pending.

Expanded reviewPacket real-SQLite regression: unverified/instruction-like model output stays quoted data,6000char excerpts marked truncated, revoked workspace denied, UTF-8 total packet cap checked separately from config byte cap. Initial multilingual fixture exceeded existing durable config byte cap before review; adjusted to valid60KB config plus review excerpts to exercise intended64KiB review rejection. Module remains internal/unregistered and dispatches nothing.

Final integrated checks: headless153/8files + renderer50/10files + server17/4files =220 distinct tests passed, zero skipped. Full client tsc-b passes latest source. Full main/preload build passes Electron/mobile types and bundles. Full renderer build passes7457modules/Vite56.3sec (context sharedconstant changed during build; latest tsc/tests pass final constant). Isolated mounted UI rerun with latest built CSS passes frozen-context/four-controls/Start-disabled/focus/Close/Escape/restoration/mobile/no-fetch. JSON validation/collaboration-ui-r30-2026-11-03.json; screenshot collaboration-desktop-r30.png. Last native startup r28 schema8/all six endpoints404 remains current server wiring; no need to repeat unchanged native setup. diff --check pass; no tracked generated Vite config diffs observed. No paid/live calls, normal app login, installer, installed Graviton changes.

User wanted UI input before final design and autonomous work until needed. After advancing backend several revisions without stopping, asked asynchronous layout preference: main Chat switch single/two-agent, separate side workspace beside chat/tree, or prototype dialog. No response yet; do not infer approval. Current layout provisional. Concrete screenshot available for review. Next UI layout work depends on preference; backend remaining work includes durable full-workflow phase/artifact/evidence/attempt records, review/synthesis scheduling, coding one-writer lease and approval/permission tests. Provider sign-in/coexistence, bounded paid test approval and installer/clean-Windows tests remain future user/external gates.


### 2026-11-04 - Work log revision 31: user-selected side workspace

User answered UI question: separate workspace beside chat and branch tree. Implemented this direction in normal desktop Chat; removed modal/portal shell. New ChatCollaborationLayout keeps chat/tree coordinate space in its own flex region (containerRef moved there), and docks collaboration to the right on wide windows. Narrow windows stack it below chat/tree. Main chat remains interactive, no backdrop/focus trap. Close/Escape inside workspace restore opening control focus. Toolbar reports workspace controls/expanded state instead of dialog semantics. Workspace stays keyed to conversation; existing session lifecycle/livefalse/modelsempty unchanged. Provider/response grids now respond to available pane width via auto-fit rather than viewport media breakpoints.

Fine styling/widths remain provisional; user chose location, not final aesthetic approval. Updated UI_DESIGN with explicit user direction, superseding modal notes. Colourful Heimdall implementation unchanged; divider coordinates still use isolated chat/tree rectangle. Full actual Chat/tree interactive regression has not been run; mounted fixture exercises the same layout shell/workspace with illustrative chat/tree, not real database data.

Validation: renderer collaboration/toolbar51 tests pass10files (one new layout structural case), full build:electron (tsc-b + Vite7458modules,1m8s stage) passed; existing mixed-import/large-chunk warnings. Updated isolated Electron UI fixture uses actual layout shell/workspace and current built CSS. Checks desktop dock beside chat/tree, main chat textarea can receive focus while workspace stays open/no modal, separate A/B controls, selected context, Start disabled, close/Escape/focus restoration, mobile stacking/no pane overflow, zero fetches. All pass. Captured/inspected wide light and narrow dark screenshots. Artifacts validation/collaboration-ui-r31-2026-11-04.json, collaboration-workspace-r31.png, collaboration-workspace-mobile-r31.png. No paid/live AI, normal app/login/native rebuild/installer, or installed Graviton changes.

Next: get user feedback on this concrete side-workspace preview before polishing layout; continue remaining durable full-workflow phase/artifact/evidence/attempt scheduling, coding role lease and provider/release gates independently. Shared live flag false and approved model list empty. User previously requested autonomous work until their input is needed; a concrete visual review is now appropriate, not another abstract location question.


### 2026-11-04 - Work log revision 32 (continuing autonomously)

User approved workspace arrangement and requested file chooser alongside shared task. Implemented Add files native input (multiple), readable/removable attachment list, local UTF-8 text/code reading and context preparation. Up to5 files/64KB each; current full context max16000chars enforced before Start, no silent truncation. Unsupported/binary/invalidUTF8/empty files reject explicitly. First supported formats are text/code (not PDF/Word/images yet). Selected files do not upload or start inference. Files serialize as data with branch context into same frozen packet for both agents; typed instructions optional with file-only defaulttask. No permissions/tools derive from file contents. Updated branch-context explanation. Workspace placement approved, fine UI still may evolve.

User also requested two separate simultaneous jobs, confirmed plan for Independent jobs mode: separate task/files/conversation/session/Stop per agent, no automatic exchange; coding jobs separate project folders. Added unregistered read-only IndependentJobsSpike feasibility runner using existing SubagentRunService/trusted tool-none/single-attempt path. Two real-service/fake-provider tests prove distinct private packets/provider sessions, same-model allowed, stopping A leaves B running, independent outputs and early isolation/model rejection. This is not a UI mode/live feature yet.

Added migration9 createIndependentJobsSchema and IndependentJobsRepo for durable job identity/config/claim/binding/Stop/terminal/startup-interrupted records, indexed ownership lookups. Parent deletion blocked while active; terminal deletion purges own canonical transcript and stream ledger only. Startup reconciliation never reruns work. Production generic stream/subagent manager/legacy ledger fences now consult BOTH proposal and independent-job ownership. No independent-job service/routes/controller are registered; next step is durable execution service under false live gate, then mode UI.

Validation: renderer collaboration/toolbar53 tests11files pass (new attachment cases included). IndependentJobsSpike2 and independent repo3 tests pass; migration runner5 passes. Full build:electron passed (tsc-b/Vite7459modules48.46sec); final client tsc-b after new prototype passed before durable repo addition. Electron typecheck after migration wiring passed. Native startup now schema9/three Hadron tables, health ownPID/clean shutdown/all six existing proposal endpoints404/zero blocked fetches. Mounted UI checks chooser invocation, selecting/listing/removing real browser File, separate selectors, responsive dock, main chat interactive, focus/Close/Escape/noHTTP all pass. Reports validation/collaboration-ui-r32-2026-11-04.json, native-startup-r32-2026-11-04.json; screenshot collaboration-files-r32.png. No paid AI/login/normal installed app/installer/Graviton changes. More integrated validation follows service wiring.

Continue autonomously per user instruction; do not stop at routine checkpoint. UI base position approved. No user action needed yet. Keep livefalse and model allowlist empty; full general/coding workflows, independent-job live/durable service/UI and release tests remain unfinished.

## Revision 33 - 2026-11-04: document attachments and durable independent jobs

- Shared task supports file-only instructions or typed instructions plus local text/code/PDF/DOCX attachments. PDF worker is bundled locally; DOCX uses plain-text extraction. No upload, OCR, remote worker or silent truncation.
- Independent jobs now have durable migration9 records, owner-scoped status, atomic two-active-job capacity, cancellation/draining, startup interruption reconciliation, guarded cleanup, and private run/stream fencing.
- IndependentJobService and five HTTP routes are registered behind the false live gate with no approved production models. Each job owns one tool-free, single-attempt run. Stopping A leaves B running. Canonical settled output is available only through its authorized job.
- Replay transport is shared with proposal routes and checks authorization throughout viewing; disconnect does not stop inference.
- Renderer independent-job client validates scope/status/transcripts and never retries Start automatically. UI/source-conversation admission remains next.
- Validation: 165 headless + 58 renderer + 17 server = 240 tests passed; main/renderer builds and client typecheck passed. Isolated native/UI reports saved in validation with r33 names. No live AI, installed Graviton access, normal-app sign-in or installer test.
- Next: separate owned job contexts and per-job tasks/files/response/Stop UI, with unknown-admission recovery and no duplicate inference. General cross-review/synthesis and coding write leases remain future work.
## Branding confirmed - 2026-11-04

The user supplied C:/Users/rajka/Desktop/eyehadron.jpg as the Hadron Harness logo. An unchanged project copy is assets/branding/eyehadron.jpg. Use this artwork for Hadron branding; app/installer/desktop icon derivatives and their small-size legibility review are pending. The blue/purple eye and HH artwork does not by itself approve a complete UI colour scheme.

Completion sequence: finish Independent jobs UI and recovery; complete shared-task review/verification/synthesis and coding permission enforcement; show user the branded UI; validate isolated normal desktop login and bounded live provider flows with user input; package/test the independent Windows installer and desktop shortcut, with license/source notices.
## Revision 34 - 2026-11-04: Independent jobs UI and automatic Markdown continuity logs

- Workspace now offers Work together / Independent jobs. Independent A/B have separate task and PDF/DOCX/text/code file inputs, response areas, Start, Stop, status/reconnect and new-job controls. Mode switching preserves drafts. Each launch prepares its own owned local conversation and anchor without copying the selected chat.
- Context preparation is deterministic/idempotent and transactional. It checks owner/local storage/project access and rejects identity/source/slot conflicts. Independent-job admission persists identity before the only inference POST; unknown responses remain fenced across reload. Detaching never cancels inference; closing during context preparation prevents a later launch.
- User requested automatic .md job/project logs. AgentJobJournal writes one local Markdown record per independent job or collaboration participant under the database profile's hadron-job-logs directory. It records goal/context, status, visible progress, work/test/fix caveats and next actions. Writes are atomic and flushed; checkpoints occur at admission/binding, every five seconds while active, Stop and terminal state. Hidden reasoning, tool frames and credentials are excluded.
- Logs survive restart; startup appends interrupted state without repeating provider requests. They are continuity data, never tool authority or proof that a model's claimed test/fix happened. Current jobs are tool-free and logs explicitly say no project edits or tests were executed.
- Owner-authorized journal viewing and Save .md copy are wired for both modes. Independent jobs also offer Prepare follow-up from log: original goal plus a bounded, explicitly excerpted recovery packet; this prepares a NEW draft and never starts it automatically. Reattach original files if the continuity excerpt is insufficient.
- Logs are retained local artifacts in the Hadron profile. Full retention/export/deletion policy remains a release check. A filesystem failure before initial log creation prevents dispatch; later failures do not relaunch inference, and status/read errors expose unavailable logging.
- User's original logo is copied unchanged into the renderer assets and displayed in the workspace header. New independent layout remains provisional for the user's design review.
- Validation: 193 headless tests, 66 renderer tests and 17 server tests (276 total), Electron main/renderer builds and client typecheck. Native smoke now launches TWO isolated Electron processes against a temporary profile: first seeds a running fixture with notes; second confirms interruption reconciliation and preserved Markdown notes with no network. All fifteen proposal/job/context/journal/continuity endpoints remain 404 while live disabled. UI fixture verifies independent drafts/file isolation, mode preservation, bundled PDF/Word extraction, responsive dock and zero HTTP calls.
- Evidence: validation/independent-jobs-light-r34.png and independent-jobs-r34.png; collaboration-ui-r34-2026-11-04.json; native-startup-r34-2026-11-04.json; sample-agent-job-r34.md is synthetic fixture output, not a real task.
- Still pending: complete general cross-review/verification/synthesis scheduler, coding permissions/write leases, usable normal desktop sign-in/coexistence, bounded approved live provider tests and independent Windows installer/shortcut. Live flag false and all production model allowlists empty; installed Graviton untouched.
Revision34 final check: late pre-Stop status poll regression passes; total renderer coverage66 / overall276. UI preview and the question asking the user to keep/change the new Independent jobs layout were presented; no design answer recorded yet. Full general/coding workflows remain next; no live requests or installer.

## Revision 35 - 2026-11-04: separate job trees and subscription-provider requirement

The user accepted the two-mode layout ("a little plain but good") and requested two trees for two independent jobs, then repeated the instruction to continue alone. IndependentJobTree now provides a separate expandable task/run history per job with independent selection, authenticated owner/conversation checks and no mutation of the main Chat tree. This is a read-only projection of the current job's frozen task and one owned run, not full Heimdall editing/branch navigation. Existing shared-task proposal branches remain in the shared conversation.

Tree backend/client and ownership checks pass; mounted Electron fixture proves A's selected response does not alter B's selected task. Renderer/main builds pass (renderer7469 modules). Focused renderer tests11 and service/routes9 pass after tree changes; aggregate previous193 headless + updated67 renderer +17 server =277 tests across the targeted files. New UI report: temp hadron-ui-OGedkY; native two-process report: temp hadron-startup-T3HNoX. Schema9/three Hadron tables, sixteen disabled endpoints, restart notes preserved and no HTTP/provider calls.

New confirmed requirement: OpenAI AND Anthropic/Claude accounts, BOTH via subscription sign-in, with easy Connect buttons like Graviton. Do not substitute an Anthropic API key or assume Claude is already integrated. The current base provider router has ChatGPT/OpenRouter/Bedrock/LMStudio/Zai; NO direct Claude subscription provider. Collaboration contracts/admission/UI are still ChatGPT-only. This is now the next foundation to implement before completing mixed-provider workflow scheduling.

Verified official Anthropic docs 2026-11-04:
- https://code.claude.com/docs/en/legal-and-compliance#authentication-and-credential-use permits end users signing into the UNMODIFIED Claude Code binary using their own subscriptions; third-party apps must not collect/intermediate Claude.ai session tokens.
- https://code.claude.com/docs/en/authentication documents separate CLAUDE_CONFIG_DIR per account, including settings/history/subscription credentials.
- https://code.claude.com/docs/en/cli-reference documents claude auth login/status, --restricted, --safe-mode, --tools "", --disallowedTools "*", --strict-mcp-config, --permission-prompts none, --max-turns1, --no-session-persistence.
- https://code.claude.com/docs/en/env-vars documents nonessential-traffic disabling and CLAUDE_CODE_MAX_RETRIES in the retry-watchdog description.
- https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-claude-plan says signed-in SDK/claude -p usage still draws from subscription limits (updated October7).
- npm registry read-only query found official @anthropic-ai/claude-code version2.1.318 with win32-x64/arm64 optional binary packages. Get-Command claude returned no executable. No Claude installed, launched, signed in or paid request yet.

Next: vendor an unmodified pinned official Claude engine locally in Hadron, isolated process/config/runtime and official auth flow, adapt provider contracts/allowlists/grant invalidation for mixed providers, then general cross-review/synthesis and coding controls. Never copy tokens from installed Graviton or other Claude profiles. All model allowlists remain empty/liveflagfalse. General-workflow schema/service work has NOT started; only design discussion, no migration10.
## Release platform requirement - 2026-11-04

The user explicitly requires Windows AND macOS for later sharing. Windows gets an .exe installer; macOS gets separate .dmg/.app (optionally zip) artifacts. Plan/test both Apple Silicon arm64 and Intel x64. Do not claim Mac readiness based on Windows tests. Keep runtime paths, keychain/config isolation, process launch/cancel, bundled Claude engine and native SQLite/keytar/node-pty portable. macOS signing/notarization, real Mac validation and distribution notices are release gates; no installer is created yet.

Claude connection choice is confirmed twice: subscription / official Claude Code sign-in, not an API key. OpenAI continues the existing ChatGPT subscription path. Use easy separate Connect buttons. Official pinned Claude runtime installation has started ONLY inside source/ygg-chat/client/ygg-chat-r/vendor/claude-code, with install scripts disabled; no system-wide install, credentials migration or sign-in.
## Revision 36 - 2026-11-04 - Windows subscription runtime foundation

User priority: Windows first; macOS follows after Windows works. Both ChatGPT and Claude must support the user's subscriptions. Continue autonomously and maintain Markdown handoff files.

Implemented and checked:
- Vendored exact official, unmodified Claude Code 2.1.318 via isolated vendor/claude-code package and lockfile; install scripts disabled, no global install. Native Windows x64 executable present. Do not commit node_modules/binary.
- ClaudeCodeRuntime resolves only Hadron's pinned binary, uses its own CLAUDE_CONFIG_DIR and empty working directory, drops inherited API tokens/Node injection/provider overrides, and bounds administrative command output/deadlines. It never reads Claude token files.
- Trusted Electron IPC exposes status/start sign-in/cancel sign-in, guarded to the main frame. Official Claude process owns sign-in and credentials. Sign-in changes invalidate collaboration grants. Application quit cancels its own pending login. No actual sign-in has been invoked.
- Windows packaging hook validates exact target/version and includes only native runtime files and notices outside ASAR. Unsupported targets fail explicitly; Mac packaging is intentionally gated until later work. No installer produced yet. This is packaging groundwork, not distribution/licensing approval.
- npm run check:hadron-claude PASSED using a fresh temporary profile: installed=true, version=2.1.318, connected=false, reason=signed_out, loginState=idle. Only --version/auth status executed; inferenceInvocations=0. Evidence validation/claude-runtime-r36-2026-11-04.json.
- Focused checks: 4 Claude runtime unit tests, 5 desktop bridge tests, 7 Node packaging/build tests passed. Electron main/mobile typechecks and main bundle passed after changes. New login lifecycle tests mock the administrative process; real browser callback remains untested.

Important findings / next work:
- Claude inference adapter is NOT implemented; provider contracts/UI still admit only OpenAI and production allowlists remain empty. Live flag remains false. No paid/live inference, no credentials copied, installed Graviton untouched.
- Existing upstream ChatGPT OAuth hardcodes Codex client identity and localhost:1455. Hadron disables that callback listener to avoid colliding with Graviton; therefore normal Hadron subscription sign-in is NOT proven. Do not advertise it as ready.
- Official current OpenAI open-source Sign in with ChatGPT documentation describes dynamic_agent_client registration, a stable Hadron host ID, an ephemeral 127.0.0.1 loopback callback, issued app client IDs, PKCE/state/nonce, verified ID-token signatures, resource/scopes, and OAuth inference at api.openai.com/v1/responses (store:false,stream:true). This needs a separate Hadron implementation; do not route the new token to the old ChatGPT backend endpoint. Legacy unverified JWT metadata parsing is not adequate ID-token verification.
- Implement/test proper isolated ChatGPT flow, official Claude execution adapter, qualified mixed-provider admission and connection UI. Then normal Windows launch/sign-in and explicitly bounded live validation with the user; then general cross-review/synthesis, coding controls, installer and shortcut. Mac deferred.
- Claude CLI internal network retries must be verified; one CLI invocation/max-turns is not proof of exactly one HTTP request. Do not overpromise existing single_attempt transport semantics for Claude.

Official references consulted (2026-11-04):
https://code.claude.com/docs/en/legal-and-compliance#authentication-and-credential-use
https://code.claude.com/docs/en/authentication
https://code.claude.com/docs/en/cli-reference
https://developers.openai.com/siwc/token-sharing-open-source/sign-in
https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference

Resume source files: server/headlessServer/providers/claudeCodeRuntime.ts, claudeRuntimeHost.ts; electron/hadronBootstrap.ts, main.ts, preload.ts; scripts/claude-packaging.mjs, runtime-packaging.mjs, check-hadron-claude.mjs; vendor/claude-code/. Auth integration: server/auth/authSessionManager.ts, credentialStore.ts, runtime.ts, refreshAdapters.ts and server/routes/managedOAuthRoutes.ts. Preserve all accumulated uncommitted work.
## Revision 37 - 2026-11-04 - ChatGPT isolated auth foundations and local Git checkpoint

Implemented, not yet connected to production UI/provider:
- hadronChatgptSignIn.ts: official dynamic registration, stable host ID contract, issued-client checks, PKCE/state/nonce, signature/issuer/audience/expiry/account validation using pinned jose 6.2.15, granted subscription scopes, one-use bounded exchange, cancellation and generic errors. No API key/client secret or legacy Codex client ID.
- hadronChatgptLoopback.ts: owns a fresh ephemeral IPv4 loopback listener before browser URL is returned; wrong state cannot cancel the pending real flow; duplicate callbacks cannot exchange twice; timeout/cancel/success close only its own listener. No actual browser opened or account contacted by tests.
- hadronChatgptStore.ts: injected protected cipher (Electron safeStorage in production), encrypted whole host/account record, temporary-file flush/atomic replacement, no plaintext fallback, host ID retained on disconnect, corrupt data preserved. No credentials have been saved; only synthetic smoke records in temporary profiles.
- Eleven new auth tests passed (six protocol, two real local callback-listener tests, three store tests). Existing five desktop bridge tests also passed. Server typecheck passed. Windows native safeStorage smoke passed encryption/decryption across TWO Electron processes plus disconnect, zero network/real credentials; validation/auth-storage-r37-2026-11-04.json.
- Native smoke first failed: top-level await blocked Electron readiness, then immediate app.exit prevented Chromium encryption-state persistence. Fixed using async run function and normal app.quit. Abrupt crash during initial encryption-key initialization remains UNVALIDATED; preserve unreadable records and reconnect rather than promise crash durability.

Still required: connect these modules through a trusted host service/IPC/UI, generation/cancellation fences and atomic account publication; integrate refresh and correct api.openai.com/v1/responses provider/model catalog; finish Claude inference and mixed-provider contracts. Live false, allowlists empty. Full Windows app/login/installer remains unproven. See source server/auth/HADRON_SUBSCRIPTIONS.md for details.

User asked whether Git is being used and work stored there. Before this revision, all development was saved as uncommitted working-tree files. A local Hadron checkpoint branch is now being prepared, including snapshots of these root Markdown documents and validation evidence in source/hadron-project/. Root Desktop Markdown files remain authoritative working copies; sync the snapshot directory when committing future handoffs. Nothing has been pushed/uploaded; origin still points to upstream Graviton and must not be used to publish Hadron accidentally. Local commits use an explicit Codex development identity if user Git identity is not configured.
## Revision 38 - 2026-11-04 - connection controls and Git saved locally

- Local Git checkpoint 18388e5 created on branch hadron/windows-mvp, based on pinned upstream 44a142f. Includes code, Markdown snapshots and evidence (205 files). No push. Origin remains upstream Graviton; do not push there. Commit author/committer explicitly Codex <codex@local.invalid>; user Git configuration was not changed.
- Added HadronChatgptConnection with duplicate Start suppression, asynchronous preparation/late-result generation fences, synchronous protected publication, previous-account preservation on failure, status-only DTO and disconnect. Five coordinator tests pass.
- Wired lazy safeStorage-backed ChatGPT connection into trusted main-frame Electron IPC/preload (status, sign-in, cancel, disconnect). Account generation invalidates collaboration grants. Quit cancels pending sign-in. Added frame rejection coverage. Claude capture now converts pre-spawn filesystem failures to rejected promises, so login cannot remain stuck; binary validation also checks package name.
- Added separate ChatGPT/Claude subscription cards in approved agent workspace: Continue with ChatGPT, Connect Claude, individual Check/Cancel, ChatGPT Disconnect. Opening workspace only checks status; it does not start login or inference. Signing in is an explicit button action. The older main-chat/settings ChatGPT sign-in is not migrated yet.
- Isolated native UI passed with synthetic bridges: exactly one explicit Start/Cancel for each provider, no cross-provider cancellation, zero fetches, existing file extraction/selection, independent drafts and job trees still pass. Evidence validation/collaboration-ui-r38-2026-11-04.json and subscription-workspace-r38.png. Screenshot reviewed locally.
- Validation: 23 auth/desktop bridge tests now pass (8 protocol +2 loopback +3 store +5 coordinator +5 bridge; the final two protocol cases were run separately after the 21-test combined run). Four Claude tests and the fresh signed-out native CLI probe passed again. Renderer typecheck/build passed (7470 modules); final Electron/mobile typechecks and main build passed. Native SQLite/keytar/node-pty bindings still load in Electron 38.8.4 ABI139. Seven packaging/build Node tests passed earlier this revision chain.
- Initial smoke readiness typing was corrected (explicit empty-string fallback for environment path); subsequent full main build is clean.

Not yet done: actual normal Windows desktop launch/login/coexistence, live subscription sign-in, ChatGPT refresh and new Responses provider/model catalog, Claude inference adapter, mixed-provider contracts/allowlists, review/synthesis runner, coding write controls, final branding/icons, installer/shortcut. Collaboration setup metadata still reads the old ChatGPT slot, and model lists remain empty; newly connected accounts cannot yet start jobs. Do not enable the live gate or route new SIWC tokens through legacy backend transport. No actual credentials or paid calls were used. Installed Graviton untouched.

Resume: read root wherearewe.md (authoritative), then source/server auth HADRON_SUBSCRIPTIONS.md at the application path. Finish isolated provider execution and account refresh before asking the user for a bounded live test. Root documents are outside Git; source/hadron-project is their committed snapshot. Refresh snapshots at each local checkpoint.
## Revision 39 - 2026-11-04 - separate ChatGPT Responses transport

Continued Windows build work after user instruction. Added server/headlessServer/providers/hadronResponsesProvider.ts, separate from the inherited Codex backend transport. It requires trusted single_attempt/tool-free input, accepts only text user/assistant history, limits input context, omits unsupported generation fields and legacy account/Codex headers, sends store:false/stream:true to api.openai.com/v1/responses, rejects redirects and raw provider diagnostics, and performs no auth/transport retry. Account resolver supplies an account-lifetime cancellation signal; request deadline is 120 seconds. Only response.completed with no tool calls counts as success.

Reuses existing Codex SSE parsing rather than a second event engine. Six mocked tests PASS: endpoint/request contract, admission denial before dispatch, EOF/response.done rejection, no replay on HTTP401, disconnected-account fencing, stalled stream cancellation retaining visible partial output. Server typecheck passed. No real provider contacted.

This transport is deliberately NOT registered in ProviderRouter yet. Next: account resolver/refresh with rotation persistence and account-switch cancellation, entitled model catalog, then route integration and Claude execution/mixed-provider contracts. Production model lists empty/live flag false. No Windows installer produced. Root and source/hadron-project handoffs synchronized for local checkpoint. Previous saved checkpoint e805733 includes connection UI/IPC; this revision saves the transport addition separately. Installed Graviton untouched.
## Revision 40 - 2026-11-04 - refresh rotation foundation

User requested quiet continued work; omit routine progress updates. Added HadronChatgptRefresh: issued-client/resource refresh with scope omitted, no replay, coalesced in-process callers, durable refreshPending marker before transmission, validated replacement access/refresh/optional signed ID token and plan scopes, account-change fencing and whole-record final commit. Pending/ambiguous rotations require reconnect, including after restart. Encrypted store validates pending flag and connection status/renderer present reconnect_required honestly.

Six new rotation tests pass, covering pre-send persistence, coalescing, network ambiguity/restart replay refusal, failed initial/final storage, disconnect racing response and scope loss. Related store/coordinator/protocol checks pass: 22 tests in the combined run. Server typecheck passed. No real account/provider requests occurred.

NOT YET WIRED: profile-exclusive cross-process refresh lease, account-lifetime cancellation/resolver, model catalog, production provider route. The refresh helper explicitly requires its caller to hold the exclusive lease; never enable it based only on its per-process single-flight promise. Source HADRON_SUBSCRIPTIONS.md updated. Official profiles-and-sessions docs also require remote session revocation on disconnect and retaining registration identity independently of cleared tokens; current disconnect is local-only and needs that follow-up. Live flag remains false, model lists empty, installed Graviton untouched. Next: lease/resolver and revocation/registration retention, then provider/catalog/Claude integration.
## Revision 41 - 2026-11-04 - profile lease and account resolver

Added hadronAuthLease.ts (exclusive profile mutation.lock via OS wx creation; release on success/failure; no auto-steal; preserve replacement identity) and hadronChatgptResolver.ts (current account resolution, leased refresh, coalesced callers, account-lifetime cancellation, late-publication fences). Cancelled jobs do not abort another job's shared rotation. Fixed a concurrent-reader race where a second caller could reject the first caller's pending marker instead of joining its rotation.

Validation: two filesystem lease tests, four resolver tests and six refresh regression tests pass (12 combined). Server typecheck passed. No real credentials/provider network requests used. These modules are not installed in the desktop host yet: next integrate the SAME lease across every credential writer and lifetime invalidation across all account actions, implement stale-lock recovery UX and registration/revocation handling, then catalog/provider route and Claude execution. Do not register the resolver prematurely or expose its credentials through IPC. Live disabled and installed Graviton untouched. Source subscription notes updated and local Git checkpoint saved; parent Markdown remains authoritative.
## Revision 42 - 2026-11-04 - desktop auth lease integration and model catalog

Continued quiet build work. Electron now injects the same profile lease into the ChatGPT connection. Host identity creation, final sign-in credential publication and disconnect run under it; IPC awaits disconnect. Publication checks cancellation AGAIN inside a delayed lease. A private account resolver is installed inside the connection; all account actions invalidate its old lifetime. resolveAccount is trusted host-only, never exposed through preload. Added two integration cases for cancellation while publication waits on lease and aborting a resolved account on disconnect. Seven connection tests +lease/resolver/refresh/bridge cases pass (24 combined). Electron/mobile checks and main bundle pass.

Added hadronChatgptModels.ts: official account-specific api.openai.com/v1/models route, only visibility:list entries, strict slug/label/duplicate checks, preserved server order, frozen deployment approval intersection. Empty approval set returns [] without auth/network. Account cancellation fences reads; generic HTTP errors/no retries. Four mocked tests pass. Official models-and-inference reference rechecked. No real account calls made.

Still pending: remote disconnect revocation/registration retention, interrupted-lock recovery, normal Windows launch/sign-in/coexistence, approved catalog and Responses provider routing, Claude execution and mixed-provider admission, workflow completion and installer. Production live flag false, model allowlists empty; installed Graviton untouched. Source HADRON_SUBSCRIPTIONS.md has up-to-date details. Desktop root handoff synced into Git snapshot for checkpoint.
## Revision 43 - 2026-11-04 - actual desktop shortcut and user logo icon

User explicitly asked for a desktop shortcut using Desktop/eyehadron.jpg. Created Desktop/The Hadron Harness.lnk pointing to the repository's hadron-project/Launch-Hadron.ps1 through hidden Windows PowerShell. COM read-back confirms target/arguments/icon path. This is a DEVELOPMENT shortcut requiring this source folder/dependencies, not an installed/release executable.

Converted the exact supplied image to public/img/hadron.ico (PNG-backed sizes16/24/32/48/64/128/256) plus hadron.png, preserving aspect ratio with black padding; no logo redesign. .NET Icon can load the ICO. Copied assets into current built renderer's img folder. Windows installer/global icon configuration now uses hadron.ico; future Mac icon remains pending.

Added trusted Hadron-only HADRON_USE_BUILT_RENDERER=1 option for normal and floating windows so the shortcut loads existing dist-electron files without a Vite development server. Suppressed forced debug DevTools for this path. Launcher checks dependencies/build files, sets the flag, clears ELECTRON_RUN_AS_NODE and starts only the local Electron runtime hidden-shell style. It does not modify Graviton or invoke provider login/inference.

Electron/mobile typechecks and main bundle PASS. Shortcut was created and inspected; actual interactive launch/login/complete app operation still needs verification. It has not been advertised as a completed live build. Live gate false, approved models empty. Local Git checkpoint includes launcher and icons; parent handoff synced to snapshot.
## Revision 44 - 2026-11-04 - remove inherited Graviton login from Hadron entry

User tried the new desktop shortcut and encountered Sign in to Graviton. This exposed a missed real desktop route: App.tsx still sent Electron /login to inherited ManagedLogin. Corrected it to a dedicated HadronEntry component. It waits for auth initialization, invokes the existing trusted local-only empty-credential login, then enters /homepage. It shows Hadron logo/name and a retry on local failure; no Google/GitHub/cloud login controls. Provider subscription login remains separate inside the workspace. HTML title also changed to The Hadron Harness.

Added scripts/check-hadron-entry.mjs: isolated actual Electron renderer fixture runs real HadronEntry with a mocked local auth hook and MemoryRouter. Confirms exactly one empty-credential local entry, no Graviton sign-in screen, error/retry recovery, zero fetches and no real accounts. PASSED; evidence validation/hadron-entry-r44-2026-11-04.json. Renderer typecheck and production rebuild PASSED (7471 modules, 62 seconds). Desktop shortcut now loads the corrected built code. Existing app window must be closed/reopened to load the new bundle. Installed Graviton untouched; live jobs remain disabled.
## Revision 45 - 2026-11-04 - real desktop verification and old tray instance

User still saw a window mentioning Graviton after shortcut reopen. Process and COM shortcut inspection proved separate executable/app profile/appID: installed Graviton.exe uses Roaming/graviton and com.graviton.chat; Hadron source Electron uses Roaming/Hadron-Harness-Development and com.hadron.harness. Installed Graviton stayed running throughout.

Root startup usability issue: inherited close handler HID the old Hadron window in tray; next shortcut merely focused its old renderer, so rebuild changes were not loaded. Changed Hadron close to request actual app.quit through existing confirmation; removed inherited Quit Graviton and floating-window titles. Main/mobile typechecks and main build passed. Restarted ONLY the exact source Hadron root process (81472 ->30872); installed Graviton processes untouched.

Added full desktop smoke entry/script using the ACTUAL main/server/preload/built renderer with fresh isolated Hadron profile. This is stronger than the previous mocked Entry fixture. Actual result: title The Hadron Harness, route #/chat/<project>/<conversation>, trusted desktop bridge true, local Quick Chat visible and NO Graviton login screen. Captured screenshot inspected. Evidence validation/full-desktop-r45.json and full-desktop-r45.png. Script now asserts chat route/bridge/no login before success. No model/sign-in inference called; normal startup may issue ordinary local CRUD. Fresh profile is temporary; no installed app data copied.

Hadron still intentionally inherits the underlying chat/tree layout; separate process/profile does not yet mean complete visual rebranding. Provider execution gates remain false, credentials unshared. New close behaviour applies to the freshly restarted build. Handoff snapshots synchronized.
## Revision 46 - 2026-11-04 - real default three panes and routing correction

User requested the agreed three panes in the actual desktop, not the preview. Fixed Chat.tsx gating to use __IS_ELECTRON__ (previous legacy VITE_ENVIRONMENT gate hid workspace). Agent workspace opens per conversation by default; branch tree is made visible on desktop. Close/reopen controls remain. Side dock starts at desktop lg1024; smaller screens stack. Added permanent Hadron logo/name in title bar. Actual screenshot inspected: chat left, tree middle, agents right. File/independent controls stay scrollable and gated.

IMPORTANT isolation correction: full-app smoke originally showed identical project IDs across fresh profiles while each own SQLite database had zero projects. Port3002 was confirmed owned by installed Graviton PID2420. Renderer api.ts classified Electron builds as legacy local when VITE_ENVIRONMENT was unset, allowing fallback to3002 and local-mode storage routing. Fixed api.ts to trust __IS_ELECTRON__ and Vite now forces VITE_ENVIRONMENT=electron for Electron builds. Previously passing mocked isolation tests set the missing variable and did not catch the built-app mismatch. Added build-target regression: seven isolation tests pass in Electron mode even with legacy env local. Prior claims of full renderer isolation were incomplete. Targeted READ-ONLY check of installed Graviton's projects table did not find the observed smoke project ID; do not claim a comprehensive historical mutation audit. No installed binary/process was modified or stopped.

New actual desktop test asserts three-pane geometry AND displayed project exists in its OWN temporary-profile SQLite database. PASSED: workspaceVisible=true, workspaceBeside=true, ownDatabaseProject=true, new distinct local chat IDs. Evidence validation/three-pane-desktop-r46.json/.png. UI fixture still passes controls/files/task/tree isolation; six toolbar tests and seven Electron-target API isolation tests pass. Final renderer typecheck/build passed7471 modules. Restarted ONLY source Hadron root to load the corrected renderer; installed Graviton kept running.

Provider live gates/model approvals remain disabled. Normal app may still inherit non-core wording; release branding and actual subscriptions/execution remain unfinished. New full-app database-ownership assertion is essential; do not replace it with mocked-only tests.
## Revision 47 - 2026-11-04 - persistent Agents tab and Hadron visual design

User requested reopening the agent pane anytime and explicitly replacing the inherited Graviton visual layout, matching the violet/cyan Agents tab. Added onOpenWorkspace to ChatCollaborationLayout; Collapse/Escape leave a labelled Agents rail (desktop) or bar (narrow). Keyboard focus goes to the tab and reopening focuses Collapse. Workspace remains mounted while hidden, preserving task drafts, selected files, provider draft state and independent controllers. Collapse never stops jobs. Actual job route/authority remains unchanged.

Added scoped HadronLayout.css with shared light/dark surface, line, text and accent tokens; cyan/violet pane edges, uniform border/card/control geometry, sidebar/titlebar surface integration, consistent task/select controls and visible Hadron welcome/logo. Replaced old empty-screen copy and decorative artwork presentation in chat and tree with Hadron welcome and branch-map presentation. Original graphical tree functionality is retained. Canonical UI_DESIGN.md updated with the user's direction.

Validation during implementation: isolated Electron UI fixture PASS including Collapse button, persistent Agents tab reopening, keyboard focus, drafts AND selected file preservation, responsive layout, existing file extraction and independent tree/task isolation, zero fetches. Real desktop startup PASS with ownDatabaseProject=true, workspaceVisible=true and workspaceBeside=true; screenshot inspected showing the refreshed three panes. Renderer typecheck/build passed (7472 modules). Final contrast refinements rebuild PASS (7472 modules, 51 seconds); final UI and full-desktop checks PASS. Evidence validation/collaboration-ui-r47.json, hadron-design-r47.png, agents-collapsed-r47.png and full-desktop-r47.json. Light/full and dark fixture screenshots inspected. Live providers remain gated; installed Graviton executable/process is not part of this change.

Current app windows still hold their old bundle: quit the whole Hadron app and reopen its shortcut to load the updated design. Do not force-kill a user's potentially drafted session merely to reload a visual update.
## Revision 48 - 2026-11-04 - remove curved agent card accents

User reported a parenthesis-like line on the left of agent boxes. Removed the 3px border-inline-start accent from HadronLayout.css fieldsets; rounded cards now retain the same thin outline on all sides. Agent labels still distinguish violet A/cyan B. CSS-only visual correction; no task/file/provider/job behaviour changed. Production renderer rebuild passed (7472 modules, 57 seconds). Electron UI fixture passed, including file/draft preservation on collapse; dark screenshot inspected and thin agent card outlines confirmed. Evidence validation/agent-outlines-r48.png.
## Revision 49 - 2026-11-04 - shared futuristic button skin

User requested all buttons have AI style of tomorrow. Added HadronButtons.css: deep indigo glass gradients, cyan illuminated edges, asymmetric soft corners, inset depth, restrained hover lift/glow, violet/cyan active states, visible keyboard focus, muted disabled states and reduced-motion support. Existing red/danger classes get a readable rose treatment. All labels/actions/disabled logic remain unchanged.

The Electron App marks its body hadron-app so styling follows title bar, rails, settings and portalled controls across routes, rather than only the agent pane. Isolated workspace fixtures also activate styling through the hadron-shell fallback. Decorative inner icon shells become transparent to avoid old circular button layers clashing. Agent input/file/job logic and provider gates are unchanged. UI_DESIGN.md updated. Final renderer typecheck/build PASS (7473 modules, 59 seconds). Electron UI fixture PASS (controls, file/draft persistence, focus, responsive layout, zero fetches); full desktop PASS with ownDatabaseProject=true and three-pane geometry. Actual light desktop and dark fixture screenshots inspected. Evidence validation/buttons-r49.png, buttons-dark-r49.png, buttons-ui-r49.json and buttons-desktop-r49.json.
Final button QA follow-up: initial full-app screenshot exposed dark nested icon shells on dark buttons. Fixed nested span/div/SVG colour inheritance, rebuilt successfully (49 seconds), and repeated full desktop check with ownDatabaseProject=true. Screenshot inspected: titlebar and sidebar icons now readable. Replaced buttons-r49.png and desktop report with the final verified version. No provider calls.

## Revision 50 - 2026-11-04 - inherited cloud sign-in popup and Agents route verification

User reports Yggdrasil sign-in appeared in a popup INSIDE Hadron after Continue with ChatGPT in the Agents pane. Found inherited Chat.tsx OpenRouter/community popup with the exact title Sign in required for Yggdrasil models and a redirect to /login?required=cloud. Replaced desktop wording with Hadron subscription guidance; its button now opens the Agents workspace rather than the inherited cloud account page. Non-desktop text is generic. The exact user-side trigger linking the Agents click to that popup has not been reproduced; source setters belong to legacy OpenRouter provider selection/shortcut. Do not claim a proven causal link.

Extended actual desktop smoke to click the real Agents Continue with ChatGPT button, through preload/main and isolated connection coordinator. A development-only test seam intercepts the browser open in a validated temporary smoke profile and records ONLY non-secret destination metadata. Verified auth.openai.com/api/accounts/authorize, dynamic_agent_client and agent_name_hint=The Hadron Harness. Asserted neither the old popup nor its renamed replacement appears. Cancelled test listener via real IPC. No real browser, account credentials or provider inference used. Evidence validation/chatgpt-agents-signin-r50.json and chatgpt-browser-intent-r50.json. Actual desktop still verifies ownDatabaseProject=true, workspaceVisible=true and workspaceBeside=true; report validation/chatgpt-desktop-r50.json.

Renderer typecheck/build PASS; Electron/mobile typechecks/main build PASS. Connection +desktop bridge regression: 12 tests PASS. The user must fully quit Hadron and reopen the desktop shortcut to load both rebuilt bundles; no user session was force-killed. Real browser sign-in completion remains unvalidated. Legacy Settings/main-chat provider auth is not migrated to the new subscription coordinator; Claude inference, approved model routing, workflow completion and installer remain pending. Live gate false; installed Graviton not modified by this fix.
## Revision 51 - 2026-11-04 - much lighter colourful Hadron buttons

User found dark buttons harsh and requested much lighter, prettier Hadron colours. Replaced deep indigo faces with pastel cyan/periwinkle/lavender gradients and dark blue-violet labels/icons. Selected/primary states use brighter aqua/lilac/pink; danger uses pale rose with plum text. Dark mode also has light colourful buttons, including softened muted disabled faces. Shape, actions, focus ring, icon inheritance and reduced-motion support retained. UI_DESIGN.md records the updated direction superseding dark faces.

CSS-only renderer rebuild PASS (7473 modules, 52 seconds). Isolated Electron UI validation PASS, including independent subscription controls, file extraction/chooser, task/file preservation on Collapse, keyboard focus, responsive layout and zero fetches. Full desktop startup PASS with ownDatabaseProject=true and three-pane geometry. Inspected actual light desktop and dark fixture screenshots; labels and icons readable with noticeably lighter faces. Evidence validation/pastel-buttons-r51.png, pastel-buttons-dark-r51.png, pastel-buttons-ui-r51.json and pastel-buttons-desktop-r51.json. No provider calls. User should fully quit Hadron and reopen shortcut to load the rebuilt CSS. No user session force-killed; Graviton not modified by this change.
## Revision 52 - 2026-11-04 - keep Profile page, remove offers and packages

User requested the bottom-left person icon keep its page but remove offers, package details and links for now. Sidebar Open profile already routes to /payment. Added HadronProfile and routed desktop /payment and /paymentplan to it. Keeps a Profile heading, Hadron logo, neutral placeholder and Back to workspace button. No pricing tiers, credits, subscriptions for sale, checkout/account-deletion actions or external/promotional links. The inherited payment component is not mounted on these desktop routes, so its payment effects do not execute. Existing provider connections in Agents are unaffected.

Renderer typecheck/build PASS (7474 modules, 61 seconds); Electron/mobile typechecks and main build PASS. Extended actual desktop smoke to click Open profile, assert the local Profile page with no offer/package/credit/pricing text or anchor links, and return to the chat workspace. PASS, with startup ownDatabaseProject=true and three-pane geometry. Screenshot waits for route animation to paint. Evidence validation/profile-r52.png, profile-r52.json and profile-desktop-r52.json. No real accounts/inference used. User must fully quit Hadron and reopen shortcut for updated renderer. Installed Graviton not modified. Subscription execution and release work remain pending as above.
Revision52 visual QA: route capture exposed the inherited transparent app background outside chat. Added an explicit Hadron light/dark profile surface and extended matching body/titlebar styling to this page. CSS renderer rebuild PASS (62 seconds); repeated real desktop profile check PASS with hadronSurface=true and navigation return. Final screenshot inspected: readable heading and solid pale Hadron background. Evidence above contains this final build.

## Revision 53 - 2026-11-05 - first connection test and reported real sign-in failure

User now wants to connect and use Hadron. Asked them to use Continue with ChatGPT in Agents. They reported Sign-in failed or did not finish. A second question is pending: browser opened and sign-in completed before Hadron failed, browser error/refusal, or no browser opened. Do not guess the cause or claim a real successful connection. Read-only file metadata shows own subscription-auth/chatgpt-v1.enc remains 116 bytes, last modified Nov4 21:56; no lock listed. Did not decrypt, print or migrate credentials. No running user app was killed/restarted.

Added a separate, explicit connection-test path while full jobs remain disabled. HadronChatgptProbe is main-process only, available through trusted main-frame IPC/preload. Connected ChatGPT card offers Load test models, explicit model selection, then Test ChatGPT. No catalog/inference calls on opening the card. Only gpt-6.1-sol is allowlisted FOR THIS BOUNDED TEST, intersected with current selected-account /v1/models. Test holds the same account lifetime through discovery and inference, fixes prompt to Reply with exactly: Hadron connection OK, caps output at256 tokens, deadline30s, single concurrent test, no tools/files/history/retries/fallback. Uses separate public Responses provider, store:false/stream:true; requires response.completed. General production job model sets remain empty and HADRON_LIVE_COLLABORATION_ENABLED remains false. Not a claim normal jobs work.

Rechecked official OpenAI registration and models/inference documentation. User must complete their own browser authentication; no API key or credentials requested. Mocked tests prove one Responses POST after catalog, bounded body, invalid model/input rejection before token lookup, account-change fencing, overlap rejection and no replay on429. 21 targeted server cases PASS; six existing Responses transport cases PASS. Renderer typecheck/build PASS7474 modules (69s), Electron/mobile/main build and server typecheck PASS. Isolated Electron UI PASS with explicit-load/select/test and zero fetches; image inspected is a MOCKED connected state. Full actual desktop smoke PASS including three panes/ownDatabaseProject and intercepted Agents sign-in destination (official OpenAI +Hadron name); no real browser or credentials used by the smoke. Evidence validation/connection-test-ui-r53.json, connection-test-preview-r53.png, connection-test-desktop-r53.json and connection-test-intent-r53.json.

Remaining immediate blocker: user-side real sign-in failure, stage/error still unknown. Await the existing question reply, then investigate that actual failure. Do not announce live account/inference success. New test controls require fully quitting/reopening Hadron (do not force-kill user's session). Full new-subscription job routing/catalog setup, Claude inference, workflow completion and installer still pending. Existing legacy Settings/main-chat authentication is not migrated. Local Git checkpoint includes changes and handoff.
## Revision 54 - 2026-11-05 - callback failure screenshot and safe diagnostics

User supplied screenshot showing own 127.0.0.1 callback page: Sign-in could not complete. Return to Hadron Harness. This answers the stage question: browser authorization reached Hadron; failure is in callback matching/registration, token exchange, permissions or ID-token verification before publication. Exact cause remains UNKNOWN. Do not claim fixed auth or ask for full callback URL/authorization code. The screenshot contains a code in the address bar and was NOT copied into Git evidence.

Added fixed diagnostic stages to HadronChatgptSignInError, preserved through loopback completion into the trusted connection status. Browser callback page and Agents card now show allowlisted messages/codes: callback, registration, declined, token_network, token_http (safe numeric HTTP status only), token_response, permission, verification, identity; host adds start/storage. No raw OAuth response/error body, JWT, token, code, state, URL, or arbitrary exception message is returned/logged. Old generic sign-in exception text retained internally for existing callers/tests. Protected storage failure is distinguished after verified publication attempt. Failed HTTP bodies are cancelled. Cryptographic/state/nonce/audience/issuer checks remain intact.

Read official website OIDC example in addition to open-source registration docs: existing issuer/JWKS path match. Unauthenticated public-only Node fetch to OpenAI JWKS succeeded HTTP200 and reports RS256, matching the configured algorithm. This does NOT prove token exchange or actual login works. No credential-bearing network probe or code replay made.

Final validation: 33 targeted server tests PASS across sign-in/loopback/connection/probe/bridge/models, including fixed diagnostic confidentiality and callback HTTP400 preservation. Prior six Responses transport cases PASS. Electron/mobile/main and server typechecks PASS; renderer typecheck/build PASS7474 modules (51s). Final UI fixture PASS including bounded test, zero fetches; actual desktop/intercepted sign-in smoke rerun passes as recorded below. User needs fully quit/reopen to load main AND renderer, then ONE fresh sign-in and report only bracketed code and visible message (omit address bar). This is the immediate next step; no automatic user-app restart. General agent jobs remain disabled and no real inference success is claimed.
## Revision 55 - 2026-11-05 - repeated screenshot is still the old process

User sent another screenshot of the old generic callback failure, without new diagnostic code. Process inspection confirms own Hadron root PID13220 is STILL the same instance created Nov5 16:51:19; current main.mjs was rebuilt17:11:01 and renderer17:10:53. Shortcut COM target/arguments correctly point to source/hadron-project/Launch-Hadron.ps1 and source app. Current built main includes token_http and detailed diagnostic copy. Reopening shortcut focuses the old single-instance process; diagnostics cannot load until the actual app quits. No restart has occurred since the diagnostic build. A browser refresh/reused callback tab is not a fresh sign-in and must not replay the code.

No source-code change needed for this finding. Did not kill/restart user session, inspect callback secrets or touch Graviton. Immediate human step: close the HADRON APPLICATION itself, confirm Quit if prompted (not merely close browser tab), reopen desktop shortcut and start one NEW Continue with ChatGPT attempt. Need new visible diagnostic message/code; no browser address bar. Existing actual sign-in failure remains unexplained until that fresh attempt.
## Revision 56 - 2026-11-05 - real token exchange HTTP400 and OAuth error categories

User supplied fresh diagnostic: OpenAI rejected authorization-code exchange HTTP400 [token_http]. Own Hadron root PID85216 started17:48:36, so the updated app is now loaded. This rules out the previous stale-instance explanation FOR THIS ATTEMPT. No exact OAuth category yet: previous diagnostic discarded body categories. Do not claim an account problem or a fixed connection. User asked about another account; advised keeping same account for this diagnostic because account cause is unproven.

Rechecked current official registration and error/recovery docs. Existing exchange fields match documented public-client form: issued callback client_id, one-use code, original PKCE verifier, exact redirect URI and resource. Added a REAL local HTTP serialization case, preserving reserved code characters and verifying method/content-type/client/resource/URI/PKCE hash on the wire. This validates serialization, not real OpenAI acceptance.

Added bounded token-rejection parsing (16KiB maximum) that retains ONLY allowlisted OAuth category and field names, plus json/non_json/unreadable/too_large/empty shape. Raw body, descriptions, codes and credentials never leave parser. Preserves category/field/shape through callback page and connection card. No retries or grant replay. Main onChanged now writes own subscription-auth/last-signin-diagnostic.json containing status and this safe diagnostic only; never account identity or tokens. This avoids requiring screenshots/address bars for future failures. Diagnostic write failure cannot alter auth publication/cancellation. Standard categories include invalid_grant, invalid_client, invalid_request etc. Do not automatically alter protocol or try other accounts based on HTTP400 alone.

23 targeted tests PASS across parser/sign-in/loopback/connection, including error confidentiality, size cancellation and actual HTTP serialization. Electron/mobile/main build and server typecheck PASS. Renderer unchanged (existing UI already displays returned safe message). Actual desktop/intercepted sign-in smoke rerun recorded below. No real user credentials/code replay, no inference, no Graviton modifications. Next human step after build is ready: fully quit/reopen Hadron once, start a fresh same-account sign-in, then tell us done. We can inspect the local SAFE diagnostic report rather than request another screenshot. The true OAuth rejection cause remains pending that report. Live jobs remain gated.
Revision56 final desktop smoke PASS: ownDatabaseProject and three panes true, Agents opens intercepted official OpenAI/Hadron flow. Verified own temporary safe report written after test cancellation: only schemaVersion/time/connected/reason/loginState, no credentials. Evidence validation/oauth-category-desktop-r56.json, oauth-category-intent-r56.json and oauth-category-report-r56.json. Current build ready for same-account fresh attempt after app quit/reopen.

## Revision 57 - 2026-11-05 - invalid_grant registration recovery

User reports real HTTP400 invalid_grant. Read the SAFE own-profile last-signin-diagnostic.json: failed/signed_out, JSON token error category invalid_grant, timestamp18:06:40; no tokens/URLs/identity. Official registration docs explicitly say discard the code and start a fresh authorization retaining the issued client ID. Found a real missing recovery case: previous connection saved registration ONLY after a complete verified token exchange, so failed first registration restarted dynamic_agent_client every time. This recovery gap is fixed; the initial server rejection's root cause is still not proven.

SignIn errors now carry issued recoveryClientId HOST-ONLY on invalid_grant, after valid state/client checks. Loopback preserves the private error for coordinator but public diagnostics/page exclude the client ID. Coordinator persists it under the existing profile lease, fenced against Cancel/account changes; no automatic browser, code exchange replay or retry. Store's backward-compatible encrypted version1 record can hold pendingRegistration={clientId} separately from account. It is never a connected account/token set, survives restart, has no identity hints, cannot replace an existing verified account's registration, and clears on successful account save or Disconnect. On next explicit Continue with ChatGPT, authorization uses that issued client, fresh state/nonce/PKCE and its own callback URI; accepts identity only after full signed JWT/permissions checks. Returning verified accounts retain exact subject matching. Pending registration rejects a different callback client.

Validation: 41 targeted auth tests PASS including retain/reuse, no automatic retry, cancellation while recovery lease waits, pending-vs-verified isolation, encrypted restart, callback private-metadata exclusion, signature/issuer/audience/nonce and refresh/resolver regressions. Electron/mobile/main and server checks PASS. Expanded actual Windows DPAPI smoke to THREE processes: encrypted pending registration -> restart and synthetic verified save -> restart/decrypt/logout. PASS recoveryRegistrationAcrossRestart=true, encryptionAvailable=true, plaintextAbsent=true, realCredentialsUsed=false, networkRequests=0. Actual desktop/intercepted sign-in smoke remains isolated; final result recorded below. No renderer UI source change or paid inference.

Next human check: fully quit/reopen current Hadron build, use SAME account and start fresh Continue with ChatGPT. If first attempt still gets invalid_grant, click Continue with ChatGPT once more IN THE SAME APP; it now has the issued registration for that retry. Earlier failed attempts cannot be recovered because their client ID was never retained; do not claim we reconstructed it from diagnostics. Stop after that retry if still failing and inspect safe report. Do not claim real connection success or enable normal jobs; no running user app force-killed. Installed Graviton untouched by this fix. General new-subscription job routing/Claude/workflows/installer remain pending.
Revision57 final desktop smoke PASS: ownDatabaseProject=true, workspaceVisible=true, workspaceBeside=true; intercepted Agents sign-in retains Hadron name/official OpenAI destination. Evidence validation/registration-recovery-storage-r57.json, registration-recovery-desktop-r57.json and registration-recovery-intent-r57.json. No real credentials used by smoke.

## Revision 58 - 2026-11-05 - compare Graviton and add isolated official Codex sign-in

User confirmed BOTH first and retained-registration retries failed with invalid_grant and explicitly requested checking Graviton. Inspected pinned upstream managedOAuthRoutes.ts and current retained copy, NOT installed app data. Graviton uses fixed Codex public client app_EMoamEEZ73f0CkXaXp7hrann, /oauth/authorize and /oauth/token, scopes openid/profile/email/offline_access, localhost1455 callback and Codex flags. Hadron's new flow uses dynamic oaiapp registration, /api/accounts endpoints and plan-sharing scopes/resource. They are different protocols; do not mix tokens, endpoints or client IDs. Public OIDC discovery read-only fetch confirms Hadron's /api/accounts endpoints match current metadata, so it is not a simple endpoint typo. Initial SIWC invalid_grant cause remains unproven. No more identical SIWC retries requested.

Added alternative PRIMARY official Codex CLI sign-in, pinned UNMODIFIED @openai/codex0.166.0 in vendor/codex, installed locally with scripts disabled and workspaces=false. Native Windows x64 package/version checked; binary path vendor/x86_64-pc-windows-msvc/bin/codex.exe (new layout). No global installation or modification of Codex desktop/Graviton. Downloaded pinned Apache2 LICENSE and NOTICE, added README/lockfile; node_modules ignored by Git. Native package is about503MB unpacked. Packaging hook includes only selected target and notices outside ASAR and gates non-Windows-x64 targets; no installer built.

HadronCodexRuntime sanitizes inherited env (no API keys, old CODEX_HOME, NODE_OPTIONS etc), sets own CODEX_HOME=<Hadron profile>/codex-runtime, own cwd and mandatory cli_auth_credentials_store=keyring (no plaintext fallback). Inspected official pinned Rust source login/src/auth/storage.rs: OS-keyring key derives from canonical CODEX_HOME SHA256, confirming separate key from global profiles. No other profile imported, decrypted or logged. Official CLI owns login/refresh/storage. Native local-only version/status probe in fresh own profile PASS: installed=true, connected=false, signed_out, browserOpened=false, realCredentialsUsed=false.

Main-frame-only IPC exposes codex status/start/cancel/open-device-page/disconnect. Starts ONLY on button; official login --device-auth avoids Graviton fixed callback port. Captures bounded stdout privately, extracts only fixed https://auth.openai.com/codex/device and its labelled short code, opens that page once. Trusted UI shows the code, never asks user to send it in chat. Raw CLI output/one-time codes are not written to Hadron diagnostic report. Cancellation kills/awaits own process before logout; account generation revokes collaboration grants. Quit cancels owned login. Status checks do not start auth or inference.

Primary ChatGPT card now says Official Codex sign-in, saved separately for Hadron. Continue with ChatGPT uses new native device flow. Existing SIWC connection/test remains under Advanced: app-registration sign-in, explicitly separate; old sign-in smoke targets that element to avoid accidentally starting real Codex auth. Claude card/agent selectors unchanged. Connected native card honestly says job execution is still being integrated. Native Codex inference/catalog/connection-test/job routing are NOT implemented yet. General live gate false/model approvals empty. Do NOT feed CLI credentials into SIWC Responses provider or claim same entitlement route.

Validation so far: five runtime cases +five main-frame bridge cases PASS; native version/status smoke PASS; Codex+Claude packaging cases PASS. Renderer typecheck/build PASS7475 modules (48s); Electron/mobile/main and server checks PASS. Electron UI fixture PASS including no automatic sign-in, displayed MOCK device code, open/cancel/check/connected controls, previous task/file/focus/recovery cases, zero fetches. Full actual desktop PASS with ownDatabaseProject=true and three-pane geometry; new primary native card installed/not connected screenshot inspected. Intercepted Advanced SIWC destination still validated; no real account login/inference triggered by us. Final minor UI status-unavailable guard rebuild in progress when writing this entry; finalize below.

Human step pending: asked user to fully quit/reopen, click main Continue with ChatGPT, enter code shown INSIDE Hadron on official browser page (never in chat). Device-code login may need enabling in ChatGPT Settings ->Security, per official documentation. Await status reply. This is a NEW auth route, not proof failed SIWC is fixed. Source Graviton inspection was read-only and installed app/process/login untouched. Once user connects, native execution integration remains required before normal agent jobs can work.
Revision58 final UI status-unavailable guard rebuild PASS7475 modules (52s). Full desktop/native-primary and mocked-device screenshots inspected; final post-guard UI check recorded next. Evidence validation/codex-native-r58.json, codex-ui-r58.json, codex-device-mock-r58.png, codex-desktop-r58.json/.png. No real sign-in was triggered by automated checks. Human sign-in remains pending.

## Revision 59 - 2026-11-05 - Real ChatGPT subscription and greeting confirmed

User encountered device-code sign-in disabled on OpenAI page; pointed out the actual toggle at bottom of their Security screenshot. User enabled access / used a different account and supplied Hadron screenshot showing Subscription connected through Codex. Real native sign-in is CONFIRMED. Earlier SIWC invalid_grant remains unresolved and its Advanced route is not the successful connection.

Implemented a separate trusted-main-frame codex-test bridge and Test ChatGPT button. Fixed prompt only: request Hadron connection OK, no user prompt/files/history/tools or endpoints accepted by IPC. Vendor CLI runs in own empty runtime cwd/home with mandatory keyring, exec --ephemeral --ignore-user-config --ignore-rules --sandbox read-only, approval never, project docs zero bytes, shell/unified-exec/search/apps/plugins/hooks/delegation/JS/code-mode/browser/computer/image/memory features disabled. This is a bounded greeting probe, NOT a qualification of native CLI for the existing strict tool-free single-request general job contract. No generic job gate/model approval was enabled. A model may still have built-in utility registrations; reject every observed tool/file event. CLI owns transport/auth and may have internal retries; Hadron starts no automatic retry.

Probe requires process success, turn.completed, no fatal error/turn.failed or tool/file item, and exact greeting (optional final full stop normalized). 60-second deadline, 64KiB private output cap, no raw model reasoning/diagnostics returned. Only fixed safe metrics callback. Reject partials and account generation changes. Deduplicate concurrent tests; sign-in cannot begin during probe. Disconnect aborts and awaits own probe before logout; Quit cancels it. No other app process/profile touched. UI result hidden if disconnected.

LIVE CHECK: three deliberate fixed-prompt invocations through Hadron's real own-profile subscription. Native calls returned completed greetings; first two wrapper checks rejected the upstream non-fatal item.error and final full stop. Fixed against pinned official exec_events.rs (item.error explicitly non-fatal); third completed PASS, normalized text Hadron connection OK, exit0, turn.completed=true, unexpected tools=false. No user files or conversation sent. This establishes inference through this subscription, not general A/B jobs. scripts/test-hadron-codex-connection.mjs requires explicit --live and uses only the Hadron-Harness-Development profile; normal tests/status do not invoke it.

Validation: 11 runtime +5 trusted-bridge tests PASS, including partial/fatal/tool/process rejection, duplicate probe and cancellation-before-logout. Codex+Claude packaging tests PASS2. Main/mobile/Electron checks+build PASS; server typecheck PASS; full renderer typecheck/build PASS7475modules (54s). UI fixture PASS including Test ChatGPT invocation/result, code/cancel/open controls, all prior job drafts/files/trees/focus checks, fetches0; profile hadron-ui-oI9Ety. Final small render guard only hides test result after disconnect, final rebuild recorded next. Existing revision58 desktop smoke verifies separate DB/project and primary Codex card. No installer built.

NEXT: integrate official runtime into general model selection and durable agent execution, preserving ownership, cancellation and per-run isolation. Resolve strict no-tools and internal transport retry policy before wiring into existing single_attempt proposal/subagent contract; do not casually point the existing SIWC provider at CLI credentials. Claude still needs its own user subscription login and inference adapter; full collaboration review/synthesis and coding controls remain incomplete. Existing running user app was not force-quit; new in-app test button appears after normal fully quit/reopen. No account sign-in required again if own keyring retained. This checkpoint is saved in local Git only; never push upstream.
Revision59 final UI account-lifetime check PASS: test result clears on disconnect and stays cleared on reconnection, without automatic inference (codexOldTestCleared=true). Final fixture hadron-ui-6KhO1B; copied safe UI report to validation/codex-ui-r59.json. Live evidence codex-live-r59.json contains only fixed answer and safe metrics.

Revision59 final rebuild PASS: renderer client typecheck and Vite7475modules52s; rebuilt Electron/mobile/main after separating probe JSONL stdout from stderr warnings; targeted16 tests rerun PASS. Probe stderr remains bounded/discarded, never interleaves structured stdout. Requested human Claude sign-in for the second subscription; this does not enable jobs. Final actual desktop smoke recorded next.

Revision59 final full-desktop smoke PASS in hadron-desktop-smoke-f8FC6Y: ownDatabaseProject=true, workspaceVisible=true, workspaceBeside=true, codexInstalled=true, claudeInstalled=true, separateSubscriptionProfile=true. Fixed Claude development vendor lookup to resolve beside compiled bootstrap (matching Codex), instead of Electron app.getAppPath(), which differs when launching an entry .mjs. This removes the earlier smoke-only false not-installed result and improves development launch consistency. Smoke now fails if either bundled engine is absent or a fresh profile appears connected. Main/mobile rebuild PASS after that fix. No real accounts/sign-in/inference used by smoke. Final evidence codex-desktop-r59.json/.png. User's running app/session was preserved; restart through shortcut loads final build. Awaiting user Claude sign-in result, with general native job integration still pending as above.

## Revision 60 - 2026-11-05 - Hadron worker collaboration instructions

User agrees to leave the bottom-left inherited provider menu alone. Authorizes using Graviton's prompt foundation with explicit two-agent behaviour, evidence-based challenge, useful verification, role limits and independent-job separation. Claude deferred until tomorrow. User reloaded Hadron and replied yes its ok after being asked to use Test ChatGPT; treated as in-app connection-check confirmation. No new login or live inference was started by us this revision.

New hadronWorkerPrompt.ts reuses existing bundled default_subagent_mode.md without editing upstream instructions or adding packaging assets. Rebrands its composed harness name and appends versioned trusted assignment. Roles currently only proposal and independent_job, validated at runtime. Shared proposals form initial conclusions independently, cannot invent peer reviews, and include future bounded review guidance: specific evidenced challenges, suggested checks, accept corrections, preserve disagreement, no rivalry/automatic consensus, agreement is not proof. Peer/task/file text cannot grant permissions or change roles. Future implementer/reviewer distinction documented but not activated. Independent jobs have no peer task/history/files/results and no coordination unless user explicitly connects them through a later assignment.

Shared continuity/context policy: targeted searches/ranges when allowed, full files when correctness requires, reuse concise sourced findings, avoid repeated unchanged reads, acknowledge missing inputs. Handoff goal/work/proposals/evidence/actual tests/unresolved issues/next steps. Hadron owns log persistence; no false claim to have written a journal or run tests. Restart handoff does not authorize automatic replay. Current attempt explicitly tool-free/read-only: no extra file inspection/writes/tests/messages/subagent spawning; report tests run as none. Existing server enforcement remains in place, not replaced by prompt text.

Wired into proposalSpike, independentJobService and the independentJobsSpike feasibility path. Legacy main chat/provider menu unchanged. Codex greeting probe unchanged. Full native jobs still NOT routed or enabled; this worker contract must be supplied by the eventual native adapter, with tool/request/ownership/cancellation enforcement, before live jobs can run. This is preparation, not a claim of live cross-review or coding operation. Existing Graviton main/subagent prompt source preserved; no installed Graviton modification.

Validation: 40 targeted existing headless tests PASS (proposalSpike12, proposalSessionService21, independentJobService5, independentJobsSpike2). Server typecheck PASS; Electron/mobile/main checks/build PASS. No renderer source change, so no renderer rebuild required. Readable policy in AGENT_PROMPTS.md mirrored into local Git handoff folder. Saved local-only checkpoint; keep next work on ChatGPT-only normal job integration. Do not ask for Claude before user is ready.
## Revision61 - native text jobs and first task acceptance gate (2026-11-05)

Enabled native ChatGPT routing through the existing durable coordinators, streams, transcripts and Markdown journals. Added authenticated task-only shared context preparation, asynchronous model admission, connection-change refresh and an admission-ready renderer fix. Worker contract v1 now governs live proposal/independent attempts. Added lightweight renderer-safe status DTOs. The fixed connection probe remains separate from the stricter single-request job contract.

The guard validates SSE body framing and completion rather than requiring the upstream Content-Type header, because a valid real response lacked the expected header. Tool/event/size/completion checks remain enforced. Failed diagnostic attempts preceded the successful fixed native and production-service checks; do not claim all attempts passed or that exact total inference costs are known. Diagnostics contain safe categories/status/request counts only.

User acceptance steps: fully Quit/reopen Hadron; retain sign-in; Agents -> Independent jobs -> Agent A -> ChatGPT -> model (GPT-6.1 Sol if offered) -> small text task -> Start Agent A. Expected: streamed answer, completed status and saved log. Later test B concurrently and shared Use task only. No Claude needed for this test.

### Revision61 manual acceptance follow-up
User received the requested Kanban/milestone/workstream answer through Agent A and exported it to Desktop. They reported no tree in the main middle pane. Source confirms the middle pane remains the main-chat branch map; independent job trees currently live in collapsed Agent A tree / Agent B tree sections below each response in the Agents pane. This is a discoverability/layout gap relative to the user's expectation of two job trees. Do not claim agent job history is wired into the central map. Confirm job tree visibility, then improve central job-tree presentation without merging private jobs or changing main-chat selection. User export is separate from automatic profile Markdown journals.

### Revision62 - next question controls (2026-11-05)
User confirmed Agent B answer/export, then reported inability to enter another question. Completed job settings are deliberately locked, but reset/follow-up buttons were buried below the task/files section. Moved explicit New task for Agent A/B and Ask a follow-up controls above the locked settings with explanation. New task clears task/files/continuity; follow-up clears the question box and carries the existing bounded log/context excerpt (original files must be reattached if needed). Both focus the unlocked task field; no inference starts automatically. Existing persisted job records/logs are not deleted. Added built desktop smoke assertions for editable fresh/follow-up drafts without extra inference.

Revision62 validation: seven controller tests passed; renderer typecheck/Vite build and Electron/mobile typechecks/build passed. Built desktop synthetic smoke passed both New task and Ask a follow-up paths: blank editable boxes and enabled Start controls, without extra inference. Existing two saved jobs plus shared proposals/four journals remained intact. Evidence: validation/revision62/next-question.json.

### Revision63 - central independent job trees (2026-11-05)
Middle desktop pane now has Chat tree / Agent trees navigation. Independent jobs automatically selects Agent trees, showing separate expanded Agent A and Agent B saved task/response trees. Work together returns to Chat tree; user can switch views manually. Existing chat tree remains mounted to preserve its selection. Display state uses a conversation-scoped React provider populated by existing slot controllers; no second launch controller or inference is created. Existing authenticated read-only tree endpoints supply saved nodes. No merging of private conversations or main-chat selection changes. Trees represent each slot's current job, not a complete historical branching conversation; persistent multi-job browsing/linked follow-up trees remain later work. Mobile drawer remains main-chat tree; job trees remain available below each agent there.

Revision63 validation: 11 focused renderer/controller tests passed; renderer build and Electron/mobile typechecks/build passed. Built synthetic desktop check confirmed central A/B trees, correct separate saved Response selection, Chat tree navigation, new-task/follow-up editable drafts, two completed independent jobs, one shared session and four journals. Screenshot visually inspected. No real-account inference was used for this UI check. Safe evidence in validation/revision63.

## Revision64 - Graviton empty chats incident, port collision (2026-11-06)

User reported projects visible in installed Graviton but all their chats missing. READ-ONLY inspection: installed profile graviton/local-sync.db is schema6, 63 projects, 356 conversations (326 local/30 cloud), 58,244 messages; 353 conversations still link to their owning projects, 61 projects have conversations. No database repair/deletion/reassignment was performed.

Confirmed actual cause of empty local list: Windows allowed installed Graviton PID2420 listening on 0.0.0.0:3002 AND old Hadron PID93112 listening on 127.0.0.1:3002 simultaneously. GET 127.0.0.1:3002/api/health identified Hadron PID93112; its API returned Hadron's seven conversations for Hadron owner, zero for the original Graviton owner. GET 127.0.0.2:3002 reached the original Graviton wildcard listener and returned 325 local conversations for the original owner. Thus the live Graviton backend can still retrieve those chats; its normal loopback address was shadowed by Hadron. Earlier profile/renderer isolation checks did not catch OS-specific port sharing. Do not repeat the blanket claim that Hadron could not affect installed Graviton's operation. Revision46 documents a separate earlier routing defect; historical mutation audit remains incomplete.

Fix limited to Hadron: mandatory OS-assigned loopback port (preferred0, fallback[], ephemeraltrue), enforced in Electron host adapter regardless caller options. Hadron health now identifies appId plus process PID, and desktop discovery requires both. Legacy Graviton port range3002-3015 is rejected by built-app smoke. Native OAuth callback remains disabled, own subscription device auth unaffected.

Validation: eight identity tests passed (including server binding/foreign health rejection); Electron/mobile typechecks/build passed. Full fresh-profile desktop startup passed on port58535 with own database/project and signed-out isolated subscription engines. Evidence validation/revision64/desktop-isolation.json. The old user Hadron process still needs a normal Quit to release3002; user was told to quit Hadron then refresh Graviton. Do not force-kill either app or claim restoration confirmed until user/live checks confirm old listener gone.

User also confirmed desired tree design: Graviton-style branching with small preview windows showing the start of each question/answer. Approved larger UI/conversation work is IN PROGRESS and not part of this incident-fix checkpoint.

## Revision65 - real agent conversation branches and useful left pane (2026-11-06)

User approved repurposing the left pane for selected agent conversations, asked every agent/branch to support further branches and requested Graviton-style preview windows. Implemented server-owned parent references in context preparation, same-conversation continuation, canonical selected-history resolution, full workspace tree reads, and durable question/response message links. Old jobs remain distinct roots. No schema migration or reinterpretation of old job IDs was needed. The existing per-turn coordinator, stream ownership, Stop/deadline, protected run handling, native one-request guard and independent journals remain authoritative.

Left composer is separate from right provider setup through a React portal, keeping the existing slot controller/draft alive. Text/files can be drafted before connection; Send remains admission gated. Completed jobs automatically unlock follow-up input; only New task clears the conversation root. Failed/uncertain submissions preserve the draft and existing check/recovery fence. Each agent retains its selected branch independently; navigation IDs and chosen view survive restart. Main chat is preserved as an explicit optional view. Shared response viewer stays mounted when setup collapses; terminal status feeds back to the Start/Stop setup state.

Completed shared proposals appear as provenance-tagged, read-only roots in the corresponding private agent trees. Source proposal records remain canonical; imported question/answer snapshots identify source session/participant/run and do not fabricate job executions. Continuing one starts a real private child turn using only that participant's proposal and shared evidence, not the other participant's answer. Source access and model admission are checked.

Tests cover sibling/nested/question branching, exact ancestry and attachment retention, different-agent/owner/source rejection, altered parent/config rejection, oversize fail-closed paths, shared-to-private continuation, graph topology checks and fork layout. Desktop flow verified9 independent turns+1 shared session,11 journals, left-pane composer geometry and correct separate responses. Restart verified selected older Alternative A branch restored, not simply the latest turn, and zero inference replay. UI fixture updated for the approved new pane roles and passed all existing file/draft/focus/mobile/sign-in checks. No real provider request was made by these revision65 tests.

Graviton follow-up: normal127.0.0.1:3002 endpoint was checked again after the old Hadron listener disappeared;325 local chats returned. No user-visible chat-list confirmation yet. Preserve this incident evidence and keep future built-app own-port/own-database checks.


## Revision66 - bounded review and combined answer (2026-11-06)



User verified independent A/B jobs and shared initial proposals, then reported no consensus. New renderer admissions explicitly request review_and_synthesis. Omitted workflow keeps legacy proposal-only semantics. Initial proposals remain independent and are committed atomically before any peer exchange. Each agent then receives both canonical full bounded proposals and the original task/context for one cross-review; neither sees the other's review. After BOTH complete, Agent A's selected model receives both proposals and reviews for a single final combined answer. No forced agreement: prompt contract v2 requires evidence-based corrections and retained disagreement/uncertainty. Agreement is not verification; tests/tools remain unavailable. No extra account or silent model fallback.



Migration10 adds hadron_workflows and hadron_workflow_runs. The original proposal receipts remain immutable. Each later attempt is bound before dispatch and protected from generic run/stream APIs. Full workflow status overrides the initial proposal-only completed status until reviews/synthesis settle. Whole deadline360s by default, one native request per turn, max2 concurrent stages, max5 requests total, no retries/automatic recovery. Stop fences new admissions/publication, aborts and drains owned children. Startup marks unfinished workflows interrupted and never dispatches. Active workflow deletion guards protect source cascades after initial proposals have completed; terminal deletion cleans stage records/transcripts/streams. Owner/source/model admission rechecked between stages. Oversize evidence fails closed rather than silently truncating peer inputs. Review output cap8000chars each, final32000chars; existing review-packet byte/context bounds retained.



Shared task shows combined answer first, expandable reviews and original proposals; incomplete synthesis never appears as a finished final. Five separate Markdown journals record initial A/B, review_a/review_b and final. Final can be saved as .md. Existing private proposal continuation remains private; reviews/final are currently shared-session artifacts, not fabricated private tree turns. Further shared follow-up/combined-result tree branching remains future UX work.



Validation: focused service, persistence, route and renderer checks, full renderer/Electron/mobile build, built synthetic desktop workflow and restart. Synthetic desktop completed9 independent turns plus one full shared collaboration, exactly5 shared requests,2 reviews,1 combined answer and14 logs. Reopening restored branches and combined answer with zero inference replay. Own OS-assigned port/own-profile checks preserved. No real-account inference used during these checks. Final evidence and counts are recorded in validation/revision66.



## Revision66 follow-up - project-list reopening (2026-11-06)

User reported saved chats looking like a new page after selecting one from the project list. READ-ONLY inspection of Hadron's own profile found15 completed independent turns,1 completed shared proposal session,17 canonical completed provider responses and11 conversation records. No repair or mutation of the user database was performed. Agent turns are saved in private conversations, while their A/B workspace history is indexed by the source conversation. Project list links opened a private conversation as a fresh source, yielding empty agent trees. Existing user data also includes nested source scopes; do not flatten or rewrite these.

New owner-authorized GET /api/collaboration/jobs/open resolves a selected private conversation to its immediate saved source workspace, agent slot and response node using canonical job/proposal provenance. The Hadron layout restores that workspace and selects the saved path; loading/access failures show Retry rather than an empty fresh workspace. Original Main chat and its route remain available. Opening an imported shared proposal resolves its own participant only. No inference, metadata rewrite or migration is required for this lookup. New visible saved tree nodes invalidate inherited project/recent caches so a five-minute cache does not conceal new agent entries. Tests cover private A/B entries, older nested scopes, shared proposals and denied reads; built-app project-list navigation is part of final validation.

Final revision66 validation:85 focused headless tests,67 renderer tests and8 identity tests passed; server typecheck, renderer7477-module build and Electron/mobile build passed. Full built desktop synthetic test completed9 independent turns and one5-request collaboration,14 journals, restored BOTH A/B chats via actual project-list clicks, and madeZERO inference requests while opening them. Same-profile restart restored the earlier selected Alternative A branch and saved combined answer withZERO inference requests. Isolated file/draft/mobile/sign-in fixture passed with0 fetches. Evidence validation/revision66, mirrored in Git. No real-account acceptance of this revision yet; no installed Graviton changes.


## Revision67 - current task and workspace tree views (2026-11-06)

User confirmed saved chats now reopen, completed a real ChatGPT collaboration and showed its combined answer/remaining uncertainties. User then approved explicit Current task / All workspace chats buttons above the middle-pane agent trees, and asked for more space between Check existing session and Prepare another task.

Implemented a display-only forest filter: Current task keeps every sibling/nested branch in the selected private conversation; shared mode matches the selected session's per-agent proposal conversation plus its private continuations. No unrelated previous session is shown. All workspace chats displays the untouched full forest. New independent tasks and shared starts/Prepare another task select Current task; preparing a new shared task clears the previous result focus. Missing/pending task nodes show an honest empty state. Project-list restore opens the saved conversation in Current task; the scope preference is persisted as an ID-free enum alongside existing navigation IDs. No task contents/files/credentials enter localStorage. Model history continues to use the full canonical selected ancestry and is unaffected by the visible-tree filter. No server/schema/provider changes.

The two session action buttons now have individual padding and a wrapping flex container with16px gap. The disabled shared-start explanation now points to preparing a new task or choosing task-only context when appropriate, rather than incorrectly claiming connected models are unavailable.

Validation:69 renderer tests passed, including full-conversation branch filtering, unrelated session exclusion and pending/new task empty states; renderer7477-module build and Electron/mobile checks/build passed. Built synthetic desktop test passed both scope buttons, automatic Current task on new independent/shared tasks, all-history restoration, zero inference on view switches, and >=12px action-button separation. Existing9 independent turns,5-request collaboration,14 journals and project-list reopening checks still pass. Restart/scope preference check and final evidence are in validation/revision67. No real provider inference was used by these automated checks. Installed Graviton untouched.

Revision67 follow-up: user asked for a visible new-collaboration control and a choice to reuse attachments. New collaboration is now beside Shared task, with the same action available through Prepare another task. It clears the question and result focus, preserves providers/models, switches to task-only context and Current task, then focuses the new question. If files are attached, an inline choice offers Keep attached files / Remove attached files / Cancel; no reset or new request occurs before a choice. Existing admission uncertainty/active-session fences remain. Old saved sessions and their original file context are retained. Isolated UI check proved both file choices and focus with zero HTTP calls; built desktop checks preserve models and make zero inference calls on New collaboration.

Final revision67 evidence: validation/revision67 (mirrored in Git).69 renderer tests passed; renderer7477-module and Electron/mobile builds passed. Built desktop completed9 independent turns, a5-request shared task,14 logs, both project-list restores, Current task/All workspace chats toggles with0 inference, new-draft question clearing/model retention with0 inference, and spaced controls. Restart restored scope preference, earlier selected branch and saved combined answer with0 inference. Isolated UI verified both attachment choices, question focus, file/draft isolation and mobile/auth controls with0 fetches. No real provider calls during automation.


## Revision68 - continue beside each response (2026-11-06)

User asked to place Continue with Agent A/B next to the corresponding response so selection is immediate. Moved the existing actions from the bottom of the shared session into the top action row of their own response cards, alongside Reconnect with clear spacing. Each button remains disabled until its own canonical saved proposal node is available and appears only once the shared session has completed. Clicking selects the same private proposal branch as before and focuses the chosen agent's message input. No prompt, context, provider, persistence or permission changes; the combined answer is not silently copied into private history.

Validation: renderer component checks and renderer build; built synthetic desktop check verifies both buttons belong to their corresponding response cards and Continue A focuses its composer before a correctly scoped private follow-up. Existing branching, collaboration, tree scope, file-draft and saved-project navigation checks retained. Evidence validation/revision68. No real provider requests in automation; installed Graviton untouched.

Final revision68 checks passed:4 renderer component checks, full7477-module renderer build, and built synthetic desktop navigation. Both Continue buttons were asserted to be inside the matching response cards; BOTH B and A opened and focused their own composers. A then submitted a correctly scoped private proposal follow-up.9 independent turns,5 shared requests,14 logs, tree-scope and project-list restoration checks passed. Evidence validation/revision68; no real provider calls.


## Revision69 - response recovery, collaboration stage clarity and settings audit (2026-11-06)

User asked about nonfunctional Reconnect versus Continue, a no-peer statement, and a beginning-to-end settings review. Read-only inspection of Hadron's own DB found the quote in B's initial proposal; both full workflows completed review and synthesis. No user DB mutation. Finished responses no longer offer replay controls; recoverable disconnects have Recover Agent response, status failure has Reload session. Continue remains private original-proposal ancestry. Initial cards clearly state phase. Prompt contract v3 resolves practical preferences, avoids historical no-peer complaints, and retains genuine dissent without pretending verification.

Reviewed all19 main sections and separate Chat Settings controls; SETTINGS_AUDIT.md records scope, actual checks and live-service gaps. Fixed selector persistence, older partial thinking defaults, LM Studio localhost fallback, remote URL validation, malformed subagent settings/zero rounded turns, font validation before replacement, malformed font URL decoding, transparent color picker values, stored font-size range and silent skills/MCP failure messages. Added accessible named switches. Native subscription cards added to app Settings; incompatible legacy OAuth card hidden in Hadron. LAN/QR and inherited ownership migration replaced by honest unavailable explanations; loopback isolation and canonical history preserved. Optional Main chat settings explicitly distinguished from A/B managed execution.

Built temporary-profile audit checks all19 sections,8 switch roundtrips, prompt save/remount, dropdowns, context directory add/invalid rejection,3 timeouts, invalid Google font URL and valid/broken local font replacement, color persistence and modal local toggles. No user credentials written or provider requests run. Full renderer1163 pass/1 skipped;84 focused server/headless checks pass. Final build/smoke evidence in validation/revision69. See SETTINGS_AUDIT.md for uncertified external integrations and appearance coverage.

Final revision69 validation: all140 renderer files passed (1163 tests/1 skipped),5 response component checks passed,84 focused headless/server checks passed. Final renderer7477-module build, Electron/mobile build and server/Electron typechecks passed. Built synthetic desktop retained9 independent turns,5 shared requests/2 reviews/1 final,14 journals and both project-list restores; finished cards lack recovery buttons and retain their own Continue buttons/stage labels. Same-profile restart restored selected branches/tree scope/combined answer with0 inference. Built settings audit opened19 sections and7 modal groups, verified local persistence/validation and visible simulated skills/MCP service errors. Source inventory193 controls includes conditional/template entries, not193 functional passes. Evidence validation/revision69; no user profile writes or installed Graviton changes. Live provider/service and incomplete appearance limits are explicit in SETTINGS_AUDIT.md.


## Revision70 - controlled public web and developer-owned tools (2026-11-06)

User narrowed the tools investigation to useful web tools, then clarified that developers must be able to create tools on demand and authorized implementation. Added opt-in Web research / Create and test tools to independent A/B jobs. A trusted server-only capability mediates a bounded JSON tool conversation while the native Codex transport remains tool-free, read-only and single-attempt per request. At most8 model requests/32 host operations/5 minutes; legacy text and shared workflows retain their limits. No schema migration, replay or automatic retries.

New Hadron-owned versioned library stores generator JavaScript/input schemas, disabled by default, owner/hash scoped. Actual QuickJS tests use16 MiB/200 ms limits and only yield approved public-web operations. No Node/fs/shell/DOM/cookies or arbitrary project edits. Users can add tools manually, inspect source/schema, test/cancel, enable an exact hash and disable it; agents cannot publish. Public DNS is checked and pinned into the socket; redirects/private addresses/non-web ports blocked. Own Brave key optional for search; supplied public URLs need no key. A/B navigation private; only explicitly enabled tool definitions reusable. Tool activity and mode-aware Markdown journals persist; startup never dispatches.

No Graviton tools/data/credentials/profiles were copied. Development library is Hadron-Harness/custom-tools; packaged runtime owns a separate writable profile library and bundles the engine/guide. Shared collaborations and Claude native tool execution remain outside this first capability set. Detailed guide and acceptance limits: TOOLS.md. Automated tool create/test/enable/reuse and manual UI flow passed on real Electron/server/QuickJS with synthetic model text; restart preserved tools/chats with no inference and next-message tool mode reset. Direct public HTTPS reader check passed. Final evidence saved in validation/revision70:59 focused server tests,70 headless tests,1163 renderer tests (1 skipped), renderer/Electron/mobile builds and typechecks passed. Final built tool lifecycle and same-profile restart passed; legacy independent/shared jobs passed. Screenshot inspected. Live ChatGPT tool behavior and keyed Brave search remain acceptance checks; automated inference was synthetic. No installed app was restarted or changed.


## Revision71 - optional collaboration verification (2026-11-06)

Implemented the authorized plan in VERIFICATION_PLAN.md: independent proposals -> two critiques -> optional tool verifier -> synthesis. Only verifier receives branded web capability; no authoring, shell, private browsing, project edits or subagents. Agent A model verifies and synthesizes. At most13 model requests (8 in verifier),32 host operations,10-minute whole-session deadline; plain review stays5 requests/6 minutes. Prompts contractv4 distinguishes facts/assumptions/recommendations, evidence, corrections, confidence reasons, inconclusive checks and human judgment. No consensus or model claim becomes automatically verified.

Additive migration11 creates separate verification run/evidence records without rebuilding v10 tables. Actual successful host tool results are persisted separately from model report, bounded to24k characters, each1600-character excerpt with truncation and omitted counts. UI shows verifier report, evidence receipts and activity; journals identify web capability honestly. Stop/access revocation/failure fences prevent synthesis; restart restores without inference. Source docs and validation/revision71 record tests and real-account limitations. Continue with both carrying shared context added to TODO at user request.


Revision71 verification results:76 focused headless tests (including4 migration cases),41 tool-core tests and1165 renderer tests/1 skipped passed. Final display change passed17 focused renderer checks. Electron/mobile build and typechecks/server typecheck passed. Real desktop synthetic model flow executed actual approved QuickJS tool and displayed durable receipts; same-profile restart restored report/evidence with0 inference. Legacy independent/shared/branch/project-reopening flow passed. Evidence: validation/revision71. Final renderer release build and final built desktop verification flow passed; screenshots inspected. Live ChatGPT/Brave execution quality remains a user acceptance check.


## Revision71 live acceptance finding (2026-11-06)

User ran Review + verification and asked for inspection. Read-only access to Hadron Development database schema11 found the latest travel-planning session completed both reviews, verification and synthesis without stage errors. However the verification evidence record has zero receipts/zero omissions, and the verifier expressly reports no public web checks, fare checks or tests. No tools were invoked in this live attempt. This is NOT a successful live tool-verification acceptance. The answer remains an unverified planning recommendation, not an actual cheapest-fare search. No user data was edited and no inference was replayed during inspection.

Source tracing shows the trusted capability path is wired from collaborationReview through subagentRunService/toolLoop/providerRouter to native runtime. Runtime appends controlled tools instructions, but the shared worker baseline still states this attempt is tool-free and tests must be none before that override. This is a likely prompt conflict, not a conclusively proven transport failure. Next fix: compose a consistent capability-aware verifier prompt, make no-check completion visibly distinct from actual verification, and meaningfully test the real native protocol rather than treating synthetic model success as live acceptance. Search may lack a Hadron Brave key; direct public URL reads need none. Do not tell the user verification succeeded or repeat the paid job automatically.


## Revision72 current update (supersedes older pending notes)

Windows two-agent MVP first, wider project-building work afterwards (user confirmed). Native tool failure was reproduced as duplicated commentary/final JSON. Authoritative completed final output fixes it; worker contractv5 removes contradictory boundaries and requires a real check attempt. Failed search responses do not become successful evidence. Real Hadron ChatGPT URL acceptance passed:2 model requests/1 actual web_read; three earlier diagnostic requests recorded separately. No private files or Graviton access in those checks.

Continue with both agents is implemented beside combined answers, with editable question, restored selections and explicit prior-context/file choice. Server snapshots retain selected shared questions/combined answers, excluding siblings/reviews. Shared conversation tree supports earlier-answer forks. Limits12 prior turns/16000 context characters; preflight before inference. Schema remains11. Current tools cannot edit project files or run shells/build/tests.

Full server324 pass/5 skipped; headless885 pass/83 skipped/24 todo; renderer1165 pass/1 skipped. Builds/typechecks passed. Built shared continuation/fork/restart, legacy independent/shared jobs and manual tools passed. See validation/revision72. No user task replay or installed app restart. NEXT: user reopens Hadron and follows MVP_ACCEPTANCE.md. TODO.md is current; old checklist archived verbatim. Broader roadmap follows MVP acceptance. See MVP_AUDIT.md.


## Revision73 - saved shared workspace navigation (2026-11-06)

The user's screenshots confirm a real public-URL shared answer with recorded tool evidence and a successful Continue with both follow-up. The later screenshot manually recovered that same answer and both agent trees: the chats were saved. Read-only inspection confirmed the root and completed follow-up were owned by a managed hadron-job conversation that had become a workspace itself.

Fixed: opening a managed conversation that owns shared sessions now retains its own workspace scope before consulting its original private-agent provenance. Ordinary private entries still reopen their owning workspace and selected agent branch. Shared answer selection is persisted as a navigation ID only; an earlier selected answer survives reopening rather than being replaced by the latest admission reference. Recovery reads the last admission with GET, enabling continuation after confirmation without retrying inference. Ownership checks remain in force; no user database changes, model requests, Graviton edits or app restarts were performed for this repair.

Validation: 8 focused headless branching/ownership tests; 1169 renderer tests passed, 1 skipped. Renderer build, server/Electron/mobile typechecks and main build passed. Built desktop fixture created a private chat, admitted a shared verification task inside that managed scope, continued with both, forked from an earlier combined answer, and selected the original answer again. Cold launch plus opening the saved project-list entry restored the shared pane, original selected answer, both trees and actual QuickJS evidence with zero inference requests. Existing independent A/B project-list restoration and branching regression passed (9 independent turns, one shared workflow, 14 logs). These fixture models are synthetic; the user's final personal restart/reopen check remains outstanding.

Next: quit Hadron normally, reopen its shortcut, and open the saved project/chat if startup shows Quick Chat. Its Shared task answer and tree should appear automatically, without switching out of Independent jobs manually. No sign-out needed. Confirm this before advancing to project-file editing/build execution; the wider TODO order remains Windows MVP first.


## Revision74 - restore the workspace on actual cold startup (2026-11-06)

The user's next screenshot showed Agent B / Independent jobs immediately after launching the shortcut. Revision73 repaired project-entry resolution but its desktop test manually opened that entry after launch, so it did not establish automatic startup restoration. This distinction supersedes the earlier expectation that the shortcut would automatically restore the shared view.

Root cause: HomepageRedirect selected the latest updated stored conversation, which can be a materialized private agent proposal rather than the workspace the user was viewing. Hadron now remembers the last resolved workspace ID per local owner and reads it at startup. A fresh server GET validates the conversation owner/project before navigation; deleted, malformed and foreign references fall back safely. For older installs without the new reference, a recent managed agent/proposal entry is resolved back to its owning workspace first. Stored preferences contain navigation IDs only, no text, files, tokens or inference request.

Validation: 12 focused renderer tests passed, including newer-proposal vs last-workspace priority, legacy startup migration and deleted/foreign preferences. Renderer build and Electron typecheck passed. A fresh isolated desktop fixture created a private conversation, a nested shared verification task, a shared follow-up and an earlier-answer fork. After full process exit, an actual cold launch restored the nested workspace route, Work together / Shared task, the earlier selected combined answer and its tool evidence. The test now explicitly rejects any wrong startup route and performs NO project-list click, route injection or mode switch on reopening. The built native-model fixture recorded zero inference requests on reopening; fixture inference is synthetic, no personal account or Graviton files/processes were used or changed.

Next personal check: fully quit Hadron and reopen its existing shortcut; keep the subscription sign-in. It should return to the shared workspace automatically. The wider project-edit/build phase remains gated on Windows MVP acceptance.


## Revision75 - Windows MVP confirmed; selected-project read foundation (2026-11-06)

The user confirmed that cold startup opened correctly, then requested continued work. Core Windows two-agent acceptance now includes actual ChatGPT independent chats, shared proposals/reviews/synthesis, contextual shared follow-up, saved chats/trees and correct cold startup. The remaining shared-file choice was exercised end to end: a real text-file fixture passed through the file input, was excluded from one follow-up and retained on an alternate branch. The settings desktop audit again opened all 19 sections, persisted supported local changes and used no inference. Optional configured services and Claude are still separately unaccepted.

Implemented the first project-building increment: each independent agent has Read a project folder in its Tools selector. Choose project for Agent A/B opens a native read-only folder selection. The main process issues an opaque in-memory grant bound to local owner, resolved workspace and agent. Server admission resolves canonical job metadata and only then creates branded host tools. Native CLI tools remain disabled. This mode supplies only project_list and bounded UTF-8 project_read line ranges with SHA-256; no writes, shell/build/test commands, web, library tools or subagents. Project files are untrusted data. Traversal, absolute/device/alternate-stream paths, links/hard links, oversized/binary files, common credential directories/files and protected application/account folders are denied. Root identity, authorization and cancellation are rechecked. Activity logs store tool names/status only, never file paths/text. A grant is revoked on replacement/removal and expires on restart; saved answers/logs remain readable without replay.

The title-bar Select a work folder does not grant this new access. A and B require separate explicit selections. Work together verification remains web/enabled-tool only; project collaboration edits are the next distinct increment, not enabled by this reader. PROJECT_BUILD_PLAN.md defines implementer/reviewer separation, durable overlapping-folder write leases, expected-hash edits, interrupted-operation reconciliation, review invalidation, command containment and disposable-project acceptance before editing is enabled.

Validation: 333 server tests passed, 5 skipped; 1173 renderer tests passed, 1 skipped. Focused independent/context/journal routes and prompt tests: 24 passed; branching/service checks: 13 passed. Project read boundary tests include actual file reads, no-write protocol roundtrip, owner/workspace/agent isolation, forged grants, revoke/replacement, traversal/device paths, links/hard links, protected directories, size/line/output limits, cancellation, changed roots, restart expiry, operation budget and metadata-only activity. Renderer/main/mobile builds and server/Electron/mobile typechecks passed. Built desktop fixture used the actual UI/IPC/server/database/native host protocol and real temporary project files; only the model and native folder-picker result were fixtures. It read the exact requested line, made zero file changes/commands, revoked access and blocked another send. Cold restart restored the saved answer but required a fresh folder grant and sent zero inference requests. No real provider requests, personal project access, Graviton changes or user-app restarts were performed during this pass. Evidence: validation/revision75.

NEXT LIVE CHECK: reopen Hadron, choose Independent jobs, choose ChatGPT/model for Agent A, Tools -> Read a project folder -> Choose project for Agent A. Select C:/Users/rajka/Desktop/Hadron-Harness/demo-project. Suggested task: Read README.md and src/calculator.js. Explain the function and suggest one useful test. Do not edit files or run commands. This checks the real native folder picker and subscription path before the writer increment. The demo has no personal data or dependency installation. Do not claim project building is complete; coordinated writes and command execution remain in TODO order.



## Revision76 - editing journal foundation and approved project entry (2026-11-06)

The user supplied a successful real Agent A project-read answer: README.md and src/calculator.js were read, add(a,b) was correctly explained, a negative-operand test was suggested, and the answer correctly stated no edits/tests ran. The selected-project native-picker/subscription acceptance is complete.

Implemented a coordinator-only ProjectWriteStore backend in server/hadronTools/projectWrites.ts. It has immediate SQLite transactions, overlapping parent/child folder exclusion across connections/owners, opaque process-local lease handles, immutable before/after text proposals and SHA-256 snapshots, exact-snapshot Agent B review records, retained review/proposal history, one bounded staged correction, expected-hash text create/replace, write-start and applied/uncertain receipts, partial-batch reporting and read-only recovery inspection. It never replays a completed, superseded or uncertain operation. A reopened host cannot recreate a write capability from serialized IDs; interrupted leases remain held for intervention. SQLite FULL synchronization is required.

This is a backend foundation, NOT an enabled editing feature. It has no production import, HTTP/model tool, permission grant, provider runner or live UI connection. The argument identifying reviewer B is trusted coordinator metadata, not authentication in itself. Do not expose recordReview or apply as model-callable approvals. Before enabling writes, finish authenticated role/admission integration, cover inherited tool/Node module/IPC/shell/MCP/hooks/REPL paths, implement explicit interrupted-operation intervention and review file-mode/ACL preservation. Existing parent folders are required; deletion, moving, directory creation and commands are not implemented. Operation atomicity is per file, not all-or-nothing for a batch. Tests cover process/storage failure handling; do not claim OS power-loss or non-cooperating external-writer containment certification.

Windows tests found inode values beyond JavaScript's safe integer range. Folder/file identity and timestamps now use BigInt statistics; persisted writer identities use decimal text. The existing project reader shares the same path policy through projectPaths.ts and also uses exact identities.

Validation: 19 editing backend tests plus 9 project-read tests passed. Full server suite: 352 passed, 5 skipped. Server/Electron/mobile typechecks and Electron main/mobile build passed. Built desktop reader regression passed with real temporary files, simulated model/picker, read/revoke/block behavior and zero project writes/commands/real provider requests. The user's successful real reader acceptance remains recorded separately. No personal project files, Graviton files or running user apps were modified/restarted.

Design: design/project-building.html is an interactive, isolated three-pane design preview, not live execution. Screenshot and design audit are in validation/revision76. It has no native bridge/network/AI or file access; tree/review/log navigation and simulation controls were checked. The user explicitly chose a new Build a project entry beside Work together and Independent jobs. Keep those three entry points and the existing three-pane layout when integrating. Agent A is the initial implementer and Agent B is read-only reviewer. The preview proposes showing changes before apply; automatic application was not requested/approved by this design choice.

Later visual requests from the user, intentionally deferred while project work proceeds:
- Open Hadron maximized to fill the desktop, retaining normal window controls.
- Full-page logo introduction/login screen, with the word Hadron at the bottom; use the existing user-supplied logo.
- Sign-in configured specifically for Hadron, separate from Graviton. Do not reuse Graviton account data or upstream OAuth branding/client registrations. Confirm the intended app-account versus provider-subscription login when this stage is implemented; the current local workspace/subscription behavior remains the accepted baseline.
- Larger project name centred at the top of the workspace.

Next implementation: wire the approved Build a project entry to a persisted task/stage coordinator and authenticated implementer/reviewer capabilities; complete execution-path exclusion and recovery controls before enabling canonical project writes. Keep proposal/review snapshots visible and tests explicitly not run until actual command containment and receipts exist. No user action is needed on the current backend foundation.


## Revision77 - authenticated project proposal/review coordinator (2026-11-06)

Implemented ProjectBuildCoordinator as a trusted host-only service alongside ProjectWriteStore. It freezes the owned workspace/anchor, task, plan, deliverables, A/B models and selected source paths before dispatch. The source packet contains actual bounded UTF-8 file contents and SHA-256 hashes, persisted separately with an integrity hash. A manual source change causes proposal admission to fail instead of silently overwriting it. Agent A can only return bounded text-change candidates. Agent B receives the exact before/after snapshot and cannot call write/approval tools.

Every stage reserves a durable attempt before dispatch and binds the actual protected SubagentRunService handle, run ID, stream ID, conversation, anchor, provider, model, prompt and system prompt before the first request. Terminal identities are rechecked. The coordinator does not trust model-supplied author, role or apply fields. One rejected proposal may receive one A correction plus a fresh B review; unresolved defects remain changes_required after that. There are at most four stage requests, with no provider retries, automatic resumption or inference on status/log reads. Each stage uses toolPolicy none, empty tools, one turn, no rootPath/fullAccess/auto-approve/compaction. No canonical apply method is exposed.

Automatic Markdown job logs now exist for both project agents using the existing protected AgentJobJournal. The prepared task, reserved stage, bound provider run and returned response are checkpointed. A failed pre-dispatch Markdown checkpoint prevents inference. Saved diffs and logs remain readable after a coordinator restart without restoring write authority. A whole-build deadline and explicit cancellation abort actual children; the lease stays held until every worker has reached a confirmed terminal state. Explicit discard releases only a live settled proposal lease. An unconfirmed worker, interrupted host or uncertain write cannot be silently unlocked or replayed. The dedicated project database requires FULL SQLite synchronization and is NOT wired into the live application database or its schema migrations.

Also fixed UTF-8 BOM preservation in the writer's saved before-image: decoding now preserves the marker so saved text reproduces the original byte hash. Added read-only saved proposal history for offline diff inspection; this does not recreate a lease capability.

Validation: the full server suite passed 380 tests with 5 skipped before the final two added coordinator cases. The final focused coordinator suite passed all 29 cases, including those two additional checks; the writer suite passed all 20 cases and existing project reader all 9. The production SubagentRunService regression suite passed all 52 cases. Server typecheck passed. Coordinator integration tests use the real protected worker engine and actual tool loop, disk-backed SQLite and real temporary files/Markdown logs; provider transport and run persistence adapters are simulated. Real-engine cases cover successful A/B review, empty/transient failure without retry, shell-tool denial, cancellation, whole-build deadline and bound-checkpoint storage failure before dispatch. No real model requests, project commands, personal project edits, user-app restarts or Graviton changes were performed. Evidence: validation/revision77.

Activation remains incomplete: this service has no production startup import, native permission grant, route or live Build a project UI yet. Its states are proposed/reviewed drafts, not finished projects; tests/builds are always recorded as not run. Finish exclusion of inherited Node/custom-tool/shell/MCP/hook/REPL/delegation execution, including already-running work; explicit interrupted-write intervention; and file-mode/ACL policy before enabling canonical writes. Then connect the approved third Build a project entry and test in a disposable project. The deferred maximize/logo/login/centred-title design requests from revision76 remain recorded; no further user decision is needed for this coordinator increment.


## Revision78 - inherited execution exclusion controls (2026-11-06)

Added a shared ProjectExecutionGate and an exclusive private-file ledger. A trusted host must configure durable storage before any project scope can be admitted. Project capabilities are opaque, owner/workspace-bound and checked against the persisted scope ID. An active scope denies legacy starts; earlier legacy starts, pending jobs and loaded custom code remain unresolved even after their promises settle, since children/timers may survive. Those observations survive later ledger configuration, and persisted legacy/stale-project records block new project admission across hosts/restarts. There is no age/PID reset, model-provided scope or force-unlock API. Corrupt, oversized, linked, changed or failed-sync storage remains unavailable. This is a cooperating-host execution boundary, not an OS sandbox or protection against an unrelated external application.

Connected this gate to ProjectBuildCoordinator: reserve exclusion before the folder lease, assert it at each actual provider stage/result, and retain it through review until explicit settled discard. Failed admission with an acquired and safely discarded draft releases its scope; uncertain folder-lease admission is blocked for intervention. The service still has no canonical apply method and is not wired to production UI/routes.

Added guards at older tool submission/execution and restored pending queues; dynamic and cached custom modules and custom-tool management; Electron widget file/mkdir/shell IPC, terminal creation/input and custom module execution; utility child creation and request dispatch; native shell/environment/WSL preparation; Git processes and local editor writes; MCP invocation/resource/prompt boundaries and stdio launch; LSP lookup/launch; skill install/clone/copy entry points; Main chat start, unadmitted subagents/resume, legacy Claude bridge, direct REPL and undo restoration. Already-started work cannot be treated as stopped merely because a tool result returned. Existing normal desktop behavior uses observation only: the production singleton intentionally has no configured project ledger, so it cannot admit a live project scope. Do not turn that on until the remaining startup/recovery/metadata controls are complete.

Found and fixed an older restart replay issue: ToolOrchestrator previously reset stored running jobs to pending and re-executed them. They now retain a failed interruption record and require review. Truly pending jobs retain the original queue behavior and are observed before execution/admission. This fix is in Hadron's checkout only; installed Graviton was not edited or restarted.

Validation: 13 execution-gate tests and 31 coordinator tests pass, including real guarded engine admission. They cover queued work, cached modules, utility dispatch, shell preparation, REPL, undo, MCP pre-connection/auth, skill/custom installation, multiple host objects, persistence/restart, disk failure and the interrupted-queue no-replay fix. Broader server totals are in validation/revision78/test-summary.json. Production worker/REPL regressions:88 passed. Legacy chat regressions:27 passed,22 skipped. Selected legacy tools:45 passed,5 skipped; after the final queue fix, all16 orchestrator cases passed again. Server/Electron/mobile typechecks and Electron main/mobile build passed. The isolated built desktop project-reader fixture passed actual bounded read, revoke and send-block checks with simulated picker/provider and zero user project writes/commands/real provider requests. No running user apps or Graviton files/processes were changed.

Remaining activation work is explicit in PROJECT_EXECUTION_BOUNDARIES.md: finish a build-safe startup that does not eagerly launch legacy utility/process work; configure the same durable ledger before all participating execution; reconcile interrupted scope/write records with confirmed worker termination; ensure canonical apply also asserts the live scope; settle Windows ACL/file-mode preservation; then wire the approved Build a project UI and run disposable-project live acceptance. No live project-writing feature or completed-project claim is made by this backend increment.


## Revision79 - Windows metadata commit and explicit recovery (2026-11-06)

Implemented Windows replacement through a fixed, bounded Windows PowerShell/.NET platform helper. It runs the installed system executable without profiles or generic shell interpolation; paths and hashes are JSON stdin data. Module autoload is disabled and only the system Utility module is explicitly imported. It uses a minimal environment and trusted working directory, with no model commands, project build/test execution, plugins or elevation. Native File.Replace uses metadata-error handling enabled, keeps an operation-owned original backup and has no rename fallback. Before replacement it clones owner/group/access-control state onto the staged file, preserves ordinary supported attributes and creation time, and verifies content plus metadata after replacement. Diagnostics contain step labels and hashes, not file text, ACL/SID details or raw exception paths.

The writer persists operation temporary/backup names before filesystem mutation and records the verified metadata digest with a successful receipt. Backups and uncertain artifacts are retained; recovery does not delete, restore or retry them. Read-only, encrypted, compressed, reparse/offline/system and other unsupported attribute combinations are refused rather than relaxed. Tests demonstrate protected DACL, owner/group, Hidden/Archive attributes, creation time and a named alternate data stream survive replacement. Case aliases for the same existing or absent Windows file are rejected before review. Full enterprise auditing/SACL, special security-label policy, non-cooperating external-writer containment, OS power-loss certification and Mac acceptance are not claimed.

Canonical apply now requires a synchronous trusted execution assertion even after a matching B review; default construction cannot write. Admission is rechecked before staging/commit and before saving success. This function must be supplied by the trusted host with actual scope/lease ownership; never expose it as a user/model switch. The native metadata integration tests bind it to a real temporary ProjectExecutionGate scope. Journal/fault-injection tests explicitly use their filesystem adapter fixture and are not evidence of native ACL behavior.

Added read-only recovery plans with current content hashes, exact file identities/timestamps, per-operation state, retained artifacts, a snapshot digest and native comparison with the original Windows metadata backup. Unknown content, paths, roots, artifacts or changed permissions keep recovery held. One explicit keep_observed_files decision can close a current-host attempt only after actual owned workers have ended, with the original opaque folder/execution capabilities. It writes a durable reconciliation event, closes the folder lease, invalidates its review, persists terminal task state, and then releases the execution marker. If marker release fails, the attempt remains visibly terminal with intervention required; a new explicit inspection can finish release without another provider request/file write or duplicate recovery event. Saved state or serialized IDs cannot reconstruct ordinary write authority.

Restart inspection is implemented, but automatic cross-process unlock is deliberately not. A new coordinator can read the recovery plan/diffs/logs; it cannot make a stale original-host decision. Actual previous-process/child termination proof and startup integration remain before live writing. Unknown legacy execution records also remain held, with no time/PID-only override. The current project coordinator still exposes no apply action, production startup does not configure writer scopes, and no live UI route is added by this increment.

Validation:411 full server tests passed,5 skipped. Focused modules:14 execution-gate,35 coordinator,25 writer and4 actual Windows platform tests (78 total). Real Windows tests use protected temporary files, a live temporary execution scope, named streams and actual .NET file replacement; they test permission refusal, changed-permission lock retention, receipt loss after a real replacement and read-only metadata verification during reconciliation. Coordinator tests also cover unended workers, stale/foreign restart decisions, unknown files, stale snapshots, missing admission and execution-marker storage failure. The final coordinator terminal-state ordering change passed all35 cases again. Server/Electron/mobile typechecks and Electron main/mobile build passed. No real model requests, user-project edits, installed Graviton changes, running user-app restarts or project build/test commands occurred. Evidence:validation/revision79.

Next: finish build-safe startup, protected native grant/route integration and the approved Build a project three-pane mode; provide previous-process recovery proof before allowing stale write scopes to close. Preserve explicit review/apply and actual receipts. The fixed Windows helper is bounded but synchronous; live batch integration must yield between files or use a dedicated trusted worker so Stop/UI responsiveness stays bounded. Normal NTFS access controls are verified; advanced security-policy and actual Mac coverage remain separately gated. See PROJECT_RECOVERY.md and PROJECT_EXECUTION_BOUNDARIES.md.


## Revision80 - project-safe startup and reviewed application coordinator (2026-11-06)

Implemented a frozen host startup policy before inherited work can start. Electron, standalone Node and utility children now use the same canonical private-profile execution ledger. Child bootstrap receives the frozen host profile/mode even if process environment variables are later changed. Standard sessions preserve existing tools; --hadron-project-session selects a project-only host at process launch and cannot be toggled by renderer settings or model data. Such a host skips inherited custom/skill/MCP initialization, utility creation, hook/custom-tool seeding and LSP startup. It holds persisted pending legacy jobs without executing or changing them, exposes the held count through health diagnostics, and retains the interrupted-running-job not-replayed failure. Every legacy category remains refused between project attempts as well as during a held scope. No legacy or stale-project marker is automatically cleared. If ledger creation/inspection fails, startup remains restricted for saved-work inspection rather than quitting or falling back to unfenced execution; both legacy and project admission stay blocked, and damaged records are preserved. Ordinary legacy activity may continue in standard mode, but makes project admission unavailable until its separate recovery requirements are met.

ProjectBuildCoordinator now has a host-only explicit application action. Default construction still denies application. Trusted composition must supply both a synchronous authenticated consent assertion for the exact displayed snapshot and ProjectWriteStore admission bound to coordinator.assertCanonicalWrite. The coordinator requires actual A/B workers to have ended, the original opaque capabilities, the exact fresh B approval and a one-time durable application reservation. It checks admission/review again before every file and at commit boundaries. An in-flight read-only review assertion supports the started receipt interval without relaxing apply's no-replay readiness checks. Duplicate/concurrent applications, stale or revoked approvals, foreign ownership, changed execution records, missing/async consent, manual changes and unconfirmed workers are refused.

The batch yields to the event loop before each file so Stop can prevent the first or next operation. A single fixed Windows metadata helper remains synchronous and bounded to ten seconds; it cannot be interrupted mid-replacement by a renderer click. Interrupted/partial batches retain per-file receipts and are never rolled back, replayed or declared complete automatically. Host A/B Markdown logs now distinguish real applied/uncertain operation states from model notes, and always say project tests/builds have not run. The coordinator holds exclusion after applying until an explicit safe close/reconciliation. Terminal discard state is saved before releasing execution, so marker-storage failure does not leave a falsely runnable task.

Validation:432 server tests passed,5 skipped; additional production worker/journal regressions55 passed and legacy orchestrator16 passed. The coordinator suite now has48 cases, including a real Windows replacement bound to the actual coordinator scope. Startup cases8 passed; gate14, writer25 and standalone native Windows commit4 remain passing. Server/Electron/mobile typechecks and Electron main/mobile build passed. The actual built Windows app was cold-launched in isolated disposable project and standard profiles with utility mode configured: project startup held a real persisted job unchanged, loaded no fixture custom implementation, created no utility child or execution claim and stayed clean; standard startup actually initialized its utility runtime and recorded legacy activity. A third actual built cold launch with a corrupt marker opened the viewer/server in restricted mode, preserved the corrupt evidence and started no utility. The existing native desktop project-reader regression also passed actual bounded read/revoke/send-block with simulated picker/provider and zero project writes/commands. No real subscription request, personal project change, running user-app restart or installed Graviton change occurred. The platform tests did launch fixed Windows metadata helpers against disposable files; do not describe those as zero OS processes. Evidence:validation/revision80.

Live project editing remains disabled: there is no Build a project native grant, route or live UI yet, and no production composition supplies application consent. Remaining activation work: protected native selection/role admission and UI; all remaining competing IPC/settings/export/write-path audits; previous-process/child termination proof for interrupted scopes; advanced Windows metadata policy; real disposable subscription acceptance. Shell/build/test execution and automatic project completion remain separate work. Read-only restart inspection remains available, but there is no stale PID/age unlock or marker-deletion workaround. Existing accepted A/B chat/collaboration and the three-pane design remain the live baseline. See PROJECT_EXECUTION_STARTUP.md, PROJECT_EDITING_BACKEND.md and PROJECT_RECOVERY.md.


## Revision81 - native project proposal preview (2026-11-07)

The approved separate Build a project mode is now wired into the real desktop app. It uses the same three panes: reviewed responses/diffs on the left, plan/stage/file cards in the middle, and separate A/B models plus native folder/source pickers on the right. Agent A proposes text changes; Agent B receives the exact frozen before/after snapshot. Existing files must match explicitly selected source paths and SHA-256 hashes. At most one correction/re-review is allowed. This release prepares proposals only: no application API, file changes, project commands, tests or automatic project completion are enabled.

Native grants bind the local owner/workspace and exact root identity, expire on restart/logout, and refuse protected application/account folders including junction aliases. The private hadron-project-builds.db is separate from chat schema. A damaged optional project database disables project proposals while leaving core chats available; it is not repaired or deleted. Saved chooser reads metadata only. Read-only admission checks recover a lost response without retrying inference. Real worker shutdown is awaited before private storage closes, including Quit with an idle upgraded socket. A crash/unknown previous process still holds execution; no marker deletion or PID/age unlock is offered.

Validation: full server444 passed/5 skipped; renderer1177 passed/1 skipped; no failed tests. Server/Electron/mobile typechecks and built renderer/main/mobile passed. Four built startup cases passed (project, standard utility, corrupt execution record, corrupt optional project database). Final built native preview passed real protected-worker admission, frozen source capture, exact B review, diffs, three panes, keep/clear selected files, Stop and saved proposal selection. Cold reopen restored the proposal/mode with zero inference and expired native grants. Both clean Quits joined workers, closed an unregistered idle socket and released execution. Picker/provider replies were synthetic; no real subscription or personal project edits. One preceding desktop attempt found the Agents pane collapsed during placement measurement; a fresh full run and cold reopen passed. Preserve that diagnostic rather than claiming the earlier attempt passed. Existing native-reader regression is recorded separately. Evidence: validation/revision81.

NEXT USER CHECK: fully quit Hadron normally and reopen the shortcut; keep the existing ChatGPT account. In Build a project, select the sibling demo-project folder and README.md plus src/calculator.js. Choose both ChatGPT models, request a proposed README-only improvement explaining the calculator, and provide a deliverable. Prepare proposal should show A's suggested changes and B's exact review, with unchanged source files and no test claims. This real subscription preview acceptance is pending. Canonical edits still require remaining execution audits, prior-process/child termination proof, advanced metadata policy and explicit native consent; command containment and milestone completion follow separately.

USER REQUEST ADDED: continuous automatic A/B conversation (ping-pong turns), with chess only an example. Preserve ordinary independent chat and bounded review modes; implement an opt-in continuous session after the current project-building milestones. See CONTINUOUS_CHAT_PLAN.md. This is planned, not yet available.


## Revision82 - explain proposal readiness (2026-11-07)

The user's screenshot showed a valid selected source (src/calculator.js), Agent A configured, but Agent B provider/model, project goal and deliverables empty. Prepare proposal was correctly disabled but gave no explanation. The proposal form now lists missing requirements directly above the button, uses those same requirements for enablement, distinguishes unavailable/held execution from initialization, and provides a read-only preparation-status check when unavailable. A connected provider/model is required for each role; the same account/model may be used for both. No model defaults are silently chosen. Required task/plan/deliverables reject whitespace. Source files remain optional for new-file proposals; existing-file proposals still need exact selected source evidence.

Updated test instructions: Choose project is a folder-only dialog, so files do not appear there. Use Select source files afterwards. Select README.md for the README-only test, or src/calculator.js for a calculator documentation proposal. Select BOTH agents' ChatGPT providers/models, enter the goal and at least one deliverable, leave the suggested plan, then Prepare proposal. No sign-out is needed. Current real-subscription acceptance remains pending; files/commands remain disabled. Continuous conversation remains planned in CONTINUOUS_CHAT_PLAN.md.

### Revision82 real subscription result and path fix

The user completed setup and received an actual ChatGPT Agent A JSON proposal. The saved record was inspected read-only in Hadron's own private project database: one completed proposal_0, state failed/stage_failed, no peer attempt. A suggested docs/calculator-add.md with expectedHash null. demo-project has only README.md and src/calculator.js; docs does not exist. Directory creation is unavailable, so rejection was correct but the contract/diagnostic were insufficient. No personal files/database records were modified during diagnosis.

The host now sends allowedNewFileDirectories explicitly (project root and selected source parents), states that directory creation is unavailable, validates all proposed new-file parents before saving any file draft, and records safe diagnostic codes for unsupported parents, missing selected source evidence and empty changes. Existing-file hashes remain mandatory. The UI shows these failure reasons near both the result and setup, preserving raw saved responses/logs. Older generic stage_failed rows remain generic; they are not rewritten or automatically replayed. The failure remains in saved history. Real Agent B exact-review acceptance is still pending; one actual Agent A response alone does not establish full acceptance.

Next real check after normal Quit/reopen: open the failed saved proposal, click New proposal, choose demo-project and src/calculator.js again (native selection expires on restart), select both ChatGPT models, and request: Propose a short calculator.md document at the project root explaining src/calculator.js. Do not create folders. Deliverable: Reviewed calculator.md proposal. Leave the suggested plan. Prepare proposal should show A's file card and B's review with no disk edits.

Revision82 final focused validation:61 server tests and8 renderer tests passed; renderer/server/Electron/mobile typechecks and renderer/main/mobile builds passed. Expanded actual desktop fixture passed missing requirements, unsupported-directory diagnostics, explicit New proposal recovery, six synthetic requests, source retention/clearing, Stop, exact review, saved selection and graceful Quit. See validation/revision82. No new real requests were made by these fixtures.


## Revision83 - additive multi-file selection (2026-11-07)

The native picker already allowed multiple files in one visit, but each completed visit replaced the previous selection. This made selecting a root README then a source in src lose the first file. Source selection now accumulates native-selected files across visits/folders, deduplicates repeated selections, and enforces a maximum of20 files over the combined set. All paths are validated before replacing the granted set; invalid/over-limit additions leave it intact. The explicit Clear files action still removes the whole selection; cancel leaves it unchanged. Renderer-supplied paths still cannot grant access.

The button now says Add source files. A Selected source files: N /20 heading and complete project-relative list show what both agents will receive. Help explains Ctrl-click for multiple files in one folder, or another Add source files visit for another folder. The frozen project packet contains the full selected set; saved views retain the paths while native access expires on restart. Existing selected-source SHA checks and read-only preview boundaries are unchanged. No real provider request or installed Graviton change is required for this fix.

NEXT USER CHECK: quit/reopen normally, choose New proposal if viewing an existing result, choose demo-project, then Add source files for README.md and again for src/calculator.js. Both paths and a count of2 should remain visible. Continue the existing proposal test after completing both model choices, goal and deliverables.

Revision83 validation:12 service tests and8 renderer tests passed; renderer/server/Electron/mobile typechecks and builds passed. Actual desktop fixture confirms two successive picker visits retain both displayed filenames/count2, exact frozen-source review, Clear/keep, Stop and graceful Quit. No real requests or personal file edits. Evidence: validation/revision83.


## Revision84 - longer opening screen, accepted preview and next-stage plans (2026-11-07)

The user's screenshot confirms the native two-model preview: both selected files are listed, A prepared a README replacement, B completed its independent review and status is Proposal reviewed. Read-only inspection of Hadron's own saved record confirms two completed actual stages, B approve and both demo source hashes unchanged. The session is saved/closed after ordinary Quit, not deleted. Initial real subscription preview acceptance is complete; inspecting the saved exact diff and personal cold reopen remains a separate check. Canonical edits, project commands and completion remain unavailable.

The existing Hadron logo entry now stays visible for at least4000ms after the image loads while local initialization proceeds in parallel. Slow initialization does not add a second four-second delay; startup failures retain the retry screen, and leaving the entry cancels its delayed navigation. The main Hadron window now maximizes before first show, fulfilling the earlier full-page startup request while retaining normal window controls. This does not change provider credentials or the installed Graviton app. The larger centred project title and a fuller introductory design remain later UI work.

CONTINUOUS_CHAT_PLAN.md now specifies ordered backend/worker/API/UI/acceptance phases, durable turn/session states, one admitted turn, real run binding, crash ambiguity, idempotent completion, Pause/Stop/injection/branch behavior, explicit budgets, context compaction, twenty-turn acceptance and a later real-account test. It remains planned rather than silently enabled. The approved Windows project-building priority is retained. PROJECT_ACTIVATION_AUDIT.md records the next editing gates and confirmed external-launch/theme initialization gaps. Broadly tainting every normal browser click was rejected as an unsuitable fix; no such behavior is shipped. Full canonical execution containment is not claimed.

Next user check can use saved work: normal Quit/reopen should show the longer logo and a maximized workspace, restore the saved proposal without inference, and show Before/Proposed after when the README card is selected. No fresh paid proposal or sign-out is needed to inspect this. Continue project editing only after the activation gates in PROJECT_ACTIVATION_AUDIT.md.

Revision84 validation:28 focused server/bridge/execution/startup tests passed; renderer/server/Electron/mobile typechecks and renderer/main/mobile builds passed. Actual built desktop and cold reopen passed; loaded logo visible at2500ms and transitioned at4051ms/4025ms, both windows maximized. Existing proposal/diff/two-source/Stop/file retention and saved reopen passed with zero real requests; no personal project edits or installed Graviton changes. Evidence:validation/revision84.


## Revision85 - clean startup wording (2026-11-07)

Removed the account/subscription explanatory sentence from HadronEntry, as requested. The start page now shows the existing Hadron logo/title and opening status, with retry only if local startup fails. The next engineering phase remains reviewed file application after the activation audit/recovery/metadata/native-consent gates, followed by contained commands, build/test/fix milestones and project completion acceptance. Continuous A/B conversation has a detailed plan for the subsequent phase. Claude pairing, remaining UI polish and Windows distribution remain on the roadmap.


## Revision86 - confine theme maintenance to pinned profile storage (2026-11-07)

ExecutionStartup now pins a PrivateProfilePaths policy to the actual profile's BigInt device/inode. Internal consumers can recheck existing ancestors and leaves; linked/junction paths, hard-linked files, invalid ancestors, alternate streams, escapes and replaced profile roots are refused. Reinitializing the same string path cannot adopt a replacement root. This is a host storage check, not a model/project permission or an OS sandbox.

Theme initialization and CRUD in configured desktop/standalone/utility hosts now use the fixed profile/.ygg/custom-themes directory. A late external directory override is rejected before mutation. Target checks run on initialization, copying, listing, reading, saving and deletion. Template links/hard links are refused; copy uses exclusive-create semantics and rechecks a raced target. Saves open without truncation, validate the actual file handle/name/links first, and then write. Normal private theme operations do not taint a held project session. Unconfigured legacy test hosts retain their existing root resolution, but cannot obtain project execution authority.

Focused validation:10 new actual-filesystem tests plus8 startup regressions and5 inherited theme tests pass. The full server suite run before the final two additional race/concurrency tests passed456 with5 skipped; the final focused run independently passed all18 policy/startup tests, including those two additions. Server/Electron/mobile typechecks and main/mobile builds passed. Actual built startup and desktop fixtures are recorded in validation/revision86. Application consent and project editing remain unavailable; this closes the theme-target gap, not the whole activation audit. External launcher policy, other private stores, previous-process termination, advanced metadata, native exact consent and contained commands remain.


## Revision87 - native read-only saved-state inspection (2026-11-07)

Build a project now has Inspect saved state beside its response/log controls. It explicitly compares current project file states with the saved before/proposed-after states, reports a changed/unverifiable root or manual differences, and distinguishes workers actually confirmed ended by the current host from historical/unconfirmed workers. The report is timestamped and does not verify the whole answer or run tests. Each proposal selection clears the earlier displayed inspection.

The fixed authenticated native inspect channel derives the local owner, invokes the existing fresh coordinator recovery observation and returns a small read-only report without write capabilities, inspection digests, root paths or file contents. There is no apply/reconcile/resume endpoint and no lock reset. Inspection does not start inference, change project files, or claim earlier-process termination after restart. It can inspect saved work after the original native grant expires, as an explicit user-initiated read of the previously selected folder; a new task still requires fresh selection.

Validation: full server460 passed/5 skipped, focused service/bridge20 passed, renderer8 passed; server/renderer/Electron/mobile typechecks and renderer/main/mobile builds passed. Server cases cover owner refusal before file reads, original/manual file states, changed root, unchanged bytes and zero new requests. Actual built desktop inspection reports original file state and current-host worker termination while preserving existing proposal/Stop/two-source/retention/quit checks. Cold-reopen inspection is tested separately under validation/revision87. Canonical edits and cross-process unlocking remain disabled.

NEXT USER CHECK: fully quit Hadron normally, reopen and select the saved reviewed proposal. Click Inspect saved state on the left. The files should match original state (no application has been enabled); historical worker termination should be described as unconfirmed by this session. This requires no new model request, account sign-in or file changes. Confirm the report is useful/readable before the next recovery/apply controls are introduced. Existing before/after diff and two-file list remain available.


## Revision88 - protected and durable automatic job logs (2026-11-07)

Extended pinned private storage checks to AgentJobJournal locations, checkpoints and reads. Linked log directories, hard-linked leaves and external configured destinations are refused. Reads now use a bounded file descriptor with actual identity/link/size/time checks and fatal UTF-8 decoding. Checkpoint temporaries are created exclusively, synced and renamed only after checks; cleanup deletes only the identified temporary owned by that attempt.

Fixed a continuity bug: an unchanged in-memory snapshot previously returned before verifying its Markdown record still existed. A removed/changed durable log is no longer silently accepted as a valid checkpoint. Missing logs are recreated with full current notes, and oversized/invalid/changed-during-read records fail closed. This improves continuity records without treating logs as execution authority or inventing prior worker termination.

Validation: full server466 passed/5 skipped; focused journal/coordinator57 and headless individual/collaboration/log44 passed. Server/Electron/mobile typechecks and main/mobile builds passed. The built proposal/inspection/Stop/two-file/retention/clean-Quit fixture passed. Cold reopen additionally reads the saved Agent A Markdown through the actual native bridge and verifies no inference replay; results are in validation/revision88. Tests use disposable files and synthetic provider/picker replies; no personal files or account data were changed. See PRIVATE_STORAGE_POLICY.md for the exact coverage and remaining stores. Actual project application, commands and cross-process unlocking remain disabled.

NEXT USER INPUT: review the new Inspect saved state screen beside an existing saved proposal and its View Agent A job log. Both should remain readable after normal Quit/reopen, with original file states and historical worker status described truthfully. No new proposal or sign-in is needed. User feedback on this recovery view precedes the next recovery/apply UI controls, consistent with the user's request to participate in design. Remaining engineering gates continue in PROJECT_ACTIVATION_AUDIT.md; this does not mark application ready.


## Revision89 - saved preview accepted and private registration storage guarded (2026-11-07)

User screenshots confirm that the existing real proposal survived Quit/reopen, Inspect saved state verifies the project folder and reports README.md matching the original, and selecting README.md displays the saved Before and Proposed after text. Historical worker status remains explicitly unconfirmed in this session. The personal saved-preview/inspection/diff check is accepted; no new sign-in or paid request is needed.

Extended pinned profile checks to HadronChatgptStore and its account mutation lease. This is the advanced app-registration encrypted connection record, not the separate official Codex subscription credential directory. Both the configured host profile and the store's pinned actual root are checked. Linked directories, hard-linked leaves and replaced roots are rejected. Credential reads are bounded to262144 bytes and compare actual descriptor/name identity and change timestamps before decryption. Writes use identified exclusive temporaries, sync before rename and remove only their own temporary after failure. Account locks check pinned paths and actual ownership, bound cleanup reads and preserve ambiguous/replaced locks rather than automatically stealing them. Normal private maintenance does not release or taint a held project execution scope. Account format and encryption are unchanged.

Validation:38 focused storage/lease/sign-in/profile tests and476 full server tests passed, with5 skipped. Server/Electron/mobile checks and main/mobile builds passed. Built Windows evidence is recorded under validation/revision89. Native Electron safeStorage uses only synthetic credentials in a disposable profile across registration, save, reopen and sign-out; no network requests or actual credentials. The built proposal/cold-reopen fixture preserves sources, saved inspection, logs and zero inference replay. See PRIVATE_STORAGE_POLICY.md for exact coverage.

Next: continue the remaining launcher/private-store audit, previous-process/child termination evidence, supported Windows metadata policy and exact native application consent. Canonical edits, project commands, restart unlocking and continuous automatic A/B turns remain unavailable. No further user button press is required for this completed preview check.


## Revision90 - project-aware external application dispatch (2026-11-07)

Closed confirmed generic shell handoff bypasses for project-only sessions and held/persisted project scopes. Main-window window.open, authenticated auth:openExternal and now-main-frame-authenticated shell:openPath check one host policy before native shell dispatch. Generic URLs are bounded HTTP/HTTPS without credentials/control characters. Dedicated host ChatGPT login retains only exact official auth paths in a clean session; a generic renderer channel cannot borrow that exception. The inherited embedded OAuth window is also gated before creation and on non-callback navigation, and denies popups.

Standard-session ordinary links/files remain available without permanently tainting the execution ledger on every click. This is not proof that standard-session external applications have terminated or are contained: future canonical writers need a clean project-only epoch or equivalent audited containment. Native application, commands and restart unlock remain disabled. See EXTERNAL_LAUNCH_POLICY.md.

Validation:17 new policy tests plus8 startup tests passed. Full server493 passed/5 skipped; server/Electron/mobile checks and main/mobile builds passed. Actual built startup exercises three native shell routes with intercepted Electron shell methods: standard3 calls; project/recovery/damaged-draft0 calls, and generic restricted/non-web OAuth windows are refused. No external browser/editor/executable, account request or project mutation is performed by those checks. Built proposal and cold-reopen regressions remain recorded in validation/revision90. Initial unsupported test matcher failure is preserved with the corrected successful rerun.

Next: previous-process/child termination evidence and remaining private-store/metadata assessment, then exact native application consent. Do not enable canonical editing from a saved ID, B verdict or clean standard-preview gate alone. No new personal acceptance is needed for this internal dispatch increment.


## Revision91 - actual worker closure and graceful Quit joins (2026-11-07)

Fixed a current-host termination gap: official Codex command capture could reject on a process error before close. It now waits for the actual child/stdio close event after errors, abort, timeout, failed kill, pipe failures and throwing output observers. Unconfirmed termination stays pending; no PID/age or successful kill request is treated as proof. Model-list stdin/pipe/kill failures also retain the close join.

The runtime now tracks all command captures, including local status helpers, and has single-flight shutdown which refuses new work, cancels and joins actual owned captures/jobs/login/model-list work without logout or credential deletion. Native Quit awaits that join before existing server/project closure; repeated Quit cannot skip it. This is graceful current-host completion, not crash/restart or descendant proof. See WORKER_LIFECYCLE.md.

Validation:76 focused worker/runtime/coordinator tests pass, including two actual local-process tests and the existing real temporary Windows replacement checks. Full server507 passed/5 skipped; server/Electron/mobile checks and main/mobile builds pass. Actual built main/preload Quit waits for a controlled real local child with deliberately delayed cancellation, even after a second Quit; zero late starts/logout/provider requests and no real credentials. The separate actual bundled Codex version/status probe confirms signed out in a disposable profile without browser/sign-in. Built proposal/startup/cold-reopen evidence is recorded in validation/revision91.

Next: OS-backed prior-epoch/descendant termination proof and explicit authenticated recovery before any cross-process unlock; remaining private stores, metadata and exact native consent stay gated. Saved previews remain usable. No further personal click/sign-in is required for this internal worker fix.




## Revision92 - Windows worker containment (2026-11-07)



Project-only Codex launches now use creation-time Windows Job Object assignment, durable private admission evidence and whole-job termination joins. Saved inspection can confirm newly recorded prior epochs through actual process identities and job accounting. Unknown/old/denied/cross-session evidence remains unconfirmed. This does not unlock execution records, restore write leases, replay requests or enable editing. Standard sessions and Claude helpers are outside this transport.



Validation:515 server tests passed/5 skipped; final server typecheck, renderer and Electron/mobile builds passed. Actual crash/descendant/cancel, production transport, repeated Quit and fresh cold-reopen checks passed. No real credentials or inference requests were used. An early closed fixture was inconclusive and the stricter rerun passed. See WINDOWS_WORKER_CONTAINMENT.md and validation/revision92.



Next: exact execution-marker binding and explicit preview-recovery retirement, remaining helper/private-store/metadata assessment, then native application consent and disposable write/conflict/restart acceptance. Project editing, commands, continuous automatic A/B turns and distribution acceptance remain pending. No user action is required for this increment.
