import React from "react";

interface GreenFrameProps {
  children: React.ReactNode;
  className?: string;
}

export const GreenFrame: React.FC<GreenFrameProps> = ({ children, className = "" }) => {
  return (
    <div className={`relative w-full h-full ${className}`}>
      {/* Left green sidebar */}
      <div
        className="fixed left-0 top-0 bottom-0 w-16 md:w-24 rounded-r-[60px]"
        style={{ background: "hsl(var(--primary))" }}
      />

      {/* Right green sidebar */}
      <div
        className="fixed right-0 top-0 bottom-0 w-16 md:w-24 rounded-l-[60px]"
        style={{ background: "hsl(var(--primary))" }}
      />

      {/* Content */}
      <div className="relative z-10">{children}</div>
    </div>
  );
};
