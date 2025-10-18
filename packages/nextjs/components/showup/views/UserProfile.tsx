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
      <button onClick={onBack} className="mb-6 text-lg hover:opacity-70 transition-all">
        ← Back
      </button>

      {/* Profile info */}
      <div className="max-w-lg mx-auto">
        <div className="bg-white/90 backdrop-blur-sm rounded-3xl p-8 shadow-lg mb-6">
          {/* Profile picture and username */}
          <div className="flex items-center gap-4 mb-8">
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center"
              style={{ background: "hsl(var(--primary))" }}
            >
              <span className="text-white text-3xl font-bold">{username[0].toUpperCase()}</span>
            </div>
            <div>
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

        {/* Resign button */}
        <button
          onClick={() => setShowConfirmation(true)}
          className="w-full py-4 px-6 rounded-2xl text-lg font-semibold text-white transition-all hover:scale-105 shadow-lg"
          style={{ background: "hsl(var(--brand-red))" }}
        >
          RESIGN
        </button>
      </div>

      {/* Confirmation modal */}
      {showConfirmation && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-6">
          <div className="bg-white rounded-3xl p-8 max-w-md shadow-2xl">
            <h3 className="text-2xl font-bold mb-4">Are you sure?</h3>
            <p className="text-lg mb-6 opacity-70">
              Are you sure you want to quit the app? This action cannot be undone.
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => setShowConfirmation(false)}
                className="flex-1 py-3 px-6 rounded-2xl font-semibold border-2 transition-all hover:scale-105"
                style={{ borderColor: "hsl(var(--border))" }}
              >
                Cancel
              </button>
              <button
                onClick={onResign}
                className="flex-1 py-3 px-6 rounded-2xl font-semibold text-white transition-all hover:scale-105"
                style={{ background: "hsl(var(--brand-red))" }}
              >
                Resign
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
