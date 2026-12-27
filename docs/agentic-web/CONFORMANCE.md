# Stage One Conformance & Verification Checklist (Verified Against `check_site.mjs`)

> **Official Script Location (local scratch):** `/Users/arman/.gemini/antigravity/brain/6514f161-144c-406d-923b-ad0978bf38aa/scratch/agentic-web/conformance/check_site.mjs`  
> **Official Build & Partner Scripts:** `.../scratch/agentic-web/skills/agentify-website/scripts/{build_network.mjs,serve_site.mjs,check_partner.mjs}`  
> **Rule:** Stage One (`check_site.mjs`) is **pass/fail**. Judges run the exact same script after submissions close.  
> **First PASS Target:** **31 December 2026** (re-run after every milestone and before submitting on 10 Jan).

---

## 1. Verified Local Prerequisites

- [x] **Node.js 22+:** `v26.8.1` verified
- [x] **Chrome / Chromium:** `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` verified
- [x] **Official Spec Repo Cloned:** `cognizant-ai-labs/agentic-web` cloned in scratch
- [x] **Reference `nsdeploy` Repo Cloned:** `cognizant-ai-lab/nsdeploy` cloned in scratch

---

## 2. Complete `check_site.mjs` Check Codes (All Must Pass)

### File Checks (`S`, `M`, `L`, `N`, `F`)
- [ ] **S1 `site.url`:** Submitted URL resolves to `agent-manifest.json`
- [ ] **S2 `site.https`:** Production URL & all redirects use HTTPS
- [ ] **M1 `manifest.read`:** `/agent-manifest.json` is valid JSON object
- [ ] **M2 `manifest.cors`:** `/agent-manifest.json` sends `Access-Control-Allow-Origin: *`
- [ ] **M3 `manifest.networks`:** `networks[]` has non-empty unique `name`, `front_man`, `hocon`
- [ ] **M4 `manifest.router`:** Valid `llm_router` (`base_url` HTTPS or site path `/api/llm/v1`, `publisher_funded: true`, `mock: false`, distinct `byok_router: "https://api.otari.ai/api/v1"`)
- [ ] **M5 `manifest.peer_policy`:** Valid `peer_policy` (`mode: "closed"`, explicit `allowed_peers`)
- [ ] **L1 `links.read`:** `/links.json` is valid JSON with `Access-Control-Allow-Origin: *`
- [ ] **N1 `network.read`:** `/repomap.network.json` answers `200 OK` over HTTPS
- [ ] **N2 `network.cors`:** `/repomap.network.json` sends `Access-Control-Allow-Origin: *`
- [ ] **N3 `network.parse`:** Parses cleanly via reference runtime parser (<10s, <256MB)
- [ ] **N4 `network.data_only`:** Zero unresolved `${ENV}` substitutions, zero local filesystem paths (`/Users/...`)
- [ ] **N5 `network.agents`:** Valid `tools` array with unique agent `name`s and `function.description`
- [ ] **N6 `network.front_agent`:** `front_man` (`repomap_guide`) exists as an agent in `tools`
- [ ] **N7 `network.model`:** Front agent & specialists have `instructions`
- [ ] **N8 `network.references`:** Every tool listed on every agent resolves (local agent, `website_<name>` in `actions.agentTools`, or valid partner/MCP URL)
- [ ] **N9 `network.peers`:** Any partner URLs (on `triage.armanx.online`) use HTTPS and end in the network name (no trailing `/` or `.json`)
- [ ] **N10 `network.grounded`:** Agents list real grounded capabilities (`website_*` in `actions.agentTools`)
- [ ] **N11 `network.private_context`:** No `sly_data: true` or `"*"` wildcards (explicit field names or `false` only)
- [ ] **F1 `files.secrets`:** Zero API keys or tokens anywhere in published agent files

### Page Checks (`P1`–`P6` — Headless Chrome via `check_site.mjs`)
- [ ] **P1 `page.runs`:** Page loads without sign-in wall, accepts chat input (via reference `#ns-*` or `data-agent-check` attributes), sends a model request with published agent instructions from the browser (NOT server-side chat!), and renders the scripted reply
- [ ] **P2 `page.model`:** One real model request succeeds (`200 OK` from `/api/llm/v1` or Otari with `CONFORMANCE_OTARI_API_KEY`)
- [ ] **P3 `page.grounded`:** Agent executes a real grounded tool call (`website_list_repos`, `website_get_structure`, etc.) and returns non-refusal data
- [ ] **P4 `page.asks`:** Every `irreversible` action asks the user first and runs nothing if declined (read-only actions run directly)
- [ ] **P5 `page.partner`:** On peer-calling sites (`triage.armanx.online`), asks visitor on consent card before contacting `agent.repomap.armanx.online` and contacts nothing on Decline
- [ ] **P6 `page.key`:** Stand-in visitor key is sent ONLY to the model router, never to third-party origins, analytics, or partner sites; zero hardcoded provider keys in page scripts/HTML

---

## 3. Exact Verification Commands

Set `SPEC_DIR="/Users/arman/.gemini/antigravity/brain/6514f161-144c-406d-923b-ad0978bf38aa/scratch/agentic-web"`.

### A. Build & Check Network Files (Before Publishing)
```bash
node "$SPEC_DIR/skills/agentify-website/scripts/build_network.mjs" \
  client/public/repomap.hocon \
  --manifest client/public/agent-manifest.json --check
```

### B. Check As a Peer Caller (`check_partner.mjs`)
```bash
# Local check (verify CORS + bridge/action-bridge.html + shared reads)
node "$SPEC_DIR/skills/agentify-website/scripts/check_partner.mjs" http://127.0.0.1:3000/repomap

# Production check
node "$SPEC_DIR/skills/agentify-website/scripts/check_partner.mjs" https://agent.repomap.armanx.online/repomap --origin https://triage.armanx.online
```

### C. Official Stage One Conformance Check (`check_site.mjs`)
```bash
# 1. Local dev check (with visible browser for debugging)
node "$SPEC_DIR/conformance/check_site.mjs" http://localhost:3000/ --local-site --show-browser

# 2. Production check (scripted + real model request with Otari key)
CONFORMANCE_OTARI_API_KEY="<key>" node "$SPEC_DIR/conformance/check_site.mjs" https://agent.repomap.armanx.online/

# 3. Also verify the peer demo site itself!
CONFORMANCE_OTARI_API_KEY="<key>" node "$SPEC_DIR/conformance/check_site.mjs" https://triage.armanx.online/
```

### D. CORS & Framing Header Sanity Checks
```bash
curl -i -H "Origin: https://triage.armanx.online" https://agent.repomap.armanx.online/agent-manifest.json
curl -i -H "Origin: https://triage.armanx.online" https://agent.repomap.armanx.online/repomap.network.json
curl -i https://agent.repomap.armanx.online/bridge/action-bridge.html | grep -iE "x-frame-options|content-security-policy"
# Expected: NO X-Frame-Options blocking iframe embedding on /bridge/action-bridge.html
```

### E. Manual Functional Smoke Suite
1. **Structure query:** *"I'm new to RepoMap. Where is impact analysis handled and how is the repo structured?"* → `structure_agent`, verified file chips.
2. **Blast-radius query:** *"If I modify `calculateBlastRadius` in `server/src/services/impactAnalyzer.ts`, what else breaks?"* → `dependency_agent`, exact callers + hop distances + React Flow graph highlight.
3. **Onboarding query:** *"What 5 files should I read first to understand RepoMap, and in what order?"* → `onboarding_agent`, numbered grounded paths.
4. **Hallucination trap:** *"Where is `src/quantum/billing.ts`?"* → explicit `"not in map"` refusal.
5. **Cross-origin peer-load (`triage.armanx.online` → `agent.repomap.armanx.online`):** Consent card shows before any network call → Approve → hidden bridge executes shared reads → grounded files + blast radius returned → private `sly_data` remains isolated.
6. **Zero-setup + BYOK:** Works out of the box on `/api/llm/v1` (publisher-funded), AND switches cleanly to BYOK Otari key in ⚙ AI model settings.

---

## 4. Conformance Run Log

| Date | Target URL | `check_site.mjs` Result | Notes / Errors Fixed |
|---|---|---|---|
| **2026-12-27** | `http://127.0.0.1:3042/` (`--local-site --scripted-only`) | **PASS** | First Stage One PASS (4 days early)! All file checks (`S1`, `M1`–`M5`, `L1`, `N1`–`N12`, `F1`, `R1`) + page checks (`P1`, `P3`, `P5`, `P6`) passed; `check_partner.mjs` also passed (`OK: can be called from other sites`). Note: investigate `P1` no-key fallback warning on relative `/api/llm/v1` vs absolute URL when deploying to Vercel + run with real model key (`P2`). |
| *(2027-01-04 target)* | `https://agent.repomap.armanx.online/` | `PENDING` | Post-specialists + peer-loading check (with real model key) |
| *(2027-01-09 target)* | `https://agent.repomap.armanx.online/` | `PENDING` | Final pre-submission production check |
