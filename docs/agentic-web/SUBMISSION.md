# Devpost Submission, Video Script & Content Plan

> **Hard Devpost Rules Reminder:**
> - **NO AI-generated text** in the Devpost project description — Arman must write the final copy in his own words (use Section 2 below as a structural outline only).
> - **NO AI narration / voiceover** in the demo video — Arman explaining live on camera/mic.
> - **Video length:** Strictly **under 2 minutes** (target **1:45–1:55**), uploaded publicly to YouTube.
> - **Open Source:** Public GitHub repository with MIT license (already present in `LICENSE`), clearly noting what existed before vs. what was newly built for the challenge.
> - **Submit by:** **10 January 2027** (Official deadline: 11 Jan 2027, 9:30 PM IST / 16:00 UTC).

---

## 1. Final Submission Checklist

- [ ] **Live public URL:** Working open agentic website (no login wall, zero setup for judges)
- [ ] **Peer demo URL:** Public cross-origin peer-loading demo page linked in README & Devpost
- [ ] **Public GitHub repo:** Open source (MIT), clean `README.md` with architecture diagram + `check_site.mjs` PASS output + clear hackathon additions section
- [ ] **Conformance evidence:** Screenshot/terminal output of `node conformance/check_site.mjs <live-url>` → `Result: PASS`
- [ ] **Screenshots (4–5 crisp product shots):**
  1. Hero / RepoMap spatial graph + agent panel with verified citation chips
  2. Blast-radius query highlighting affected nodes live on the React Flow graph
  3. Cross-origin peer-loading demo showing the explicit user approval prompt + `sly_data` privacy status
  4. `agent-manifest.json` + `check_site.mjs` `PASS` output
- [ ] **Devpost written description:** Human-written by Arman (English), covering all 6 outline points below
- [ ] **Mozilla Otari feedback sentence:** Genuine 1–2 sentence developer feedback on using Otari included in submission (for credits/partner alignment)
- [ ] **YouTube demo video:** Public, <2:00, live browser walkthrough, Arman narrating

---

## 2. Devpost Description Outline (For Arman to Write in His Own Words)

1. **The Problem:** Developers—and increasingly their coding agents—lose hours or days figuring out unfamiliar codebases ("where does X live?", "what breaks if I touch Y?", "what do I read first?"). Existing code-exploration tools are closed, human-only dashboards that another site’s agent can’t discover or query.
2. **What RepoMap Agent Does:** Turns RepoMap into a conforming **open agentic website** that both humans and external sites’ agents can load directly in the browser to run grounded architectural, dependency/blast-radius, and onboarding queries—backed by real AST graphs with verified file-path citations.
3. **How It Uses the Open Agentic Web Spec:**
   - Public CORS-enabled `/agent-manifest.json` and data-only resolved Neuro-SAN network (`repomap_guide` + `structure_agent`, `dependency_agent`, `onboarding_agent`).
   - Reference `nsDeploy` browser runtime with execution limits, zero-setup default inference (+ BYOK).
   - Portable CORS-enabled MCP tools for grounded cross-origin queries + same-site registered UI actions that highlight blast-radius nodes live on RepoMap’s React Flow graph.
   - Cross-origin peer loading with explicit user approval and deny-by-default `sly_data` private context isolation.
   - Verified `PASS` via `conformance/check_site.mjs`.
4. **What Was Built for This Challenge (Pre-existing vs. New):**
   - *Pre-existing RepoMap:* Visual React Flow codebase explorer and AST parser (`parser/`).
   - *Newly built for the Open Agentic Web Challenge:* Conforming manifest & resolved 4-agent Neuro-SAN network, `nsDeploy` browser runtime integration, CORS-enabled MCP tool server, deterministic BFS blast-radius & reading-order tools, static cached demo maps, client-side citation verifier, graph-sync same-site UI actions, cross-origin Issue/PR Triage peer-loading demo, and Render LRU memory hardening.
5. **Potential Impact & Community Building Blocks:** Reusable MIT-licensed codebase-intelligence agent network + MCP tool server that any developer portal, issue tracker, or coding assistant on the open web can peer-load with one manifest URL.
6. **Mozilla Otari Feedback:** *(Arman’s authentic 1–2 sentence takeaway on setting up and routing inference with Otari.)*

---

## 3. Demo Video Script & Timing (<2:00 — Target 1:52)

| Time | Duration | Visual on Screen | What Arman Says (Key Beats) |
|---|---|---|---|
| **0:00–0:15** | 15s | Arman on camera / quick cut to live `agent.repomap.armanx.online` | "When you join a new repo—or when an AI coding agent opens one—the hardest part is knowing where things live and what breaks if you change them. I turned RepoMap into an Open Agentic Website that both humans and *other sites' agents* can load in the browser." |
| **0:15–0:50** | 35s | Live browser on RepoMap: pick preloaded repo → ask structure + blast-radius question → streaming answer, specialist badge (`dependency_agent`), verified green file chips clicking & highlighting nodes on the React Flow graph | Show real question #1 (structure/onboarding) or combined impact question: *"If I change `<core-module>`, what else breaks?"* Point out: deterministic AST/BFS tools, verified real file paths, live graph highlight, zero hallucination. |
| **0:50–1:30** | 40s | **THE MONEY SHOT:** Switch tab to separate-origin Peer Demo (*Issue / PR Triage Helper*). Pick sample bug issue → click "Ask RepoMap Agent" → **approval prompt pops up** showing RepoMap’s origin + `sly_data` denied cross-site → click Approve → grounded answer with exact files & blast radius arrives in the peer site | "Here’s why the Open Agentic Web matters: this is a completely separate website—an Issue Triage page. It doesn’t have a RepoMap integration hardcoded. With my approval, it peer-loads RepoMap’s agent network right in my browser, keeps my private local context (`sly_data`) isolated, and gets a grounded blast-radius analysis over MCP." |
| **1:30–1:52** | 22s | Quick split/tab showing live `/agent-manifest.json` + terminal running `node conformance/check_site.mjs <url>` → `Result: PASS` + GitHub MIT repo | "It’s fully spec-conforming—public manifest, data-only network JSON, reference `nsDeploy` runtime, BYOK support, and a clean `PASS` on `check_site.mjs`. Everything is MIT open-source so any site on the agentic web can peer-load codebase intelligence today." |

---

## 4. Build-in-Public Content Tie-In

Track posts without letting content distract from shipping:

- [ ] **Post 1 (28–29 Dec):** *"I'm entering a \$5,000 Open Agentic Web hackathon with RepoMap—turning a visual codebase graph into an agent any other website can load in the browser."*
- [ ] **Post 2 (3–4 Jan):** *"Another website's AI agent just peer-loaded RepoMap in my browser, asked for approval, and traced a bug's blast radius cross-origin."* (short screen recording of the money shot)
- [ ] **Post 3 (6–7 Jan):** *"My Render backend OOM-crashed right before a hackathon. Here’s how I fixed the unbounded graph cache and made demo repos 100% static + instant."*
- [ ] **Post 4 (10 Jan / 19 Jan):** Submission live link + results update.
