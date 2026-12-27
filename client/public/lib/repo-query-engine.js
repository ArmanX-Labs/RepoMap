/**
 * Pure browser ES module query engine for RepoMap's pre-baked static AST maps.
 *
 * Shared by both `site-actions.js` (same-origin RepoMap UI) and
 * `bridge/bridge-actions.js` (cross-origin hidden-iframe bridge for peer sites).
 * Reads only static JSON files from `../demo-maps/` — zero backend dependency.
 */

const DEMO_MAPS_BASE = new URL("../demo-maps/", import.meta.url);

let indexCache = null;
const mapCache = new Map();

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url} (HTTP ${response.status})`);
  }
  return response.json();
}

export async function loadIndex() {
  if (!indexCache) {
    indexCache = await fetchJson(new URL("index.json", DEMO_MAPS_BASE).href);
  }
  return indexCache;
}

export async function resolveRepoId(requestedRepo) {
  const index = await loadIndex();
  const repos = index.repos || [];
  if (repos.length === 0) {
    return { ok: false, reason: "No repositories are currently loaded in the demo map index." };
  }

  if (!requestedRepo || !String(requestedRepo).trim()) {
    return { ok: true, id: repos[0].id, meta: repos[0] };
  }

  const needle = String(requestedRepo).trim().toLowerCase();
  const exact = repos.find(
    (r) =>
      r.id.toLowerCase() === needle ||
      r.name.toLowerCase() === needle ||
      r.name.toLowerCase().endsWith(`/${needle}`)
  );
  if (exact) {
    return { ok: true, id: exact.id, meta: exact };
  }

  const partial = repos.find(
    (r) => r.id.toLowerCase().includes(needle) || r.name.toLowerCase().includes(needle)
  );
  if (partial) {
    return { ok: true, id: partial.id, meta: partial };
  }

  return {
    ok: false,
    reason: `Repository "${requestedRepo}" is not in the loaded map. Available repositories: ${repos
      .map((r) => `${r.id} (${r.name})`)
      .join(", ")}.`,
  };
}

export async function loadRepoMap(requestedRepo) {
  const resolved = await resolveRepoId(requestedRepo);
  if (!resolved.ok) return resolved;

  if (!mapCache.has(resolved.id)) {
    const data = await fetchJson(new URL(`${resolved.id}.json`, DEMO_MAPS_BASE).href);
    mapCache.set(resolved.id, data);
  }

  return { ok: true, map: mapCache.get(resolved.id) };
}

export async function listRepos() {
  const index = await loadIndex();
  const repos = (index.repos || []).map((r) => ({
    id: r.id,
    name: r.name,
    repoUrl: r.repoUrl,
    description: r.description,
    commitHash: r.commitHash,
    fileCount: r.fileCount,
    nodeCount: r.nodeCount,
    edgeCount: r.edgeCount,
    apiEndpointCount: r.apiEndpointCount,
    languages: r.languages || [],
    frameworks: r.frameworks || [],
  }));
  return { ok: true, count: repos.length, repos };
}

export async function getStructure({ repo, path_prefix = "", max_folders = 20 } = {}) {
  const loaded = await loadRepoMap(repo);
  if (!loaded.ok) return loaded;
  const map = loaded.map;

  const prefix = String(path_prefix || "").trim().replace(/^\/+/, "").toLowerCase();
  const limit = Math.min(Math.max(Number(max_folders) || 20, 1), 40);

  const folders = (map.folders || [])
    .filter((f) => !prefix || f.path.toLowerCase().startsWith(prefix) || f.path.toLowerCase().includes(prefix))
    .slice(0, limit)
    .map((f) => ({
      path: f.path,
      fileCount: f.fileCount,
      sampleFiles: (f.files || []).slice(0, 8),
    }));

  const apiEndpoints = (map.apiEndpoints || [])
    .filter((api) => !prefix || (api.file || "").toLowerCase().includes(prefix))
    .slice(0, 30);

  return {
    ok: true,
    repo: map.id,
    name: map.name,
    repoUrl: map.repoUrl,
    commitHash: map.commitHash,
    fileCount: map.fileCount,
    techStack: map.techStack,
    folders,
    apiEndpoints,
  };
}

export async function searchSymbols({ repo, query, kind = "all", limit = 15 } = {}) {
  const loaded = await loadRepoMap(repo);
  if (!loaded.ok) return loaded;
  const map = loaded.map;

  const rawQuery = String(query || "").trim().toLowerCase();
  if (!rawQuery) {
    return { ok: false, reason: "A non-empty search query is required." };
  }

  const maxResults = Math.min(Math.max(Number(limit) || 15, 1), 30);
  const tokens = rawQuery.split(/[\s/._-]+/).filter(Boolean);
  const kindFilter = String(kind || "all").toLowerCase();

  const scored = [];
  for (const node of map.nodes || []) {
    if (kindFilter !== "all") {
      if (kindFilter === "api" && !node.apiEndpoint) continue;
      if (kindFilter !== "api" && node.type !== kindFilter) continue;
    }

    const label = String(node.label || "").toLowerCase();
    const file = String(node.file || "").toLowerCase();
    const route = String(node.apiEndpoint?.routePath || "").toLowerCase();
    const combined = `${label} ${file} ${route}`;

    let score = 0;
    if (label === rawQuery || file === rawQuery) score += 100;
    else if (label.includes(rawQuery)) score += 60;
    else if (file.includes(rawQuery) || route.includes(rawQuery)) score += 45;

    let tokenHits = 0;
    for (const tok of tokens) {
      if (combined.includes(tok)) {
        tokenHits += 1;
        score += 12;
      }
    }

    if (score === 0 || (tokens.length > 1 && tokenHits === 0)) continue;
    if (node.isExported) score += 5;
    if (node.type === "file") score += 3;

    scored.push({
      score,
      match: {
        id: node.id,
        file: node.file,
        label: node.label,
        type: node.type,
        isExported: Boolean(node.isExported),
        line: node.line ?? null,
        apiEndpoint: node.apiEndpoint || null,
      },
    });
  }

  scored.sort((a, b) => b.score - a.score || a.match.file.localeCompare(b.match.file));
  const matches = scored.slice(0, maxResults).map((s) => s.match);

  if (matches.length === 0) {
    return {
      ok: true,
      repo: map.id,
      found: false,
      query,
      matches: [],
      note: `No files or symbols matching "${query}" exist in the ${map.name} repo map.`,
    };
  }

  return {
    ok: true,
    repo: map.id,
    found: true,
    query,
    count: matches.length,
    matches,
  };
}

export async function getBlastRadius({ repo, target, change_type = "MODIFY", max_hops = 3 } = {}) {
  const loaded = await loadRepoMap(repo);
  if (!loaded.ok) return loaded;
  const map = loaded.map;

  const targetQuery = String(target || "").trim();
  if (!targetQuery) {
    return { ok: false, reason: "Target file path or symbol name is required." };
  }

  const nodes = map.nodes || [];
  const edges = map.edges || [];
  const lowerTarget = targetQuery.toLowerCase();

  let targetNode =
    nodes.find((n) => n.id.toLowerCase() === lowerTarget) ||
    nodes.find((n) => n.file.toLowerCase() === lowerTarget && n.type === "file") ||
    nodes.find((n) => n.label.toLowerCase() === lowerTarget && n.type !== "file") ||
    nodes.find((n) => n.label.toLowerCase() === lowerTarget) ||
    nodes.find(
      (n) =>
        n.id.toLowerCase().endsWith(`::${lowerTarget}`) ||
        n.id.toLowerCase().endsWith(`/${lowerTarget}`)
    );

  if (!targetNode) {
    return {
      ok: true,
      repo: map.id,
      found: false,
      target: targetQuery,
      note: `Target "${targetQuery}" was not found in the ${map.name} repo map. Call website_search_symbols first to find exact file paths or symbol names.`,
    };
  }

  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const reverseEdges = new Map();
  for (const e of edges) {
    if (!reverseEdges.has(e.target)) reverseEdges.set(e.target, []);
    reverseEdges.get(e.target).push(e);
  }

  // If the user targeted a file, also seed BFS with all exported symbols inside that file
  const seedIds = [targetNode.id];
  if (targetNode.type === "file") {
    for (const n of nodes) {
      if (n.file === targetNode.file && n.id !== targetNode.id) {
        seedIds.push(n.id);
      }
    }
  }

  const hopCap = Math.min(Math.max(Number(max_hops) || 3, 1), 3);
  const visited = new Set(seedIds);
  const queue = seedIds.map((id) => ({ id, hop: 0 }));
  const affectedNodes = [];
  const affectedFileSet = new Set();
  const affectedApiEndpoints = [];
  const seenEndpoints = new Set();

  while (queue.length > 0) {
    const { id: currId, hop } = queue.shift();
    if (hop >= hopCap) continue;

    const incoming = reverseEdges.get(currId) || [];
    for (const edge of incoming) {
      if (visited.has(edge.source)) continue;
      const sourceNode = nodeById.get(edge.source);
      if (!sourceNode) continue;

      visited.add(edge.source);
      const relationType = edge.type === "calls" ? "calledBy" : "importedBy";
      affectedNodes.push({
        id: sourceNode.id,
        file: sourceNode.file,
        label: sourceNode.label,
        type: sourceNode.type,
        hopDistance: hop + 1,
        relationType,
      });
      affectedFileSet.add(sourceNode.file);

      if (sourceNode.apiEndpoint) {
        const epKey = `${sourceNode.apiEndpoint.httpMethod}:${sourceNode.apiEndpoint.routePath}`;
        if (!seenEndpoints.has(epKey)) {
          seenEndpoints.add(epKey);
          affectedApiEndpoints.push({
            method: sourceNode.apiEndpoint.httpMethod || "ALL",
            route: sourceNode.apiEndpoint.routePath || "",
            file: sourceNode.file,
            handler: sourceNode.label,
          });
        }
      }

      queue.push({ id: sourceNode.id, hop: hop + 1 });
    }
  }

  // Also check file-level importedBy array for the target's owning file
  const targetFileNode = nodeById.get(targetNode.file);
  if (targetFileNode && Array.isArray(targetFileNode.importedBy)) {
    for (const importerPath of targetFileNode.importedBy) {
      if (!affectedFileSet.has(importerPath) && importerPath !== targetNode.file) {
        affectedFileSet.add(importerPath);
        affectedNodes.push({
          id: importerPath,
          file: importerPath,
          label: importerPath.split("/").pop(),
          type: "file",
          hopDistance: 1,
          relationType: "importedBy",
        });
      }
    }
  }

  affectedNodes.sort((a, b) => a.hopDistance - b.hopDistance || a.file.localeCompare(b.file));
  const affectedFiles = Array.from(affectedFileSet).sort();

  const changeMultiplier = String(change_type).toUpperCase() === "DELETE" ? 1.5 : 1;
  const rawScore = Math.min(
    100,
    Math.round((affectedFiles.length * 10 + affectedApiEndpoints.length * 18) * changeMultiplier)
  );
  const riskLevel =
    rawScore >= 75 ? "CRITICAL" : rawScore >= 45 ? "HIGH" : rawScore >= 20 ? "MEDIUM" : "LOW";

  return {
    ok: true,
    repo: map.id,
    found: true,
    changeType: String(change_type).toUpperCase() === "DELETE" ? "DELETE" : "MODIFY",
    targetNode: {
      id: targetNode.id,
      file: targetNode.file,
      label: targetNode.label,
      type: targetNode.type,
    },
    riskScore: rawScore,
    riskLevel,
    affectedFileCount: affectedFiles.length,
    affectedFiles: affectedFiles.slice(0, 25),
    affectedNodes: affectedNodes.slice(0, 25),
    affectedApiEndpoints,
  };
}

export async function getReadingOrder({ repo, focus_topic = "" } = {}) {
  const loaded = await loadRepoMap(repo);
  if (!loaded.ok) return loaded;
  const map = loaded.map;

  const topic = String(focus_topic || "").trim().toLowerCase();
  const topicTokens = topic.split(/[\s/._-]+/).filter(Boolean);
  const fileNodes = (map.nodes || []).filter((n) => n.type === "file");

  const symbolsByFile = new Map();
  for (const n of map.nodes || []) {
    if (n.type !== "file" && n.isExported) {
      if (!symbolsByFile.has(n.file)) symbolsByFile.set(n.file, []);
      symbolsByFile.get(n.file).push(n.label);
    }
  }

  function classifyRole(filePath) {
    const p = filePath.toLowerCase();
    if (/(^|\/)(index|main|app|server)\.(ts|tsx|js|jsx|py)$/.test(p) || p.endsWith("/page.tsx") || p.endsWith("/layout.tsx")) {
      return { role: "entry_point", baseOrder: 1, reason: "Application entry point and wiring." };
    }
    if (p.includes("/routes/") || p.includes("/api/") || p.includes("router")) {
      return { role: "routing", baseOrder: 2, reason: "Defines external HTTP routes and request entry points." };
    }
    if (p.includes("/controllers/")) {
      return { role: "controller", baseOrder: 3, reason: "Orchestrates requests between routes and core services." };
    }
    if (p.includes("/services/") || p.includes("/parser/") || p.includes("engine") || p.includes("analyzer")) {
      return { role: "core_service", baseOrder: 4, reason: "Core domain logic and processing pipeline." };
    }
    if (p.includes("/store/") || p.includes("/db/") || p.includes("types.")) {
      return { role: "data_and_types", baseOrder: 5, reason: "Shared data models, state, and persistence." };
    }
    if (p.includes("/components/")) {
      return { role: "ui_component", baseOrder: 6, reason: "Interactive frontend component." };
    }
    return { role: "module", baseOrder: 7, reason: "Supporting module." };
  }

  const ranked = fileNodes.map((fn) => {
    const info = classifyRole(fn.file);
    const inDegree = (fn.importedBy || []).length;
    const outDegree = (fn.imports || []).length;
    const keySymbols = (symbolsByFile.get(fn.file) || []).slice(0, 5);
    const hay = `${fn.file} ${keySymbols.join(" ")}`.toLowerCase();

    let topicBoost = 0;
    for (const tok of topicTokens) {
      if (hay.includes(tok)) topicBoost += 35;
    }

    const importance =
      topicBoost +
      (info.role === "entry_point" ? 30 : 0) +
      (info.role === "routing" ? 18 : 0) +
      inDegree * 6 +
      Math.min(outDegree, 8) * 2;

    return {
      file: fn.file,
      role: info.role,
      baseOrder: info.baseOrder,
      reason: topicBoost > 0 ? `Directly matches "${focus_topic}" (${info.reason})` : info.reason,
      keySymbols,
      inDegree,
      importance,
      topicBoost,
    };
  });

  // Pick top 7 files by importance, then sort into architectural reading order
  const selected = ranked
    .sort((a, b) => b.importance - a.importance || a.file.localeCompare(b.file))
    .slice(0, 7)
    .sort((a, b) => a.baseOrder - b.baseOrder || b.importance - a.importance);

  return {
    ok: true,
    repo: map.id,
    name: map.name,
    focus: focus_topic || "general architecture onboarding",
    steps: selected.map((item, idx) => ({
      step: idx + 1,
      file: item.file,
      role: item.role,
      reason: item.reason,
      importedByCount: item.inDegree,
      keySymbols: item.keySymbols,
    })),
  };
}
