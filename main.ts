// Boost X entry, 16 Dec 2026 edition (Node 22+, standard library only).
// The entry is the four posts on X listed in POSTS.json: two quotes with
// original text cards (the token launch radar winners post and the farming
// game bounty post) and two direct replies under busy @makefunai pool posts
// (Shelf-Made Tycoon and WalletFeed). Every target was liked first from the
// same account, and each post carries make.fun or @makefunai plus its own
// play code in fresh words.
// This program validates POSTS.json (1-4 addresses, one account, no
// repeats, oldest first), copies it to the output directory, prints the
// list, and exits 0.
// Local check: mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const parsed = JSON.parse(readFileSync(join(botDir, "POSTS.json"), "utf8")) as { posts?: unknown };
if (!Array.isArray(parsed.posts) || parsed.posts.length < 1 || parsed.posts.length > 4) {
  console.error("POSTS.json must list 1 to 4 post addresses");
  process.exit(1);
}
for (const post of parsed.posts) {
  if (typeof post !== "string" || !/^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/.test(post)) {
    console.error(`not an X post address: ${String(post)}`);
    process.exit(1);
  }
}
const handles = new Set(parsed.posts.map((post) => String(post).split("/")[3]));
if (handles.size !== 1) {
  console.error("all posts must come from one X account");
  process.exit(1);
}
if (new Set(parsed.posts).size !== parsed.posts.length) {
  console.error("POSTS.json lists the same post twice");
  process.exit(1);
}
const ids = parsed.posts.map((post) => BigInt(String(post).split("/").at(-1) ?? "0"));
for (let i = 1; i < ids.length; i++) {
  if (ids[i] <= ids[i - 1]) {
    console.error("POSTS.json must list posts oldest first");
    process.exit(1);
  }
}
mkdirSync(outputDir, { recursive: true });
copyFileSync(join(botDir, "POSTS.json"), join(outputDir, "POSTS.json"));
console.log(`boost entry: ${parsed.posts.length} posts from @${[...handles][0]}`);
for (const post of parsed.posts) console.log(post);
