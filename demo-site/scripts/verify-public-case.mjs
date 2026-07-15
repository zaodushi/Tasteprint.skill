import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const siteRoot = path.resolve(import.meta.dirname, "..");
const dataPath = path.resolve(siteRoot, process.argv[2] ?? "src/data/generated/standing-desk-case.public.json");
const schemaPath = path.resolve(siteRoot, "case-export/public-case.schema.json");

const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const ajv = new Ajv2020({ allErrors: true, strict: true });
addFormats(ajv);
const validate = ajv.compile(schema);

if (!validate(data)) {
  for (const error of validate.errors ?? []) {
    console.error(`${error.instancePath || "/"} ${error.message}`);
  }
  process.exit(1);
}

const nodeIds = new Set([
  ...data.evidence.map(({ id }) => id),
  ...data.priors.map(({ id }) => id),
  ...data.hypotheses.map(({ id }) => id),
  ...data.candidates.map(({ id }) => id),
]);
for (const edge of data.edges) {
  if (!nodeIds.has(edge.fromId) || !nodeIds.has(edge.toId)) {
    console.error(`Unresolved edge: ${edge.id}`);
    process.exit(1);
  }
}

console.log(`Validated ${data.caseId} against schema ${data.schemaVersion}.`);
