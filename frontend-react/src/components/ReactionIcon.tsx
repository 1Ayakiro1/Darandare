/**
 * Reaction icon — consistent cross-browser rendering.
 * Uses Fluent Emoji SVG for all reaction codes.
 */
import { cn } from '@/lib/utils';

import likeSvg from '@/assets/fluent-emoji/like.svg';
import dislikeSvg from '@/assets/fluent-emoji/dislike.svg';
import fireSvg from '@/assets/fluent-emoji/fire.svg';
import heartSvg from '@/assets/fluent-emoji/heart.svg';
import thinkSvg from '@/assets/fluent-emoji/think.svg';
import celebrateSvg from '@/assets/fluent-emoji/celebrate.svg';

const REACTION_SVG: Record<string, string> = {
  like: likeSvg,
  dislike: dislikeSvg,
  fire: fireSvg,
  heart: heartSvg,
  think: thinkSvg,
  celebrate: celebrateSvg,
};

const EMOJI_FONT =
  "'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', 'Twemoji Mozilla', sans-serif";

export interface ReactionIconProps {
  code: string;
  /** Size in px (default 17 for pills, 22 for picker) */
  size?: number;
  className?: string;
  /** For accessibility */
  'aria-label'?: string;
  /** Fallback emoji when no SVG/Lucide asset (e.g. future reaction types) */
  fallbackEmoji?: string;
  /** When true, icon is decorative only (no alt/aria-label). Recommended for icons inside buttons. */
  decorative?: boolean;
}

export function ReactionIcon({
  code,
  size = 17,
  className,
  'aria-label': ariaLabel,
  fallbackEmoji,
  decorative,
}: ReactionIconProps) {
  const svgSrc = REACTION_SVG[code];
  const isDecorative = decorative ?? !ariaLabel;

  if (svgSrc) {
    return (
      <img
        src={svgSrc}
        alt={isDecorative ? '' : ariaLabel ?? ''}
        width={size}
        height={size}
        className={cn('shrink-0 inline-block', className)}
        loading="eager"
        decoding="async"
        aria-hidden={isDecorative}
      />
    );
  }

  if (fallbackEmoji) {
    return (
      <span
        className={cn('shrink-0 inline-block leading-[0]', className)}
        style={{ fontFamily: EMOJI_FONT, fontSize: size }}
        role={isDecorative ? undefined : 'img'}
        aria-label={isDecorative ? undefined : ariaLabel ?? undefined}
        aria-hidden={isDecorative}
      >
        {fallbackEmoji}
      </span>
    );
  }

  return null;
}
