# RepoMap × Open Agentic Web Challenge — Master Plan

> **Challenge:** Cognizant Open Agentic Web Challenge ([Devpost](https://cognizant-agenticweb.devpost.com/))  
> **Official Deadline:** 11 January 2027, 9:30 PM IST (16:00 UTC / 8:00 AM PT)  
> **Internal Submit Target:** **10 January 2027** (24-hour buffer — never submit on deadline day)  
> **Judging Window:** 11–18 January 2027 (site & backend must stay live, free, and warm)  
> **Winners Announced:** ~19 January 2027  
> **Prizes:** 1st: \$5,000 + \$1,500 Mozilla Otari credits · 2nd: \$3,000 + \$750 · 3rd: \$2,000 + \$500  
> **Spec & Reference Repos:**
> - Spec & Conformance: `https://github.com/cognizant-ai-labs/agentic-web` (`conformance/check_site.mjs`)
> - Reference Runtime / Deploy: `https://github.com/cognizant-ai-lab/nsdeploy`

---

## 1. Entry Positioning (One Line)

**RepoMap Agent** — an open agentic website that any human *or any other site’s agent* can load in the browser to understand an unfamiliar codebase: where things live, how modules connect, what breaks if you change something, and what to read first. Every answer is grounded in real AST-extracted file paths and verified against the repo map—never invented.

---

## 2. Build Backwards from Judging

### Stage One — Hard Pass/Fail Gate
- Judges run `node conformance/check_site.mjs <submitted-url>` (Node 22+ & Chromium).
- **FAIL = disqualified**, regardless of idea or UI quality.
- **Rule:** Run `check_site.mjs` ourselves from **31 Dec onward** after every major change. PASS is non-negotiable.

### Stage Two — Four Equally Weighted Criteria
Every build decision must directly advance at least one of these four; otherwise cut it:

| Criterion | What Wins | How RepoMap Wins |
|---|---|---|
| **1. Technological Implementation** *(Tie-breaker #1)* | Clean spec adherence, real browser runtime, real tools, peer loading, security boundaries | Reference `nsDeploy` runtime + signed/valid `agent-manifest.json` + CORS-enabled MCP tools backed by RepoMap AST/BFS graphs + same-site UI actions + deterministic citation verifier + `sly_data` deny-by-default |
| **2. Design** | Coherent, complete product experience—not a hackathon PoC or bare chat box | Live RepoMap spatial graph (`agent.repomap.armanx.online`, deployed from `feat/agentic-web`) synced with the agent: file-path chips highlight/focus nodes on the React Flow canvas, specialist activity indicator, instant cached demo repos, clean empty/loading/error states |
| **3. Potential Impact** | Real problem, specific audience, community-reusable open-source building blocks | Solves multi-day onboarding & "what breaks if I touch X?" for developers and coding agents; MIT-licensed reusable codebase-agent network + MCP tool server + Mozilla Otari feedback |
| **4. Quality of the Idea** | Creative, non-obvious use of an open agentic website | Agent-to-agent codebase infrastructure: an external Issue/PR Triage site peer-loads RepoMap’s network (with user consent) to diagnose bugs and blast radius cross-origin |

---

## 3. Core Architectural Decisions (Locked In)

1. **Reuse RepoMap’s existing AST & graph engine—no LLM inside deterministic tools.**
   - `parser/src/` already extracts files, imports, classes, functions, calls, API endpoints, and tech stack.
   - `server/src/services/impactAnalyzer.ts` already computes 3-hop BFS blast radius (`affectedNodes`, `hopDistance`, `relationType`, `riskLevel`, `affectedApiEndpoints`). We expose the **pure deterministic BFS result** to the agent without running an inner LLM call.
2. **Split tools into Cross-Origin MCP + Same-Site UI Actions.**
   - **MCP tools (CORS-enabled):** `list_repos`, `get_structure`, `search_symbols`, `get_blast_radius`, `get_reading_order` — so peer-loaded sessions on *other* domains can still run grounded codebase queries.
   - **Same-site actions (RepoMap page only):** `select_repo`, `highlight_graph_nodes`, `focus_file` — so human visitors on RepoMap see answers light up the live React Flow graph.
3. **Deterministic client-side citation verification.**
   - Prompt instructions enforce citations + `"not in map"` refusal, AND the UI verifies every cited path against the loaded repo’s actual `Set<string>` of file paths before rendering verified clickable chips.
4. **Static pre-baked JSON for demo repos + Render OOM fix.**
   - Pre-generate compact static JSON maps for 2–3 curated public repos (including `ArmanX-Labs/RepoMap` + 1–2 recognizable OSS repos that genuinely have auth + payment/core modules).
   - Serve demo repo maps statically so judging **never** breaks if Render sleeps or restarts. Also cap unbounded `Map` caches in `server/src/store/` (LRU) and add `/health`.
5. **Browser inference safety (Otari / Proxy + BYOK).**
   - Default model works out-of-the-box with zero setup for judges (Mozilla Otari if browser-safe virtual keys/budget caps work; otherwise a thin CORS-enabled, rate-limited inference proxy with strict token/turn caps) + optional BYOK in UI.
6. **Human-authored Devpost rules compliance.**
   - Both the **Devpost written description** and the **<2-minute YouTube video narration** must be written/recorded by Arman (no AI-generated copy or AI voiceover).
   - Clearly document what existed in RepoMap prior to the challenge vs. what was newly built during the hackathon window.

---

## 4. Rebalanced 15-Day Roadmap (27 Dec → 10 Jan)

| Dates | Phase | Concrete Deliverables & Exit Criteria |
|---|---|---|
| **27–28 Dec** | **Foundations & Spec Check** | Register on Devpost. Read `cognizant-ai-labs/agentic-web` MVP spec + `check_site.mjs` + `nsdeploy` examples end-to-end. Verify **Mozilla Otari** signup/credits/browser-key support. Lock branch/hosting (`feat/agentic-web` → `agent.repomap.armanx.online`, peer demo → `triage.armanx.online`). Pick 2–3 demo repos & pre-generate static JSON maps using existing parser. |
| **29–31 Dec** | **Conformance Skeleton (Gate #1)** | Publish CORS-enabled `/agent-manifest.json` + resolved `<network>.network.json` + reference `nsDeploy` browser runtime. Wire default inference + BYOK toggle. Front agent (`repomap_guide`) answers 1 grounded question type over cached repo data. **Exit gate: `check_site.mjs` returns `PASS` by 31 Dec.** |
| **1–2 Jan** | **MCP Tools & Core Specialists** | Implement CORS-enabled MCP tools (`list_repos`, `get_structure`, `search_symbols`, `get_blast_radius`, `get_reading_order`) backed by cached demo maps + deterministic `impactAnalyzer`. Wire `structure_agent` and `dependency_agent` + client-side citation verifier. |
| **3–4 Jan** | **Onboarding Agent + Peer-Loading Money Shot** | Add `onboarding_agent` (reading order). Build & deploy the separate cross-origin peer demo (**Issue / PR Triage Helper** on a distinct origin) that loads RepoMap’s network with user consent, asks a grounded bug/impact question, and demonstrates `sly_data` deny-by-default privacy boundary. Re-run `check_site.mjs` PASS. |
| **5–7 Jan** | **Product Polish & Reliability** | Wire same-site UI actions (`highlight_graph_nodes`, `focus_file`) so answers sync with React Flow canvas. Polish landing 5-sec pitch, repo picker, specialist activity badges, loading/error/empty states, mobile/keyboard UX. Fix Render unbounded cache (`repoRegistry.ts`, `memoryStore.ts`) + add `/health` + keep-warm cron. Update root `README.md` with architecture, conformance evidence, and pre-existing vs. new work breakdown. |
| **8–9 Jan** | **Submission Assets** | Capture crisp product screenshots. Write Devpost description in Arman’s own words (incl. Otari feedback sentence). Record & upload **<2:00** public YouTube demo video (Arman on camera/mic, live browser, peer loading, `check_site.mjs` PASS). Final `check_site.mjs` PASS run. |
| **10 Jan** | **Submit (Buffer Day)** | Submit on Devpost. Verify all public URLs in an incognito browser (RepoMap site, peer demo, manifest JSON, GitHub repo, YouTube video). |
| **11–18 Jan** | **Judging Window** | Keep site + MCP endpoint + backend warm and monitored. Watch inference quota/logs daily. |

---

## 5. Risk Register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Stage One `check_site.mjs` FAIL | Medium | Fatal | Use reference `nsDeploy` runtime literally; pass `check_site.mjs` by 31 Dec and re-run on every milestone |
| Peer-loaded agent fails to call tools cross-origin | High (if same-site only) | High | Implement all read-only codebase tools via CORS-enabled MCP endpoint; keep same-site actions strictly for local UI polish |
| Backend OOM / Render sleep during judging | High | Fatal | Static cached demo JSONs + stateless/edge MCP fallback; add LRU caps in `server/src/store/` + `/health` + keep-warm ping |
| Hallucinated file paths in answers | Medium | High | Strict prompt grounding + deterministic client-side verification against real repo file `Set` before rendering citation chips |
| Inference key leak or quota burn | Medium | High | Otari budgeted virtual key or rate-limited proxy + strict turn/token limits + BYOK option |
| Scope creep past 15 days | High | Medium | Hard cap of 4 agents (`repomap_guide` + 3 specialists); ship `structure_agent` + `dependency_agent` + peer demo before adding polish |
| Devpost disqualification (AI copy / >2m video) | Low | Fatal | Human-written Devpost text; strictly <120s human-narrated YouTube demo; clear MIT license & hackathon diff section |

---

## 6. Document Map (`docs/agentic-web/`)

- [PLAN.md](./PLAN.md) — Master strategy, architecture decisions, 15-day roadmap, risk register *(this file)*
- [PROGRESS.md](./PROGRESS.md) — Daily checklist, current status, decisions log, and session handoff notes *(read first every session)*
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Exact technical design: agent network, MCP tool schemas, same-site actions, static cache format, peer demo, and codebase file plan
- [CONFORMANCE.md](./CONFORMANCE.md) — Spec checklist, `check_site.mjs` verification commands, CORS/security tests, and test run log
- [SUBMISSION.md](./SUBMISSION.md) — Devpost checklist, human-written description skeleton, <2:00 video storyboard, and build-in-public posts
