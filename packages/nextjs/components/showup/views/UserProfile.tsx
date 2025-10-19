"use client";

import React, { useState } from "react";

interface UserProfileProps {
  username: string;
  streak: number;
  staked: number;
  onBack: () => void;
  onResign: () => void;
}

export const UserProfile: React.FC<UserProfileProps> = ({ username, streak, staked, onBack, onResign }) => {
  const [showConfirmation, setShowConfirmation] = useState(false);

  return (
    <div className="min-h-screen animate-fade-in px-6 py-8">
      {/* Back button */}
      <button
        onClick={onBack}
        className="mt-4 ml-4 mb-6 px-6 py-3 rounded-2xl font-semibold border-2 transition-all hover:scale-105"
        style={{ borderColor: "white", backgroundColor: "white", color: "hsl(var(--primary))" }}
      >
        ← Back
      </button>

      {/* Profile info */}
      <div className="max-w-lg mx-auto">
        <div className="bg-white/90 backdrop-blur-sm rounded-3xl p-8 shadow-lg mb-6">
          {/* Profile picture and username - vertical layout */}
          <div className="flex flex-col items-center gap-4 mb-8">
            <div
              className="w-32 h-32 rounded-full flex items-center justify-center"
              style={{ background: "hsl(var(--primary))" }}
            >
              <span className="text-white text-5xl font-bold">{username[0].toUpperCase()}</span>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{username}.showup.eth</p>
            </div>
          </div>

          {/* Stats */}
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-xl">
              <span className="text-3xl">🔥</span>
              <span className="font-semibold">streak:</span>
              <span className="font-bold" style={{ color: "hsl(var(--primary))" }}>
                {streak}
              </span>
            </div>

            <div className="flex items-center gap-3 text-xl">
              <span className="text-3xl">💰</span>
              <span className="font-semibold">staked:</span>
              <span className="font-bold" style={{ color: "hsl(var(--primary))" }}>
                {staked.toFixed(4)} ETH
              </span>
            </div>
          </div>
        </div>

        {/* Delete account button - smaller and darker red */}
        <div className="flex justify-center">
          <button
            onClick={() => setShowConfirmation(true)}
            className="py-2 px-8 rounded-2xl text-sm font-semibold text-white transition-all hover:scale-105 shadow-md"
            style={{ background: "hsl(0, 70%, 40%)" }}
          >
            Delete Account
          </button>
        </div>
      </div>

      {/* Confirmation modal */}
      {showConfirmation && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-6">
          <div className="bg-white rounded-3xl p-6 max-w-sm shadow-2xl">
            <h3 className="text-xl font-bold mb-3 text-center">Are you sure? 😢</h3>
            <p className="text-base mb-5 opacity-70 text-center">Your friends are going to miss you...</p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirmation(false)}
                className="flex-1 py-2 px-4 rounded-2xl text-sm font-semibold border-2 transition-all hover:scale-105"
                style={{ borderColor: "white", backgroundColor: "white", color: "hsl(var(--primary))" }}
              >
                Cancel
              </button>
              <button
                onClick={onResign}
                className="flex-1 py-2 px-4 rounded-2xl text-sm font-semibold text-white transition-all hover:scale-105"
                style={{ background: "hsl(0, 70%, 40%)" }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
