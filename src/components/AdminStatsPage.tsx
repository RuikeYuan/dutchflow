import { BarChart3, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

type AdminStatsResponse = {
  generatedAt: string;
  summary: {
    totalUsers: number;
    confirmedUsers: number;
    todaySignups: number;
    last7dSignups: number;
    last30dSignups: number;
    activeLast7d: number;
    syncedUsers: number;
    syncedLast7d: number;
    premiumUsers: number;
    trialingUsers: number;
    activePaidUsers: number;
    conversionRate: number;
  };
  providers: Record<string, number>;
  dailySignups: Array<{ date: string; count: number }>;
  recentUsers: Array<{
    id: string;
    email: string;
    provider: string;
    createdAt: string | null;
    lastSignInAt: string | null;
    confirmed: boolean;
    isPremium: boolean;
    subscriptionStatus: string | null;
    hasSynced: boolean;
  }>;
};

type AdminLanguage = "zh" | "en" | "nl" | "es" | "de";

const copyByLang: Record<
  AdminLanguage,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    refresh: string;
    refreshing: string;
    days14: string;
    days30: string;
    updatedAt: (time: string) => string;
    loadError: string;
    totalUsers: string;
    confirmed: (n: number) => string;
    todaySignups: string;
    last7d: string;
    last30d: string;
    active7d: string;
    syncedUsers: string;
    synced7d: (n: number) => string;
    premiumUsers: string;
    premiumDetail: (paid: number, trial: number) => string;
    conversionRate: string;
    dailyTitle: (days: number) => string;
    providersTitle: string;
    recentTitle: string;
    colEmail: string;
    colProvider: string;
    colPlan: string;
    colSync: string;
    colCreated: string;
    colLastLogin: string;
    planPremium: string;
    planTrial: string;
    planFree: string;
    syncYes: string;
    syncNo: string;
    emptyUsers: string;
  }
> = {
  zh: {
    eyebrow: "管理员看板",
    title: "注册与增长统计",
    subtitle: "实时读取 Supabase Auth、会员状态与云端同步数据（仅管理员邮箱可见）。",
    refresh: "刷新数据",
    refreshing: "加载中…",
    days14: "近 14 天",
    days30: "近 30 天",
    updatedAt: (time) => `更新于 ${time}`,
    loadError: "读取统计数据失败，请检查 SUPABASE_SERVICE_ROLE_KEY 与 ADMIN_EMAILS 配置。",
    totalUsers: "累计注册人数",
    confirmed: (n) => `已验证邮箱 ${n}`,
    todaySignups: "今日新增 (UTC)",
    last7d: "近 7 天新增",
    last30d: "近 30 天新增",
    active7d: "近 7 天活跃登录",
    syncedUsers: "云端同步用户",
    synced7d: (n) => `近 7 天同步 ${n}`,
    premiumUsers: "会员（含试用）",
    premiumDetail: (paid, trial) => `付费 ${paid} · 试用 ${trial}`,
    conversionRate: "会员转化率",
    dailyTitle: (days) => `最近 ${days} 天每日新增注册（UTC）`,
    providersTitle: "注册方式分布",
    recentTitle: "最新注册用户（前 20 位）",
    colEmail: "邮箱",
    colProvider: "方式",
    colPlan: "会员",
    colSync: "同步",
    colCreated: "注册时间",
    colLastLogin: "最近登录",
    planPremium: "付费",
    planTrial: "试用",
    planFree: "免费",
    syncYes: "已同步",
    syncNo: "未同步",
    emptyUsers: "暂无注册用户"
  },
  en: {
    eyebrow: "Admin Dashboard",
    title: "Signups & Growth Stats",
    subtitle: "Live stats from Supabase Auth, profiles, and cloud sync (visible to admin emails only).",
    refresh: "Refresh",
    refreshing: "Loading...",
    days14: "Last 14d",
    days30: "Last 30d",
    updatedAt: (time) => `Updated ${time}`,
    loadError: "Failed to load stats. Check SUPABASE_SERVICE_ROLE_KEY and ADMIN_EMAILS.",
    totalUsers: "Total Registered",
    confirmed: (n) => `${n} confirmed`,
    todaySignups: "Today (UTC)",
    last7d: "Last 7 Days",
    last30d: "Last 30 Days",
    active7d: "Active (7d login)",
    syncedUsers: "Cloud Synced",
    synced7d: (n) => `${n} synced in 7d`,
    premiumUsers: "Premium / Trial",
    premiumDetail: (paid, trial) => `${paid} paid · ${trial} trialing`,
    conversionRate: "Conversion Rate",
    dailyTitle: (days) => `Daily Signups (last ${days} days, UTC)`,
    providersTitle: "Sign-up Providers",
    recentTitle: "Latest Registered Users (20)",
    colEmail: "Email",
    colProvider: "Provider",
    colPlan: "Plan",
    colSync: "Sync",
    colCreated: "Signed Up",
    colLastLogin: "Last Sign-In",
    planPremium: "Paid",
    planTrial: "Trial",
    planFree: "Free",
    syncYes: "Synced",
    syncNo: "Local",
    emptyUsers: "No registered users yet."
  },
  nl: {
    eyebrow: "Beheerdashboard",
    title: "Registraties & Groei",
    subtitle: "Live cijfers uit Supabase Auth, profielen en cloudsync (alleen voor beheerders).",
    refresh: "Vernieuwen",
    refreshing: "Laden...",
    days14: "14 dagen",
    days30: "30 dagen",
    updatedAt: (time) => `Bijgewerkt ${time}`,
    loadError: "Statistieken laden mislukt. Controleer SUPABASE_SERVICE_ROLE_KEY en ADMIN_EMAILS.",
    totalUsers: "Totaal geregistreerd",
    confirmed: (n) => `${n} bevestigd`,
    todaySignups: "Vandaag (UTC)",
    last7d: "Laatste 7 dagen",
    last30d: "Laatste 30 dagen",
    active7d: "Actief (7d login)",
    syncedUsers: "Cloudsync gebruikers",
    synced7d: (n) => `${n} in laatste 7d`,
    premiumUsers: "Premium / Proef",
    premiumDetail: (paid, trial) => `${paid} betaald · ${trial} proef`,
    conversionRate: "Conversie",
    dailyTitle: (days) => `Dagelijkse registraties (${days} dagen, UTC)`,
    providersTitle: "Aanmeldmethoden",
    recentTitle: "Nieuwste gebruikers (20)",
    colEmail: "E-mail",
    colProvider: "Methode",
    colPlan: "Plan",
    colSync: "Sync",
    colCreated: "Geregistreerd",
    colLastLogin: "Laatste login",
    planPremium: "Betaald",
    planTrial: "Proef",
    planFree: "Gratis",
    syncYes: "Gesynct",
    syncNo: "Lokaal",
    emptyUsers: "Nog geen geregistreerde gebruikers."
  },
  es: {
    eyebrow: "Panel de administración",
    title: "Registros y crecimiento",
    subtitle: "Datos en vivo desde Supabase Auth, perfiles y sincronización (solo administradores).",
    refresh: "Actualizar",
    refreshing: "Cargando...",
    days14: "14 días",
    days30: "30 días",
    updatedAt: (time) => `Actualizado ${time}`,
    loadError: "No se pudieron cargar las estadísticas. Revisa SUPABASE_SERVICE_ROLE_KEY y ADMIN_EMAILS.",
    totalUsers: "Usuarios registrados",
    confirmed: (n) => `${n} confirmados`,
    todaySignups: "Hoy (UTC)",
    last7d: "Últimos 7 días",
    last30d: "Últimos 30 días",
    active7d: "Activos (7d)",
    syncedUsers: "Con sincronización",
    synced7d: (n) => `${n} en últimos 7d`,
    premiumUsers: "Premium / Prueba",
    premiumDetail: (paid, trial) => `${paid} pago · ${trial} prueba`,
    conversionRate: "Conversión",
    dailyTitle: (days) => `Registros diarios (${days} días, UTC)`,
    providersTitle: "Métodos de registro",
    recentTitle: "Últimos usuarios registrados (20)",
    colEmail: "Correo",
    colProvider: "Método",
    colPlan: "Plan",
    colSync: "Sync",
    colCreated: "Registro",
    colLastLogin: "Último acceso",
    planPremium: "Pago",
    planTrial: "Prueba",
    planFree: "Gratis",
    syncYes: "Sí",
    syncNo: "Local",
    emptyUsers: "Todavía no hay usuarios registrados."
  },
  de: {
    eyebrow: "Admin-Dashboard",
    title: "Registrierungen & Wachstum",
    subtitle: "Live-Daten aus Supabase Auth, Profilen und Cloud-Sync (nur für Admin-E-Mails sichtbar).",
    refresh: "Aktualisieren",
    refreshing: "Lädt...",
    days14: "14 Tage",
    days30: "30 Tage",
    updatedAt: (time) => `Aktualisiert ${time}`,
    loadError: "Statistiken konnten nicht geladen werden. Prüfe SUPABASE_SERVICE_ROLE_KEY und ADMIN_EMAILS.",
    totalUsers: "Registrierte Nutzer",
    confirmed: (n) => `${n} bestätigt`,
    todaySignups: "Heute (UTC)",
    last7d: "Letzte 7 Tage",
    last30d: "Letzte 30 Tage",
    active7d: "Aktiv (7T Login)",
    syncedUsers: "Cloud-Sync Nutzer",
    synced7d: (n) => `${n} in letzten 7T`,
    premiumUsers: "Premium / Test",
    premiumDetail: (paid, trial) => `${paid} bezahlt · ${trial} Test`,
    conversionRate: "Konversionsrate",
    dailyTitle: (days) => `Tägliche Registrierungen (${days} Tage, UTC)`,
    providersTitle: "Anmeldearten",
    recentTitle: "Neueste Nutzer (20)",
    colEmail: "E-Mail",
    colProvider: "Methode",
    colPlan: "Tarif",
    colSync: "Sync",
    colCreated: "Registriert",
    colLastLogin: "Letzter Login",
    planPremium: "Bezahlt",
    planTrial: "Test",
    planFree: "Gratis",
    syncYes: "Aktiv",
    syncNo: "Lokal",
    emptyUsers: "Noch keine registrierten Nutzer."
  }
};

function formatDateTime(iso: string | null) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return iso.slice(0, 16);
  }
}

export function AdminStatsPage({
  language,
  apiUrl,
  authHeaders
}: {
  language: AdminLanguage;
  apiUrl: (path: string) => string;
  authHeaders: () => Record<string, string>;
}) {
  const c = copyByLang[language] ?? copyByLang.en;
  const [days, setDays] = useState<14 | 30>(14);
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(apiUrl(`/api/admin-stats?days=${days}`), {
        headers: { ...authHeaders() }
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = (await response.json()) as AdminStatsResponse;
      setStats(data);
    } catch {
      setError(c.loadError);
    } finally {
      setLoading(false);
    }
  }, [apiUrl, authHeaders, c.loadError, days]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const maxDaily = stats ? Math.max(1, ...stats.dailySignups.map((d) => d.count)) : 1;

  return (
    <section className="admin-page">
      <div className="admin-head">
        <div>
          <span className="method-eyebrow">
            <BarChart3 size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
            {c.eyebrow}
          </span>
          <h2>{c.title}</h2>
          <p>{c.subtitle}</p>
        </div>

        <div className="admin-controls">
          <div className="study-book-switch admin-days-switch" role="group">
            <button type="button" className={days === 14 ? "active" : ""} onClick={() => setDays(14)}>
              {c.days14}
            </button>
            <button type="button" className={days === 30 ? "active" : ""} onClick={() => setDays(30)}>
              {c.days30}
            </button>
          </div>
          <button type="button" className="mini-button" onClick={() => void loadStats()} disabled={loading}>
            <RefreshCw size={15} className={loading ? "spin" : ""} />
            <span>{loading ? c.refreshing : c.refresh}</span>
          </button>
        </div>
      </div>

      {stats ? <p className="admin-updated">{c.updatedAt(formatDateTime(stats.generatedAt))}</p> : null}
      {error ? <p className="ai-status">{error}</p> : null}

      {stats ? (
        <>
          <div className="admin-kpi-grid">
            <article className="admin-kpi-card highlight">
              <span>{c.totalUsers}</span>
              <strong>{stats.summary.totalUsers}</strong>
              <small>{c.confirmed(stats.summary.confirmedUsers)}</small>
            </article>
            <article className="admin-kpi-card">
              <span>{c.todaySignups}</span>
              <strong>{stats.summary.todaySignups}</strong>
            </article>
            <article className="admin-kpi-card">
              <span>{c.last7d}</span>
              <strong>{stats.summary.last7dSignups}</strong>
            </article>
            <article className="admin-kpi-card">
              <span>{c.last30d}</span>
              <strong>{stats.summary.last30dSignups}</strong>
            </article>
            <article className="admin-kpi-card">
              <span>{c.active7d}</span>
              <strong>{stats.summary.activeLast7d}</strong>
            </article>
            <article className="admin-kpi-card">
              <span>{c.syncedUsers}</span>
              <strong>{stats.summary.syncedUsers}</strong>
              <small>{c.synced7d(stats.summary.syncedLast7d)}</small>
            </article>
            <article className="admin-kpi-card">
              <span>{c.premiumUsers}</span>
              <strong>{stats.summary.premiumUsers}</strong>
              <small>{c.premiumDetail(stats.summary.activePaidUsers, stats.summary.trialingUsers)}</small>
            </article>
            <article className="admin-kpi-card">
              <span>{c.conversionRate}</span>
              <strong>{stats.summary.conversionRate}%</strong>
            </article>
          </div>

          <div className="admin-panel">
            <h3>{c.dailyTitle(days)}</h3>
            <div className="admin-chart" role="img" aria-label={c.dailyTitle(days)}>
              {stats.dailySignups.map((day) => {
                const pct = day.count > 0 ? Math.max(6, Math.round((day.count / maxDaily) * 100)) : 2;
                return (
                  <div className="admin-bar-col" key={day.date} title={`${day.date}: ${day.count}`}>
                    <span className="admin-bar-count">{day.count > 0 ? day.count : ""}</span>
                    <div className="admin-bar-track">
                      <div className={`admin-bar-fill ${day.count === 0 ? "empty" : ""}`} style={{ height: `${pct}%` }} />
                    </div>
                    <span className="admin-bar-date">{day.date.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="admin-panel">
            <h3>{c.providersTitle}</h3>
            <div className="admin-providers">
              {Object.entries(stats.providers)
                .sort((a, b) => b[1] - a[1])
                .map(([provider, count]) => (
                  <span className="admin-provider-pill" key={provider}>
                    <strong>{provider}</strong>
                    <span>{count}</span>
                  </span>
                ))}
            </div>
          </div>

          <div className="admin-panel">
            <h3>{c.recentTitle}</h3>
            {stats.recentUsers.length === 0 ? (
              <p className="recognized muted">{c.emptyUsers}</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>{c.colEmail}</th>
                      <th>{c.colProvider}</th>
                      <th>{c.colPlan}</th>
                      <th>{c.colSync}</th>
                      <th>{c.colCreated}</th>
                      <th>{c.colLastLogin}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recentUsers.map((row) => {
                      const planLabel = row.isPremium
                        ? row.subscriptionStatus === "trialing"
                          ? c.planTrial
                          : c.planPremium
                        : c.planFree;
                      return (
                        <tr key={row.id}>
                          <td>{row.email || row.id}</td>
                          <td>{row.provider}</td>
                          <td>
                            <span className={row.isPremium ? "auth-premium-badge" : "pricing-current-badge"}>
                              {planLabel}
                            </span>
                          </td>
                          <td>{row.hasSynced ? c.syncYes : c.syncNo}</td>
                          <td>{formatDateTime(row.createdAt)}</td>
                          <td>{formatDateTime(row.lastSignInAt)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </section>
  );
}
