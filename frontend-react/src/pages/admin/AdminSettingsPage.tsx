import { useEffect, useState } from 'react';
import { Settings, Shield } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/components/ui/use-toast';
import { adminPanelApi } from '@/api/adminPanel';
import { useTranslation } from '@/hooks/useTranslation';

export default function AdminSettingsPage() {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    adminPanelApi<{ settings: Record<string, unknown> }>('settings.get')
      .then((data) => setSettings(data.settings))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const updateSetting = async (key: string, value: unknown) => {
    setSaving(key);
    try {
      await adminPanelApi('settings.update', { key, value });
      setSettings((prev) => ({ ...prev, [key]: value }));
      toast({ title: t('admin.settings.saved') });
    } catch (e: any) {
      toast({ title: t('common.error'), description: e.message, variant: 'destructive' });
    } finally {
      setSaving(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{t('admin.settings.title')}</h1>
          <p className="text-sm text-muted-foreground">{t('admin.settings.description')}</p>
        </div>
        <Card><CardContent className="pt-6"><Skeleton className="h-20 w-full" /></CardContent></Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{t('admin.settings.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('admin.settings.description')}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Shield className="h-4 w-4" />
            {t('admin.settings.contentModeration')}
          </CardTitle>
          <CardDescription>{t('admin.settings.contentModerationDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>{t('admin.settings.preModerationEnabled')}</Label>
              <p className="text-sm text-muted-foreground">{t('admin.settings.preModerationDesc')}</p>
            </div>
            <Switch
              checked={settings.content_moderation_enabled === true}
              onCheckedChange={(checked) => updateSetting('content_moderation_enabled', checked)}
              disabled={saving === 'content_moderation_enabled'}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Settings className="h-4 w-4" />
            {t('admin.settings.systemInfo')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <p className="text-sm font-medium">{t('admin.settings.maintenanceMode')}</p>
              <div className="flex items-center gap-2">
                <Switch
                  checked={settings.maintenance_mode === true}
                  onCheckedChange={(checked) => updateSetting('maintenance_mode', checked)}
                  disabled={saving === 'maintenance_mode'}
                />
                <span className="text-sm text-muted-foreground">
                  {settings.maintenance_mode === true ? t('admin.settings.enabled') : t('admin.settings.disabled')}
                </span>
              </div>
            </div>
          </div>
          <Separator />
          <div className="text-sm text-muted-foreground space-y-1">
            <p>{t('admin.settings.settingsCount')}: {Object.keys(settings).length}</p>
            {Object.entries(settings).map(([key, value]) => (
              <p key={key} className="font-mono text-xs">
                {key}: {JSON.stringify(value)}
              </p>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
