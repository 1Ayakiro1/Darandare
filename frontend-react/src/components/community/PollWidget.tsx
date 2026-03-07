import { useState } from 'react';
import { ChartBar, Clock, Check } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { useAuthStore } from '@/stores/authStore';
import { votePoll } from '@/api/discussions';
import type { Poll } from '@/types/discussion';

interface PollWidgetProps {
  poll: Poll;
  onVote?: (updatedPoll: Poll) => void;
}

export function PollWidget({ poll, onVote }: PollWidgetProps) {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const [localPoll, setLocalPoll] = useState(poll);
  const [isVoting, setIsVoting] = useState(false);

  const isExpired = localPoll.expires_at
    ? new Date(localPoll.expires_at).getTime() < Date.now()
    : false;
  const showResults = localPoll.user_voted || isExpired;

  const handleVote = async (optionId: string) => {
    if (!user || isVoting || isExpired) return;
    setIsVoting(true);
    try {
      const result = await votePoll(localPoll.id, optionId);

      // Optimistic update
      setLocalPoll((prev) => {
        const updated = { ...prev };
        if (result.action === 'removed') {
          updated.options = prev.options.map((o) =>
            o.id === optionId
              ? { ...o, votes_count: Math.max(o.votes_count - 1, 0), voted: false }
              : o
          );
          updated.total_votes = Math.max(prev.total_votes - 1, 0);
          // Check if user still has any votes
          updated.user_voted = updated.options.some((o) => o.voted);
        } else {
          // Single choice: clear other votes
          if (!prev.multiple_choice) {
            updated.options = prev.options.map((o) => {
              if (o.id === optionId) {
                return { ...o, votes_count: o.votes_count + 1, voted: true };
              }
              if (o.voted) {
                return { ...o, votes_count: Math.max(o.votes_count - 1, 0), voted: false };
              }
              return o;
            });
            // Total stays the same if switching, increments if new
            const hadVote = prev.options.some((o) => o.voted);
            updated.total_votes = hadVote ? prev.total_votes : prev.total_votes + 1;
          } else {
            updated.options = prev.options.map((o) =>
              o.id === optionId ? { ...o, votes_count: o.votes_count + 1, voted: true } : o
            );
            updated.total_votes = prev.total_votes + 1;
          }
          updated.user_voted = true;
        }
        return updated;
      });

      onVote?.(localPoll);
    } catch {
      // silently fail
    } finally {
      setIsVoting(false);
    }
  };

  const getExpiryText = () => {
    if (!localPoll.expires_at) return null;
    if (isExpired) return t('poll.expired');
    const diff = new Date(localPoll.expires_at).getTime() - Date.now();
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(hours / 24);
    if (days > 0) return t('poll.endsInDays').replace('{days}', String(days));
    return t('poll.endsInHours').replace('{hours}', String(hours));
  };

  return (
    <div className="rounded-[var(--radius-lg)] border bg-card p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-medium">
        <ChartBar size={16} className="text-primary" />
        {t('poll.title')}
        {localPoll.multiple_choice && (
          <span className="text-xs text-muted-foreground">({t('poll.multipleChoice')})</span>
        )}
      </div>

      <div className="space-y-2">
        {localPoll.options.map((option) => {
          const percentage =
            localPoll.total_votes > 0
              ? Math.round((option.votes_count / localPoll.total_votes) * 100)
              : 0;

          if (showResults) {
            return (
              <div key={option.id} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className={cn('flex items-center gap-1.5', option.voted && 'font-medium')}>
                    {option.voted && <Check className="h-3.5 w-3.5 text-primary" />}
                    {option.text}
                  </span>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {percentage}% ({option.votes_count})
                  </span>
                </div>
                <Progress value={percentage} className="h-2" />
              </div>
            );
          }

          return (
            <Button
              key={option.id}
              variant={option.voted ? 'default' : 'outline'}
              className="w-full justify-start text-sm"
              disabled={!user || isVoting || isExpired}
              onClick={() => handleVote(option.id)}
            >
              {option.text}
            </Button>
          );
        })}
      </div>

      {/* Meta */}
      <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
        <span>
          {localPoll.total_votes} {t('poll.votes')}
        </span>
        {getExpiryText() && (
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {getExpiryText()}
          </span>
        )}
      </div>
    </div>
  );
}
