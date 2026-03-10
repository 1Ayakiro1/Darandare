import { cn } from "@/lib/utils";
import React from "react";
import { motion } from "motion/react";

export const ContainerScroll = ({
  titleComponent,
  children,
}: {
  titleComponent: string | React.ReactNode;
  children: React.ReactNode;
}) => {
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => {
      window.removeEventListener("resize", checkMobile);
    };
  }, []);

  // Simulating the scroll transformation for a static view to prevent complex dependencies
  // In a real app we would use useScroll from framer-motion here.
  // For the sake of Vite/React Router compatibility without full Next.js context, we use a simpler scale effect.

  return (
    <div className="h-[40rem] sm:h-[60rem] flex items-center justify-center relative p-2 sm:p-20">
      <div
        className="w-full relative"
        style={{
          perspective: "1000px",
        }}
      >
        <div className="max-w-5xl mx-auto text-center">
          {titleComponent}
        </div>
        <motion.div
          initial={{ rotateX: 20, scale: 0.9 }}
          whileInView={{ rotateX: 0, scale: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className={cn(
            "max-w-5xl mx-auto mt-10 rounded-2xl border-4 border-[#6C6C6C] bg-[#222222] p-2 sm:p-6 shadow-2xl",
            isMobile ? "h-[30rem]" : "h-[40rem]"
          )}
          style={{
            transformStyle: "preserve-3d",
          }}
        >
          {children}
        </motion.div>
      </div>
    </div>
  );
};