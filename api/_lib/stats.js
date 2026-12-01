function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? "").replace(/\/$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!url || !serviceRoleKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }
  return { url, serviceRoleKey };
}

function serviceHeaders(serviceRoleKey, extra = {}) {
  return {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    ...extra
  };
}

async function fetchRestTablePaged(url, serviceRoleKey, pathAndQuery) {
  const pageSize = 1000;
  const rows = [];

  for (let offset = 0; ; offset += pageSize) {
    const response = await fetch(`${url}/rest/v1/${pathAndQuery}`, {
      headers: serviceHeaders(serviceRoleKey, {
        Range: `${offset}-${offset + pageSize - 1}`,
        "Range-Unit": "items"
      })
    });

    if (response.status === 416) break;
    if (!response.ok) {
      throw new Error(`Supabase REST query failed (${response.status}): ${await response.text()}`);
    }

    const batch = await response.json();
    if (!Array.isArray(batch) || batch.length === 0) break;
    rows.push(...batch);
    if (batch.length < pageSize) break;
  }

  return rows;
}

async function listAllAuthUsers(url, serviceRoleKey) {
  const perPage = 1000;
  const users = [];

  for (let page = 1; ; page += 1) {
    const response = await fetch(`${url}/auth/v1/admin/users?page=${page}&per_page=${perPage}`, {
      headers: serviceHeaders(serviceRoleKey)
    });

    if (!response.ok) {
      throw new Error(`Supabase Auth Admin API failed (${response.status}): ${await response.text()}`);
    }

    const data = await response.json();
    const batch = Array.isArray(data?.users) ? data.users : Array.isArray(data) ? data : [];
    if (batch.length === 0) break;
    users.push(...batch);
    if (batch.length < perPage) break;
  }

  return users;
}

export async function fetchAuthUserById(userId) {
  const { url, serviceRoleKey } = getSupabaseConfig();
  const response = await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
    headers: serviceHeaders(serviceRoleKey)
  });
  if (!response.ok) return null;
  return response.json();
}

export async function countProfiles() {
  const { url, serviceRoleKey } = getSupabaseConfig();
  const response = await fetch(`${url}/rest/v1/profiles?select=id`, {
    method: "HEAD",
    headers: serviceHeaders(serviceRoleKey, { Prefer: "count=exact" })
  });
  if (!response.ok) return null;
  const contentRange = response.headers.get("content-range") ?? "";
  const totalPart = contentRange.split("/")[1];
  const parsed = Number(totalPart);
  return Number.isFinite(parsed) ? parsed : null;
}

function utcDayKey(date) {
  return date.toISOString().slice(0, 10);
}

export async function fetchRegistrationStats({ days = 14, recentLimit = 20 } = {}) {
  const { url, serviceRoleKey } = getSupabaseConfig();

  const [authUsers, profiles, syncRows] = await Promise.all([
    listAllAuthUsers(url, serviceRoleKey),
    fetchRestTablePaged(
      url,
      serviceRoleKey,
      "profiles?select=id,is_premium,subscription_status,created_at,trial_end,current_period_end"
    ).catch(() => []),
    fetchRestTablePaged(url, serviceRoleKey, "sync_data?select=user_id,updated_at").catch(() => [])
  ]);

  const profileById = new Map(profiles.map((row) => [row.id, row]));
  const syncById = new Map(syncRows.map((row) => [row.user_id, row]));

  const now = new Date();
  const nowMs = now.getTime();
  const todayUtcStartMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const sevenDaysAgoMs = nowMs - 7 * 24 * 60 * 60 * 1000;
  const thirtyDaysAgoMs = nowMs - 30 * 24 * 60 * 60 * 1000;

  const dailyBuckets = new Map();
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(todayUtcStartMs - i * 24 * 60 * 60 * 1000);
    dailyBuckets.set(utcDayKey(d), 0);
  }

  let confirmedUsers = 0;
  let todaySignups = 0;
  let last7dSignups = 0;
  let last30dSignups = 0;
  let activeLast7d = 0;
  const providers = {};

  const normalizedUsers = authUsers.map((user) => {
    const createdAt = user.created_at ?? null;
    const createdMs = createdAt ? Date.parse(createdAt) : 0;
    const lastSignInAt = user.last_sign_in_at ?? null;
    const lastSignInMs = lastSignInAt ? Date.parse(lastSignInAt) : 0;
    const confirmed = Boolean(user.email_confirmed_at || user.confirmed_at);
    const provider =
      String(user.app_metadata?.provider ?? user.identities?.[0]?.provider ?? "email").toLowerCase();
    const profile = profileById.get(user.id);
    const syncRow = syncById.get(user.id);

    if (confirmed) confirmedUsers += 1;
    if (createdMs >= todayUtcStartMs) todaySignups += 1;
    if (createdMs >= sevenDaysAgoMs) last7dSignups += 1;
    if (createdMs >= thirtyDaysAgoMs) last30dSignups += 1;
    if (lastSignInMs >= sevenDaysAgoMs) activeLast7d += 1;

    providers[provider] = (providers[provider] ?? 0) + 1;

    if (createdMs > 0) {
      const dayKey = utcDayKey(new Date(createdMs));
      if (dailyBuckets.has(dayKey)) {
        dailyBuckets.set(dayKey, (dailyBuckets.get(dayKey) ?? 0) + 1);
      }
    }

    return {
      id: user.id,
      email: user.email ?? "",
      provider,
      createdAt,
      lastSignInAt,
      confirmed,
      isPremium: Boolean(profile?.is_premium),
      subscriptionStatus: profile?.subscription_status ?? null,
      hasSynced: Boolean(syncRow)
    };
  });

  normalizedUsers.sort((a, b) => Date.parse(b.createdAt ?? "0") - Date.parse(a.createdAt ?? "0"));

  let premiumUsers = 0;
  let trialingUsers = 0;
  let activePaidUsers = 0;
  for (const profile of profiles) {
    if (profile.is_premium) premiumUsers += 1;
    if (profile.subscription_status === "trialing") trialingUsers += 1;
    if (profile.subscription_status === "active") activePaidUsers += 1;
  }

  let syncedLast7d = 0;
  for (const row of syncRows) {
    if (row.updated_at && Date.parse(row.updated_at) >= sevenDaysAgoMs) {
      syncedLast7d += 1;
    }
  }

  const totalUsers = authUsers.length;
  const conversionRate = totalUsers > 0 ? Number(((premiumUsers / totalUsers) * 100).toFixed(1)) : 0;

  return {
    generatedAt: now.toISOString(),
    summary: {
      totalUsers,
      confirmedUsers,
      todaySignups,
      last7dSignups,
      last30dSignups,
      activeLast7d,
      syncedUsers: syncRows.length,
      syncedLast7d,
      premiumUsers,
      trialingUsers,
      activePaidUsers,
      conversionRate
    },
    providers,
    dailySignups: Array.from(dailyBuckets.entries()).map(([date, count]) => ({ date, count })),
    recentUsers: normalizedUsers.slice(0, recentLimit)
  };
}
