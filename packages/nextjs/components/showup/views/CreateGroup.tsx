"use client";

import React, { useState } from "react";
import { GreenFrame } from "../GreenFrame";

interface CreateGroupProps {
  onBack: () => void;
  onCreate: (name: string) => void;
}

export const CreateGroup: React.FC<CreateGroupProps> = ({ onBack, onCreate }) => {
  const [groupName, setGroupName] = useState("");
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const handleAddFriend = () => {
    if (searchQuery.trim() && !selectedFriends.includes(searchQuery.trim())) {
      setSelectedFriends([...selectedFriends, searchQuery.trim()]);
      setSearchQuery("");
    }
  };

  const handleRemoveFriend = (friend: string) => {
    setSelectedFriends(selectedFriends.filter(f => f !== friend));
  };

  const handleCreate = () => {
    if (groupName.trim()) {
      onCreate(groupName.trim());
    }
  };

  return (
    <div className="min-h-screen animate-fade-in">
      <GreenFrame>
        <div className="max-w-2xl mx-auto px-6 py-12">
          {/* Back button */}
          <button onClick={onBack} className="mb-6 text-lg hover:opacity-70 transition-all">
            ← Back
          </button>

          {/* Title */}
          <h1 className="text-6xl font-handwritten text-center mb-12" style={{ color: "hsl(var(--primary-bright))" }}>
            CREATE
          </h1>

          {/* Form */}
          <div className="bg-white/90 backdrop-blur-sm rounded-3xl p-8 shadow-lg">
            {/* Group Name */}
            <div className="mb-6">
              <label className="block text-lg font-semibold mb-3">NAME:</label>
              <input
                type="text"
                placeholder="Group name..."
                value={groupName}
                onChange={e => setGroupName(e.target.value)}
                className="w-full px-4 py-3 border-2 rounded-2xl text-lg bg-white/80"
                style={{ borderColor: "hsl(var(--border))" }}
              />
            </div>

            {/* Add Friends */}
            <div className="mb-6">
              <label className="block text-lg font-semibold mb-3">Add friends:</label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  placeholder="Search username..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  onKeyPress={e => e.key === "Enter" && handleAddFriend()}
                  className="flex-1 px-4 py-3 border-2 rounded-2xl text-lg bg-white/80"
                  style={{ borderColor: "hsl(var(--border))" }}
                />
                <button
                  onClick={handleAddFriend}
                  disabled={!searchQuery.trim()}
                  className="px-6 py-3 rounded-2xl font-semibold text-white transition-all hover:scale-105 disabled:opacity-50"
                  style={{ background: "hsl(var(--primary))" }}
                >
                  +
                </button>
              </div>

              {/* Selected friends */}
              {selectedFriends.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {selectedFriends.map((friend, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 px-3 py-2 rounded-full text-white"
                      style={{ background: "hsl(var(--primary))" }}
                    >
                      <span>{friend}</span>
                      <button onClick={() => handleRemoveFriend(friend)} className="hover:opacity-70">
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Create button */}
            <button
              onClick={handleCreate}
              disabled={!groupName.trim()}
              className="w-full py-4 px-6 rounded-2xl text-lg font-semibold text-white transition-all hover:scale-105 disabled:opacity-50 shadow-lg"
              style={{ background: "hsl(var(--primary))" }}
            >
              Validate
            </button>
          </div>
        </div>
      </GreenFrame>
    </div>
  );
};
