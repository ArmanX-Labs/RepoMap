// Shared read-only codebase tools exposed to external agentic websites via
// `bridge/action-bridge.html`. Every tool here reads only public pre-baked AST maps
// from `../demo-maps/` — no visitor session data, no writes, zero backend dependency.

import {
  listRepos,
  getStructure,
  searchSymbols,
  getBlastRadius,
  getReadingOrder,
} from "../lib/repo-query-engine.js";

class RepoMapBridgeActions {
  // All 5 shared actions return strictly public open-source repository structure facts
  // already visible on the public RepoMap page, so any peer site on the Open Agentic Web
  // can query them after explicit visitor consent.
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register({
      name: "list_repos",
      description:
        "List all preloaded public repositories available in RepoMap with their IDs, file counts, languages, and descriptions.",
      effect: "read",
      availability: "bridge",
      callerOrigins: RepoMapBridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => listRepos(),
    });

    actions.register({
      name: "get_structure",
      description:
        "Read the folder layout, tech stack, sample file paths, and API endpoints of a preloaded public repository.",
      effect: "read",
      availability: "bridge",
      callerOrigins: RepoMapBridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          repo: {
            type: "string",
            description: "Repository ID or name (e.g. 'repomap').",
          },
          path_prefix: {
            type: "string",
            description: "Optional folder prefix filter.",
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
    });

    actions.register({
      name: "search_symbols",
      description:
        "Search real files, exported functions, classes, interfaces, and API endpoints in a preloaded public repository map.",
      effect: "read",
      availability: "bridge",
      callerOrigins: RepoMapBridgeActions.EVERY_SITE,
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
            description: "Keyword, file name, symbol name, or route fragment.",
          },
          kind: {
            type: "string",
            enum: ["all", "file", "function", "class", "interface", "api"],
            description: "Optional node kind filter.",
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
    });

    actions.register({
      name: "get_blast_radius",
      description:
        "Compute the deterministic multi-hop dependency blast radius for a file or symbol in a preloaded public repository.",
      effect: "read",
      availability: "bridge",
      callerOrigins: RepoMapBridgeActions.EVERY_SITE,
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
            description: "Exact file path or symbol name.",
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
            description: "Maximum reverse-dependency hops (default 3).",
          },
        },
      },
      execute: (args) => getBlastRadius(args),
    });

    actions.register({
      name: "get_reading_order",
      description:
        "Generate a grounded 5-to-7 file onboarding reading order for a preloaded public repository.",
      effect: "read",
      availability: "bridge",
      callerOrigins: RepoMapBridgeActions.EVERY_SITE,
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
            description: "Optional subsystem or topic to prioritize.",
          },
        },
      },
      execute: (args) => getReadingOrder(args),
    });
  }
}

export const registerActions = RepoMapBridgeActions.registerActions;
