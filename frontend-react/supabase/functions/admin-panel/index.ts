import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

/* ================================================================== */
/*  CORS                                                               */
/* ================================================================== */
const ALLOWED_ORIGIN = Deno.env.get("ALLOWED_ORIGIN") || "*";

function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
  };
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders(), "Content-Type": "application/json" },
  });
}

function err(message: string, status = 400) {
  return json({ error: message }, status);
}

/* ================================================================== */
/*  JWT decode                                                         */
/* ================================================================== */
function decodeJwtPayload(token: string): Record<string, unknown> {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Invalid JWT");
  const payload = parts[1];
  const padded = payload + "=".repeat((4 - (payload.length % 4)) % 4);
  const decoded = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  return JSON.parse(decoded);
}

/* ================================================================== */
/*  Admin client                                                       */
/* ================================================================== */
function getAdminClient() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

/* ================================================================== */
/*  Role verification                                                  */
/* ================================================================== */
const OWNER_ROLES = ["owner", "main_admin"];
const ADMIN_ROLES = ["owner", "main_admin", "admin", "super_admin"];
const MOD_ROLES = [...ADMIN_ROLES, "moderator"];

const ADMIN_UUIDS: Record<string, string> = {
  "018eeeb8-80d5-40c7-b8da-a9998d58679f": "owner",
  "e5462812-787f-41df-bf24-15953a0feb16": "main_admin",
  "ab3d05e1-45e0-4191-9aa0-22a24ecf0806": "admin",
  "baa1aee8-03d9-4bd0-906e-9160bb137c17": "moderator",
};

interface AdminUser {
  id: string;
  role: string;
}

async function verifyAdminUser(
  token: string,
  adminClient: ReturnType<typeof getAdminClient>
): Promise<AdminUser | null> {
  let userId: string;
  try {
    const payload = decodeJwtPayload(token);
    userId = payload.sub as string;
    if (!userId) return null;
  } catch {
    return null;
  }

  // Check hardcoded UUIDs first
  const hardcodedRole = ADMIN_UUIDS[userId];
  if (hardcodedRole && MOD_ROLES.includes(hardcodedRole)) {
    return { id: userId, role: hardcodedRole };
  }

  // Check DB role
  const { data: profile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (profile && MOD_ROLES.includes(profile.role)) {
    return { id: userId, role: profile.role };
  }

  return null;
}

function hasRole(user: AdminUser, allowedRoles: string[]): boolean {
  return allowedRoles.includes(user.role);
}

/* ================================================================== */
/*  Audit logging helper                                               */
/* ================================================================== */
async function auditLog(
  adminClient: ReturnType<typeof getAdminClient>,
  adminId: string,
  action: string,
  targetType?: string,
  targetId?: string,
  details?: Record<string, unknown>,
  ipAddress?: string
) {
  await adminClient.from("admin_audit_logs").insert({
    admin_id: adminId,
    action,
    target_type: targetType || null,
    target_id: targetId || null,
    details: details || {},
    ip_address: ipAddress || null,
  });
}

/* ================================================================== */
/*  Action handlers                                                    */
/* ================================================================== */

// --- Dashboard ---
async function handleDashboardStats(
  adminClient: ReturnType<typeof getAdminClient>
) {
  const [
    { count: totalUsers },
    { count: totalArticles },
    { count: totalDiscussions },
    { count: activeSubs },
    { count: openReports },
    { count: pendingModeration },
    { count: pendingAds },
    { data: recentPayments },
    { data: recentUsers },
  ] = await Promise.all([
    adminClient.from("profiles").select("*", { count: "exact", head: true }),
    adminClient.from("articles").select("*", { count: "exact", head: true }).eq("moderation_status", "approved"),
    adminClient.from("discussions").select("*", { count: "exact", head: true }),
    adminClient.from("subscriptions").select("*", { count: "exact", head: true }).eq("status", "active"),
    adminClient.from("reports").select("*", { count: "exact", head: true }).eq("status", "open"),
    adminClient.from("articles").select("*", { count: "exact", head: true }).eq("moderation_status", "pending_review"),
    adminClient.from("ad_campaigns").select("*", { count: "exact", head: true }).eq("status", "pending"),
    adminClient.from("payments").select("amount, currency, status, created_at").eq("status", "succeeded").order("created_at", { ascending: false }).limit(30),
    adminClient.from("profiles").select("id, username, avatar_url, role, created_at").order("created_at", { ascending: false }).limit(5),
  ]);

  // Calculate revenue
  const totalRevenue = (recentPayments || []).reduce(
    (sum: number, p: { amount: number }) => sum + Number(p.amount),
    0
  );

  return json({
    totalUsers: totalUsers || 0,
    totalArticles: totalArticles || 0,
    totalPosts: 0,
    totalDiscussions: totalDiscussions || 0,
    activeSubscriptions: activeSubs || 0,
    openReports: openReports || 0,
    pendingModeration: pendingModeration || 0,
    pendingAds: pendingAds || 0,
    totalRevenue,
    recentUsers: recentUsers || [],
  });
}

// --- Users ---
// When realm_id is provided, list only users that have a realm_profile in that realm.
async function handleUsersList(
  adminClient: ReturnType<typeof getAdminClient>,
  params: Record<string, unknown>
) {
  const page = Number(params.page) || 1;
  const limit = Math.min(Number(params.limit) || 20, 100);
  const search = (params.search as string) || "";
  const filter = (params.filter as string) || "all";
  const realmId = params.realm_id as string | null | undefined;
  const offset = (page - 1) * limit;

  // Fetch active bans first to determine blocked status
  const { data: activeBans } = await adminClient
    .from("user_bans")
    .select("user_id, expires_at")
    .eq("is_active", true);
  const banMap = new Map((activeBans || []).map((b: any) => [b.user_id, b.expires_at]));
  const bannedUserIds = Array.from(banMap.keys());

  // Build user IDs filter for realm
  let realmUserIds: string[] | null = null;
  if (realmId) {
    const { data: rpData, error: rpError } = await adminClient
      .from("realm_profiles")
      .select("user_id")
      .eq("realm_id", realmId);
    if (rpError) return err("Failed to list realm users", 500);
    realmUserIds = (rpData || []).map((r: { user_id: string }) => r.user_id);
    if (realmUserIds.length === 0) return json({ users: [], total: 0, page, limit });
  }

  let query = adminClient
    .from("profiles")
    .select("id, username, avatar_url, role, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (realmUserIds) query = query.in("id", realmUserIds);
  if (search) query = query.ilike("username", `%${search}%`);

  // Filter by ban status using user_bans
  if (filter === "banned") {
    if (bannedUserIds.length === 0) return json({ users: [], total: 0, page, limit });
    query = query.in("id", bannedUserIds);
  } else if (filter === "active") {
    if (bannedUserIds.length > 0) query = query.not("id", "in", `(${bannedUserIds.join(",")})`);
  }

  const { data, count, error } = await query;
  if (error) return err("Failed to list users", 500);

  // Attach blocked + ban_expires_at to each user
  const users = (data || []).map((u: any) => ({
    ...u,
    blocked: banMap.has(u.id),
    ban_expires_at: banMap.get(u.id) || null,
  }));

  return json({ users, total: count || 0, page, limit });
}

async function handleUsersView(
  adminClient: ReturnType<typeof getAdminClient>,
  params: Record<string, unknown>
) {
  const userId = params.user_id as string;
  if (!userId) return err("Missing user_id");

  const [profileRes, subsRes, paymentsRes, bansRes, articlesRes, discussionsRes] =
    await Promise.all([
      adminClient.from("profiles").select("*").eq("id", userId).maybeSingle(),
      adminClient.from("subscriptions").select("*").eq("user_id", userId).maybeSingle(),
      adminClient.from("payments").select("id, amount, currency, status, billing_period, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(10),
      adminClient.from("user_bans").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(10),
      adminClient.from("articles").select("id, title, created_at, views, moderation_status").eq("author_id", userId).order("created_at", { ascending: false }).limit(10),
      adminClient.from("discussions").select("id, title, created_at, views, status").eq("author_id", userId).order("created_at", { ascending: false }).limit(10),
    ]);

  // Derive blocked status from user_bans
  const activeBan = (bansRes.data || []).find((b: any) => b.is_active);

  return json({
    profile: profileRes.data ? { ...profileRes.data, blocked: !!activeBan, ban_expires_at: activeBan?.expires_at || null } : null,
    subscription: subsRes.data,
    payments: paymentsRes.data || [],
    bans: bansRes.data || [],
    articles: articlesRes.data || [],
    posts: [],
    discussions: discussionsRes.data || [],
  });
}

async function handleUsersBan(
  adminClient: ReturnType<typeof getAdminClient>,
  admin: AdminUser,
  params: Record<string, unknown>,
  ip?: string
) {
  const userId = params.user_id as string;
  const reason = params.reason as string;
  const duration = params.duration as string; // "1h", "24h", "7d", "30d", "permanent"

  if (!userId || !reason) return err("Missing user_id or reason");
  if (userId === admin.id) return err("Cannot ban yourself");

  // Calculate ban duration for Supabase Auth
  let banDuration = "none";
  let expiresAt: string | null = null;

  if (duration === "permanent") {
    banDuration = "876000h"; // ~100 years
    expiresAt = null;
  } else if (duration === "custom") {
    const hours = Number(params.custom_hours) || 24;
    banDuration = `${hours}h`;
    expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
  } else {
    const durations: Record<string, { hours: number; label: string }> = {
      "1h": { hours: 1, label: "1h" },
      "6h": { hours: 6, label: "6h" },
      "12h": { hours: 12, label: "12h" },
      "24h": { hours: 24, label: "24h" },
      "3d": { hours: 72, label: "72h" },
      "7d": { hours: 168, label: "168h" },
      "14d": { hours: 336, label: "336h" },
      "30d": { hours: 720, label: "720h" },
      "90d": { hours: 2160, label: "2160h" },
    };
    const d = durations[duration] || durations["24h"];
    banDuration = d.label;
    expiresAt = new Date(Date.now() + d.hours * 60 * 60 * 1000).toISOString();
  }

  // Ban via Supabase Auth
  const { error: authError } = await adminClient.auth.admin.updateUserById(userId, {
    ban_duration: banDuration,
  });

  if (authError) {
    console.error("Failed to ban user via Auth:", authError);
    return err("Failed to ban user", 500);
  }

  // Record ban in user_bans table
  await adminClient.from("user_bans").insert({
    user_id: userId,
    banned_by: admin.id,
    reason,
    expires_at: expiresAt,
    is_active: true,
  });

  // Instantly terminate all user sessions via Realtime broadcast
  try {
    const channel = adminClient.channel(`session-guard:${userId}`);
    await channel.send({
      type: "broadcast",
      event: "session-revoked",
      payload: { scope: "all", reason: "banned" },
    });
    adminClient.removeChannel(channel);
  } catch (e) {
    console.error("Failed to broadcast session revocation:", e);
  }

  // Notify banned user about the ban with reason
  await adminClient.from("notifications").insert({
    user_id: userId,
    type: "user_banned",
    metadata: {
      reason,
      duration,
      expires_at: expiresAt,
      banned_by: admin.id,
    },
  });

  await auditLog(adminClient, admin.id, "user.ban", "user", userId, { reason, duration, expires_at: expiresAt }, ip);

  return json({ status: "ok", action: "banned" });
}

async function handleUsersUnban(
  adminClient: ReturnType<typeof getAdminClient>,
  admin: AdminUser,
  params: Record<string, unknown>,
  ip?: string
) {
  const userId = params.user_id as string;
  if (!userId) return err("Missing user_id");

  // Unban via Supabase Auth
  const { error: authError } = await adminClient.auth.admin.updateUserById(userId, {
    ban_duration: "none",
  });

  if (authError) {
    console.error("Failed to unban user via Auth:", authError);
    return err("Failed to unban user", 500);
  }

  // Update user_bans
  await adminClient
    .from("user_bans")
    .update({ is_active: false, unbanned_at: new Date().toISOString(), unbanned_by: admin.id })
    .eq("user_id", userId)
    .eq("is_active", true);

  await auditLog(adminClient, admin.id, "user.unban", "user", userId, {}, ip);

  return json({ status: "ok", action: "unbanned" });
}

// --- Content ---
// When realm_id is provided, filter realm-scoped content by realm; when omitted, return all (admin).
async function handleContentList(
  adminClient: ReturnType<typeof getAdminClient>,
  params: Record<string, unknown>
) {
  const contentType = (params.content_type as string) || "articles";
  const page = Number(params.page) || 1;
  const limit = Math.min(Number(params.limit) || 20, 100);
  const search = (params.search as string) || "";
  const realmId = params.realm_id as string | null | undefined;
  const offset = (page - 1) * limit;

  if (contentType === "articles") {
    let q = adminClient
      .from("articles")
      .select("id, title, author_id, created_at, views, likes_count, moderation_status, category, profiles!articles_author_id_fkey(username, avatar_url)", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (realmId) q = q.eq("realm_id", realmId);
    if (search) q = q.ilike("title", `%${search}%`);
    const { data, count, error } = await q;
    if (error) { console.error("articles error:", error); return err("Failed to list articles", 500); }
    return json({ items: data || [], total: count || 0, page, limit });
  }

  if (contentType === "discussions") {
    let q = adminClient
      .from("discussions")
      .select("id, title, author_id, created_at, views, likes_count, status, type, profiles!discussions_author_id_fkey(username, avatar_url)", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (realmId) q = q.eq("realm_id", realmId);
    if (search) q = q.ilike("title", `%${search}%`);
    const { data, count, error } = await q;
    if (error) { console.error("discussions error:", error); return err("Failed to list discussions", 500); }
    return json({ items: data || [], total: count || 0, page, limit });
  }

  if (contentType === "comments") {
    if (realmId) {
      const { data: articleIds } = await adminClient
        .from("articles")
        .select("id")
        .eq("realm_id", realmId);
      const ids = (articleIds || []).map((a: { id: string }) => a.id);
      if (ids.length === 0) return json({ items: [], total: 0, page, limit });
      let q = adminClient
        .from("comments")
        .select("id, content, author_id, article_id, created_at, likes_count, profiles!comments_author_id_fkey(username, avatar_url)", { count: "exact" })
        .in("article_id", ids)
        .order("created_at", { ascending: false })
        .range(offset, offset + limit - 1);
      if (search) q = q.ilike("content", `%${search}%`);
      const { data, count, error } = await q;
      if (error) { console.error("comments error:", error); return err("Failed to list comments", 500); }
      return json({ items: data || [], total: count || 0, page, limit });
    }
    let q = adminClient
      .from("comments")
      .select("id, content, author_id, article_id, created_at, likes_count, profiles!comments_author_id_fkey(username, avatar_url)", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (search) q = q.ilike("content", `%${search}%`);
    const { data, count, error } = await q;
    if (error) { console.error("comments error:", error); return err("Failed to list comments", 500); }
    return json({ items: data || [], total: count || 0, page, limit });
  }

  return err("Invalid content_type");
}

async function handleContentDelete(
  adminClient: ReturnType<typeof getAdminClient>,
  admin: AdminUser,
  params: Record<string, unknown>,
  ip?: string
) {
  const contentType = params.content_type as string;
  const contentId = params.content_id as string;
  const reason = (params.reason as string) || "";
  if (!contentType || !contentId) return err("Missing content_type or content_id");

  const tableMap: Record<string, string> = {
    article: "articles",
    discussion: "discussions",
    comment: "comments",
    discussion_reply: "discussion_replies",
  };

  const table = tableMap[contentType];
  if (!table) return err("Invalid content_type");

  // Fetch author info before deletion for notification
  const authorField = contentType === "comment" ? "author_id" : "author_id";
  const titleField = contentType === "comment" ? "content" : "title";
  const { data: item } = await adminClient.from(table).select(`${authorField}, ${titleField}`).eq("id", contentId).maybeSingle();

  // Soft-delete: set deletion_reason + deleted_by instead of hard delete
  const updateData: Record<string, unknown> = {
    deletion_reason: reason || null,
    deleted_by: admin.id,
  };

  // For articles/discussions: also set moderation_status to 'deleted'
  if (contentType === "article" || contentType === "discussion") {
    updateData.moderation_status = "deleted";
  }

  const { error } = await adminClient.from(table).update(updateData).eq("id", contentId);
  if (error) return err(`Failed to delete ${contentType}`, 500);

  // Notify author about deletion
  if (item?.author_id) {
    const contentLabel = contentType === "article" ? "article" : contentType === "discussion" ? "discussion" : "comment";
    const contentTitle = item.title || item.content || "";
    const truncatedTitle = contentTitle.length > 80 ? contentTitle.substring(0, 80) + "..." : contentTitle;
    await adminClient.from("notifications").insert({
      user_id: item.author_id,
      type: "content_deleted",
      metadata: {
        content_type: contentLabel,
        content_title: truncatedTitle,
        reason: reason || null,
        deleted_by: admin.id,
      },
    });
  }

  await auditLog(adminClient, admin.id, "content.delete", contentType, contentId, { reason }, ip);
  return json({ status: "ok", action: "deleted" });
}

// --- Moderation Queue ---
// When realm_id is provided, only pending content in that realm; when omitted, all realms.
async function handleModerationQueue(
  adminClient: ReturnType<typeof getAdminClient>,
  params: Record<string, unknown>
) {
  const contentType = (params.content_type as string) || "articles";
  const page = Number(params.page) || 1;
  const limit = Math.min(Number(params.limit) || 20, 100);
  const realmId = params.realm_id as string | null | undefined;
  const offset = (page - 1) * limit;

  if (contentType === "articles") {
    let q = adminClient
      .from("articles")
      .select("id, title, summary, author_id, created_at, moderation_status, profiles!articles_author_id_fkey(username, avatar_url)", { count: "exact" })
      .eq("moderation_status", "pending_review")
      .order("created_at", { ascending: true })
      .range(offset, offset + limit - 1);
    if (realmId) q = q.eq("realm_id", realmId);
    const { data, count, error } = await q;
    if (error) { console.error("[moderation.queue] DB error:", error); return err("Failed to list pending articles", 500); }
    console.log("[moderation.queue] Found", count, "pending articles, items:", data?.length);
    return json({ items: data || [], total: count || 0, page, limit });
  }

  return err("Invalid content_type");
}

async function handleModerationGetArticle(
  adminClient: ReturnType<typeof getAdminClient>,
  params: Record<string, unknown>
) {
  const articleId = params.article_id as string;
  if (!articleId) return err("Missing article_id");

  const { data, error } = await adminClient
    .from("articles")
    .select(`*, author:profiles!articles_author_id_fkey(id, username, tag, avatar_url)`)
    .eq("id", articleId)
    .maybeSingle();

  if (error) { console.error("[moderation.get_article] DB error:", error); return err("Failed to fetch article", 500); }
  if (!data) return err("Article not found", 404);

  // Also fetch hubs
  const { data: hubRows } = await adminClient
    .from("article_hubs")
    .select("hubs!inner(id, name, slug)")
    .eq("article_id", articleId);
  const hubs = Array.isArray(hubRows)
    ? hubRows.map((r: any) => ({ id: String(r.hubs?.id ?? r.hub_id), name: String(r.hubs?.name ?? ""), slug: String(r.hubs?.slug ?? "") }))
    : [];

  return json({ ...data, _hubs: hubs });
}

async function handleModerationApprove(
  adminClient: ReturnType<typeof getAdminClient>,
  admin: AdminUser,
  params: Record<string, unknown>,
  ip?: string
) {
  const contentType = params.content_type as string;
  const contentId = params.content_id as string;
  if (!contentType || !contentId) return err("Missing content_type or content_id");

  const table = contentType === "article" ? "articles" : contentType === "discussion" ? "discussions" : null;
  if (!table) return err("Invalid content_type");

  const { error } = await adminClient
    .from(table)
    .update({ moderation_status: "approved", published_at: new Date().toISOString() })
    .eq("id", contentId);

  if (error) return err("Failed to approve", 500);

  // Notify author
  const { data: item } = await adminClient.from(table).select("author_id, title").eq("id", contentId).maybeSingle();
  if (item?.author_id) {
    await adminClient.from("notifications").insert({
      user_id: item.author_id,
      type: "system_announcement",
      metadata: {
        title: "Content approved",
        message: `Your ${contentType} "${item.title || "(untitled)"}" has been approved and published.`,
      },
    });
  }

  await auditLog(adminClient, admin.id, "moderation.approve", contentType, contentId, {}, ip);
  return json({ status: "ok", action: "approved" });
}

async function handleModerationReject(
  adminClient: ReturnType<typeof getAdminClient>,
  admin: AdminUser,
  params: Record<string, unknown>,
  ip?: string
) {
  const contentType = params.content_type as string;
  const contentId = params.content_id as string;
  const reason = (params.reason as string) || "";
  if (!contentType || !contentId) return err("Missing content_type or content_id");

  const table = contentType === "article" ? "articles" : contentType === "discussion" ? "discussions" : null;
  if (!table) return err("Invalid content_type");

  const { error } = await adminClient
    .from(table)
    .update({ moderation_status: "rejected" })
    .eq("id", contentId);

  if (error) return err("Failed to reject", 500);

  // Notify author
  const { data: item } = await adminClient.from(table).select("author_id, title").eq("id", contentId).maybeSingle();
  if (item?.author_id) {
    await adminClient.from("notifications").insert({
      user_id: item.author_id,
      type: "system_announcement",
      metadata: {
        title: "Content rejected",
        message: `Your ${contentType} "${item.title || "(untitled)"}" was not approved.${reason ? ` Reason: ${reason}` : ""}`,
      },
    });
  }

  await auditLog(adminClient, admin.id, "moderation.reject", contentType, contentId, { reason }, ip);
  return json({ status: "ok", action: "rejected" });
}

// --- Ad Campaigns Moderation ---
async function handleAdsList(
  adminClient: ReturnType<typeof getAdminClient>,
  params: Record<string, unknown>
) {
  const status = (params.status as string) || "";
  const page = Number(params.page) || 1;
  const limit = Math.min(Number(params.limit) || 20, 100);
  const offset = (page - 1) * limit;

  let q = adminClient
    .from("ad_campaigns")
    .select("id, advertiser_id, type, title, content, link_url, image_url, pricing_model, price, status, rejection_reason, impressions, clicks, starts_at, ends_at, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (status) q = q.eq("status", status);

  const { data, count, error } = await q;
  if (error) return err("Failed to list ad campaigns", 500);

  // Enrich with advertiser profile info (advertiser_id → advertisers.user_id → profiles)
  const items = data || [];
  if (items.length > 0) {
    const advertiserIds = [...new Set(items.map((c: any) => c.advertiser_id))];
    const { data: advertisers } = await adminClient
      .from("advertisers")
      .select("id, user_id")
      .in("id", advertiserIds);
    const advMap = new Map((advertisers || []).map((a: any) => [a.id, a.user_id]));

    const userIds = [...new Set([...advMap.values()].filter(Boolean))];
    let profileMap = new Map<string, any>();
    if (userIds.length > 0) {
      const { data: profiles } = await adminClient
        .from("profiles")
        .select("id, username, avatar_url")
        .in("id", userIds);
      profileMap = new Map((profiles || []).map((p: any) => [p.id, p]));
    }

    for (const item of items) {
      const uid = advMap.get(item.advertiser_id);
      if (uid) {
        const profile = profileMap.get(uid);
        (item as any).advertiser = profile ? { username: profile.username, avatar_url: profile.avatar_url } : null;
      } else {
        (item as any).advertiser = null;
      }
    }
  }

  return json({ items, total: count || 0, page, limit });
}

async function handleAdsApprove(
  adminClient: ReturnType<typeof getAdminClient>,
  admin: AdminUser,
  params: Record<string, unknown>,
  ip?: string
) {
  const campaignId = params.campaign_id as string;
  if (!campaignId) return err("Missing campaign_id");

  const { error } = await adminClient
    .from("ad_campaigns")
    .update({ status: "approved" })
    .eq("id", campaignId);
  if (error) return err("Failed to approve ad campaign", 500);

  // Notify advertiser (advertiser_id → advertisers.user_id)
  const { data: campaign } = await adminClient
    .from("ad_campaigns")
    .select("advertiser_id, title")
    .eq("id", campaignId)
    .maybeSingle();
  if (campaign?.advertiser_id) {
    const { data: adv } = await adminClient.from("advertisers").select("user_id").eq("id", campaign.advertiser_id).maybeSingle();
    if (adv?.user_id) {
      await adminClient.from("notifications").insert({
        user_id: adv.user_id,
        type: "system_announcement",
        metadata: {
          title: "Ad campaign approved",
          message: `Your ad campaign "${campaign.title || "(untitled)"}" has been approved and is now active.`,
        },
      });
    }
  }

  await auditLog(adminClient, admin.id, "ads.approve", "ad_campaign", campaignId, {}, ip);
  return json({ status: "ok", action: "approved" });
}

async function handleAdsReject(
  adminClient: ReturnType<typeof getAdminClient>,
  admin: AdminUser,
  params: Record<string, unknown>,
  ip?: string
) {
  const campaignId = params.campaign_id as string;
  const reason = (params.reason as string) || "";
  if (!campaignId) return err("Missing campaign_id");

  const { error } = await adminClient
    .from("ad_campaigns")
    .update({ status: "rejected", rejection_reason: reason || null })
    .eq("id", campaignId);
  if (error) return err("Failed to reject ad campaign", 500);

  // Notify advertiser (advertiser_id → advertisers.user_id)
  const { data: campaign } = await adminClient
    .from("ad_campaigns")
    .select("advertiser_id, title")
    .eq("id", campaignId)
    .maybeSingle();
  if (campaign?.advertiser_id) {
    const { data: adv } = await adminClient.from("advertisers").select("user_id").eq("id", campaign.advertiser_id).maybeSingle();
    if (adv?.user_id) {
      await adminClient.from("notifications").insert({
        user_id: adv.user_id,
        type: "system_announcement",
        metadata: {
          title: "Ad campaign rejected",
          message: `Your ad campaign "${campaign.title || "(untitled)"}" was not approved.${reason ? ` Reason: ${reason}` : ""}`,
        },
      });
    }
  }

  await auditLog(adminClient, admin.id, "ads.reject", "ad_campaign", campaignId, { reason }, ip);
  return json({ status: "ok", action: "rejected" });
}

// --- Reports ---
async function handleReportsList(
  adminClient: ReturnType<typeof getAdminClient>,
  params: Record<string, unknown>
) {
  const page = Number(params.page) || 1;
  const limit = Math.min(Number(params.limit) || 20, 100);
  const status = (params.status as string) || "";
  const offset = (page - 1) * limit;

  let q = adminClient
    .from("reports")
    .select("*, profiles!reports_reporter_id_fkey(username, avatar_url)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (status) q = q.eq("status", status);

  const { data, count, error } = await q;
  if (error) return err("Failed to list reports", 500);
  return json({ reports: data || [], total: count || 0, page, limit });
}

async function handleReportsResolve(
  adminClient: ReturnType<typeof getAdminClient>,
  admin: AdminUser,
  params: Record<string, unknown>,
  ip?: string
) {
  const reportId = params.report_id as string;
  const adminNote = (params.admin_note as string) || "";
  const newStatus = (params.status as string) || "resolved";
  if (!reportId) return err("Missing report_id");

  const { error } = await adminClient
    .from("reports")
    .update({
      status: newStatus,
      resolved_by: admin.id,
      resolved_at: new Date().toISOString(),
      admin_note: adminNote || null,
    })
    .eq("id", reportId);

  if (error) return err("Failed to resolve report", 500);

  await auditLog(adminClient, admin.id, `report.${newStatus}`, "report", reportId, { admin_note: adminNote }, ip);
  return json({ status: "ok" });
}

// --- Finance ---
async function handleFinanceList(
  adminClient: ReturnType<typeof getAdminClient>,
  params: Record<string, unknown>
) {
  const page = Number(params.page) || 1;
  const limit = Math.min(Number(params.limit) || 20, 100);
  const status = (params.status as string) || "";
  const offset = (page - 1) * limit;

  let q = adminClient
    .from("payments")
    .select("id, user_id, amount, currency, status, billing_period, description, yookassa_payment_id, created_at, profiles!payments_user_id_fkey(username, avatar_url)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (status) q = q.eq("status", status);

  const { data, count, error } = await q;
  if (error) return err("Failed to list payments", 500);
  return json({ payments: data || [], total: count || 0, page, limit });
}

async function handleFinanceStats(
  adminClient: ReturnType<typeof getAdminClient>
) {
  const { data: allPayments } = await adminClient
    .from("payments")
    .select("amount, status, created_at")
    .eq("status", "succeeded");

  const payments = allPayments || [];
  const total = payments.reduce((s, p) => s + Number(p.amount), 0);

  const now = new Date();
  const thisMonth = payments.filter((p) => {
    const d = new Date(p.created_at);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const thisMonthRevenue = thisMonth.reduce((s, p) => s + Number(p.amount), 0);

  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thisWeek = payments.filter((p) => new Date(p.created_at) >= weekAgo);
  const thisWeekRevenue = thisWeek.reduce((s, p) => s + Number(p.amount), 0);

  return json({
    totalRevenue: total,
    thisMonthRevenue,
    thisWeekRevenue,
    totalPayments: payments.length,
  });
}

// --- Audit Log ---
async function handleAuditList(
  adminClient: ReturnType<typeof getAdminClient>,
  params: Record<string, unknown>
) {
  const page = Number(params.page) || 1;
  const limit = Math.min(Number(params.limit) || 30, 100);
  const offset = (page - 1) * limit;

  // Fetch page data and total counts in parallel
  const [adminLogs, subLogs, adminCountRes, subCountRes] = await Promise.all([
    adminClient
      .from("admin_audit_logs")
      .select("id, admin_id, action, target_type, target_id, details, ip_address, created_at, profiles!admin_audit_logs_admin_id_fkey(username, avatar_url)")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1),
    adminClient
      .from("subscription_audit_logs")
      .select("id, user_id, action, actor_type, actor_id, details, created_at")
      .order("created_at", { ascending: false })
      .limit(limit),
    adminClient.from("admin_audit_logs").select("*", { count: "exact", head: true }),
    adminClient.from("subscription_audit_logs").select("*", { count: "exact", head: true }),
  ]);

  const total = (adminCountRes.count ?? 0) + (subCountRes.count ?? 0);

  const combined = [
    ...(adminLogs.data || []).map((l) => ({ ...l, source: "admin" })),
    ...(subLogs.data || []).map((l) => ({ ...l, source: "subscription" })),
  ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
   .slice(0, limit);

  return json({ logs: combined, total, page, limit });
}

// --- Settings ---
async function handleSettingsGet(
  adminClient: ReturnType<typeof getAdminClient>
) {
  const { data, error } = await adminClient.from("system_settings").select("*");
  if (error) return err("Failed to get settings", 500);

  const settings: Record<string, unknown> = {};
  for (const row of data || []) {
    settings[row.key] = row.value;
  }
  return json({ settings });
}

async function handleSettingsUpdate(
  adminClient: ReturnType<typeof getAdminClient>,
  admin: AdminUser,
  params: Record<string, unknown>,
  ip?: string
) {
  const key = params.key as string;
  const value = params.value;
  if (!key || value === undefined) return err("Missing key or value");

  const { error } = await adminClient
    .from("system_settings")
    .upsert({
      key,
      value: JSON.parse(JSON.stringify(value)),
      updated_by: admin.id,
      updated_at: new Date().toISOString(),
    });

  if (error) return err("Failed to update setting", 500);

  await auditLog(adminClient, admin.id, "settings.update", "setting", key, { value }, ip);
  return json({ status: "ok" });
}

// --- Notifications List (admin view — deduplicated by metadata for broadcasts) ---
async function handleNotificationsList(
  adminClient: ReturnType<typeof getAdminClient>,
  params: Record<string, unknown>
) {
  const page = Number(params.page) || 1;
  const limit = Math.min(Number(params.limit) || 50, 100);
  const offset = (page - 1) * limit;
  const typeFilter = (params.type_filter as string) || "";

  // For broadcast notifications, we want to show unique broadcasts (grouped by title+created_at)
  // For regular notifications, show all
  let q = adminClient
    .from("notifications")
    .select("id, user_id, actor_id, type, metadata, is_read, created_at, profiles:profiles!notifications_user_id_fkey(username, avatar_url)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (typeFilter) {
    q = q.eq("type", typeFilter);
  }

  const { data, count, error } = await q;
  if (error) {
    console.error("Failed to list notifications:", error);
    return err("Failed to list notifications", 500);
  }

  return json({ notifications: data || [], total: count || 0, page, limit });
}

// --- Notifications Broadcast ---
async function handleNotificationsBroadcast(
  adminClient: ReturnType<typeof getAdminClient>,
  admin: AdminUser,
  params: Record<string, unknown>,
  ip?: string
) {
  const title = params.title as string;
  const message = params.message as string;
  const audience = (params.audience as string) || "all"; // all, subscribers, role:moderator

  if (!title || !message) return err("Missing title or message");

  // Get target users
  let userIds: string[] = [];

  if (audience === "all") {
    const { data } = await adminClient.from("profiles").select("id");
    userIds = (data || []).map((u) => u.id);
  } else if (audience === "subscribers") {
    const { data } = await adminClient
      .from("subscriptions")
      .select("user_id")
      .eq("status", "active");
    userIds = (data || []).map((s) => s.user_id);
  }

  // Insert notifications in batches
  const notifications = userIds.map((uid) => ({
    user_id: uid,
    type: "system_announcement",
    actor_id: null,
    metadata: { title, message, is_system: true, from: "Darandare" },
  }));

  // Insert in chunks of 100
  for (let i = 0; i < notifications.length; i += 100) {
    await adminClient.from("notifications").insert(notifications.slice(i, i + 100));
  }

  await auditLog(adminClient, admin.id, "notifications.broadcast", "notification", null, { title, audience, count: userIds.length }, ip);
  return json({ status: "ok", sent: userIds.length });
}

// --- Tasks ---
async function handleTasksList(
  adminClient: ReturnType<typeof getAdminClient>,
  params: Record<string, unknown>
) {
  const page = Number(params.page) || 1;
  const limit = Math.min(Number(params.limit) || 50, 100);
  const offset = (page - 1) * limit;
  const status = (params.status as string) || "";

  let q = adminClient
    .from("admin_tasks")
    .select("*, profiles_created:profiles!admin_tasks_created_by_fkey(username, avatar_url), profiles_assigned:profiles!admin_tasks_assigned_to_fkey(username, avatar_url)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (status) q = q.eq("status", status);

  const { data, count, error } = await q;
  if (error) return err("Failed to list tasks", 500);
  return json({ tasks: data || [], total: count || 0, page, limit });
}

async function handleTasksCreate(
  adminClient: ReturnType<typeof getAdminClient>,
  admin: AdminUser,
  params: Record<string, unknown>
) {
  const { title, description, priority, label, assigned_to, due_date, status: taskStatus } = params as Record<string, string>;
  if (!title) return err("Missing title");

  const { data, error } = await adminClient
    .from("admin_tasks")
    .insert({
      title,
      description: description || null,
      status: taskStatus || "todo",
      priority: priority || "medium",
      label: label || null,
      created_by: admin.id,
      assigned_to: assigned_to || null,
      due_date: due_date || null,
    })
    .select("id")
    .single();

  if (error) return err("Failed to create task", 500);
  return json({ status: "ok", id: data.id });
}

async function handleTasksUpdate(
  adminClient: ReturnType<typeof getAdminClient>,
  admin: AdminUser,
  params: Record<string, unknown>
) {
  const taskId = params.task_id as string;
  if (!taskId) return err("Missing task_id");

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (params.title !== undefined) updates.title = params.title;
  if (params.description !== undefined) updates.description = params.description;
  if (params.status !== undefined) updates.status = params.status;
  if (params.priority !== undefined) updates.priority = params.priority;
  if (params.label !== undefined) updates.label = params.label;
  if (params.assigned_to !== undefined) updates.assigned_to = params.assigned_to;
  if (params.due_date !== undefined) updates.due_date = params.due_date;

  const { error } = await adminClient.from("admin_tasks").update(updates).eq("id", taskId);
  if (error) return err("Failed to update task", 500);
  return json({ status: "ok" });
}

async function handleTasksDelete(
  adminClient: ReturnType<typeof getAdminClient>,
  _admin: AdminUser,
  params: Record<string, unknown>
) {
  const taskId = params.task_id as string;
  if (!taskId) return err("Missing task_id");

  const { error } = await adminClient.from("admin_tasks").delete().eq("id", taskId);
  if (error) return err("Failed to delete task", 500);
  return json({ status: "ok" });
}

// --- Feedback ---
async function handleFeedbackList(
  adminClient: ReturnType<typeof getAdminClient>,
  params: Record<string, unknown>
) {
  // feedback table does not exist yet
  return json({ items: [], total: 0, page: Number(params.page) || 1, limit: Number(params.limit) || 20 });
}

async function handleFeedbackUpdate(
  adminClient: ReturnType<typeof getAdminClient>,
  admin: AdminUser,
  params: Record<string, unknown>,
  ip?: string
) {
  return err("Feedback table does not exist", 501);
}

// --- Dashboard chart data ---
async function handleDashboardChartData(
  adminClient: ReturnType<typeof getAdminClient>
) {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  // Fetch raw data for last 30 days
  const [
    { data: payments },
    { data: users },
    { data: articles },
    { data: discussions },
  ] = await Promise.all([
    adminClient.from("payments").select("amount, created_at").eq("status", "succeeded").gte("created_at", thirtyDaysAgo),
    adminClient.from("profiles").select("created_at").gte("created_at", thirtyDaysAgo),
    adminClient.from("articles").select("created_at").gte("created_at", thirtyDaysAgo),
    adminClient.from("discussions").select("created_at").gte("created_at", thirtyDaysAgo),
  ]);

  // Aggregate by day
  const dayMap = new Map<string, { revenue: number; users: number; articles: number; discussions: number }>();

  // Initialize last 30 days
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().split("T")[0];
    dayMap.set(key, { revenue: 0, users: 0, articles: 0, discussions: 0 });
  }

  for (const p of payments || []) {
    const key = new Date(p.created_at).toISOString().split("T")[0];
    const entry = dayMap.get(key);
    if (entry) entry.revenue += Number(p.amount);
  }
  for (const u of users || []) {
    const key = new Date(u.created_at).toISOString().split("T")[0];
    const entry = dayMap.get(key);
    if (entry) entry.users += 1;
  }
  for (const a of articles || []) {
    const key = new Date(a.created_at).toISOString().split("T")[0];
    const entry = dayMap.get(key);
    if (entry) entry.articles += 1;
  }
  for (const d of discussions || []) {
    const key = new Date(d.created_at).toISOString().split("T")[0];
    const entry = dayMap.get(key);
    if (entry) entry.discussions += 1;
  }

  const chartData = Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, data]) => ({ date, ...data }));

  return json({ chartData });
}

// --- Admin subscription creation ---
async function handleSubscriptionsCreate(
  adminClient: ReturnType<typeof getAdminClient>,
  admin: AdminUser,
  params: Record<string, unknown>,
  ip?: string
) {
  const userId = params.user_id as string;
  const plan = (params.plan as string) || "monthly";
  const durationDays = Number(params.duration_days) || 30;
  const isLifetime = plan === "lifetime";

  if (!userId) return err("Missing user_id");

  // Map plan param to billing_period column value
  const billingPeriodMap: Record<string, string> = {
    monthly: "month",
    quarterly: "quarter",
    annual: "year",
    lifetime: "lifetime",
  };
  const billingPeriod = billingPeriodMap[plan] || "month";

  const startDate = new Date();
  // Lifetime: set end date 100 years in the future
  const endDate = isLifetime
    ? new Date(startDate.getTime() + 100 * 365 * 24 * 60 * 60 * 1000)
    : new Date(startDate.getTime() + durationDays * 24 * 60 * 60 * 1000);

  // Check if user already has active subscription
  const { data: existing } = await adminClient
    .from("subscriptions")
    .select("id")
    .eq("user_id", userId)
    .eq("status", "active")
    .limit(1);

  if (existing && existing.length > 0) {
    return err("User already has an active subscription");
  }

  const { error } = await adminClient.from("subscriptions").insert({
    user_id: userId,
    plan: "voyager",
    billing_period: billingPeriod,
    status: "active",
    current_period_start: startDate.toISOString(),
    current_period_end: endDate.toISOString(),
    cancel_at_period_end: false,
    source: "admin_grant",
  });

  if (error) {
    console.error("Failed to create subscription:", error);
    return err("Failed to create subscription", 500);
  }

  await auditLog(adminClient, admin.id, "subscription.create", "subscription", userId, { plan: "voyager", billing_period: billingPeriod, duration_days: durationDays, source: "admin_grant" }, ip);
  return json({ status: "ok" });
}

// --- User-level: create report (any authenticated user) ---
async function handleReportsCreate(
  adminClient: ReturnType<typeof getAdminClient>,
  userId: string,
  params: Record<string, unknown>
) {
  const targetType = params.target_type as string;
  const targetId = params.target_id as string;
  const reason = params.reason as string;
  const description = (params.description as string) || null;

  if (!targetType || !targetId || !reason) {
    return err("Missing target_type, target_id, or reason");
  }

  const validTypes = ["user", "article", "post", "discussion", "comment", "post_comment", "discussion_reply", "blog"];
  if (!validTypes.includes(targetType)) return err("Invalid target_type");

  const validReasons = ["spam", "harassment", "inappropriate", "misinformation", "other"];
  if (!validReasons.includes(reason)) return err("Invalid reason");

  // Prevent duplicate reports from same user on same target
  const { data: existing } = await adminClient
    .from("reports")
    .select("id")
    .eq("reporter_id", userId)
    .eq("target_type", targetType)
    .eq("target_id", targetId)
    .eq("status", "open")
    .limit(1);

  if (existing && existing.length > 0) {
    return err("You have already reported this content");
  }

  const { error } = await adminClient.from("reports").insert({
    reporter_id: userId,
    target_type: targetType,
    target_id: targetId,
    reason,
    description,
    status: "open",
  });

  if (error) {
    console.error("Failed to create report:", error);
    return err("Failed to submit report", 500);
  }

  return json({ status: "ok" });
}

/* ================================================================== */
/*  Action → Role mapping                                              */
/* ================================================================== */
const ACTION_ROLES: Record<string, string[]> = {
  "dashboard.stats": MOD_ROLES,
  "dashboard.chart_data": ADMIN_ROLES,
  "users.list": MOD_ROLES,
  "users.view": MOD_ROLES,
  "users.ban": MOD_ROLES,
  "users.unban": MOD_ROLES,
  "content.list": MOD_ROLES,
  "content.delete": ADMIN_ROLES,
  "content.hide": MOD_ROLES,
  "moderation.queue": MOD_ROLES,
  "moderation.approve": MOD_ROLES,
  "moderation.reject": MOD_ROLES,
  "reports.list": MOD_ROLES,
  "reports.resolve": MOD_ROLES,
  "finance.list": ADMIN_ROLES,
  "finance.stats": ADMIN_ROLES,
  "audit.list": ADMIN_ROLES,
  "settings.get": ADMIN_ROLES,
  "settings.update": OWNER_ROLES,
  "notifications.list": MOD_ROLES,
  "notifications.broadcast": ADMIN_ROLES,
  "tasks.list": MOD_ROLES,
  "tasks.create": ADMIN_ROLES,
  "tasks.update": ADMIN_ROLES,
  "tasks.delete": ADMIN_ROLES,
  "feedback.list": MOD_ROLES,
  "feedback.update": ADMIN_ROLES,
  "subscriptions.create": ADMIN_ROLES,
  "ads.list": MOD_ROLES,
  "ads.approve": ADMIN_ROLES,
  "ads.reject": ADMIN_ROLES,
};

/* ================================================================== */
/*  Main handler                                                       */
/* ================================================================== */
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders() });
  }

  if (req.method !== "POST") {
    return err("Method not allowed", 405);
  }

  try {
    // Auth
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return err("Missing authorization token", 401);

    const adminClient = getAdminClient();

    // Parse body first to check for user-level actions
    let body: { action: string; params?: Record<string, unknown> };
    try {
      body = await req.json();
    } catch {
      return err("Invalid JSON body");
    }

    const { action, params = {} } = body;
    if (!action) return err("Missing action");

    // --- User-level actions (any authenticated user, no admin role required) ---
    if (action === "reports.create") {
      const payload = decodeJwtPayload(token);
      const userId = payload?.sub;
      if (!userId) return err("Invalid token", 401);

      // Rate limit for regular users
      const { data: rateLimitOk } = await adminClient.rpc("rate_limit_check", {
        p_key: `report:${userId}`,
        p_max_requests: 10,
        p_window_seconds: 60,
      });
      if (rateLimitOk === false) return err("Too many requests", 429);

      return await handleReportsCreate(adminClient, userId, params);
    }

    // --- Admin-level actions below ---
    console.log("[admin-panel] action:", action, "params keys:", Object.keys(params));
    // Verify admin
    const admin = await verifyAdminUser(token, adminClient);
    if (!admin) return err("Forbidden: admin access required", 403);

    // Rate limiting
    const { data: rateLimitOk } = await adminClient.rpc("rate_limit_check", {
      p_key: `admin_panel:${admin.id}`,
      p_max_requests: 120,
      p_window_seconds: 60,
    });
    if (rateLimitOk === false) return err("Too many requests", 429);

    // Check action-level role permissions
    const allowedRoles = ACTION_ROLES[action];
    if (!allowedRoles) return err(`Unknown action: ${action}`);
    if (!hasRole(admin, allowedRoles)) {
      return err(`Forbidden: insufficient role for ${action}`, 403);
    }

    // Get client IP for audit
    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("cf-connecting-ip") ||
      null;

    // Route to handler
    switch (action) {
      case "dashboard.stats":
        return await handleDashboardStats(adminClient);
      case "dashboard.chart_data":
        return await handleDashboardChartData(adminClient);

      case "users.list":
        return await handleUsersList(adminClient, params);
      case "users.view":
        return await handleUsersView(adminClient, params);
      case "users.ban":
        return await handleUsersBan(adminClient, admin, params, clientIp || undefined);
      case "users.unban":
        return await handleUsersUnban(adminClient, admin, params, clientIp || undefined);

      case "content.list":
        return await handleContentList(adminClient, params);
      case "content.delete":
        return await handleContentDelete(adminClient, admin, params, clientIp || undefined);

      case "moderation.queue":
        return await handleModerationQueue(adminClient, params);
      case "moderation.get_article":
        return await handleModerationGetArticle(adminClient, params);
      case "moderation.approve":
        return await handleModerationApprove(adminClient, admin, params, clientIp || undefined);
      case "moderation.reject":
        return await handleModerationReject(adminClient, admin, params, clientIp || undefined);

      case "reports.list":
        return await handleReportsList(adminClient, params);
      case "reports.resolve":
        return await handleReportsResolve(adminClient, admin, params, clientIp || undefined);

      case "finance.list":
        return await handleFinanceList(adminClient, params);
      case "finance.stats":
        return await handleFinanceStats(adminClient);

      case "audit.list":
        return await handleAuditList(adminClient, params);

      case "settings.get":
        return await handleSettingsGet(adminClient);
      case "settings.update":
        return await handleSettingsUpdate(adminClient, admin, params, clientIp || undefined);

      case "notifications.list":
        return await handleNotificationsList(adminClient, params);
      case "notifications.broadcast":
        return await handleNotificationsBroadcast(adminClient, admin, params, clientIp || undefined);

      case "tasks.list":
        return await handleTasksList(adminClient, params);
      case "tasks.create":
        return await handleTasksCreate(adminClient, admin, params);
      case "tasks.update":
        return await handleTasksUpdate(adminClient, admin, params);
      case "tasks.delete":
        return await handleTasksDelete(adminClient, admin, params);

      case "feedback.list":
        return await handleFeedbackList(adminClient, params);
      case "feedback.update":
        return await handleFeedbackUpdate(adminClient, admin, params, clientIp || undefined);

      case "subscriptions.create":
        return await handleSubscriptionsCreate(adminClient, admin, params, clientIp || undefined);

      case "ads.list":
        return await handleAdsList(adminClient, params);
      case "ads.approve":
        return await handleAdsApprove(adminClient, admin, params, clientIp || undefined);
      case "ads.reject":
        return await handleAdsReject(adminClient, admin, params, clientIp || undefined);

      default:
        return err(`Unknown action: ${action}`);
    }
  } catch (e: any) {
    console.error("Unhandled admin-panel error:", e?.message || e, e?.stack || "");
    return err("Internal server error", 500);
  }
});
