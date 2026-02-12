import { useState } from 'react';
import { Send, Users, CreditCard } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import { adminPanelApi } from '@/api/adminPanel';
import { useTranslation } from '@/hooks/useTranslation';

export default function AdminNotificationsPage() {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState('all');
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!title.trim() || !message.trim()) return;
    setSending(true);
    try {
      const result = await adminPanelApi<{ sent: number }>('notifications.broadcast', {
        title: title.trim(),
        message: message.trim(),
        audience,
      });
      toast({ title: t('admin.notifications.sent'), description: `${t('admin.notifications.sentTo')} ${result.sent} ${t('admin.notifications.users')}` });
      setTitle('');
      setMessage('');
    } catch (e: any) {
      toast({ title: t('common.error'), description: e.message, variant: 'destructive' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{t('admin.notifications.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('admin.notifications.description')}</p>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="text-base">{t('admin.notifications.newBroadcast')}</CardTitle>
          <CardDescription>{t('admin.notifications.broadcastDesc')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>{t('admin.notifications.notificationTitle')}</Label>
            <Input
              className="mt-1.5"
              placeholder={t('admin.notifications.titlePlaceholder')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <Label>{t('admin.notifications.message')}</Label>
            <Textarea
              className="mt-1.5 min-h-[100px]"
              placeholder={t('admin.notifications.messagePlaceholder')}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
          <div>
            <Label>{t('admin.notifications.audience')}</Label>
            <Select value={audience} onValueChange={setAudience}>
              <SelectTrigger className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    {t('admin.notifications.allUsers')}
                  </div>
                </SelectItem>
                <SelectItem value="subscribers">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4" />
                    {t('admin.notifications.subscribersOnly')}
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleSend} disabled={sending || !title.trim() || !message.trim()}>
            <Send className="h-4 w-4 mr-2" />
            {sending ? t('common.processing') : t('admin.notifications.send')}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
