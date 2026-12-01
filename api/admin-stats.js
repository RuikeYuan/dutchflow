import { fail, handleOptions, ok, requireMethod } from "./_lib/ai.js";
import { getAuthedUser, isAdminEmail, requireAdmin } from "./_lib/auth.js";
import { fetchRegistrationStats } from "./_lib/stats.js";

export default async function handler(request, response) {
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
