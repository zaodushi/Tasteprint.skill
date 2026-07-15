import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { gzipSync } from "node:zlib";

const dist = path.resolve(import.meta.dirname, "../dist");
const publicCaseSource = path.resolve(import.meta.dirname, "../src/data/generated/standing-desk-case.public.json");
const limits = {
  javascript: 220 * 1024,
  css: 60 * 1024,
  images: 400 * 1024,
  data: 250 * 1024,
};

function filesUnder(root) {
  return fs.readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const target = path.join(root, entry.name);
    return entry.isDirectory() ? filesUnder(target) : [target];
  });
}

const files = filesUnder(dist);
const totals = { javascript: 0, css: 0, images: 0, data: 0 };
for (const file of files) {
  const bytes = fs.readFileSync(file);
  const extension = path.extname(file).toLowerCase();
  if (extension === ".js") totals.javascript += gzipSync(bytes).byteLength;
  if (extension === ".css") totals.css += gzipSync(bytes).byteLength;
  if ([".avif", ".webp", ".png", ".jpg", ".jpeg", ".svg"].includes(extension)) {
    totals.images += bytes.byteLength;
  }
  if (file.endsWith("standing-desk-case.public.json")) totals.data += bytes.byteLength;
}
totals.data = fs.statSync(publicCaseSource).size;

let failed = false;
for (const [name, value] of Object.entries(totals)) {
  const limit = limits[name];
  const status = value <= limit ? "PASS" : "FAIL";
  console.log(`${status} ${name}: ${(value / 1024).toFixed(1)} KB / ${(limit / 1024).toFixed(0)} KB`);
  failed ||= value > limit;
}

process.exit(failed ? 1 : 0);
