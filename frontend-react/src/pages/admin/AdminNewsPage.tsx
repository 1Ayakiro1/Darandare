import { useNavigate } from 'react-router-dom';
import { Plus, Newspaper } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
import { AdminCreateFAB } from '@/components/app-shell/AdminCreateFAB';

export default function AdminNewsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="space-y-4 sm:space-y-6">
      <AdminCreateFAB
        items={[
          {
            labelKey: 'admin.news.create',
            icon: <Plus className="h-4 w-4" />,
            onClick: () => navigate('/community/articles/create'),
          },
        ]}
      />

      <Card>
        <CardContent className="py-12 text-center">
          <Newspaper className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
          <p className="text-lg font-medium">{t('admin.news.managementInfo')}</p>
          <p className="text-sm text-muted-foreground mt-1">{t('admin.news.managementDesc')}</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate('/news')}>
            {t('admin.news.viewPublished')}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
