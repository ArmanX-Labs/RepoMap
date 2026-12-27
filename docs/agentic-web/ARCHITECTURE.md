# RepoMap Agent — Technical Architecture Blueprint (Verified Against Spec)

> **Verified Against:** `cognizant-ai-labs/agentic-web` (`worldwide_agentic_web_mvp_spec.md`, `conformance/check_site.mjs`, `skills/agentify-website/`)  
> **Runtime Rule:** Use the official browser runtime from `agentic-web/skills/agentify-website/runtime/` **unchanged**, and compile networks using `skills/agentify-website/scripts/build_network.mjs` (Node 22+). Do **not** install Python `nsdeploy` or edit the copied `runtime/` files.  
> **Next.js 16 Note:** Per `client/AGENTS.md`, `client/` runs Next.js `16.2.6` + React 19. Check `client/node_modules/next/dist/docs/` before relying on legacy Next.js APIs.

---

## 1. High-Level System Architecture

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│  Origin A: RepoMap Agentic Website (https://agent.repomap.armanx.online)     │
│  (Deployed on Vercel from branch feat/agentic-web; main stays untouched)     │
│                                                                              │
│  Public Spec & Runtime Files (served from client/public/ with CORS: *):     │
│   • /agent-manifest.json         (networks, llm_router, actions, linking)    │
│   • /repomap.network.json        (compiled from repomap.hocon via build_net) │
│   • /links.json                  (empty or partner links)                    │
│   • /agent-mcp.json & /.well-known/nsdeploy*.json (generated discovery)      │
│   • /runtime/*                   (copied unchanged from agentify-website)    │
│   • /site-actions.js             (same-site actions: reads + graph UI sync)  │
│   • /bridge/action-bridge.html   (generated hidden-iframe bridge for peers)  │
│   • /bridge/agent-manifest.json  (generated bridge manifest)                 │
│   • /bridge/bridge-actions.js    (shared read-only tools, callerOrigins: *)  │
│   • /demo-maps/<repo>.json       (pre-baked compact AST + graph indexes)     │
│                                                                              │
│  Inference (Zero-Setup Default + BYOK):                                      │
│   • Default: /api/llm/v1 (Next.js App Router proxy, publisher_funded: true,  │
│     IP rate-limited + max_tokens capped, forwards to Otari/provider)         │
│   • BYOK:    https://api.otari.ai/api/v1 (or OpenRouter / OpenAI / custom)   │
└───────────────────────────────▲──────────────────────────────────────────────┘
                                │
   1. Fetches /agent-manifest.json + /repomap.network.json (CORS: *)
   2. User clicks Allow on native runtime consent card (sly_data denied)
   3. Loads /bridge/action-bridge.html in hidden iframe to run shared
      read-only website_* tools against /demo-maps/*.json on Origin A
                                │
┌───────────────────────────────┴──────────────────────────────────────────────┐
│  Origin B: Peer Demo Site (https://triage.armanx.online)                     │
│  (Standalone static agentic website built with the exact same runtime!)      │
│   • Agent: triage_assistant (tools: ["https://agent.repomap.armanx.online/   │
│     repomap"], allowed_peers: ["https://agent.repomap.armanx.online"])       │
│   • Holds sample GitHub bug issues + private local sly_data note             │
│   • Peer-loads RepoMap's 4-agent network in caller's browser on caller's LLM │
│   • Proves grounded cross-origin codebase diagnosis + sly_data isolation     │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Why This Architecture Is Bulletproof
- **Zero backend dependency for demos & peer loading:** Both `site-actions.js` (on Origin A) and `bridge/bridge-actions.js` (when peer-loaded from Origin B via hidden iframe) read compact static `/demo-maps/*.json` directly from Vercel’s CDN and run our pure-JS BFS blast-radius + symbol search + reading-order logic in milliseconds. Even if Render sleeps or OOMs, judging never fails.
- **Native Open Agentic Web peer loading:** Because we implement `bridge/bridge-actions.js` with `availability: "bridge"` and `callerOrigins: ["*"]`, **any** conforming agentic website on the internet (including judges’ test sites and `triage.armanx.online`) can call `https://agent.repomap.armanx.online/repomap` and execute real grounded codebase queries.
- **Optional Bonus MCP Endpoint (`/api/mcp`):** We can additionally expose the exact same 5 pure query functions over HTTP MCP for external coding agents (Claude/Cursor/etc.) without making Stage 1 conformance depend on Render.

---

## 2. Exact Spec File Formats (Verified Against `check_site.mjs`)

### A. `client/public/agent-manifest.json`
```json
{
  "brand": "RepoMap Agent",
  "networks": [
    {
      "name": "repomap",
      "front_man": "repomap_guide",
      "hocon": "./repomap.network.json",
      "description": "Explore unfamiliar codebases: find where features live, trace blast radius before editing, and get a grounded reading order.",
      "tags": ["agentified-website", "developer-tools", "codebase-intelligence"],
      "sample_queries": [
        "Which repositories are loaded right now?",
        "I'm new to RepoMap. Where is impact analysis handled and how is the repo structured?",
        "If I modify calculateBlastRadius in server/src/services/impactAnalyzer.ts, what else breaks?",
        "I'm new to this repo — what 5 files should I read first and in what order?",
        "Where is the quantum blockchain billing module in src/quantum/billing.ts?"
      ]
    }
  ],
  "llm_router": {
    "base_url": "/api/llm/v1",
    "publisher_funded": true,
    "mock": false,
    "byok_router": "https://api.otari.ai/api/v1"
  },
  "allowed_peers": [],
  "peer_policy": {
    "mode": "closed",
    "deny_origins": [],
    "note": "Runs RepoMap's codebase intelligence network locally and shares read-only codebase tools via bridge/action-bridge.html."
  },
  "agent_mcp": {
    "protocol": "nsdeploy-agent-mcp/v1",
    "network": "repomap",
    "front_man": "repomap_guide",
    "available": false,
    "reason": "Static agentic bundle; read-only tools are shared cross-origin through bridge/action-bridge.html."
  },
  "theme": {
    "primary": "#2563eb"
  },
  "linking": {
    "protocol": "nsdeploy-link/v1",
    "exports": [
      {
        "network": "repomap",
        "front_man": "repomap_guide",
        "aliases": ["repomap", "repomap_guide"],
        "url": "repomap"
      }
    ],
    "imports": [],
    "link_updates": { "mode": "browser-local" }
  },
  "deployment": {
    "mode": "static",
    "self_contained_runtime": true,
    "browser_mock": false,
    "direct_byok": true,
    "direct_mcp_requires_cors": true,
    "public_mcp_facade": false
  },
  "actions": {
    "version": 1,
    "module": "./site-actions.js",
    "bridge": "./bridge/action-bridge.html",
    "agentTools": [
      "list_repos",
      "get_structure",
      "search_symbols",
      "get_blast_radius",
      "get_reading_order",
      "highlight_graph_nodes"
    ]
  }
}
```
> **Note on `llm_router`:** `base_url` (`/api/llm/v1`) MUST differ from `byok_router` (`https://api.otari.ai/api/v1`) — `build_network.mjs` rejects matching URLs. If we test before `/api/llm/v1` is deployed, we can temporarily omit `publisher_funded` and point `base_url` to `https://api.otari.ai/api/v1` with BYOK.

### B. Required HTTP Headers (`client/next.config.ts`)
Per `skills/agentify-website/references/bundle_and_hosting.md`:
- `Access-Control-Allow-Origin: *` on:
  - `/agent-manifest.json`
  - `/repomap.network.json`
  - `/links.json`
  - `/agent-mcp.json`
  - `/.well-known/:path*`
  - `/demo-maps/:path*`
- `Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'` on:
  - `/runtime/sandbox-worker.js`
- **NO `X-Frame-Options` or `frame-ancestors`** on `/bridge/:path*` (peer sites load `/bridge/action-bridge.html` in a hidden iframe).

---

## 3. Agent Network Design (`repomap.hocon` → `repomap.network.json`)

Max 4 agents, plain `request` parameter delegation (no AAOSA, no `demo_mode`), shared grounding rules in `commondefs.replacement_strings`, CRUSE enabled on front agent only.

| Agent | Role | `tools` in `.hocon` | Grounding & Behavior Rules |
|---|---|---|---|
| **`repomap_guide`** *(front_man)* | Entry point for humans and peer sites. First sentence clearly states what RepoMap offers (peers see this). Routes to specialists, synthesizes answer with exact cited file paths, optionally calls `website_highlight_graph_nodes` on RepoMap’s own UI. | `["structure_agent", "dependency_agent", "onboarding_agent", "website_list_repos", "website_highlight_graph_nodes"]` | Facts ONLY from tool results. Cite exact file paths returned by tools. If a file/symbol is not in the map, explicitly refuse ("not in map"). |
| **`structure_agent`** | Answers *"Where is X?"*, *"How is this repo organized?"*, *"What API routes exist?"* | `["website_list_repos", "website_get_structure", "website_search_symbols"]` | Returns exact folders, files, exported symbols, and API endpoints from tool output. |
| **`dependency_agent`** | Answers *"What depends on X?"*, *"What breaks if I change/delete Y?"* | `["website_search_symbols", "website_get_blast_radius"]` | Reports hop-1/2/3 callers & importers, `relationType`, `riskLevel`, and affected API routes strictly from deterministic BFS output. |
| **`onboarding_agent`** | Answers *"I'm new here — what should I read first and in what order?"* | `["website_get_structure", "website_get_reading_order", "website_search_symbols"]` | Produces a numbered 5–8 file reading plan grounded strictly in real repo paths. |

---

## 4. Action Contracts (`website_*` Tools)

All 5 core read-only actions are registered **identically** in:
- `client/public/site-actions.js` (for human visitors on `agent.repomap.armanx.online`)
- `client/public/bridge/bridge-actions.js` (`availability: "bridge"`, `callerOrigins: ["*"]`, for cross-origin peer sites!)

Shared pure query engine lives in `client/public/lib/repo-query-engine.js` (browser ES module imported by both `site-actions.js` and `bridge/bridge-actions.js` — zero duplication!):

| Action Name | Agent Tool Name | Effect | Shared in Bridge? | Parameters | Output |
|---|---|---|---|---|---|
| `list_repos` | `website_list_repos` | `read` | Yes (`"*"`) | `{}` | `{ ok, repos: [{ id, name, repoUrl, description, fileCount, languages, frameworks }] }` |
| `get_structure` | `website_get_structure` | `read` | Yes (`"*"`) | `{ repo, path_prefix?, max_folders? }` | `{ ok, repo, techStack, folders: [{ path, fileCount, sampleFiles }], apiEndpoints }` |
| `search_symbols` | `website_search_symbols` | `read` | Yes (`"*"`) | `{ repo, query, kind?, limit? }` | `{ ok, repo, matches: [{ id, file, label, type, isExported, line }] }` |
| `get_blast_radius` | `website_get_blast_radius` | `read` | Yes (`"*"`) | `{ repo, target, change_type?, max_hops? }` | `{ ok, found, targetNode, riskScore, riskLevel, affectedFiles, affectedNodes, affectedApiEndpoints }` |
| `get_reading_order` | `website_get_reading_order` | `read` | Yes (`"*"`) | `{ repo, focus_topic? }` | `{ ok, repo, steps: [{ step, file, role, reason, keySymbols }] }` |
| `highlight_graph_nodes` | `website_highlight_graph_nodes` | `write` | **No** *(Origin A UI only)* | `{ repo, paths, mode? }` | `{ ok, highlightedCount, validPaths, invalidPaths }` — dispatches CustomEvent to sync RepoMap’s React Flow canvas! |

> **Critical Bridge Rule:** On peer sites (`triage.armanx.online`), `highlight_graph_nodes` is NOT registered in `bridge/bridge-actions.js`, so `repomap_guide` gracefully skips UI highlighting and returns the full grounded text answer.

---

## 5. Static Demo Repo Map Format (`client/public/demo-maps/<slug>.json`)

Generated at build/prep time via `scripts/build-demo-maps.mjs` using RepoMap’s existing `parser/src/` extractors:

```json
{
  "id": "repomap",
  "name": "ArmanX-Labs/RepoMap",
  "repoUrl": "https://github.com/ArmanX-Labs/RepoMap",
  "description": "Visual codebase architecture explorer turning GitHub repos into interactive AST dependency graphs.",
  "generatedAt": "2026-12-27T00:00:00.000Z",
  "commitHash": "434ed42...",
  "techStack": { "languages": [], "frameworks": [], "packageCount": 0 },
  "fileCount": 0,
  "files": ["server/src/index.ts", "..."],
  "folders": [{ "path": "server/src/services", "fileCount": 14, "files": ["..."] }],
  "apiEndpoints": [{ "method": "POST", "route": "/api/ai/impact-analysis", "file": "...", "handler": "..." }],
  "nodes": [{ "id": "...", "label": "...", "type": "file|function|class|interface", "file": "...", "isExported": true, "line": 1 }],
  "edges": [{ "source": "...", "target": "...", "type": "import|call|extends|implements" }]
}
```
Plus an index manifest `client/public/demo-maps/index.json` listing all pre-baked repos.

---

## 6. Deterministic Citation Verification & Graph Sync (UI Layer)

1. The RepoMap UI loads `files` (`Set<string>`) for the active repo.
2. When `AgentPanel` renders assistant replies or tool citations, every file path is checked against `validPaths`:
   - Verified paths render as clickable chips (`✓ server/src/services/impactAnalyzer.ts`) that highlight and center that node in React Flow.
   - Unverified paths are visually flagged and never presented as verified repo links.
3. All interactive controls used by `check_site.mjs` follow the official reference layout (`#ns-key`, `#ns-apply`, `#ns-input`, `#ns-send`) or carry explicit `data-agent-check="key|key-save|input|send"` attributes.
4. Keep third-party analytics scripts (`PostHog`, `Clarity`) disabled or isolated on `feat/agentic-web` during conformance verification so `P6 page.key` never flags third-party script leaks.

---

## 7. Backend Reliability Fixes (Render OOM Hardening)

Even though the challenge demo runs 100% statically from `/demo-maps/*.json`, we also harden `server/` for custom repo analysis:
- `server/src/store/repoRegistry.ts` & `server/src/store/memoryStore.ts` — Add bounded LRU eviction (max 8 repos in memory).
- `server/src/index.ts` — Add `GET /health` endpoint and reduce `express.json` limit from `500mb` to `25mb`.
- `server/src/services/impactAnalyzer.ts` — Export pure `computeDeterministicBlastRadius()` separated from `generateAIContent()`.
