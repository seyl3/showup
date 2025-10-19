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
      {/* Title with vertical layout and split animation */}
      <div className="relative z-10 flex flex-col items-center">
        {/* $how - slides up */}
        <div className={`${isSwiping ? "animate-slide-up-out" : ""}`}>
          <span className="font-handwritten text-7xl md:text-9xl" style={{ color: "hsl(var(--primary-bright))" }}>
            $
          </span>
          <span className="font-handwritten text-7xl md:text-9xl" style={{ color: "hsl(var(--foreground))" }}>
            how
          </span>
        </div>
        {/* Up - slides down */}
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

      {/* Huge discrete button alternative to swipe */}
      <button
        onClick={handleSwipeUp}
        className="fixed bottom-32 right-8 w-32 h-32 rounded-full flex items-center justify-center transition-all opacity-10 hover:opacity-40 hover:scale-110 text-6xl"
        style={{ background: "rgba(0, 0, 0, 0.1)" }}
        aria-label="Continue"
      >
        ↑
      </button>
    </div>
  );
};
