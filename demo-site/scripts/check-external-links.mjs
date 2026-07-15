import { access, readFile } from "node:fs/promises";
import path from "node:path";

const siteRoot = path.resolve(import.meta.dirname, "..");
const casePath = path.join(siteRoot, "src/data/generated/standing-desk-case.public.json");
const caseData = JSON.parse(await readFile(casePath, "utf8"));
const networkCheck = process.argv.includes("--network");

function assertSafeUrl(value, kind) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) {
    throw new Error(`${kind} URL is not canonical HTTPS: ${value}`);
  }
  if (kind === "Amazon") {
    if (url.hostname !== "www.amazon.com" || !/\/dp\/[A-Z0-9]{10}$/.test(url.pathname)) {
      throw new Error(`Amazon URL is not a canonical product path: ${value}`);
    }
  } else if (url.hostname !== "github.com") {
    throw new Error(`${kind} URL must use github.com: ${value}`);
  }
}

for (const candidate of caseData.candidates) assertSafeUrl(candidate.amazonUrl, "Amazon");
assertSafeUrl(caseData.resources.repositoryUrl, "Repository");
if (!/^media\/[A-Za-z0-9._/-]+\.mp4$/.test(caseData.resources.videoUrl)) {
  throw new Error(`Video must be an approved local MP4: ${caseData.resources.videoUrl}`);
}
if (!/^media\/[A-Za-z0-9._/-]+\.(?:jpg|png|webp|avif)$/.test(caseData.resources.videoPosterPath)) {
  throw new Error(`Video poster path is invalid: ${caseData.resources.videoPosterPath}`);
}
if (!/^media\/[A-Za-z0-9._/-]+\.vtt$/.test(caseData.resources.captionsPath)) {
  throw new Error(`Caption path is invalid: ${caseData.resources.captionsPath}`);
}
await access(path.join(siteRoot, "public", caseData.resources.videoUrl));
await access(path.join(siteRoot, "public", caseData.resources.videoPosterPath));
await access(path.join(siteRoot, "public", caseData.resources.captionsPath));

if (networkCheck) {
  for (const [label, value] of [["Repository", caseData.resources.repositoryUrl]]) {
    const response = await fetch(value, {
      method: "HEAD",
      redirect: "follow",
      signal: AbortSignal.timeout(15_000),
      headers: { "user-agent": "tasteprint-demo-link-check/1.0" },
    });
    if (!response.ok) throw new Error(`${label} link returned HTTP ${response.status}`);
  }
}

console.log(`External link check passed (${caseData.candidates.length} Amazon syntax checks, local video assets${networkCheck ? ", 1 live GitHub check" : ""}).`);
