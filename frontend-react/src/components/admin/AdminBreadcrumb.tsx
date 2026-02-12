import { useLocation, Link } from 'react-router-dom';
import { useTranslation } from '@/hooks/useTranslation';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';

const ROUTE_LABELS: Record<string, string> = {
  dashboard: 'admin.nav.dashboard',
  users: 'admin.nav.users',
  subscriptions: 'admin.nav.subscriptions',
  moderation: 'admin.nav.moderation',
  content: 'admin.nav.content',
  reports: 'admin.nav.reports',
  finance: 'admin.nav.finance',
  audit: 'admin.nav.audit',
  news: 'admin.nav.news',
  notifications: 'admin.nav.notifications',
  feedback: 'admin.nav.feedback',
  settings: 'admin.nav.settings',
  tasks: 'admin.nav.tasks',
};

export function AdminBreadcrumb() {
  const { t } = useTranslation();
  const location = useLocation();
  const segments = location.pathname.replace('/admin/', '').split('/').filter(Boolean);

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link to="/admin/dashboard">{t('admin.title')}</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        {segments.map((segment, idx) => {
          const isLast = idx === segments.length - 1;
          const labelKey = ROUTE_LABELS[segment];
          const label = labelKey ? t(labelKey) : segment;
          const path = '/admin/' + segments.slice(0, idx + 1).join('/');

          return (
            <span key={segment} className="contents">
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {isLast ? (
                  <BreadcrumbPage>{label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link to={path}>{label}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </span>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
