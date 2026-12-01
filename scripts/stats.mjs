import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { fetchRegistrationStats } from "../api/_lib/stats.js";
import { loadEnvLocal } from "./_lib/news-feeds.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, "..");

loadEnvLocal(rootDir);

const asJson = process.argv.includes("--json");
const daysArg = process.argv.find((arg) => arg.startsWith("--days="))?.split("=")[1];
const limitArg = process.argv.find((arg) => arg.startsWith("--limit="))?.split("=")[1];

const days = daysArg ? Math.min(Math.max(Number(daysArg) || 14, 1), 90) : 14;
const recentLimit = limitArg ? Math.min(Math.max(Number(limitArg) || 10, 1), 100) : 10;

function formatDate(iso) {
  if (!iso) return "-";
  return iso.replace("T", " ").slice(0, 16) + "Z";
}

function renderBar(count, maxCount, width = 24) {
  if (count <= 0 || maxCount <= 0) return "";
  const len = Math.max(1, Math.round((count / maxCount) * width));
  return "█".repeat(len);
}

async function main() {
  const stats = await fetchRegistrationStats({ days, recentLimit });

  if (asJson) {
    console.log(JSON.stringify(stats, null, 2));
    return;
  }

  const s = stats.summary;
  console.log(`\nDutch Flow — Registration & Growth Stats (${formatDate(stats.generatedAt)})`);
  console.log("=".repeat(64));
  console.log(`Total registered users : ${s.totalUsers} (confirmed: ${s.confirmedUsers})`);
  console.log(`New signups            : today ${s.todaySignups} | 7d ${s.last7dSignups} | 30d ${s.last30dSignups}`);
  console.log(`Active / Synced        : signed in 7d ${s.activeLast7d} | synced total ${s.syncedUsers} (7d ${s.syncedLast7d})`);
  console.log(
    `Premium / Trial        : premium ${s.premiumUsers} (active ${s.activePaidUsers}, trialing ${s.trialingUsers}) | conversion ${s.conversionRate}%`
  );

  const providerLine = Object.entries(stats.providers)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => `${name}: ${count}`)
    .join(" | ");
  if (providerLine) {
    console.log(`Auth providers         : ${providerLine}`);
  }

  console.log(`\nDaily Signups (last ${days} days, UTC)`);
  console.log("-".repeat(64));
  const maxDaily = Math.max(1, ...stats.dailySignups.map((d) => d.count));
  for (const row of stats.dailySignups) {
    const bar = renderBar(row.count, maxDaily);
    console.log(`${row.date}  ${String(row.count).padStart(4)}  ${bar}`);
  }

  if (stats.recentUsers.length > 0) {
    console.log(`\nLatest ${stats.recentUsers.length} Registered Users`);
    console.log("-".repeat(64));
    for (const user of stats.recentUsers) {
      const badge = user.isPremium
        ? user.subscriptionStatus === "trialing"
          ? "[trial]"
          : "[premium]"
        : "[free]";
      const synced = user.hasSynced ? "synced" : "local";
      console.log(
        `${formatDate(user.createdAt)}  ${user.provider.padEnd(7)} ${badge.padEnd(9)} ${synced.padEnd(6)} ${user.email || user.id}`
      );
    }
  }
  console.log("");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
