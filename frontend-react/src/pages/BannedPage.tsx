import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ShieldWarning } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/supabase';
import { useTranslation } from '@/hooks/useTranslation';

interface BanInfo {
  reason: string;
  expires_at: string | null;
  created_at: string;
}

export default function BannedPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [banInfo, setBanInfo] = useState<BanInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState(10);

  // Fetch ban info
  useEffect(() => {
    async function fetchBanInfo() {
      try {
        // Try to get current user's ban info from user_bans
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user?.id) {
          const { data } = await supabase
            .from('user_bans')
            .select('reason, expires_at, created_at')
            .eq('user_id', session.user.id)
            .eq('is_active', true)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

          if (data) {
            setBanInfo(data);
          }
        }
      } catch {
        // Ignore — user might already be signed out
      } finally {
        setLoading(false);
      }
    }

    fetchBanInfo();
  }, []);

  // Countdown before allowing redirect
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const formatExpiry = (expiresAt: string | null) => {
    if (!expiresAt) return t('admin.users.permanent');
    const date = new Date(expiresAt);
    const now = new Date();
    if (date <= now) return t('admin.users.banExpired');

    const diff = date.getTime() - now.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) return `${days}д ${hours}ч`;
    if (hours > 0) return `${hours}ч ${minutes}мин`;
    return `${minutes}мин`;
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="max-w-md w-full border-destructive/50">
        <CardContent className="pt-8 pb-8 text-center space-y-6">
          <div className="flex justify-center">
            <div className="rounded-full bg-destructive/10 p-4">
              <ShieldWarning size={40} className="text-destructive" />
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight">
              {t('banned.title')}
            </h1>
            <p className="text-muted-foreground">
              {t('banned.description')}
            </p>
          </div>

          {!loading && banInfo && (
            <div className="space-y-4 text-left bg-muted/50 rounded-lg p-4">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                  {t('banned.reason')}
                </p>
                <p className="text-sm">{banInfo.reason}</p>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                    {t('banned.duration')}
                  </p>
                  <p className="text-sm">{formatExpiry(banInfo.expires_at)}</p>
                </div>
                {banInfo.expires_at && (
                  <Badge variant="outline" className="text-xs">
                    {t('banned.until')} {new Date(banInfo.expires_at).toLocaleDateString()}{' '}
                    {new Date(banInfo.expires_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Badge>
                )}
                {!banInfo.expires_at && (
                  <Badge variant="destructive" className="text-xs">
                    {t('admin.users.permanent')}
                  </Badge>
                )}
              </div>
            </div>
          )}

          <Button
            variant="outline"
            className="w-full"
            disabled={countdown > 0}
            onClick={() => navigate('/auth')}
          >
            {countdown > 0
              ? `${t('banned.redirecting')} (${countdown})`
              : t('banned.goToLogin')}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
