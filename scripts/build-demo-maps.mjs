#!/usr/bin/env node
/**
 * Build compact pre-baked static demo repo maps for the RepoMap Agentic Website.
 *
 * Uses RepoMap's existing AST parser (`parser/src/index.ts`) to produce compact,
 * fast-loading JSON files under `client/public/demo-maps/` so the browser runtime
 * and cross-origin bridge actions work instantaneously with zero backend dependency.
 *
 * Usage:
 *   node scripts/build-demo-maps.mjs
 *   node scripts/build-demo-maps.mjs --repo <id> <name> <repoUrl> <localPath> "<description>"
 */

import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const PARSER_DIR = path.join(ROOT_DIR, "parser");
const OUT_DIR = path.join(ROOT_DIR, "client", "public", "demo-maps");

const IGNORED_PREFIXES = [
  "client/public/runtime/",
  "client/public/bridge/",
  "client/public/demo-maps/",
  "client/.next/",
  "client/out/",
  "server/temp/",
];

function isIgnoredPath(filePath) {
  if (!filePath || filePath === "external") return true;
  const normalized = filePath.replace(/\\/g, "/");
  return IGNORED_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

function getCommitHash(repoPath) {
  try {
    return execFileSync("git", ["rev-parse", "--short", "HEAD"], {
      cwd: repoPath,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function runParser(repoPath) {
  return new Promise((resolve, reject) => {
    const child = spawn("npx", ["tsx", "src/index.ts", repoPath], {
      cwd: PARSER_DIR,
      shell: process.platform === "win32",
    });

    const stdoutChunks = [];
    const stderrChunks = [];

    child.stdout.on("data", (chunk) => stdoutChunks.push(chunk));
    child.stderr.on("data", (chunk) => stderrChunks.push(chunk));
    child.on("error", reject);

    child.on("close", (code) => {
      const stderr = Buffer.concat(stderrChunks).toString("utf-8").trim();
      if (code !== 0) {
        reject(new Error(`Parser exited with code ${code}: ${stderr}`));
        return;
      }
      const stdout = Buffer.concat(stdoutChunks).toString("utf-8");
      try {
        resolve(JSON.parse(stdout));
      } catch (err) {
        reject(new Error(`Invalid JSON from parser: ${err.message}`));
      }
    });
  });
}

function compactGraph(rawGraph, meta) {
  const rawNodes = Array.isArray(rawGraph?.nodes) ? rawGraph.nodes : [];
  const rawEdges = Array.isArray(rawGraph?.edges) ? rawGraph.edges : [];

  const fileSet = new Set();
  const keptNodeIds = new Set();
  const compactNodes = [];
  const folders = [];
  const apiEndpoints = [];

  for (const node of rawNodes) {
    if (node.type === "folder") {
      const files = (node.files || []).filter((f) => !isIgnoredPath(f));
      if (files.length === 0) continue;
      folders.push({
        path: node.path,
        name: node.label || node.path.split("/").pop(),
        fileCount: files.length,
        files: files.sort(),
      });
      continue;
    }

    if (node.type === "file") {
      if (isIgnoredPath(node.id)) continue;
      fileSet.add(node.id);
      keptNodeIds.add(node.id);
      compactNodes.push({
        id: node.id,
        label: node.label || node.id.split("/").pop(),
        type: "file",
        file: node.id,
        imports: (node.imports || []).filter((imp) => !isIgnoredPath(imp)),
        importedBy: (node.importedBy || []).filter((imp) => !isIgnoredPath(imp)),
      });
      continue;
    }

    if (node.type === "function") {
      if (node.functionType === "external" || isIgnoredPath(node.file)) continue;
      keptNodeIds.add(node.id);
      const entry = {
        id: node.id,
        label: node.label,
        type: "function",
        file: node.file,
        line: node.line ?? null,
        endLine: node.endLine ?? null,
        isExported: Boolean(node.isExported),
      };
      if (node.apiEndpoint) {
        entry.apiEndpoint = node.apiEndpoint;
        apiEndpoints.push({
          method: node.apiEndpoint.httpMethod || "ALL",
          route: node.apiEndpoint.routePath || "",
          file: node.file,
          handler: node.label,
        });
      }
      compactNodes.push(entry);
      continue;
    }

    if (node.type === "class" || node.type === "interface" || node.type === "type" || node.type === "struct") {
      if (isIgnoredPath(node.file)) continue;
      keptNodeIds.add(node.id);
      const entry = {
        id: node.id,
        label: node.label,
        type: node.type,
        file: node.file,
        line: node.line ?? null,
        endLine: node.endLine ?? null,
        isExported: Boolean(node.isExported),
      };
      if (node.extendsClass) entry.extendsClass = node.extendsClass;
      if (node.implementsInterfaces?.length) entry.implementsInterfaces = node.implementsInterfaces;
      compactNodes.push(entry);
    }
  }

  const compactEdges = [];
  const edgeSeen = new Set();

  for (const edge of rawEdges) {
    if (edge.type === "contains") continue;
    if (!keptNodeIds.has(edge.source) || !keptNodeIds.has(edge.target)) continue;
    const edgeType = edge.type || "import";
    const key = `${edge.source}|${edge.target}|${edgeType}`;
    if (edgeSeen.has(key)) continue;
    edgeSeen.add(key);
    compactEdges.push({
      source: edge.source,
      target: edge.target,
      type: edgeType,
    });
  }

  folders.sort((a, b) => a.path.localeCompare(b.path));
  apiEndpoints.sort((a, b) => a.route.localeCompare(b.route) || a.method.localeCompare(b.method));
  const files = Array.from(fileSet).sort();

  return {
    id: meta.id,
    name: meta.name,
    repoUrl: meta.repoUrl,
    description: meta.description,
    generatedAt: new Date().toISOString(),
    commitHash: getCommitHash(meta.localPath),
    techStack: rawGraph?.techStack || { languages: [], frameworks: [], packageCount: 0 },
    fileCount: files.length,
    files,
    folders,
    apiEndpoints,
    nodes: compactNodes,
    edges: compactEdges,
  };
}

function updateIndex(summaryEntry) {
  const indexPath = path.join(OUT_DIR, "index.json");
  let existing = { repos: [] };
  if (fs.existsSync(indexPath)) {
    try {
      existing = JSON.parse(fs.readFileSync(indexPath, "utf-8"));
    } catch {
      existing = { repos: [] };
    }
  }
  const repos = (existing.repos || []).filter((r) => r.id !== summaryEntry.id);
  repos.push(summaryEntry);
  repos.sort((a, b) => a.id.localeCompare(b.id));
  fs.writeFileSync(indexPath, JSON.stringify({ updatedAt: new Date().toISOString(), repos }, null, 2) + "\n", "utf-8");
}

async function buildOne(meta) {
  console.log(`Parsing ${meta.name} (${meta.localPath})...`);
  const rawGraph = await runParser(meta.localPath);
  const compact = compactGraph(rawGraph, meta);

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outPath = path.join(OUT_DIR, `${meta.id}.json`);
  const payload = JSON.stringify(compact);
  fs.writeFileSync(outPath, payload, "utf-8");

  updateIndex({
    id: compact.id,
    name: compact.name,
    repoUrl: compact.repoUrl,
    description: compact.description,
    commitHash: compact.commitHash,
    fileCount: compact.fileCount,
    nodeCount: compact.nodes.length,
    edgeCount: compact.edges.length,
    apiEndpointCount: compact.apiEndpoints.length,
    languages: compact.techStack.languages || [],
    frameworks: compact.techStack.frameworks || [],
    mapUrl: `./demo-maps/${compact.id}.json`,
  });

  const kb = (Buffer.byteLength(payload, "utf-8") / 1024).toFixed(1);
  console.log(
    `  -> Wrote ${path.relative(ROOT_DIR, outPath)} (${kb} KB): ` +
      `${compact.fileCount} files, ${compact.nodes.length} nodes, ${compact.edges.length} edges, ${compact.apiEndpoints.length} API endpoints`
  );
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--repo") {
    const [, id, name, repoUrl, localPath, description] = args;
    if (!id || !name || !repoUrl || !localPath) {
      console.error('Usage: node scripts/build-demo-maps.mjs --repo <id> <name> <repoUrl> <localPath> "<description>"');
      process.exit(1);
    }
    await buildOne({
      id,
      name,
      repoUrl,
      localPath: path.resolve(localPath),
      description: description || `Static AST & dependency map for ${name}.`,
    });
    return;
  }

  const defaultRepos = [
    {
      id: "repomap",
      name: "ArmanX-Labs/RepoMap",
      repoUrl: "https://github.com/ArmanX-Labs/RepoMap",
      localPath: ROOT_DIR,
      description:
        "Visual codebase architecture explorer turning GitHub repositories into interactive AST dependency graphs and impact maps.",
    },
  ];

  for (const repo of defaultRepos) {
    await buildOne(repo);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
