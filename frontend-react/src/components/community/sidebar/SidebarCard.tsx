/**
 * Shared sidebar card wrapper used by all sidebar blocks.
 * Matches the styling of the existing sidebar blocks in HomePage.
 */
import { cn } from '@/lib/utils';

interface SidebarCardProps {
  children: React.ReactNode;
  className?: string;
}

export function SidebarCard({ children, className }: SidebarCardProps) {
  return (
    <div
      className={cn(
        'snap-start shrink-0 rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm',
        className
      )}
    >
      <div className="p-4">{children}</div>
    </div>
  );
}

interface SidebarCardHeaderProps {
  title: string;
  action?: React.ReactNode;
}

export function SidebarCardHeader({ title, action }: SidebarCardHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-border/50">
      <span className="text-sm font-semibold text-foreground truncate">{title}</span>
      {action}
    </div>
  );
}
