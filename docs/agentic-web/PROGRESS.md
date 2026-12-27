# Open Agentic Web Challenge — Progress & Session Tracker

> **Read this file first at the start of every work session.** Update checkboxes, decisions, and the Session Handoff Log at the end of every session so zero progress is lost.

---

## Current Status Snapshot

- **Last Updated:** 27 December 2026
- **Current Phase:** Phase 2 COMPLETE — Moving to Phase 3 (Demo Repos, Citation Verifier, & Peer-Loading Money Shot)
- **Days Until Submit Target (10 Jan):** 14 days
- **Days Until Official Deadline (11 Jan, 9:30 PM IST):** 15 days
- **Stage One `check_site.mjs` Status:** **`PASS` (local scripted run on 27 Dec — 4 days ahead of Dec 31 target!)** *(Production HTTPS + real model key `P2` run pending Vercel deploy)*
- **Working Git Branch:** `feat/agentic-web` *(branched off `main`; `main` & production `repomap.armanx.online` stay 100% untouched)*
- **Canonical Hosting URL:** `https://agent.repomap.armanx.online` *(Vercel branch domain pointed at `feat/agentic-web` — full RepoMap UI + agentic layer)*
- **Peer Demo Origin URL:** `https://triage.armanx.online` *(distinct cross-origin host for the Issue/PR Triage peer-loading demo)*
- **Default Inference Provider:** Publisher-funded `/api/llm/v1` proxy (Groq/Otari/OpenRouter/OpenAI via server env) + BYOK (`https://api.otari.ai/api/v1` / OpenRouter / OpenAI / Groq)

---

## Decisions Still Needed (Blockers to Clear on 27–28 Dec)

- [ ] **Decision 1 — Devpost Registration:** Arman registered on `cognizant-agenticweb.devpost.com`
- [x] **Decision 2 — Canonical Domain & Branch Strategy (Option A):** Locked to `https://agent.repomap.armanx.online` served from `feat/agentic-web` (full RepoMap UI + agentic layer; `main` and live `repomap.armanx.online` remain untouched)
- [x] **Decision 3 — Peer Demo Origin:** Locked to `https://triage.armanx.online` (separate origin for Issue/PR Triage peer-loading demo)
- [x] **Decision 4 — Inference / Mozilla Otari:** First-100 Otari voucher pool already redeemed; using zero-cost `/api/llm/v1` publisher-funded proxy (Groq/OpenRouter/Otari/OpenAI via server env) + built-in Otari/OpenRouter/BYOK support
- [ ] **Decision 5 — 2–3 Demo Repos:** Lock exact GitHub repos (recommended: `ArmanX-Labs/RepoMap` + 1–2 recognizable OSS repos with ~50–300 files that include clear auth & core/payment modules)

---

## Master Execution Checklist

### Phase 1: Foundations & Spec Check (27–28 Dec)
- [x] Finalize master plan & architecture docs in `docs/agentic-web/`
- [ ] Register on Devpost (`cognizant-agenticweb.devpost.com`)
- [x] Clone/inspect `cognizant-ai-labs/agentic-web` (`worldwide_agentic_web_mvp_spec.md`, `conformance/check_site.mjs`, `skills/agentify-website/`)
- [x] Clone/inspect `cognizant-ai-lab/nsdeploy` reference runtime & examples *(Confirmed: use `agentic-web/skills/agentify-website/runtime/` unchanged + `build_network.mjs`, NOT Python `nsdeploy`)*
- [x] Verify Node 22+ (`v26.8.1`) and Chrome (`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`) available locally to run `check_site.mjs`
- [ ] Verify Mozilla Otari account, credits, model endpoint, and browser CORS/key behavior
- [x] Confirm hosting URL (`https://agent.repomap.armanx.online` on `feat/agentic-web`) + peer demo origin (`https://triage.armanx.online`); plan CORS header setup in `client/next.config.ts`
- [x] Build static demo-map generator (`scripts/build-demo-maps.mjs`) and pre-bake first demo repo map (`ArmanX-Labs/RepoMap` → `client/public/demo-maps/repomap.json`, 115.5 KB: 71 files, 293 nodes, 355 edges, 16 API endpoints)
- [ ] Pick & pre-bake 1–2 recognizable public OSS repos into `client/public/demo-maps/`

### Phase 2: Conformance Skeleton — First PASS Gate (29–31 Dec) ✅ COMPLETED 27 DEC
- [x] Author Neuro-SAN network definition (`client/public/repomap.hocon` → compiled `client/public/repomap.network.json` with 4 agents + 6 `website_*` toolbox actions)
- [x] Publish CORS-enabled `/agent-manifest.json`, `/repomap.network.json`, `/links.json`, `.well-known/*`, and `/bridge/*` via `build_network.mjs` + `client/next.config.ts`
- [x] Integrate official `agentify-website` browser runtime (`client/public/runtime/` unchanged) in `client/src/components/AgenticAssistant.tsx`
- [x] Wire publisher-funded `/api/llm/v1` Next.js streaming proxy + BYOK support
- [x] Verify `check_partner.mjs` passes (`OK: http://127.0.0.1:3042/repomap can be called from other sites.`)
- [x] **GATE:** Run `conformance/check_site.mjs http://127.0.0.1:3042/ --local-site --scripted-only` → **PASS** recorded in [CONFORMANCE.md](./CONFORMANCE.md)

### Phase 3: Specialists, Grounding, & Curated Demo Repos (1–2 Jan)
- [x] Build shared pure-JS browser query engine (`client/public/lib/repo-query-engine.js`) with all 5 deterministic AST/BFS tools (`list_repos`, `get_structure`, `search_symbols`, `get_blast_radius`, `get_reading_order`)
- [x] Wire `structure_agent`, `dependency_agent`, and `onboarding_agent` in `repomap.hocon` + `site-actions.js` + `bridge/bridge-actions.js`
- [ ] Pre-bake 1–2 additional recognizable OSS repos into `client/public/demo-maps/`
- [ ] Build deterministic client-side citation verifier in `AgenticAssistant.tsx` (validates every cited path against loaded repo file `Set` + renders clickable graph-focus chips)
- [ ] Run live end-to-end tests with real LLM key (`CONFORMANCE_GROQ_API_KEY` / `CONFORMANCE_OPENROUTER_API_KEY`) for all 3 specialists + `"not in map"` refusal + `P2 page.model` PASS
- [ ] Resolve `P1` no-key fallback warning on relative `/api/llm/v1` router (verify with absolute HTTPS proxy URL on Vercel or check `ui.js` router resolution)

### Phase 4: Onboarding Agent & Peer-Loading Money Shot (3–4 Jan)
- [ ] Wire `onboarding_agent` (entry points + ordered reading path)
- [ ] Build cross-origin peer demo (**Issue / PR Triage Helper**) hosted on a distinct origin
- [ ] Verify cross-origin peer-load flow with explicit user approval dialog
- [ ] Verify grounded cross-origin MCP tool execution from peer site
- [ ] Verify & visibly demonstrate `sly_data` private context deny-by-default across origins
- [ ] Re-run `check_site.mjs` → **PASS**

### Phase 5: Product Polish & Reliability (5–7 Jan)
- [ ] Wire same-site UI actions (`select_repo`, `highlight_graph_nodes`, `focus_file`) synced to RepoMap’s React Flow canvas
- [ ] Polish 5-second landing explanation, repo picker, streaming chat, clickable verified file-path chips, specialist activity indicator
- [ ] Audit all empty / loading / error / rate-limit states (zero dead ends or placeholders)
- [ ] Mobile & keyboard accessibility pass
- [ ] Fix Render backend memory leak: add LRU eviction cap in `server/src/store/repoRegistry.ts` & `memoryStore.ts`, tighten `express.json` limit, add `GET /health`
- [ ] Set up keep-warm health check for Render (11–18 Jan)
- [ ] Update root `README.md` (architecture diagram, conformance `PASS` evidence, MIT license, clear pre-existing vs. hackathon additions)

### Phase 6: Submission Assets & Ship (8–10 Jan)
- [ ] Capture crisp product screenshots (landing + graph sync + peer approval + `check_site.mjs` PASS)
- [ ] Draft & finalize Devpost description in Arman’s own words (no AI-generated copy; include Otari feedback sentence)
- [ ] Record & upload **<2:00** public YouTube demo video (Arman explaining on camera/mic, live browser)
- [ ] Final `check_site.mjs` **PASS** on live production URL
- [ ] Incognito end-to-end smoke test of every submitted link
- [ ] **Submit on Devpost by 10 Jan 2027**

### Phase 7: Judging Window Monitoring (11–18 Jan)
- [ ] Daily uptime & inference quota check (11–18 Jan)
- [ ] Monitor Render `/health` and MCP endpoint latency

---

## Session Handoff Log

### Session 1 — 27 Dec 2026
- **Done:**
  - Created clean branch `feat/agentic-web` off `main` (`434ed42`); locked Option A (`https://agent.repomap.armanx.online` from `feat/agentic-web`, `https://triage.armanx.online` for peer demo; `main` untouched).
  - Verified local tooling: Node `v26.8.1`, Google Chrome installed.
  - Cloned & inspected official `cognizant-ai-labs/agentic-web` (`conformance/README.md`, `conformance/how_it_works.md`, `skills/agentify-website/SKILL.md`, `linking.md`, `bundle_and_hosting.md`) and `cognizant-ai-lab/nsdeploy`.
  - **Key Spec Discovery:** The official browser runtime is `agentic-web/skills/agentify-website/runtime/` (zero Python, built-in `bridge/action-bridge.html` + `bridge/bridge-actions.js` for zero-backend cross-origin peer loading, built-in `publisher_funded: true` proxy support + Otari BYOK, and `build_network.mjs` compiler). Updated [ARCHITECTURE.md](./ARCHITECTURE.md) and [CONFORMANCE.md](./CONFORMANCE.md) to match 1:1.
  - Built reusable [scripts/build-demo-maps.mjs](../../scripts/build-demo-maps.mjs) and pre-baked `client/public/demo-maps/repomap.json` (115.5 KB: 71 files, 293 nodes, 355 edges, 16 API endpoints) + `client/public/demo-maps/index.json`.
  - **Phase 2 COMPLETE (4 days ahead of schedule!):**
    - Copied official `agentify-website` browser runtime unchanged into `client/public/runtime/`.
    - Built shared pure-JS AST/BFS query engine (`client/public/lib/repo-query-engine.js`), same-site actions (`client/public/site-actions.js`), and cross-origin shared read bridge (`client/public/bridge/bridge-actions.js`).
    - Authored 4-agent `client/public/repomap.hocon` + `client/public/agent-manifest.json` + `client/public/links.json` and compiled cleanly with `build_network.mjs` (zero errors, zero warnings).
    - Configured CORS + sandbox CSP headers in `client/next.config.ts`, built publisher-funded `/api/llm/v1/{chat/completions,models}` proxy, removed third-party analytics on `feat/agentic-web` (`layout.tsx`), and mounted docked `<AgenticAssistant />` in `page.tsx` with instant demo map loading + `repomap:highlight-nodes` graph sync.
    - Verified `next build` (3.1s, zero errors), `build_network.mjs --check` (OK), `check_partner.mjs` (**OK: can be called from other sites**), and official `conformance/check_site.mjs` (**Result: PASS**!).
- **Next Session Starts With:**
  1. Pre-bake 1–2 recognizable public OSS repos into `client/public/demo-maps/`.
  2. Build the client-side deterministic citation verifier + clickable file-path chips in `AgenticAssistant.tsx` (syncing directly to RepoMap's React Flow graph).
  3. Build the cross-origin Peer Demo (`peer-demo/` → `https://triage.armanx.online`) — *Issue / PR Triage Helper* that peer-loads RepoMap's network with consent card + demonstrates `sly_data` privacy isolation.
  4. Test with a real LLM key (`GROQ_API_KEY` / OpenRouter) so `P2 page.model` passes end-to-end, fix Render LRU cache, and deploy `feat/agentic-web` to `https://agent.repomap.armanx.online`!
