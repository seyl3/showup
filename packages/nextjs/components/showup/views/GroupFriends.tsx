"use client";

import React, { useState } from "react";

interface Friend {
  name: string;
  username: string;
}

interface GroupFriendsProps {
  groupName: string;
  members: Friend[];
  onBack: () => void;
  onAddFriend: (username: string) => void;
}

export const GroupFriends: React.FC<GroupFriendsProps> = ({ groupName, members, onBack, onAddFriend }) => {
  const [searchQuery, setSearchQuery] = useState("");

  const handleAdd = () => {
    if (searchQuery.trim()) {
      onAddFriend(searchQuery.trim());
      setSearchQuery("");
    }
  };

  return (
    <div className="min-h-screen animate-fade-in px-6 py-8">
      {/* Back button */}
      <button onClick={onBack} className="mb-6 text-lg hover:opacity-70 transition-all">
        ← Back
      </button>

      {/* Header */}
      <div className="max-w-2xl mx-auto">
        <h2 className="text-3xl font-bold mb-8">
          <span className="font-handwritten" style={{ color: "hsl(var(--primary))" }}>
            #
          </span>{" "}
          {groupName} Friends
        </h2>

        {/* Current members */}
        <div className="bg-white/90 backdrop-blur-sm rounded-3xl p-6 shadow-lg mb-6">
          <h3 className="text-xl font-bold mb-4">New Arms:</h3>
          <div className="space-y-3">
            {members.map((member, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 p-3 bg-white/60 rounded-2xl border"
                style={{ borderColor: "hsl(var(--border))" }}
              >
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center"
                  style={{ background: "hsl(var(--primary))" }}
                >
                  <span className="text-white font-bold">{member.name[0].toUpperCase()}</span>
                </div>
                <div>
                  <p className="font-semibold">{member.name}</p>
                  <p className="text-sm opacity-60">{member.username}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Search and add */}
        <div className="bg-white/90 backdrop-blur-sm rounded-3xl p-6 shadow-lg">
          <h3 className="text-xl font-bold mb-4">Add Friends:</h3>
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              placeholder="Search .eth username..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="flex-1 px-4 py-3 border-2 rounded-2xl text-lg bg-white/80"
              style={{ borderColor: "hsl(var(--border))" }}
            />
            <button
              onClick={handleAdd}
              disabled={!searchQuery.trim()}
              className="px-6 py-3 rounded-2xl font-semibold text-white transition-all hover:scale-105 disabled:opacity-50"
              style={{ background: "hsl(var(--primary))" }}
            >
              Add
            </button>
          </div>
          <button
            className="w-full py-3 px-6 rounded-2xl font-semibold border-2 transition-all hover:scale-105"
            style={{ borderColor: "hsl(var(--primary))" }}
          >
            Invite
          </button>
        </div>
      </div>
    </div>
  );
};
