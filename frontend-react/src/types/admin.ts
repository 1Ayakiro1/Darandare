// Admin panel types

export interface AdminUser {
  id: string;
  username: string;
  nickname?: string;
  avatar_url?: string;
  role: string;
  created_at: string;
  blocked?: boolean;
}

export interface AdminUserDetail {
  profile: AdminUser & Record<string, unknown>;
  subscription: {
    id: string;
    plan: string;
    status: string;
    period_start: string;
    period_end: string;
    auto_renew: boolean;
  } | null;
  payments: AdminPayment[];
  bans: AdminBan[];
  articles: AdminContentItem[];
  posts: AdminContentItem[];
}

export interface AdminBan {
  id: string;
  user_id: string;
  banned_by: string;
  reason: string;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
  unbanned_at: string | null;
  unbanned_by: string | null;
}

export interface AdminPayment {
  id: string;
  user_id?: string;
  amount: number;
  currency: string;
  status: string;
  billing_period?: string;
  description?: string;
  yookassa_payment_id?: string;
  created_at: string;
  profiles?: { username: string; avatar_url: string | null };
}

export interface AdminContentItem {
  id: string;
  title?: string;
  content?: string;
  text?: string;
  excerpt?: string;
  author_id: string;
  created_at: string;
  views?: number;
  likes_count?: number;
  moderation_status?: string;
  category?: string;
  status?: string;
  type?: string;
  article_id?: string;
  profiles?: { username: string; avatar_url: string | null };
}

export interface AdminReport {
  id: string;
  reporter_id: string;
  target_type: string;
  target_id: string;
  reason: string;
  description?: string;
  status: string;
  resolved_by?: string;
  resolved_at?: string;
  admin_note?: string;
  created_at: string;
  profiles?: { username: string; avatar_url: string | null };
}

export interface AdminAuditLog {
  id: string;
  admin_id?: string;
  user_id?: string;
  action: string;
  target_type?: string;
  target_id?: string;
  details?: Record<string, unknown>;
  ip_address?: string;
  actor_type?: string;
  actor_id?: string;
  created_at: string;
  source?: string;
  profiles?: { username: string; avatar_url: string | null };
}

export interface AdminTask {
  id: string;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'done' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  label?: string;
  created_by: string;
  assigned_to?: string;
  due_date?: string;
  created_at: string;
  updated_at: string;
  profiles_created?: { username: string; avatar_url: string | null };
  profiles_assigned?: { username: string; avatar_url: string | null };
}

export interface AdminFeedbackItem {
  id: string;
  user_id?: string;
  type: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  admin_note?: string;
  created_at: string;
  updated_at: string;
  profiles?: { username: string; avatar_url: string | null };
}

export interface DashboardStats {
  totalUsers: number;
  totalArticles: number;
  totalPosts: number;
  totalDiscussions: number;
  activeSubscriptions: number;
  openReports: number;
  pendingModeration: number;
  totalRevenue: number;
  recentUsers: Array<{
    id: string;
    username: string;
    avatar_url: string | null;
    role: string;
    created_at: string;
  }>;
}

export interface FinanceStats {
  totalRevenue: number;
  thisMonthRevenue: number;
  thisWeekRevenue: number;
  totalPayments: number;
}

export type AdminAction =
  | 'dashboard.stats' | 'dashboard.chart_data'
  | 'users.list' | 'users.view' | 'users.ban' | 'users.unban'
  | 'content.list' | 'content.delete' | 'content.hide'
  | 'moderation.queue' | 'moderation.approve' | 'moderation.reject'
  | 'reports.list' | 'reports.resolve'
  | 'finance.list' | 'finance.stats'
  | 'audit.list'
  | 'settings.get' | 'settings.update'
  | 'notifications.broadcast'
  | 'tasks.list' | 'tasks.create' | 'tasks.update' | 'tasks.delete'
  | 'feedback.list' | 'feedback.update'
  | 'subscriptions.create';
