/**
 * Reaction icon — animated via Google Noto Emoji (Lottie).
 * Replaces previous Fluent Emoji SVG; fallback to emoji character when no Noto asset or on error.
 */
import { useEffect, useState } from 'react';
import { useLottie } from 'lottie-react';
import { cn } from '@/lib/utils';

const NOTO_BASE = 'https://fonts.gstatic.com/s/e/notoemoji/latest';
/** Reaction code → Noto emoji codepoint (for Lottie JSON URL). See https://googlefonts.github.io/noto-emoji-animation/ */
const NOTO_EMOJI_CODEPOINTS: Record<string, string> = {
  like: '1f44d',
  dislike: '1f44e',
  fire: '1f525',
  heart: '2764_fe0f',
  think: '1f914',
  celebrate: '1f389',
  clap: '1f44f',
  wow: '1f62e',
  laugh: '1f602',
  sad: '1f622',
  mindblown: '1f92f',
  eyes: '1f440',
  star: '2b50',
  idea: '1f4a1',
  check: '2705',
  question: '2753',
  rocket: '1f680',
  nerd: '1f913',
  coffee: '2615',
  warning: '26a0_fe0f',
};

const lottieCache = new Map<string, Promise<object>>();

function fetchNotoLottie(codepoint: string): Promise<object> {
  const cached = lottieCache.get(codepoint);
  if (cached) return cached;
  const url = `${NOTO_BASE}/${codepoint}/lottie.json`;
  const p = fetch(url)
    .then((r) => {
      if (!r.ok) throw new Error(`Noto Lottie ${r.status}`);
      return r.json();
    })
    .then((data) => data as object);
  lottieCache.set(codepoint, p);
  return p;
}

const EMOJI_FONT =
  "'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', 'Twemoji Mozilla', sans-serif";

export interface ReactionIconProps {
  code: string;
  /** Size in px (default 17 for pills, 22 for picker) */
  size?: number;
  className?: string;
  /** For accessibility */
  'aria-label'?: string;
  /** Fallback emoji when no Noto Lottie or on load/error (e.g. future reaction types) */
  fallbackEmoji?: string;
  /** When true, icon is decorative only (no alt/aria-label). Recommended for icons inside buttons. */
  decorative?: boolean;
}

function NotoLottieView({
  codepoint,
  size,
  className,
  fallbackEmoji,
}: {
  codepoint: string;
  size: number;
  className?: string;
  fallbackEmoji?: string;
}) {
  const [data, setData] = useState<object | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setError(false);
    fetchNotoLottie(codepoint)
      .then((anim) => {
        if (!cancelled) setData(anim);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [codepoint]);

  const { View } = useLottie(
    {
      animationData: data ?? undefined,
      loop: true,
    },
    { width: size, height: size }
  );

  if (error || !data) {
    if (fallbackEmoji) {
      return (
        <span
          className={cn('shrink-0 inline-block leading-[0]', className)}
          style={{ fontFamily: EMOJI_FONT, fontSize: size }}
          aria-hidden
        >
          {fallbackEmoji}
        </span>
      );
    }
    return null;
  }

  return (
    <span
      className={cn('shrink-0 inline-block', className)}
      style={{ width: size, height: size }}
    >
      {View}
    </span>
  );
}

export function ReactionIcon({
  code,
  size = 17,
  className,
  'aria-label': ariaLabel,
  fallbackEmoji,
  decorative,
}: ReactionIconProps) {
  const codepoint = NOTO_EMOJI_CODEPOINTS[code];
  const isDecorative = decorative ?? !ariaLabel;

  if (codepoint) {
    return (
      <NotoLottieView
        codepoint={codepoint}
        size={size}
        className={className}
        fallbackEmoji={fallbackEmoji}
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
