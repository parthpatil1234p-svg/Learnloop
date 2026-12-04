"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface AnimatedRaysProps {
  className?: string;
  children?: React.ReactNode;
}

export function AnimatedRays({ className = "", children }: AnimatedRaysProps) {
  const [isDark, setIsDark] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const checkDark = () => document.documentElement.classList.contains("dark");
    setIsDark(checkDark());

    const observer = new MutationObserver(() => setIsDark(checkDark()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  const stripes = `repeating-linear-gradient(
    100deg,
    var(--stripe-color) 0%,
    var(--stripe-color) 7%,
    transparent 10%,
    transparent 12%,
    var(--stripe-color) 16%
  )`;
  const rainbow = `repeating-linear-gradient(
    100deg,
    #6366f1 10%,
    #818cf8 15%,
    #06b6d4 20%,
    #10b981 25%,
    #6366f1 30%
  )`;

  return (
    <div className={cn("relative w-full overflow-hidden", className)}>
      {mounted && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: `${stripes}, ${rainbow}`,
            backgroundSize: "300%, 200%",
            backgroundPosition: "50% 50%, 50% 50%",
            filter: isDark
              ? "blur(14px) opacity(32%) saturate(180%)"
              : "blur(14px) opacity(22%) invert(100%)",
            maskImage: "radial-gradient(ellipse at 70% 0%, black 35%, transparent 72%)",
            WebkitMaskImage: "radial-gradient(ellipse at 70% 0%, black 35%, transparent 72%)",
          }}
        >
          <div
            className="animate-aurora-bg absolute inset-0"
            style={{
              backgroundImage: `${stripes}, ${rainbow}`,
              backgroundSize: "200%, 100%",
              mixBlendMode: "difference",
            }}
          />
        </div>
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export default AnimatedRays;
