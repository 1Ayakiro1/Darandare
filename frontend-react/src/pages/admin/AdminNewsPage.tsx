import { useNavigate } from 'react-router-dom';
import { Plus, Newspaper } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';

export default function AdminNewsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{t('admin.news.title')}</h1>
          <p className="text-sm text-muted-foreground">{t('admin.news.description')}</p>
        </div>
        <Button onClick={() => navigate('/community/articles/create')}>
          <Plus className="h-4 w-4 mr-2" />
          {t('admin.news.create')}
        </Button>
      </div>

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
