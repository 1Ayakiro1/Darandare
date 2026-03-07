import React, { useState } from 'react';
import { Flag, CircleNotch, EnvelopeSimple, ProhibitInset, Warning, Newspaper, DotsThree } from '@phosphor-icons/react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flag size={16} className="text-destructive" />
            {t('report.title')}
          </DialogTitle>
          <DialogDescription>
            {targetLabel
              ? t('report.descriptionWithTarget', { target: targetLabel })
              : t('report.description')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <Label>{t('report.reason')}</Label>
            <Select value={reason} onValueChange={(v) => setReason(v as ReportReason)}>
              <SelectTrigger className="mt-1.5">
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
          <div>
            <Label>{t('report.details')}</Label>
            <Textarea
              className="mt-1.5"
              placeholder={t('report.detailsPlaceholder')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            {t('common.cancel')}
          </Button>
          <Button variant="destructive" onClick={handleSubmit} disabled={submitting}>
            {submitting ? (
              <>
                <CircleNotch size={16} className="mr-1.5 animate-spin" />
                {t('common.processing')}
              </>
            ) : (
              t('report.submit')
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
