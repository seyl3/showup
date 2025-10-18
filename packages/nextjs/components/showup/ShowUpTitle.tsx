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
    small: "text-3xl",
    medium: "text-4xl",
    large: "text-5xl md:text-6xl",
  };

  return (
    <h1 className={`font-handwritten ${sizeClasses[size]}`}>
      <span style={{ color: "hsl(var(--primary-bright))" }}>$</span>
      <span style={{ color: "hsl(var(--foreground))" }}>how</span>
      {interactive ? (
        <>
          <span
            onClick={() => view === "all" && onToggle?.("up")}
            className={`${view === "all" ? "opacity-30" : "cursor-pointer hover:opacity-70"} transition-all`}
            style={{ color: "hsl(var(--foreground))" }}
          >
            Up
          </span>
          <span
            onClick={() => view === "up" && onToggle?.("all")}
            className={`${view === "up" ? "opacity-30" : "cursor-pointer hover:opacity-70"} transition-all`}
            style={{ color: "hsl(var(--foreground))" }}
          >
            All
          </span>
        </>
      ) : view === "up" ? (
        <span style={{ color: "hsl(var(--foreground))" }}>Up</span>
      ) : (
        <span style={{ color: "hsl(var(--foreground))" }}>All</span>
      )}
    </h1>
  );
};
