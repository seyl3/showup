"use client";

import React, { useState } from "react";

interface SplashScreenProps {
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [isSwiping, setIsSwiping] = useState(false);

  const handleSwipeUp = () => {
    setIsSwiping(true);
    setTimeout(() => {
      onComplete();
    }, 600); // Match animation duration
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center overflow-hidden"
      style={{ background: "hsl(var(--background))" }}
      onTouchStart={e => {
        const touchStart = e.touches[0].clientY;
        const handleTouchMove = (moveEvent: TouchEvent) => {
          const touchEnd = moveEvent.touches[0].clientY;
          if (touchStart - touchEnd > 50) {
            // Swipe up detected
            handleSwipeUp();
            document.removeEventListener("touchmove", handleTouchMove);
          }
        };
        document.addEventListener("touchmove", handleTouchMove);
        document.addEventListener(
          "touchend",
          () => {
            document.removeEventListener("touchmove", handleTouchMove);
          },
          { once: true },
        );
      }}
    >
      {/* Left green bar */}
      <div className="fixed left-0 top-0 bottom-0 w-16 md:w-24" style={{ background: "hsl(var(--primary))" }} />

      {/* Right green bar */}
      <div className="fixed right-0 top-0 bottom-0 w-16 md:w-24" style={{ background: "hsl(var(--primary))" }} />

      {/* Title with split animation */}
      <div className="relative z-10">
        <div className={`${isSwiping ? "animate-slide-up-out" : ""}`}>
          <span className="font-handwritten text-7xl md:text-9xl" style={{ color: "hsl(var(--primary-bright))" }}>
            $
          </span>
          <span className="font-handwritten text-7xl md:text-9xl" style={{ color: "hsl(var(--foreground))" }}>
            how
          </span>
        </div>
        <div className={`${isSwiping ? "animate-slide-down-out" : ""}`}>
          <span className="font-handwritten text-7xl md:text-9xl" style={{ color: "hsl(var(--foreground))" }}>
            Up
          </span>
        </div>
      </div>

      {/* Swipe up indicator */}
      <div className="fixed bottom-8 left-0 right-0 flex flex-col items-center gap-2 animate-float">
        <p className="text-sm opacity-60">Swipe up to continue</p>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="opacity-60">
          <path d="M12 19V5M12 5L5 12M12 5L19 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
};
