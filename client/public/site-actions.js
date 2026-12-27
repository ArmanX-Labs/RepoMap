// Registers RepoMap's same-site website actions with the Open Agentic Web runtime.
// Loaded via `actions.module` in `/agent-manifest.json`.
// Each name in `actions.agentTools` becomes a `website_<name>` tool for the agents.

import {
  listRepos,
  getStructure,
  searchSymbols,
  getBlastRadius,
  getReadingOrder,
  loadRepoMap,
} from "./lib/repo-query-engine.js";

class RepoMapSiteActions {
  static registerActions(actions) {
    actions.register(RepoMapSiteActions.listReposAction());
    actions.register(RepoMapSiteActions.getStructureAction());
    actions.register(RepoMapSiteActions.searchSymbolsAction());
    actions.register(RepoMapSiteActions.getBlastRadiusAction());
    actions.register(RepoMapSiteActions.getReadingOrderAction());
    actions.register(RepoMapSiteActions.highlightGraphNodesAction());
  }

  static listReposAction() {
    return {
      name: "list_repos",
      description:
        "List all preloaded repositories available in RepoMap along with their IDs, file counts, languages, and descriptions. Call this first when you need to know which repos are available.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => listRepos(),
    };
  }

  static getStructureAction() {
    return {
      name: "get_structure",
      description:
        "Read the folder layout, tech stack, sample file paths, and API endpoints of a loaded repository. Changes nothing. Call before answering architecture or location questions.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          repo: {
            type: "string",
            description: "Repository ID or name (e.g. 'repomap'). Leave empty to use the default loaded repo.",
          },
          path_prefix: {
            type: "string",
            description: "Optional folder prefix filter (e.g. 'server/src' or 'client/src').",
          },
          max_folders: {
            type: "integer",
            minimum: 1,
            maximum: 40,
            description: "Maximum folders to return (default 20).",
          },
        },
      },
      execute: (args) => getStructure(args),
    };
  }

  static searchSymbolsAction() {
    return {
      name: "search_symbols",
      description:
        "Search real files, exported functions, classes, interfaces, and API endpoints in a repository map by keyword. Returns exact verified paths and line numbers.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["query"],
        properties: {
          repo: {
            type: "string",
            description: "Repository ID or name (e.g. 'repomap').",
          },
          query: {
            type: "string",
            minLength: 1,
            description: "Keyword, file name, symbol name, or route fragment to search for.",
          },
          kind: {
            type: "string",
            enum: ["all", "file", "function", "class", "interface", "api"],
            description: "Optional node kind filter (default 'all').",
          },
          limit: {
            type: "integer",
            minimum: 1,
            maximum: 30,
            description: "Maximum matches to return (default 15).",
          },
        },
      },
      execute: (args) => searchSymbols(args),
    };
  }

  static getBlastRadiusAction() {
    return {
      name: "get_blast_radius",
      description:
        "Compute the deterministic multi-hop dependency blast radius for a file or symbol: affected callers, importers, hop distances, affected API endpoints, and risk level.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["target"],
        properties: {
          repo: {
            type: "string",
            description: "Repository ID or name (e.g. 'repomap').",
          },
          target: {
            type: "string",
            minLength: 1,
            description: "Exact file path (e.g. 'server/src/services/impactAnalyzer.ts') or symbol name (e.g. 'calculateBlastRadius').",
          },
          change_type: {
            type: "string",
            enum: ["MODIFY", "DELETE"],
            description: "Type of planned change (default 'MODIFY').",
          },
          max_hops: {
            type: "integer",
            minimum: 1,
            maximum: 3,
            description: "Maximum reverse-dependency hops to traverse (default 3).",
          },
        },
      },
      execute: (args) => getBlastRadius(args),
    };
  }

  static getReadingOrderAction() {
    return {
      name: "get_reading_order",
      description:
        "Generate a grounded 5-to-7 file onboarding reading order for a repository, ordered from entry points through routing, controllers, core services, and storage.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          repo: {
            type: "string",
            description: "Repository ID or name (e.g. 'repomap').",
          },
          focus_topic: {
            type: "string",
            description: "Optional topic or subsystem to prioritize (e.g. 'impact analysis', 'parser', 'graph').",
          },
        },
      },
      execute: (args) => getReadingOrder(args),
    };
  }

  static highlightGraphNodesAction() {
    return {
      name: "highlight_graph_nodes",
      description:
        "Call it only when the visitor asks to highlight or focus specific files on RepoMap's visual graph canvas. Validates every path against the real repo map first.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["paths"],
        properties: {
          repo: {
            type: "string",
            description: "Repository ID or name (e.g. 'repomap').",
          },
          paths: {
            type: "array",
            minItems: 1,
            maxItems: 20,
            items: { type: "string" },
            description: "Verified file paths from tool results to highlight on the RepoMap canvas.",
          },
          mode: {
            type: "string",
            enum: ["focus", "blast_radius"],
            description: "Highlight style: 'focus' or 'blast_radius'.",
          },
        },
      },
      execute: async (args) => {
        const loaded = await loadRepoMap(args?.repo);
        if (!loaded.ok) return loaded;
        const validSet = new Set(loaded.map.files || []);
        const validPaths = [];
        const invalidPaths = [];
        for (const p of args.paths || []) {
          if (validSet.has(p)) validPaths.push(p);
          else invalidPaths.push(p);
        }
        if (validPaths.length === 0) {
          return {
            ok: false,
            reason: `None of the requested paths exist in ${loaded.map.name}.`,
            invalidPaths,
          };
        }
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("repomap:highlight-nodes", {
              detail: {
                repo: loaded.map.id,
                paths: validPaths,
                mode: args.mode || "focus",
              },
            })
          );
        }
        return {
          ok: true,
          repo: loaded.map.id,
          highlightedCount: validPaths.length,
          validPaths,
          invalidPaths,
        };
      },
    };
  }
}

export const registerActions = RepoMapSiteActions.registerActions;
