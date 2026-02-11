/**
 * Mobile horizontal scrollable sidebar container.
 * Wraps children in a horizontal scroll layout (same style as HomePage).
 * Each child should be a mobile sidebar card (snap-start, shrink-0, w-[280px]).
 */

interface MobileHorizontalSidebarProps {
  children: React.ReactNode;
}

export function MobileHorizontalSidebar({ children }: MobileHorizontalSidebarProps) {
  return (
    <div className="relative">
      <div className="flex h-[13rem] gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-hide items-stretch">
        {children}
      </div>
    </div>
  );
}

/** Wrapper for individual mobile sidebar card items */
export function MobileSidebarCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="snap-start shrink-0 w-[280px] h-full rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm flex flex-col min-h-0">
      <div className="p-4 flex flex-col flex-1 min-h-0">
        {children}
      </div>
    </div>
  );
}
