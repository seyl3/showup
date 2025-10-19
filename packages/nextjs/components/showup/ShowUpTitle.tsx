import React from "react";

interface ShowUpTitleProps {
  view?: "all" | "up";
  onToggle?: (view: "all" | "up") => void;
  size?: "small" | "medium" | "large";
  interactive?: boolean;
}

export const ShowUpTitle: React.FC<ShowUpTitleProps> = ({
  view = "all",
  onToggle,
  size = "large",
  interactive = false,
}) => {
  const sizeClasses = {
    small: "text-4xl",
    medium: "text-5xl md:text-6xl",
    large: "text-6xl md:text-7xl",
  };

  return (
    <div className="relative inline-block">
      {/* Sparkles positioned around the title */}
      <span className="absolute -top-2 -left-2 text-2xl sparkle" style={{ color: "hsl(var(--primary-bright))" }}>
        ✨
      </span>
      <span className="absolute -top-2 -right-2 text-2xl sparkle" style={{ color: "hsl(var(--primary-bright))" }}>
        ✨
      </span>
      <span className="absolute -bottom-2 left-1/4 text-xl sparkle" style={{ color: "hsl(var(--primary-bright))" }}>
        ✨
      </span>

      <h1 className={`font-handwritten ${sizeClasses[size]}`}>
        <span className="text-[1.2em]" style={{ color: "hsl(var(--primary-bright))" }}>
          $
        </span>
        <span style={{ color: "hsl(var(--foreground))" }}>how</span>
        {interactive ? (
          // Show the opposite of current view
          view === "up" ? (
            // Currently viewing feed (up), show "All" as clickable
            <span
              onClick={() => onToggle?.("all")}
              className="cursor-pointer transition-colors active:text-primary"
              style={{ color: "hsl(var(--foreground))" }}
              onMouseEnter={e => (e.currentTarget.style.color = "hsl(var(--primary))")}
              onMouseLeave={e => (e.currentTarget.style.color = "hsl(var(--foreground))")}
              onTouchStart={e => (e.currentTarget.style.color = "hsl(var(--primary))")}
              onTouchEnd={e => (e.currentTarget.style.color = "hsl(var(--foreground))")}
            >
              All
            </span>
          ) : (
            // Currently viewing main (all), show "Up" as clickable
            <span
              onClick={() => onToggle?.("up")}
              className="cursor-pointer transition-colors active:text-primary"
              style={{ color: "hsl(var(--foreground))" }}
              onMouseEnter={e => (e.currentTarget.style.color = "hsl(var(--primary))")}
              onMouseLeave={e => (e.currentTarget.style.color = "hsl(var(--foreground))")}
              onTouchStart={e => (e.currentTarget.style.color = "hsl(var(--primary))")}
              onTouchEnd={e => (e.currentTarget.style.color = "hsl(var(--foreground))")}
            >
              Up
            </span>
          )
        ) : view === "up" ? (
          <span style={{ color: "hsl(var(--foreground))" }}>Up</span>
        ) : (
          <span style={{ color: "hsl(var(--foreground))" }}>All</span>
        )}
      </h1>
    </div>
  );
};
