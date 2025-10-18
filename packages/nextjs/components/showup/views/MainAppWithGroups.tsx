"use client";

import React from "react";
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
  return (
    <div className="min-h-screen animate-fade-in">
      {/* Header */}
      <header
        className="bg-white/80 backdrop-blur-sm border-b py-4 px-6 sticky top-0 z-10"
        style={{ borderColor: "hsl(var(--border))" }}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="w-8"></div>
          <ShowUpTitle view="all" onToggle={onToggleView} interactive={true} size="medium" />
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
      </header>

      {/* Main content */}
      <div className="flex flex-col items-center justify-center min-h-[70vh] px-6 py-12">
        {/* Groups list */}
        <div className="w-full max-w-4xl overflow-x-auto">
          <div className="flex gap-8 justify-center items-center py-8">
            {groups.map(group => (
              <button
                key={group.id}
                onClick={() => onSelectGroup(group.id)}
                className="flex flex-col items-center gap-3 hover:scale-110 transition-all"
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
