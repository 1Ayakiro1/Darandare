/* Light Rays background inspired by Magic UI.
 * Fills the parent relative container with softly animated vertical rays. */
"use client";

import { useMemo } from "react";
import type { HTMLAttributes } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

type LightRaysProps = HTMLAttributes<HTMLDivElement> & {
  /** Total number of animated rays. */
  count?: number;
  /** Base color used for the ray gradients. */
  color?: string;
  /** Blur radius applied to the whole rays layer (in px). */
  blur?: number;
  /** Maximum opacity of each ray (0–1). */
  opacity?: number;
  /** Average seconds each ray takes to complete a cycle. */
  speed?: number;
};

type RayConfig = {
  id: number;
  left: number;
  rotate: number;
  width: number;
  delay: number;
  duration: number;
};

export function LightRays({
  className,
  count = 7,
  color = "rgba(160, 210, 255, 0.22)",
  blur = 36,
  opacity = 0.65,
  speed = 14,
  ...props
}: LightRaysProps) {
  const baseDuration = Math.max(speed, 0.1);

  const rays: RayConfig[] = useMemo(() => {
    if (count <= 0) return [];
    return Array.from({ length: count }).map((_, index) => {
      const left = 6 + Math.random() * 88; // keep within container
      const rotate = -24 + Math.random() * 48;
      const width = 140 + Math.random() * 160;
      // Небольшая задержка, чтобы лучи появлялись почти сразу, а не «через вечность»
      const delay = Math.random() * (baseDuration * 0.15);
      const duration = baseDuration * (0.75 + Math.random() * 0.5);
      return {
        id: index,
        left,
        rotate,
        width,
        delay,
        duration,
      };
    });
  }, [count, baseDuration]);

  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden [perspective:1000px]",
        className,
      )}
      {...props}
    >
      <div
        className="absolute inset-x-0 top-[-15%] h-[80vh]"
        style={{ filter: `blur(${blur}px)` }}
      >
        {rays.map((ray) => (
          <motion.div
            key={ray.id}
            className="absolute top-[-40%] h-[140%] rounded-full"
            style={{
              left: `${ray.left}%`,
              width: ray.width,
              backgroundImage: `linear-gradient(to bottom, ${color}, transparent 65%)`,
              opacity,
              transformOrigin: "top center",
              rotate: `${ray.rotate}deg`,
            }}
            initial={{ y: "-5%", opacity: opacity * 0.8 }}
            animate={{ y: "5%", opacity }}
            transition={{
              duration: ray.duration,
              repeat: Infinity,
              repeatType: "reverse",
              delay: ray.delay,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>
    </div>
  );
}

