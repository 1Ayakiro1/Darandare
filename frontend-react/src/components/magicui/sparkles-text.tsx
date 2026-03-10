import { ReactElement, useEffect, useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

interface Sparkle {
  id: string;
  x: string;
  y: string;
  color: string;
  delay: number;
  scale: number;
  lifespan: number;
}

interface SparklesTextProps {
  /**
   * @default <div />
   * @type ReactElement
   * @description
   * The component to be rendered as the text
   * */
  as?: ReactElement;
  /**
   * @default ""
   * @type string
   * @description
   * The className of the text
   */
  className?: string;
  /**
   * @required
   * @type string
   * @description
   * The text to be displayed
   * */
  text: string;
  /**
   * @default 10
   * @type number
   * @description
   * The count of sparkles
   * */
  sparklesCount?: number;
  /**
   * @default "{first: '#9E7AFF', second: '#FE8BBB'}"
   * @type string
   * @description
   * The colors of the sparkles
   * */
  colors?: {
    first: string;
    second: string;
  };
}

const SparkleIcon = ({ className, style }: { className?: string; style?: React.CSSProperties }) => {
  return (
    <svg
      className={className}
      style={style}
      viewBox="0 0 122 117"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M55.9388 9.5786C57.6974 5.37887 63.6334 5.37887 65.392 9.5786L83.0031 51.6917C83.7423 53.4593 85.1611 54.878 86.9286 55.6172L129.042 73.2284C133.241 74.987 133.241 80.923 129.042 82.6815L86.9286 100.293C85.1611 101.032 83.7423 102.451 83.0031 104.218L65.392 146.332C63.6334 150.531 57.6974 150.531 55.9388 146.332L38.3277 104.218C37.5884 102.451 36.1697 101.032 34.4021 100.293L-7.71101 82.6815C-11.9107 80.923 -11.9107 74.987 -7.71101 73.2284L34.4021 55.6172C36.1697 54.878 37.5884 53.4593 38.3277 51.6917L55.9388 9.5786Z"
        fill="currentColor"
      />
    </svg>
  );
};

export function SparklesText({
  text,
  colors = { first: "#9E7AFF", second: "#FE8BBB" },
  className,
  sparklesCount = 10,
  ...props
}: SparklesTextProps) {
  const [sparkles, setSparkles] = useState<Sparkle[]>([]);

  useEffect(() => {
    const generateStar = (): Sparkle => {
      const starX = `${Math.random() * 100}%`;
      const starY = `${Math.random() * 100}%`;
      const color = Math.random() > 0.5 ? colors.first : colors.second;
      const delay = Math.random() * 2;
      const scale = Math.random() * 1 + 0.3;
      const lifespan = Math.random() * 10 + 5;
      const id = `${starX}-${starY}-${Date.now()}`;
      return { id, x: starX, y: starY, color, delay, scale, lifespan };
    };

    const initializeStars = () => {
      const newSparkles = Array.from({ length: sparklesCount }, generateStar);
      setSparkles(newSparkles);
    };

    initializeStars();

    const interval = setInterval(() => {
      setSparkles((currentSparkles) =>
        currentSparkles.map((star) => {
          if (Math.random() > 0.2) return star;
          return generateStar();
        }),
      );
    }, 2000);

    return () => clearInterval(interval);
  }, [colors.first, colors.second, sparklesCount]);

  return (
    <div
      className={cn("text-5xl font-bold relative inline-block", className)}
      {...props}
    >
      {sparkles.map((sparkle) => (
        <motion.span
          key={sparkle.id}
          className="absolute inline-block pointer-events-none"
          style={{
            left: sparkle.x,
            top: sparkle.y,
          }}
          initial={{ opacity: 0, scale: 0, rotate: 0 }}
          animate={{
            opacity: [0, 1, 0],
            scale: [0, sparkle.scale, 0],
            rotate: [0, 180],
          }}
          transition={{
            duration: sparkle.lifespan,
            repeat: Infinity,
            delay: sparkle.delay,
          }}
        >
          <SparkleIcon
            className="w-4 h-4"
            style={{ color: sparkle.color }}
          />
        </motion.span>
      ))}
      <span className="relative z-10">{text}</span>
    </div>
  );
}