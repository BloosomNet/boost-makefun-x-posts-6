// Sixteenth of December edition: four X posts boosting @makefunai.
// Two are quotes carrying original text cards (token launch radar winners,
// farming game bounty); two are direct replies (Shelf-Made Tycoon,
// WalletFeed). Each target post was liked before answering it, and every
// answer carries make.fun or @makefunai with its own play code.
// Node 22 standard library only, no network. The program checks the list
// in POSTS.json, writes a copy plus a small summary to the output folder,
// and prints one line per post. Local run:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type PostRef = { handle: string; id: bigint; url: string };

const ADDRESS = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/(\d+)$/;

function fail(message: string): never {
  console.error(`boost entry refused: ${message}`);
  process.exit(1);
}

function parsePosts(raw: string): PostRef[] {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    fail("POSTS.json is not valid JSON");
  }
  const list = (data as { posts?: unknown }).posts;
  if (!Array.isArray(list)) fail("POSTS.json needs a posts array");
  if (list.length < 1 || list.length > 4) fail("list 1 to 4 posts, no more");
  return list.map((entry) => {
    if (typeof entry !== "string") fail("every post must be an address string");
    const match = ADDRESS.exec(entry);
    if (!match) fail(`not an x.com post address: ${entry}`);
    return { handle: match[1], id: BigInt(match[2]), url: entry };
  });
}

function checkList(posts: PostRef[]): void {
  const handles = [...new Set(posts.map((post) => post.handle.toLowerCase()))];
  if (handles.length !== 1) fail("all four posts must share one X account");
  if (handles[0] === "makefunai") fail("the boosting account is never @makefunai itself");
  const seen = new Set<string>();
  for (const post of posts) {
    const key = post.id.toString();
    if (seen.has(key)) fail(`post ${key} is listed twice`);
    seen.add(key);
  }
  for (let i = 1; i < posts.length; i++) {
    if (posts[i].id <= posts[i - 1].id) fail("keep the list oldest first");
  }
}

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const posts = parsePosts(readFileSync(join(botDir, "POSTS.json"), "utf8"));
checkList(posts);

mkdirSync(outputDir, { recursive: true });
const payload = JSON.stringify({ posts: posts.map((post) => post.url) }) + "\n";
writeFileSync(join(outputDir, "POSTS.json"), payload);
const summary = {
  account: posts[0].handle,
  count: posts.length,
  firstPostId: posts[0].id.toString(),
  lastPostId: posts[posts.length - 1].id.toString(),
  // X ids grow with time, so the span shows the four answers were made in
  // one sitting rather than gathered across editions.
  idSpan: (posts[posts.length - 1].id - posts[0].id).toString(),
};
writeFileSync(join(outputDir, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
console.log(`boost entry ready: ${summary.count} posts from @${summary.account}, id span ${summary.idSpan}`);
for (const post of posts) console.log(`- ${post.url}`);
