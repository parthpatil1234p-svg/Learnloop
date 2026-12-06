"use client";

import React, { useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";

export interface AuroraHeroProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Optional title text when rendered standalone as a hero banner. */
  title?: string;
  /** Render purely as an ambient fluted-glass aurora backdrop behind children or parent content. */
  backgroundOnly?: boolean;
  children?: React.ReactNode;
}

export function AuroraHero({
  title,
  backgroundOnly = false,
  children,
  className,
  ...props
}: AuroraHeroProps) {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);
  const rawId = useId();
  const filterId = `fluted-${rawId.replace(/:/g, "")}`;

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

  const filterImageHref =
    "data:image/svg+xml," +
    encodeURIComponent(`
    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1' color-interpolation-filters='sRGB'>
      <g>
        <rect width='1' height='1' fill='black' />
        <rect width='1' height='1' fill='url(#red)' style='mix-blend-mode:screen' />
        <rect width='1' height='1' fill='url(#green)' style='mix-blend-mode:screen' />
        <rect width='1' height='1' fill='url(#yellow)' style='mix-blend-mode:screen' />
      </g>
      <defs>
        <radialGradient id='yellow' cx='0' cy='0' r='1'>
          <stop stop-color='yellow' />
          <stop stop-color='yellow' offset='1' stop-opacity='0' />
        </radialGradient>
        <radialGradient id='green' cx='1' cy='0' r='1'>
          <stop stop-color='green' />
          <stop stop-color='green' offset='1' stop-opacity='0' />
        </radialGradient>
        <radialGradient id='red' cx='0' cy='1' r='1'>
          <stop stop-color='red' />
          <stop stop-color='red' offset='1' stop-opacity='0' />
        </radialGradient>
      </defs>
    </svg>
  `);

  const stripes = `repeating-linear-gradient(
    100deg,
    var(--aurora-stripe) 0%,
    var(--aurora-stripe) 7%,
    transparent 10%,
    transparent 12%,
    var(--aurora-stripe) 16%
  )`;

  const rainbow = `repeating-linear-gradient(
    100deg,
    #60a5fa 10%,
    #e879f9 15%,
    #60a5fa 20%,
    #5eead4 25%,
    #60a5fa 30%
  )`;

  const showStandaloneTitle = !backgroundOnly && !children && Boolean(title);

  return (
    <div
      className={cn(
        "aurora-hero-wrapper relative overflow-hidden",
        showStandaloneTitle && "min-h-[400px] h-[500px] w-full sm:h-[600px]",
        className
      )}
      style={
        {
          "--aurora-stripe": isDark ? "#141413" : "#fcfbf7",
          "--aurora-filter": isDark
            ? "blur(11px) opacity(42%) saturate(185%)"
            : "blur(14px) opacity(28%) saturate(145%)",
        } as React.CSSProperties
      }
      {...props}
    >
      <style>{`
        @keyframes auroraHeroSmoothBg {
          from { background-position: 50% 50%, 50% 50%; }
          to { background-position: 350% 50%, 350% 50%; }
        }
        .aurora-hero-drift {
          animation: auroraHeroSmoothBg 60s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .aurora-hero-drift {
            animation: none;
          }
        }
      `}</style>

      {mounted && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            maskImage:
              "radial-gradient(ellipse at 92% 6%, black 34%, rgba(0, 0, 0, 0.45) 56%, transparent 82%)",
            WebkitMaskImage:
              "radial-gradient(ellipse at 92% 6%, black 34%, rgba(0, 0, 0, 0.45) 56%, transparent 82%)",
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `${stripes}, ${rainbow}`,
              backgroundSize: "300%, 200%",
              backgroundPosition: "50% 50%, 50% 50%",
              filter: "var(--aurora-filter)",
            }}
          >
            <div
              className="aurora-hero-drift absolute inset-0"
              style={{
                backgroundImage: `${stripes}, ${rainbow}`,
                backgroundSize: "200%, 100%",
                mixBlendMode: isDark ? "difference" : "soft-light",
              }}
            />
          </div>

          <div
            className="absolute inset-0"
            style={{
              backdropFilter: `contrast(0.95) blur(6px) url(#${filterId})`,
              WebkitBackdropFilter: `contrast(0.95) blur(6px) url(#${filterId})`,
            }}
          />
        </div>
      )}

      {showStandaloneTitle && (
        <div className="relative z-10 flex h-full w-full items-center justify-center p-6 text-center">
          <h1 className="font-serif text-4xl font-bold text-on-surface sm:text-5xl">{title}</h1>
        </div>
      )}

      {children && <div className="relative z-10 h-full w-full">{children}</div>}

      <svg
        version="1.1"
        xmlns="http://www.w3.org/2000/svg"
        xmlnsXlink="http://www.w3.org/1999/xlink"
        colorInterpolationFilters="sRGB"
        style={{ position: "absolute", opacity: 0, height: 0, width: 0, pointerEvents: "none" }}
        aria-hidden="true"
        focusable="false"
      >
        <filter id={filterId} primitiveUnits="objectBoundingBox">
          <feImage
            x="0"
            y="0"
            result="image_0"
            crossOrigin="anonymous"
            href={filterImageHref}
            preserveAspectRatio="none meet"
            width=".03"
            height="1"
          />
          <feTile in="image_0" result="tile_0" />
          <feGaussianBlur
            stdDeviation=".0001"
            edgeMode="none"
            in="tile_0"
            result="bar_smoothness"
            x="0"
            y="0"
          />
          <feDisplacementMap
            scale=".08"
            xChannelSelector="R"
            yChannelSelector="G"
            in="SourceGraphic"
            in2="bar_smoothness"
            result="displacement_0"
          />
        </filter>
      </svg>
    </div>
  );
}

export default AuroraHero;
