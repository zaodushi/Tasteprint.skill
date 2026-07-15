import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const siteRoot = path.resolve(import.meta.dirname, "..");
const sourceRoot = path.join(siteRoot, "src");
const prohibitedImport = /(?:from\s+|import\s*\()(["'])([^"']*(?:\.tasteprint|(?:^|\/)docs\/|\/Users\/)[^"']*)\1/g;

async function sourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const resolved = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await sourceFiles(resolved));
    else if (/\.(?:ts|tsx|js|jsx|css)$/.test(entry.name)) files.push(resolved);
  }
  return files;
}

const violations = [];
for (const file of await sourceFiles(sourceRoot)) {
  const content = await readFile(file, "utf8");
  for (const match of content.matchAll(prohibitedImport)) {
    violations.push(`${path.relative(siteRoot, file)} -> ${match[2]}`);
  }
}

if (violations.length > 0) {
  throw new Error(`Private source import detected:\n${violations.join("\n")}`);
}

console.log(`Frontend input check passed (${(await sourceFiles(sourceRoot)).length} source files).`);
