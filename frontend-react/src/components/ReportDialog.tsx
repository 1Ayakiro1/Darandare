import React, { useState } from 'react';
import { Flag, CircleNotch, EnvelopeSimple, ProhibitInset, Warning, Newspaper, DotsThree } from '@phosphor-icons/react';
import { ResponsiveModal } from '@/components/ui/responsive-modal';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { useTranslation } from '@/hooks/useTranslation';
import { supabase } from '@/lib/supabase';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

export type ReportTargetType = 'article' | 'post' | 'discussion' | 'comment' | 'post_comment' | 'discussion_reply' | 'user' | 'blog';
export type ReportReason = 'spam' | 'harassment' | 'inappropriate' | 'misinformation' | 'other';

const REPORT_REASON_ICONS: Record<ReportReason, React.ComponentType<{ className?: string; size?: number }>> = {
  spam: EnvelopeSimple,
  harassment: ProhibitInset,
  inappropriate: Warning,
  misinformation: Newspaper,
  other: DotsThree,
};

interface ReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel?: string; // Display name of what's being reported
}

export function ReportDialog({
  open,
  onOpenChange,
  targetType,
  targetId,
  targetLabel,
}: ReportDialogProps) {
  const { t } = useTranslation();
  const [reason, setReason] = useState<ReportReason>('spam');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error(t('report.loginRequired'));
        return;
      }

      const response = await fetch(`${SUPABASE_URL}/functions/v1/admin-panel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: 'reports.create',
          params: {
            target_type: targetType,
            target_id: targetId,
            reason,
            description: description.trim() || undefined,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit report');
      }

      toast.success(t('report.submitted'));
      onOpenChange(false);
      setDescription('');
      setReason('spam');
    } catch (e: any) {
      toast.error(e.message || t('common.error'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModal.Content className="max-w-[min(500px,calc(100vw-2rem))] w-[calc(100vw-2rem)] sm:w-full p-0 overflow-hidden flex flex-col gap-0 max-h-[90vh]">
        <ResponsiveModal.Header className="flex flex-col justify-start gap-2 p-4 sm:p-6 pb-4 sm:pb-5 border-b border-border/60 shrink-0 bg-background/50 backdrop-blur-md sticky top-0 z-10">
          <ResponsiveModal.Title className="flex items-center gap-2 text-base sm:text-lg leading-tight text-left pr-6">
            <Flag size={20} className="text-destructive shrink-0" weight="regular" />
            {t('report.title')}
          </ResponsiveModal.Title>
          <ResponsiveModal.Description className="text-sm text-left text-muted-foreground">
            {targetLabel
              ? t('report.descriptionWithTarget', { target: targetLabel })
              : t('report.description')}
          </ResponsiveModal.Description>
        </ResponsiveModal.Header>

        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 space-y-6">
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t('report.reason')}</Label>
            <Select value={reason} onValueChange={(v) => setReason(v as ReportReason)}>
              <SelectTrigger className="w-full h-11 bg-surface-subtle border-transparent focus:border-border hover:bg-surface-hover transition-colors">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(['spam', 'harassment', 'inappropriate', 'misinformation', 'other'] as const).map((r) => {
                  const Icon = REPORT_REASON_ICONS[r];
                  return (
                    <SelectItem key={r} value={r}>
                      <span className="flex items-center gap-2">
                        <Icon size={16} className="shrink-0 text-muted-foreground" />
                        {t(`report.reasons.${r}`)}
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t('report.details')}</Label>
            <Textarea
              className="resize-none min-h-[120px] bg-surface-subtle border-transparent focus:border-border hover:bg-surface-hover transition-colors p-3"
              placeholder={t('report.detailsPlaceholder')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
            />
          </div>
        </div>

        <ResponsiveModal.Footer className="flex flex-col-reverse sm:flex-row gap-2 p-4 sm:p-6 pt-4 sm:pt-4 border-t border-border/60 shrink-0 bg-background/50 backdrop-blur-md sticky bottom-0 z-10">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting} className="w-full sm:w-auto min-h-11 border-border/60 hover:bg-surface-hover">
            {t('common.cancel')}
          </Button>
          <Button variant="destructive" onClick={handleSubmit} disabled={submitting} className="w-full sm:w-auto min-h-11 bg-destructive/90 hover:bg-destructive">
            {submitting ? (
              <>
                <CircleNotch size={16} className="mr-1.5 animate-spin" />
                {t('common.processing')}
              </>
            ) : (
              t('report.submit')
            )}
          </Button>
        </ResponsiveModal.Footer>
      </ResponsiveModal.Content>
    </ResponsiveModal>
  );
}
