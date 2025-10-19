"use client";

import React, { useState } from "react";
import { ShowUpTitle } from "../ShowUpTitle";

interface MainAppNoGroupsProps {
  username: string;
  onCreateGroup: () => void;
  onViewProfile: () => void;
  onToggleView: (view: "all" | "up") => void;
}

export const MainAppNoGroups: React.FC<MainAppNoGroupsProps> = ({
  username,
  onCreateGroup,
  onViewProfile,
  onToggleView,
}) => {
  const [currentView, setCurrentView] = useState<"all" | "up">("all");

  const handleToggle = (view: "all" | "up") => {
    setCurrentView(view);
    if (view === "up") {
      onToggleView(view);
    }
  };

  return (
    <div className="min-h-screen animate-fade-in" style={{ background: "hsl(var(--background))" }}>
      {/* Header with profile button above */}
      <header className="py-4 px-6 sticky top-0 z-10" style={{ background: "hsl(var(--background))" }}>
        <div className="max-w-6xl mx-auto">
          {/* Profile button on top right */}
          <div className="flex justify-end mb-4">
            <button
              onClick={onViewProfile}
              className="flex items-center gap-2 px-4 py-2 rounded-full hover:bg-white/60 transition-all"
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ background: "hsl(var(--primary))" }}
              >
                <span className="text-white text-sm font-bold">{username[0].toUpperCase()}</span>
              </div>
              <span className="text-sm font-medium opacity-70">{username}.showup.eth</span>
            </button>
          </div>
          {/* Title centered */}
          <div className="flex justify-center">
            <ShowUpTitle view={currentView} onToggle={handleToggle} interactive={true} size="medium" />
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="flex flex-col items-center justify-center min-h-[70vh] px-6">
        <button
          onClick={onCreateGroup}
          className="w-32 h-32 md:w-40 md:h-40 rounded-full flex items-center justify-center text-white text-6xl md:text-7xl transition-all hover:scale-110 shadow-2xl"
          style={{ background: "hsl(var(--primary))" }}
        >
          +
        </button>
        <p className="mt-8 text-xl opacity-60 italic">no groups yet...</p>
      </div>
    </div>
  );
};
