"use client";

import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Play, X } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

type AnimationStyle =
  | "from-bottom"
  | "from-center"
  | "from-top"
  | "from-left"
  | "from-right"
  | "fade"
  | "top-in-bottom-out"
  | "left-in-right-out";

interface HeroVideoProps {
  animationStyle?: AnimationStyle;
  videoSrc: string;
  thumbnailSrc: string;
  thumbnailAlt?: string;
  className?: string;
}

const animationVariants = {
  "from-bottom": {
    initial: { y: "100%", opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: "100%", opacity: 0 },
  },
  "from-center": {
    initial: { scale: 0.5, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    exit: { scale: 0.5, opacity: 0 },
  },
  "from-top": {
    initial: { y: "-100%", opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: "-100%", opacity: 0 },
  },
  "from-left": {
    initial: { x: "-100%", opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: "-100%", opacity: 0 },
  },
  "from-right": {
    initial: { x: "100%", opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: "100%", opacity: 0 },
  },
  fade: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
  },
  "top-in-bottom-out": {
    initial: { y: "-100%", opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: "100%", opacity: 0 },
  },
  "left-in-right-out": {
    initial: { x: "-100%", opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: "100%", opacity: 0 },
  },
};

export function HeroVideoDialog({
  animationStyle = "from-center",
  videoSrc,
  thumbnailSrc,
  thumbnailAlt = "Video thumbnail",
  className,
}: HeroVideoProps) {
  const [isVideoOpen, setIsVideoOpen] = useState(false);
  const selectedAnimation = animationVariants[animationStyle];
  
  // Prevent body scroll when open
  useEffect(() => {
    if (isVideoOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isVideoOpen]);

  return (
    <div className={cn("relative", className)}>
      <div
        className="relative cursor-pointer group rounded-xl overflow-hidden border border-border/60 shadow-lg"
        onClick={() => setIsVideoOpen(true)}
      >
        {/* We can use an img or whatever thumbnail is passed */}
        {/* The user can provide a raw div with a background, but an img is simpler */}
        <div className="relative w-full aspect-video bg-muted/30">
          <img
            src={thumbnailSrc}
            alt={thumbnailAlt}
            className="w-full h-full object-cover transition-all duration-200 group-hover:brightness-[0.8] ease-out opacity-60 dark:opacity-80"
          />
          <div className="absolute inset-0 flex items-center justify-center group-hover:scale-100 scale-[0.9] transition-transform duration-200 ease-out">
            <div className="bg-primary/10 flex items-center justify-center rounded-full backdrop-blur-md size-24 sm:size-28">
              <div
                className="flex items-center justify-center bg-primary shadow-md rounded-full size-16 sm:size-20 transition-all ease-out duration-150 relative group-hover:scale-[1.2] scale-100"
              >
                <Play
                  className="size-6 sm:size-8 text-background fill-background transition-transform duration-150 ease-out group-hover:scale-105"
                  weight="fill"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      <AnimatePresence>
        {isVideoOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => setIsVideoOpen(false)}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-md p-4"
          >
            <motion.div
              {...selectedAnimation}
              transition={{ type: "spring", damping: 20, stiffness: 260 }}
              className="relative w-full max-w-5xl aspect-video"
              onClick={(e) => e.stopPropagation()} // Prevent clicking video from closing it
            >
              <motion.button 
                onClick={() => setIsVideoOpen(false)}
                className="absolute -top-12 right-0 text-foreground bg-surface-subtle hover:bg-surface-hover border border-border/50 rounded-full p-2"
              >
                <X className="size-5" />
              </motion.button>
              <div className="size-full border border-border/50 rounded-2xl overflow-hidden isolate z-[1] relative shadow-2xl bg-black">
                <iframe
                  src={videoSrc}
                  className="size-full rounded-2xl"
                  allowFullScreen
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                ></iframe>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}