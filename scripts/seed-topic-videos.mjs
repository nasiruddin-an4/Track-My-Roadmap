/*
 * Adds the recommended YouTube videos in content/roadmaps/videos.json to the topic_resources table.
 *
 *   node --env-file=.env scripts/seed-topic-videos.mjs           # preview: counts only, writes nothing
 *   node --env-file=.env scripts/seed-topic-videos.mjs --apply   # insert
 *
 * Safe to re-run: a topic that already has any video (added by hand in /admin/videos or by an earlier run)
 * is left alone, so your own picks are never duplicated or overridden.
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (server-only secret) in .env.
 */
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env, then run with --env-file=.env");
  process.exit(1);
}
const apply = process.argv.includes("--apply");
const sb = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
const data = JSON.parse(readFileSync(new URL("../content/roadmaps/videos.json", import.meta.url), "utf8"));

// topics that already have at least one video
const taken = new Set();
for (let from = 0; ; from += 1000) {
  const { data: rows, error } = await sb.from("topic_resources").select("roadmap, topic_key").range(from, from + 999);
  if (error) { console.error("Couldn't read topic_resources:", error.message); process.exit(1); }
  for (const r of rows) taken.add(r.roadmap + "|" + r.topic_key);
  if (rows.length < 1000) break;
}

const rows = [];
let skipped = 0;
for (const t of data.topics) {
  if (taken.has(t.roadmap + "|" + t.topic_key)) { skipped++; continue; }
  t.videos.forEach((v, i) => rows.push({
    roadmap: t.roadmap, topic_key: t.topic_key, kind: "video", url: v.url, title: v.title,
    channel: v.channel, thumbnail: v.thumbnail, note: v.note, position: i,
  }));
}

console.log(`${data.topics.length} topics in file · ${skipped} already have videos (left alone) · ${rows.length} videos to add`);
if (!apply) { console.log("Preview only. Run again with --apply to insert."); process.exit(0); }

let added = 0;
for (let i = 0; i < rows.length; i += 500) {
  const { error } = await sb.from("topic_resources").insert(rows.slice(i, i + 500));
  if (error) { console.error(`Stopped after ${added} rows:`, error.message); process.exit(1); }
  added += Math.min(500, rows.length - i);
  console.log(`added ${added}/${rows.length}`);
}
console.log("Done. Check coverage at /admin/videos.");
