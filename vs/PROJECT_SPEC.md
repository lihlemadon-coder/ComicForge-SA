\# Story Architect — Project Specification (Credit-Optimized Edition)

Version: 2.0

Audience: AI coding agent in VS Code (Cline / Claude Code / Copilot / Continue)

Owner: The Director (human)



================================================================

SECTION 0 — AGENT OPERATING RULES (READ FIRST, NON-NEGOTIABLE)

================================================================



You are building a browser-based AI story development tool. Credits are

limited. Obey these rules exactly.



CREDIT RULES:

\- Do NOT ask clarifying questions. Every decision is pre-answered in this

&#x20; document. If you hit an ambiguity, pick the simpler option and note it in

&#x20; your final report. Never stall.

\- Do NOT request approval mid-session. Build the entire session's scope in

&#x20; one pass, then stop.

\- Write COMPLETE files in one shot. Never edit line-by-line. Never re-read a

&#x20; file you just wrote unless you must fix a syntax error.

\- Do NOT improve beyond the session scope. Stop when the session's checklist

&#x20; is satisfied. Leftover polish belongs to the next session or to the user.

\- Do NOT write tests, CI, or build scripts.

\- Keep total code under \~1500 lines across all files. Readability over

&#x20; cleverness.



STOP CONDITION:

\- End each session with a short report (format in Section 12) and stop.



TECHNICAL RULES (never violate):

\- Only HTML, CSS, and vanilla JavaScript (ES6+).

\- No React, Vue, Svelte, Next.js, TypeScript, Tailwind, or any framework.

\- No npm, no build step, no package.json, no node\_modules.

\- No backend, no server, no database, no cloud functions.

\- Persistence = localStorage under key "storyarchitect.v1".

\- Third-party libs = CDN <script> tags only.

\- App must run by double-clicking index.html. Nothing else.

\- No ES modules (import/export). Plain <script> tags in load order.

\- No code from competitor sites. Learn, don't copy.



================================================================

SECTION 1 — VISION (30 seconds)

================================================================



A single-page browser app where a non-writer ("the Director") collaborates

with specialised AI agents to build a full story universe: world lore, power

systems, characters, family trees, episodes, scripts, dialogue, chat logs,

fight scenes, and a designed antagonist. All work is saved to a persistent

"Story Bible" so the AI never contradicts itself.



Core loop: Director types a request → app packs context from the Story Bible

→ AI agent replies → Director inserts reply as an Asset → saved to

localStorage.



================================================================

SECTION 2 — FILE STRUCTURE (fixed, do not rename)

================================================================



story-architect/

├── index.html      # layout + CDN script tags

├── style.css       # all styling, dark theme

├── state.js        # state object, load/save

├── agents.js       # agent roster + system prompts

├── ai.js           # callAI(): Puter → Ollama → manual fallback

├── ui.js           # sidebar tree, editor, chat panel rendering

├── map.js          # relationship/family map (SVG)

├── export.js       # export .md, .json, import .json

├── app.js          # boot, event wiring, debounced autosave

└── README.md       # "how to open" one-pager



Load order in index.html (must be exact):

&#x20; state.js → agents.js → ai.js → ui.js → map.js → export.js → app.js



================================================================

SECTION 3 — DATA MODEL (localStorage)

================================================================



{

&#x20; version: 1,

&#x20; projects: \[{

&#x20;   id: string, title: string, seedIdea: string,

&#x20;   createdAt: ISO,

&#x20;   assets: {

&#x20;     storyBible: \[Asset], world: \[Asset], characters: \[Asset],

&#x20;     episodes: \[Asset], fights: \[Asset], chatLogs: \[Asset]

&#x20;   }

&#x20; }],

&#x20; activeProjectId: string | null,

&#x20; activeAssetId: string | null

}



Asset = { id, title, body (Markdown), updatedAt }



Relationship lines inside a character's body:

&#x20; REL: Target Name | family | ally | enemy | mentor

Parsed by map.js to draw the relationship graph.



================================================================

SECTION 4 — AGENT ROSTER (put in agents.js)

================================================================



Object keyed by id. Each entry: { name, icon, system, outputHint }.



worldSmith        🌍  Lore, geography, history, factions, magic/power

&#x20;                     systems with hard rules and costs.

characterForge    🧬  Deep profiles: name, age, role, appearance,

&#x20;                     psychology, wound, want vs need, flaw, arc, voice,

&#x20;                     REL lines for relationships.

plotArchitect     📐  Episode breakdowns, act structure, turning points,

&#x20;                     scene beats, escalating stakes, causality.

scriptWriter      🎬  Screenplays: SCENE HEADINGS, present-tense action,

&#x20;                     CHARACTER NAMES before dialogue. Also chat logs.

fightChoreographer🥊  Spatially clear fights, cause-and-effect, power-

&#x20;                     system consistency, escalating beats, consequences.

enemyDesigner     👑  The antagonist: ideology, method, power set, limits,

&#x20;                     personal tie to protagonist, why they think they're

&#x20;                     right.

reviewer          🔍  Compares new material to Story Bible context.

&#x20;                     Lists contradictions, plot holes, tonal drift,

&#x20;                     concrete fixes.



All agents output Markdown.



================================================================

SECTION 5 — CONTEXT PACKING (no vector DB in V1)

================================================================



buildContext(agentId, userMessage) assembles, in order:

&#x20; 1. Project seedIdea (\~400 tokens max, truncate tail).

&#x20; 2. Current active asset body if any (\~1500 tokens max).

&#x20; 3. One line per character, world asset, episode: "Title — first 60 chars".

&#x20; 4. Any asset whose title or key names appear in userMessage (full body,

&#x20;    up to 1500 tokens total).



Hard cap: 6000 tokens total. Trim step 4 first, then step 2.



Send as ONE system message (agent.system + "\\n\\nSTORY BIBLE CONTEXT:\\n" +

packed) and ONE user message (userMessage). No multi-turn history in V1.



================================================================

SECTION 6 — AI PROVIDER (ai.js) — 3-tier fallback

================================================================



Tier 1 — Puter.js (primary):

&#x20; Loaded via <script src="https://js.puter.com/v2/"></script>

&#x20; Call pattern: await puter.ai.chat(messages, { model: 'google/gemini-2.5-flash' })

&#x20; where messages is \[{role, content}, ...]. This is known to work; do not

&#x20; experiment with other signatures.



Tier 2 — Ollama (localhost):

&#x20; fetch('http://localhost:11434/api/chat', POST,

&#x20;   body: { model: 'llama3.2', messages: \[...], stream: false })

&#x20; If the fetch throws, fall through to Tier 3.



Tier 3 — Manual copy/paste:

&#x20; Show the built prompt in a textarea with a "Copy" button, and a second

&#x20; textarea where the user pastes the AI reply, then clicks "Insert".



callAI(agentId, userMessage) tries tiers in order and returns {text, tier}

so the UI can show which tier was used in the status bar.



If Tier 1 script tag failed to load (window.puter is undefined), skip to

Tier 2 silently. Do not alert() the user.



================================================================

SECTION 7 — UI LAYOUT (three columns, fixed widths)

================================================================



+----------------+--------------------------+--------------------+

|  LEFT 240px    |  CENTER flex             |  RIGHT 340px       |

|                |                          |                    |

|  Story         |  Asset title (input)     |  Agent selector    |

|  Architect     |  Asset body (textarea)   |  Chat transcript   |

|                |  Toolbar:                |  Chat input        |

|  + Project     |   \[Map]\[Download]\[Del]   |  \[Send]\[Copy]      |

|  ⭳ JSON ⭱ Imp  |                          |  Tier indicator    |

|                |  Relationship map SVG    |                    |

|  Sections:     |  (collapsible)           |                    |

|   Story Bible  |                          |                    |

|   World        |                          |                    |

|   Characters   |                          |                    |

|   Episodes     |                          |                    |

|   Fights       |                          |                    |

|   Chat Logs    |                          |                    |

+----------------+--------------------------+--------------------+



PRE-DECIDED STYLE (do not ask, just use these):

\- Dark theme. Background #0f1116. Panels #161a22. Lines #252c38.

&#x20; Text #e6e9ef. Muted #8b95a7. Accent #5b8cff.

\- Font: system-ui, 14px body, 1.5 line-height.

\- Border radius 8px on buttons and panels. No shadows.

\- Each section header has a small "+" button to add an asset.

\- Sidebar rows: 13px, hover #1d2330, active #22304d.

\- Status bar bottom of center column: Ready / Thinking / Saved / Error.

\- No icon library. Unicode emoji + inline SVG only.



================================================================

SECTION 8 — SESSION SCOPES (build one session per request)

================================================================



\--- SESSION 1 — "Working App with One Agent" (build this first) ---



Scope:

\- All files in Section 2 except map.js (stub it: empty file, one comment).

\- Full 3-column layout, dark theme, all CSS in style.css.

\- Project CRUD: + Project prompts for title. Project select dropdown.

\- Asset CRUD in all six sections. Rename via inline input. Delete with

&#x20; confirm(). New asset auto-title "New <Section>".

\- Editor textarea writes to current asset body. Autosave debounced 300 ms.

\- localStorage load on boot, save on every change. Guard against quota

&#x20; errors with try/catch + status bar message.

\- Export project as JSON, import JSON (file input). Round-trip must work.

\- ai.js: implement all 3 tiers per Section 6. Default model

&#x20; google/gemini-2.5-flash for Puter. Default llama3.2 for Ollama.

\- agents.js: ALL seven agents listed. Only characterForge is wired to the

&#x20; chat panel this session; the other six appear in the dropdown but

&#x20; clicking Send shows a status of "Not wired yet — Session 2".

\- Chat panel: textarea + Send + Copy Prompt. On Send, call buildContext +

&#x20; callAI with the chosen agent, append the reply as a chat bubble with an

&#x20; "Insert into Asset" button that appends the reply into the current

&#x20; asset's body (or creates a new asset if none active).

\- Status bar shows which tier answered: "Answered via Puter" /

&#x20; "Answered via Ollama" / "Manual mode".

\- README.md: 10 lines, how to open index.html, what works, what doesn't.



Do NOT do: relationship map, other agents wired, polish, animations.



Acceptance for Session 1 (write this in your final report):

\- \[ ] Double-click index.html → app loads, no console errors.

\- \[ ] Create project, type seed idea, refresh → still there.

\- \[ ] Add a character, type a body, click Character Forge, ask

&#x20;     "draft a villain", insert reply → body grows, refresh persists.

\- \[ ] Export JSON, delete project, import JSON → project returns.

\- \[ ] Status bar correctly reports the AI tier used.



\--- SESSION 2 — "All Agents + Map + Export .md" ---



Scope:

\- Wire the remaining six agents into the chat panel. Same code path as

&#x20; characterForge; just remove the "Not wired yet" guard.

\- Implement buildContext() per Section 5 and call it for every Send.

\- map.js: parse REL lines across all character assets in the active

&#x20; project. Render a simple SVG force-free layout: characters as circles

&#x20; with name labels, relationship lines with colour-coded legend

&#x20; (family=green, ally=blue, enemy=red, mentor=purple). No physics, no

&#x20; D3. Static positions in a ring, edges as straight lines.

\- "Map" toolbar button toggles the SVG under the editor.

\- "Download" toolbar button downloads current asset as .md

&#x20; (filename = title slug + ".md").

\- "Del" toolbar button deletes the current asset with confirm().

\- Quick-insert "REL: " helper button next to the character body editor.

\- chatLogs section: a small "Format as Chat Log" button that transforms

&#x20; the current asset body from "Name: message" lines into a styled

&#x20; transcript view. Cosmetic only.



Do NOT do: search, tags, filters, image gen, mobile layout.



Acceptance for Session 2:

\- \[ ] All seven agents produce replies through the same chat pipeline.

\- \[ ] Two characters with REL lines show on the map.

\- \[ ] Download saves a .md file with the asset body.

\- \[ ] Refresh after every action → state intact.



\--- SESSION 3 — "Hardening + Fixes from Director's Testing" ---



This session begins with the Director pasting a numbered bug list. You fix

them in the order given, one file at a time, then run the Session 1 and

Session 2 acceptance checks. Do not add features unless a fix requires it.

Report what you fixed and what you deferred.



================================================================

SECTION 9 — NON-GOALS (never build unless the Director explicitly asks)

================================================================



\- No auth, login, cloud sync.

\- No image generation.

\- No payments.

\- No mobile-specific layout (desktop-first is fine; must not break on

&#x20; window resize).

\- No tests, no CI, no build pipeline.

\- No animations beyond CSS hover transitions.

\- No i18n, no theme switcher, no settings panel.



================================================================

SECTION 10 — FALLBACK HINTS (only if you get stuck)

================================================================



If Puter.js fails to load in the user's browser, do not debug it. Make

callAI() fall through to Ollama, then Manual. The user can toggle tiers

from a small dropdown in the chat panel labeled "AI: Puter | Ollama |

Manual". Persist the chosen tier in localStorage under

"storyarchitect.aiTier".



If localStorage.setItem throws QuotaExceededError, catch it, show

"Storage full — export a backup and delete old assets" in the status bar.

Do not attempt IndexedDB in V1.



If the SVG map gets more than \~20 nodes and looks crowded, do nothing.

That is acceptable for V1.



================================================================

SECTION 11 — HOW TO START A SESSION

================================================================



Session 1 opening message from the Director will be:



&#x20; "Read PROJECT\_SPEC.md. Build SESSION 1 exactly as scoped in Section 8.

&#x20;  No questions. No approval pause. Write all files in one pass. End with

&#x20;  the Section 12 report."



Sessions 2 and 3 follow the same pattern with the session name swapped.



================================================================

SECTION 12 — END-OF-SESSION REPORT FORMAT

================================================================



Post exactly this, nothing more:



FILES WRITTEN:

&#x20; - filename (one line per file, with a 6-word purpose)



WHAT WORKS:

&#x20; - bullet list matching the session's acceptance checklist with \[x]/\[ ]



WHAT IS UNTESTED OR FRAGILE:

&#x20; - bullet list



FIRST THING THE DIRECTOR SHOULD CLICK:

&#x20; - one sentence



NEXT SESSION:

&#x20; - 3 bullets previewing Session 2 (or 3)



STOP. Wait for the Director's next instruction.

