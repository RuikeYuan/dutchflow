import crypto from "node:crypto";
import { fail, handleOptions, ok, readJsonBody, requireMethod } from "./ai.js";
import { getAuthedUser, isAdminEmail, requireAdmin } from "./auth.js";
import { countProfiles, fetchAuthUserById, fetchRegistrationStats } from "./stats.js";

export async function handleAdminStats(request, response) {
  if (handleOptions(request, response) || !requireMethod(request, response, "GET")) return;

  try {
    const url = new URL(request.url, "http://localhost");
    if (url.searchParams.get("check") === "1") {
      const user = await getAuthedUser(request);
      ok(response, { isAdmin: Boolean(user && isAdminEmail(user.email)) });
      return;
    }

    const admin = await requireAdmin(request, response);
    if (!admin) return;

    const daysParam = Number(url.searchParams.get("days") ?? 14);
    const days = Number.isFinite(daysParam) ? Math.min(Math.max(Math.round(daysParam), 7), 90) : 14;
    const stats = await fetchRegistrationStats({ days, recentLimit: 20 });
    ok(response, stats);
  } catch (error) {
    fail(response, error, "Failed to load registration stats");
  }
}

function timingSafeMatch(actual, expected) {
  if (!actual || !expected) return false;
  const a = Buffer.from(actual, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function isWebhookAuthorized(request) {
  const secret = process.env.SIGNUP_WEBHOOK_SECRET ?? "";
  if (!secret) return false;

  const headerSecret = request.headers["x-webhook-secret"];
  if (typeof headerSecret === "string" && timingSafeMatch(headerSecret.trim(), secret)) {
    return true;
  }

  const authHeader = request.headers.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    return timingSafeMatch(authHeader.slice(7).trim(), secret);
  }

  return false;
}

async function sendDiscord(content) {
  const webhookUrl = process.env.DISCORD_SIGNUP_WEBHOOK_URL ?? process.env.DISCORD_WEBHOOK_URL;
  if (!webhookUrl) return false;

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      content,
      allowed_mentions: { parse: [] }
    })
  });

  if (!response.ok) {
    throw new Error(`Discord webhook failed: ${response.status}`);
  }
  return true;
}

async function sendTelegram(text) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!botToken || !chatId) return false;

  const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true
    })
  });

  const data = await response.json();
  if (!response.ok || !data.ok) {
    throw new Error(`Telegram webhook failed: ${response.status}`);
  }
  return true;
}

export async function handleSignupWebhook(request, response) {
  if (request.method !== "POST") {
    response.statusCode = 405;
    response.end("Method not allowed");
    return;
  }

  if (!isWebhookAuthorized(request)) {
    response.statusCode = 401;
    response.end("Unauthorized");
    return;
  }

  try {
    const payload = await readJsonBody(request);
    if (payload.type && payload.type !== "INSERT") {
      ok(response, { ignored: true, reason: `event type ${payload.type}` });
      return;
    }

    const record = payload.record ?? {};
    const userId = String(record.id ?? "").trim();
    if (!userId) {
      response.statusCode = 400;
      response.end("Missing record.id");
      return;
    }

    const [authUser, totalUsers] = await Promise.all([
      fetchAuthUserById(userId).catch(() => null),
      countProfiles().catch(() => null)
    ]);

    const email = authUser?.email ?? record.email ?? "(unknown email)";
    const provider = String(
      authUser?.app_metadata?.provider ?? authUser?.identities?.[0]?.provider ?? "email"
    );
    const createdAt = authUser?.created_at ?? record.created_at ?? new Date().toISOString();
    const countLabel = typeof totalUsers === "number" ? ` (#${totalUsers})` : "";

    const message = [
      `🎉 Dutch Flow 新用户注册${countLabel}`,
      `• 邮箱: ${email}`,
      `• 方式: ${provider}`,
      `• 时间: ${createdAt}`
    ].join("\n");

    const results = await Promise.allSettled([sendDiscord(message), sendTelegram(message)]);
    const delivered = {
      discord: results[0].status === "fulfilled" && results[0].value,
      telegram: results[1].status === "fulfilled" && results[1].value
    };

    const errors = results
      .filter((r) => r.status === "rejected")
      .map((r) => (r.reason instanceof Error ? r.reason.message : String(r.reason)));

    if (!delivered.discord && !delivered.telegram && errors.length > 0) {
      throw new Error(errors.join("; "));
    }

    ok(response, { ok: true, delivered, totalUsers, errors: errors.length ? errors : undefined });
  } catch (error) {
    fail(response, error, "Signup webhook handling failed");
  }
}
