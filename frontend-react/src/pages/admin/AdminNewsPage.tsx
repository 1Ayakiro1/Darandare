import { useNavigate } from 'react-router';
import { useCommunityBasePath } from '@/hooks/useRealm';
import { Plus, Newspaper } from '@phosphor-icons/react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
import { AdminCreateFAB } from '@/components/app-shell/AdminCreateFAB';

export default function AdminNewsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const communityBase = useCommunityBasePath();

  return (
    <div>
      <Card className="border-0 shadow-none bg-surface-subtle">
        <CardContent className="py-12 text-center">
          <Newspaper className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
          <p className="text-lg font-medium">{t('admin.news.managementInfo')}</p>
          <p className="text-sm text-muted-foreground mt-1">{t('admin.news.managementDesc')}</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate('/news')}>
            {t('admin.news.viewPublished')}
          </Button>
        </CardContent>
      </Card>

      <AdminCreateFAB
        items={[
          {
            labelKey: 'admin.news.create',
            icon: <Plus className="h-4 w-4" />,
            onClick: () => navigate(`${communityBase}/articles/create`),
          },
        ]}
      />
    </div>
  );
}
