# Story Architect: Current Product Specification

**Status:** Current-state specification
**Product:** Story Architect, part of ComicForge SA
**Implementation:** Static multi-page website using HTML, CSS, and vanilla JavaScript

This document describes the app as it exists now, not the original MVP. It distinguishes working behavior from limitations and future work; it does not promise that external provider quotas or features will stay the same.

## 1. Product purpose

Story Architect helps a writer develop a story universe in a browser. The user can build a premise, setting, cast, episodes, scene packets, fights, chat logs, and six-panel storyboards; ask specialist AI agents for drafts; inspect relationships and dependencies; and save or export a project.

The app is intended to remain a no-build, static website. Project state is stored in the user's browser, not in an app-owned server or database.

## 2. Current experience

### Main workspace (`story-architect/index.html`)

- **Beginner (Guided):** three-step setup for idea, characters, and conflict.
- **Quick Create:** four AI writing requests produce a story foundation, cast, conflict/opening episode, and six storyboard panel descriptions/prompts. Prompts are not image files.
- **Pro (Workspace):** project and asset editing, chat with agents, export/import, relationship map, comic conversion, scene-packet creation, connected-asset regeneration, and project review.
- **Project Health:** opens a read-only dependency graph and story-health checks.
- **Image Studio:** opens a separate page for prompt editing, external-tool prompt copy, image import, and optional Puter image generation.
- The workspace includes responsive phone navigation, autosave, an approval-queue mode for some agent updates, and project JSON / Markdown downloads.

### Cinematic introduction (`story-architect/home.html`)

- The homepage is a pinned, scroll-driven scene; vertical pointer movement can also scrub the same 0–100% timeline.
- It reveals a short terminal initialization line, then a savannah, a warrior front/profile/rear sequence, a moonlit ending, and the active project's title (falling back to “Story Architect”).
- Its visuals use the local cel-shaded savannah SVG, layered parallax, CSS polygon wipes, a perspective orbit, and a canvas particle field. The requested `savannah_bg.jpg` is not present. The character poses are the transparent CC0 SVGs so their silhouettes can be masked without opaque photo backgrounds.
- The scene respects `prefers-reduced-motion`; the timeline settles and particles stop moving at the final frame. Icon-only links remain available for entering the app and resetting the scene.

### Assets and project data

Projects contain a title, premise (`seedIdea`), timestamps, and assets grouped into:

- Story Bible
- World
- Characters
- Episodes
- Scene Packets
- Storyboards
- Fights
- Chat Logs

Projects also store agent chat history, project images, continuity findings/reviews, and pending changes. Storyboard panel image data is stored in the storyboard asset body.

The storage key is `storyarchitect.v1`. The state schema has `version: 1`; project JSON export/import is the portable backup route. Data is local to the browser profile and is not synced between devices.

### Agents

The six agents are World Smith, Character Forge, Plot Architect, Script Writer, Fight Choreographer, and Reviewer. Script Writer can synchronize detected named characters, setting notes, episodes, and storyboard plans into project assets. Agent changes may be auto-saved or queued for review, depending on the selected update mode.

### Text AI providers

The provider selector offers Puter, Groq, OpenRouter, Mistral, and Aion Labs. The four API-key providers require user-supplied keys. Keys are stored in browser localStorage without encryption and sent directly from the browser to the chosen provider. Model names, availability, pricing, and free quotas are controlled by providers and can change.

Puter is also used for in-app image generation. Text provider selection does not change the Image Studio image provider.

## 3. Image and video workflow

### What Quick Create does and does not do

Quick Create uses four AI writing requests to build the text story and six image prompts. It does not generate six images. By default, the user can open Image Studio on the first panel prompt, copy that prompt to an external tool, download a result, and import the image.

An unchecked-by-default consent checkbox can request Puter to generate panel 1 after the writing run is saved. Puter is a user-pays service and generation may incur costs. Image Studio and the storyboard's **Draw Panel** control also require an explicit confirmation before requesting Puter generation.

### Image Studio

- Copies the edited prompt for use in another service.
- Imports JPEG, PNG, or WebP still images; the browser resizes them to at most 1024 px and stores a compressed browser-encoded image locally.
- When a storyboard panel is selected as the source, imported or generated output is attached to that panel. Other sources save to the project image gallery.
- Gallery images and panel image data are part of project JSON export and can consume substantial localStorage.
- Image input is not uploaded by Story Architect. The user chooses whether to paste a prompt into an external provider.

Image Studio currently supports still images only. Video generation is an external workflow; video files are not stored in the project.

### Free or no-license-fee options

No option below is guaranteed to remain free, be available in every region, or permit commercial use:

- **Hosted services with a free allowance or trial:** Microsoft Designer, Pika, and Runway. Account requirements, quotas, credits, and rights differ. Runway's listed free credits have been a one-time allowance, not a recurring quota.
- **Public model demos:** Hugging Face Spaces/ZeroGPU demos may offer image or video generation subject to queues, daily quotas, demo availability, and the space's terms.
- **Developer free allowances:** Cloudflare Workers AI has had a daily free allocation, but using it needs an account and a Worker/API layer; it is not directly integrated into this static app.
- **Open-weight local models:** examples include FLUX.1 Schnell for images and Wan or LTX-Video for video. “No per-generation fee” still requires capable hardware, storage, power, setup, and license review. The currently reported PC (4 GB RAM and Intel UHD Graphics 600 with 512 MB graphics memory) is not a practical local diffusion/video workstation.
- **Puter:** available in-app, but its user-pays model means it is not treated as a guaranteed free option.

See [`story-architect/MEDIA_GENERATION.md`](story-architect/MEDIA_GENERATION.md) for links and practical caveats. Provider plans and licensing terms must be rechecked at the time of use.

## 4. Technical and operational constraints

- Plain HTML, CSS, and vanilla JavaScript; no framework, build step, or project backend.
- Main workspace scripts load in this order: `state.js`, `agents.js`, `ai.js`, `ui.js`, `map.js`, `export.js`, `app.js`.
- Image Studio and Project Health load `state.js` followed by their page-specific scripts.
- The site can be opened as static HTML, but Puter authentication/AI features require a supported HTTP/HTTPS origin. Direct `file://` use does not support Puter sign-in.
- AI features need internet access. API-key providers may also require user configuration and may charge according to their terms.
- Browser storage is subject to quota, browser cleanup, and device/profile boundaries. Export JSON backups regularly, especially before importing large images or making extensive edits.
- Imported images are resized to reduce storage usage; they are not an archival/original-resolution media library.
- External providers receive prompts and any content submitted to them. Review their privacy terms before sending unpublished or sensitive story material.
- A free generation plan does not by itself establish commercial publication rights. Verify the provider, model, input-content, output, attribution, and plan terms before monetizing or publishing.

## 5. Project Health dependency graph

Project Health reads the current project and draws:

- **Solid edges:** generated/source dependencies and storyboards' source episodes.
- **Dashed colored edges:** character relationships parsed from `REL: Name | family`, `ally`, `enemy`, or `mentor` lines.
- **Warnings:** missing story components, unresolved source links, duplicate/missing graph IDs, cycles, truncated graphs, stale dependents, incomplete panels, and continuity findings.

The graph uses a cycle-safe topological traversal for dependency depth and limits its rendered asset nodes to 100. Truncation is reported; the graph is advisory and does not edit project data. Deep continuity review is a separate, on-demand AI request and saves its report into the project.

## 6. Important limitations and known risks

1. **Browser-only persistence:** there is no account, cloud sync, or cross-device recovery. Losing browser data without a JSON backup can lose the project.
2. **Provider cost and changes:** free quotas, model names, access, and prices can change without notice. Puter image generation may incur costs even after user consent.
3. **Storage size:** project JSON/localStorage is not suited to many large images or videos. Import currently compresses still images to reduce, not eliminate, quota risk.
4. **No in-app video pipeline:** video prompts, generation, download, and project attachment are not implemented.
5. **No automatic rights clearance:** the app cannot determine whether a generated asset is licensed for the user's intended publishing model.
6. **Static API-key security:** browser-stored provider keys are not encrypted; use keys only on a trusted device and remove them when no longer needed.
7. **External image variability:** output quality, watermarks, aspect ratios, and allowed content depend on each selected service.

## 7. Priority order for remaining work

This order prioritizes saving and protecting work before optional expansion:

1. **Critical — Save and verify:** create a fresh backup after changes; test project save, browser refresh, JSON export/import, and storage-failure messages.
2. **Critical — Image handoff:** test prompt copy, external result import, correct storyboard-panel attachment, and refresh persistence. Keep Puter behind clear cost consent.
3. **Critical — Dependency integrity:** regression-check acyclic depth, direct/indirect cycles, missing links, duplicate/malformed IDs, and graph truncation.
4. **Important — Current documentation:** keep this spec, README, and media guide consistent with the live UI and provider limitations.
5. **Later — Publishing choices:** decide on commercial usage, backups/sync, video-file storage, and whether a backend is acceptable before designing those features.

## 8. Decisions the Director still needs to make

These are product decisions, not blockers to saving work or using the current static app:

- **Publishing:** personal/non-commercial use only, or commercial publication? This determines which provider/model licenses are acceptable.
- **Cost boundary:** should all future generation remain opt-in with per-request confirmation, or should the user configure a spend limit? The app currently has no universal way to enforce a provider spend cap.
- **Backups and sync:** is manual JSON export sufficient, or is multi-device synchronization a future requirement? Sync would require an explicit storage/backend and privacy decision.
- **Video workflow:** should videos remain external links/files, or should a future version attach files? Browser localStorage is unsuitable for video binaries.
- **Provider preferences:** which providers and regions are available to the user, and is account creation acceptable?
- **Sensitive content:** what unpublished material may be sent to a third-party AI provider, and what should stay offline?

## 9. Definition of done for changes

- Preserve existing project data and workflows unless a behavior change is explicitly documented.
- Keep plain HTML/CSS/vanilla JavaScript and no-backend scope unless the Director changes that constraint.
- Show actionable errors for save, import, provider, or generation failures; do not make a failed operation look successful.
- Validate the exact behavior affected: JavaScript syntax, targeted flow checks, and `git diff --check` at minimum.
- Do not trigger potentially billable generation during tests. A user must explicitly consent in the UI for such a request.
