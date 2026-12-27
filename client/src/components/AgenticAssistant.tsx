'use client';

import { useEffect, useRef, useState } from "react";
import { Bot, Sparkles, PanelRightClose, PanelRightOpen, ExternalLink, ShieldCheck } from "lucide-react";

interface DemoRepoSummary {
  id: string;
  name: string;
  repoUrl: string;
  description: string;
  fileCount: number;
  nodeCount: number;
  edgeCount: number;
  apiEndpointCount: number;
  mapUrl: string;
}

interface AgenticAssistantProps {
  isOpen: boolean;
  onToggle: () => void;
  onLoadDemoRepo?: (repoId: string) => void;
  activeRepoId?: string | null;
}

const GREETING =
  "Ask me where features live, what breaks if you edit a module, or what files to read first. Every path is grounded in RepoMap's AST graph.";

export default function AgenticAssistant({
  isOpen,
  onToggle,
  onLoadDemoRepo,
  activeRepoId,
}: AgenticAssistantProps) {
  const bootedRef = useRef(false);
  const [statusText, setStatusText] = useState(
    "Connecting RepoMap Agent runtime…"
  );
  const [demoRepos, setDemoRepos] = useState<DemoRepoSummary[]>([]);

  useEffect(() => {
    fetch("/demo-maps/index.json")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.repos) setDemoRepos(data.repos);
      })
      .catch(() => {
        // Non-blocking
      });
  }, []);

  useEffect(() => {
    if (bootedRef.current) return;
    bootedRef.current = true;

    let cancelled = false;

    async function bootRuntime() {
      try {
        const originUrl = `${window.location.origin}/`;
        const runtimeUrl = `${originUrl}runtime/index.js`;
        const mod = await import(/* webpackIgnore: true */ runtimeUrl);
        if (cancelled) return;

        const booted = await mod.boot("#agent-app", {
          originUrl,
          sandboxWorkerUrl: `${originUrl}runtime/sandbox-worker.js`,
        });

        const engine = booted.engine;
        const defaultConsent = engine.onConsent;
        engine.onConsent = async (info: unknown) => {
          const answer = defaultConsent(info);
          const cards = document.querySelectorAll("#ns-msgs .ns-consent");
          const card = cards[cards.length - 1];
          const title = card?.querySelector(".ns-consent-title") as HTMLElement | null;
          if (card && title) {
            card.setAttribute("role", "group");
            card.setAttribute("aria-label", title.textContent || "Partner approval");
            title.tabIndex = -1;
            title.focus();
          }
          const decision = await answer;
          if (document.activeElement === document.body || document.activeElement === null) {
            (document.querySelector("#ns-input") as HTMLElement | null)?.focus();
          }
          return decision;
        };

        const needsKey =
          !engine.mockLLM &&
          !engine.publisherFundedLLM &&
          (!engine.byokKey || engine.byokKey === "demo");

        if (!cancelled) {
          setStatusText(
            needsKey
              ? "Add your AI key in AI model settings below to start chatting."
              : "Connected — Open Agentic Web runtime ready in browser."
          );
          if (!needsKey) {
            const firstBot = document.querySelector("#ns-msgs .ns-msg.bot");
            if (firstBot) firstBot.textContent = GREETING;
          }
        }
      } catch (error) {
        console.error("RepoMap Agent startup failed:", error);
        if (!cancelled) {
          setStatusText(
            "Agent runtime could not load. You can still explore RepoMap directly."
          );
        }
      }
    }

    bootRuntime();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={onToggle}
          title="Open RepoMap Agent"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-2xl shadow-blue-950/60 border border-blue-400/30 transition-all cursor-pointer"
        >
          <Bot className="w-4 h-4" />
          <span>Ask RepoMap Agent</span>
          <PanelRightOpen className="w-3.5 h-3.5 opacity-80" />
        </button>
      )}

      <aside
        id="assistant"
        aria-labelledby="assistant-heading"
        className={`flex flex-col h-full bg-[#09090d] border-l border-white/10 text-white transition-all duration-200 flex-shrink-0 ${
          isOpen ? "w-full sm:w-[430px] lg:w-[460px]" : "hidden"
        }`}
      >
        <div className="px-4 py-3 border-b border-white/10 bg-[#0d0d14] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            </div>
            <div className="min-w-0">
              <h2
                id="assistant-heading"
                className="text-sm font-semibold text-white truncate flex items-center gap-1.5"
              >
                RepoMap Agent
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 text-[10px] font-medium">
                  <ShieldCheck className="w-2.5 h-2.5" />
                  Open Agentic Web
                </span>
              </h2>
              <p
                id="assistant-status"
                role="status"
                className="text-[11px] text-zinc-400 truncate"
              >
                {statusText}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <a
              href="/agent-manifest.json"
              target="_blank"
              rel="noreferrer"
              title="Inspect public agent-manifest.json"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-mono text-zinc-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
            >
              manifest
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
            <button
              type="button"
              onClick={onToggle}
              title="Hide Agent Panel"
              className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <PanelRightClose className="w-4 h-4" />
            </button>
          </div>
        </div>

        {demoRepos.length > 0 && (
          <div className="px-4 py-2 border-b border-white/10 bg-black/40 flex items-center gap-2 overflow-x-auto">
            <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold flex-shrink-0">
              Instant Maps:
            </span>
            {demoRepos.map((repo) => {
              const isActive = activeRepoId === repo.id;
              return (
                <button
                  key={repo.id}
                  type="button"
                  onClick={() => onLoadDemoRepo?.(repo.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors flex-shrink-0 cursor-pointer ${
                    isActive
                      ? "bg-blue-600/25 border-blue-500/50 text-blue-200"
                      : "bg-white/5 hover:bg-white/10 border-white/10 text-zinc-200"
                  }`}
                >
                  {repo.name} ({repo.fileCount} files)
                </button>
              );
            })}
          </div>
        )}

        <div className="px-4 py-1.5 border-b border-white/5 bg-black/20 text-[10px] text-zinc-400">
          Runs in your browser via Neuro-SAN + shared read-only AST tools. Messages and queried map facts go only to your chosen LLM router.
        </div>

        <div id="agent-app" className="flex-1 min-h-0 flex flex-col overflow-y-auto p-3 gap-2">
          <div data-ns-slot="header"></div>
          <div data-ns-slot="chat" className="repomap-agent-chat"></div>
          <div data-ns-slot="agents" className="repomap-agent-roster"></div>
          <div data-ns-slot="settings" className="repomap-agent-settings"></div>
        </div>
      </aside>
    </>
  );
}
