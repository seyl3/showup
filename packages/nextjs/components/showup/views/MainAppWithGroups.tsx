"use client";

import React, { useState } from "react";
import { ShowUpTitle } from "../ShowUpTitle";

interface Group {
  id: string;
  name: string;
  profilePicture?: string;
}

interface MainAppWithGroupsProps {
  username: string;
  groups: Group[];
  onCreateGroup: () => void;
  onViewProfile: () => void;
  onSelectGroup: (groupId: string) => void;
  onToggleView: (view: "all" | "up") => void;
}

export const MainAppWithGroups: React.FC<MainAppWithGroupsProps> = ({
  username,
  groups,
  onCreateGroup,
  onViewProfile,
  onSelectGroup,
  onToggleView,
}) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [currentView, setCurrentView] = useState<"all" | "up">("all");
  const itemsPerPage = 3;
  const maxSlide = Math.max(0, Math.ceil(groups.length / itemsPerPage) - 1);

  // Only show arrows if there are more groups than can fit on screen
  const showArrows = groups.length > 3;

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
      <div className="flex flex-col items-center justify-center min-h-[70vh] px-6 py-12">
        {/* Groups carousel */}
        <div className="w-full max-w-4xl">
          <div className="overflow-hidden">
            <div
              className="flex gap-8 items-center py-8 transition-transform duration-500 ease-out"
              style={{
                transform: `translateX(calc(-${currentSlide * 100}% - ${currentSlide * 2}rem))`,
                justifyContent: currentSlide === 0 ? 'center' : 'flex-start',
                paddingLeft: currentSlide === 0 ? '0' : 'calc(50% - 8rem)'
              }}
            >
              {groups.map(group => (
                <button
                  key={group.id}
                  onClick={() => onSelectGroup(group.id)}
                  className="flex flex-col items-center gap-3 hover:scale-110 transition-all flex-shrink-0"
                  style={{ minWidth: '160px' }}
                >
                  <div
                    className="w-24 h-24 md:w-32 md:h-32 rounded-full flex items-center justify-center shadow-lg"
                    style={{ background: group.profilePicture ? "transparent" : "hsl(var(--primary))" }}
                  >
                    {group.profilePicture ? (
                      <img src={group.profilePicture} alt={group.name} className="w-full h-full rounded-full" />
                    ) : (
                      <span className="text-white text-3xl md:text-4xl font-bold">{group.name[0].toUpperCase()}</span>
                    )}
                  </div>
                  <p className="font-semibold text-sm md:text-base">{group.name}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Arrow navigation below carousel */}
          {showArrows && (
            <div className="flex justify-center gap-4 mt-4">
              <button
                onClick={() => setCurrentSlide(currentSlide > 0 ? currentSlide - 1 : 0)}
                disabled={currentSlide === 0}
                className="w-10 h-10 rounded-full flex items-center justify-center transition-all opacity-30 hover:opacity-70 text-2xl disabled:opacity-10"
                style={{ background: "rgba(0, 0, 0, 0.1)" }}
              >
                ←
              </button>
              <button
                onClick={() => setCurrentSlide(currentSlide < maxSlide ? currentSlide + 1 : maxSlide)}
                disabled={currentSlide === maxSlide}
                className="w-10 h-10 rounded-full flex items-center justify-center transition-all opacity-30 hover:opacity-70 text-2xl disabled:opacity-10"
                style={{ background: "rgba(0, 0, 0, 0.1)" }}
              >
                →
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Floating + button */}
      <button
        onClick={onCreateGroup}
        className="fixed bottom-8 left-1/2 transform -translate-x-1/2 w-16 h-16 rounded-full flex items-center justify-center text-white text-4xl transition-all hover:scale-110 shadow-2xl z-20"
        style={{ background: "hsl(var(--primary))" }}
      >
        +
      </button>
    </div>
  );
};
