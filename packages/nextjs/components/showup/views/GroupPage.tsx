"use client";

import React, { useState } from "react";

interface GroupPageProps {
  groupId: string;
  groupName: string;
  groupProfilePicture?: string;
  stakeAmount: number;
  requiredStake: number;
  onBack: () => void;
  onQuit: () => void;
  onManageFriends: () => void;
  onSubmitPost: () => void;
  members: Array<{ username: string; hasPosted: boolean }>;
}

export const GroupPage: React.FC<GroupPageProps> = ({
  groupName,
  groupProfilePicture,
  stakeAmount,
  requiredStake,
  onBack,
  onQuit,
  onManageFriends,
  onSubmitPost,
  members,
}) => {
  const [showQuitConfirmation, setShowQuitConfirmation] = useState(false);
  const needsTopUp = stakeAmount < requiredStake;
  const topUpAmount = needsTopUp ? requiredStake - stakeAmount : 0;

  return (
    <div className="min-h-screen animate-fade-in px-6 py-8">
      {/* Header */}
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <button onClick={onBack} className="text-lg hover:opacity-70 transition-all">
            ← Back
          </button>
          <div className="flex items-center gap-4">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ background: groupProfilePicture ? "transparent" : "hsl(var(--primary))" }}
            >
              {groupProfilePicture ? (
                <img src={groupProfilePicture} alt={groupName} className="w-full h-full rounded-full" />
              ) : (
                <span className="text-white text-2xl font-bold">{groupName[0].toUpperCase()}</span>
              )}
            </div>
            <h2 className="text-3xl font-bold">{groupName}</h2>
          </div>
          <div className="flex gap-2">
            <button
              onClick={onManageFriends}
              className="px-4 py-2 rounded-full hover:bg-white/60 transition-all"
              title="Add People"
            >
              👥
            </button>
            <button
              onClick={() => setShowQuitConfirmation(true)}
              className="px-4 py-2 rounded-full text-white transition-all hover:scale-110"
              style={{ background: "hsl(var(--brand-red))" }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Staking info */}
        <div className="bg-white/90 backdrop-blur-sm rounded-3xl p-6 shadow-lg mb-6">
          <h3 className="text-xl font-bold mb-4">Staking Info</h3>
          <div className="grid grid-cols-2 gap-4 text-lg">
            <div>
              <p className="opacity-60 text-sm">State:</p>
              <p className="font-bold">ETH</p>
            </div>
            <div>
              <p className="opacity-60 text-sm">Amount:</p>
              <p className="font-bold">{stakeAmount.toFixed(4)} ETH</p>
            </div>
          </div>
          {needsTopUp && (
            <div className="mt-4 p-3 rounded-2xl" style={{ background: "hsl(var(--brand-red) / 0.1)" }}>
              <p className="font-semibold" style={{ color: "hsl(var(--brand-red))" }}>
                Top up needed stake: {topUpAmount.toFixed(4)} ETH
              </p>
            </div>
          )}
        </div>

        {/* Submit button */}
        <button
          onClick={onSubmitPost}
          className="w-full py-8 px-6 rounded-3xl text-3xl font-bold text-white mb-8 transition-all hover:scale-105 shadow-2xl animate-pulse-green"
          style={{ background: "hsl(var(--primary))" }}
        >
          <span className="font-handwritten">
            <span style={{ color: "white" }}>$</span>howUp
          </span>{" "}
          📸
        </button>

        {/* Friends who posted */}
        <div className="bg-white/90 backdrop-blur-sm rounded-3xl p-6 shadow-lg">
          <h3 className="text-xl font-bold mb-4">Friends who posted on time:</h3>
          <div className="flex flex-wrap gap-4">
            {members
              .filter(m => m.hasPosted)
              .map((member, idx) => (
                <div key={idx} className="flex flex-col items-center gap-2">
                  <div
                    className="w-16 h-16 rounded-full flex items-center justify-center"
                    style={{ background: "hsl(var(--primary))" }}
                  >
                    <span className="text-white font-bold text-xl">{member.username[0].toUpperCase()}</span>
                  </div>
                  <p className="text-xs font-semibold">{member.username}</p>
                </div>
              ))}
          </div>
          {members.filter(m => m.hasPosted).length === 0 && (
            <p className="text-center opacity-60 italic py-4">No posts yet...</p>
          )}
        </div>
      </div>

      {/* Quit confirmation */}
      {showQuitConfirmation && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-6">
          <div className="bg-white rounded-3xl p-8 max-w-md shadow-2xl">
            <h3 className="text-2xl font-bold mb-4">Quit Group?</h3>
            <p className="text-lg mb-6 opacity-70">Are you sure you want to leave this group?</p>
            <div className="flex gap-4">
              <button
                onClick={() => setShowQuitConfirmation(false)}
                className="flex-1 py-3 px-6 rounded-2xl font-semibold border-2 transition-all hover:scale-105"
                style={{ borderColor: "hsl(var(--border))" }}
              >
                Cancel
              </button>
              <button
                onClick={onQuit}
                className="flex-1 py-3 px-6 rounded-2xl font-semibold text-white transition-all hover:scale-105"
                style={{ background: "hsl(var(--brand-red))" }}
              >
                Quit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
