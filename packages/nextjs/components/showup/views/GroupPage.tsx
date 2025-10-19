"use client";

import React, { useRef, useState } from "react";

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
  onViewPost?: (username: string) => void;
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
  onViewPost,
  members,
}) => {
  const [showQuitConfirmation, setShowQuitConfirmation] = useState(false);
  const [additionalStake, setAdditionalStake] = useState("");
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const needsTopUp = stakeAmount < requiredStake;
  const topUpAmount = needsTopUp ? requiredStake - stakeAmount : 0;

  // Mock friends who posted on time with images + user's own post
  const friendsWhoPosted = members.filter(m => m.hasPosted).slice(0, 4);
  // Add user's own post at the beginning
  const allPosts = [{ username: "You", hasPosted: true }, ...friendsWhoPosted];

  // Carousel handlers
  const handleTouchStart = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDragging(true);
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    setStartX(clientX);
  };

  const handleTouchEnd = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDragging) return;
    const clientX = "changedTouches" in e ? e.changedTouches[0].clientX : e.clientX;
    const diffX = startX - clientX;

    if (Math.abs(diffX) > 50) {
      if (diffX > 0 && currentSlide < friendsWhoPosted.length - 1) {
        setCurrentSlide(currentSlide + 1);
      } else if (diffX < 0 && currentSlide > 0) {
        setCurrentSlide(currentSlide - 1);
      }
    }
    setIsDragging(false);
  };

  const handleCameraClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Handle the selected image/photo
      onSubmitPost();
    }
  };

  return (
    <div className="min-h-screen animate-fade-in px-6 py-8 pb-32">
      {/* Header */}
      <div className="w-full">
        <div className="flex items-center justify-between mb-4 px-4">
          <button
            onClick={onBack}
            className="px-4 py-2 rounded-full font-semibold border-2 transition-all hover:scale-105"
            style={{ borderColor: "white", backgroundColor: "white", color: "hsl(var(--primary))" }}
          >
            ← Back
          </button>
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
        {/* Group name and picture centered below buttons */}
        <div className="flex items-center justify-center gap-4 mb-8">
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
      </div>

      <div className="max-w-4xl mx-auto">
        {/* 3D Carousel for Friends who posted */}
        {allPosts.length > 0 && (
          <div className="mb-12">
            <h3 className="text-2xl font-bold mb-6 text-center">Posts</h3>
            <div
              className="relative h-96 flex items-center justify-center perspective-1500"
              style={{ perspective: "1500px" }}
              onMouseDown={handleTouchStart}
              onMouseUp={handleTouchEnd}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {allPosts.map((friend, index) => {
                let position = index - currentSlide;
                if (position < -2) position += allPosts.length;
                if (position > 2) position -= allPosts.length;

                let transform = "";
                let zIndex = 1;
                let opacity = 0.3;

                if (position === 0) {
                  // Center card
                  transform = "translateX(0) scale(1)";
                  zIndex = 10;
                  opacity = 1;
                } else if (position === -1) {
                  // Left card
                  transform = "translateX(-280px) scale(0.85)";
                  zIndex = 5;
                  opacity = 0.7;
                } else if (position === 1) {
                  // Right card
                  transform = "translateX(280px) scale(0.85)";
                  zIndex = 5;
                  opacity = 0.7;
                } else {
                  // Hidden cards
                  transform = "translateX(0) scale(0.7)";
                  zIndex = 1;
                  opacity = 0.3;
                }

                return (
                  <div
                    key={index}
                    onClick={() => position === 0 && onViewPost && onViewPost(friend.username)}
                    className={`absolute w-72 h-80 rounded-3xl shadow-2xl overflow-hidden bg-white transition-all duration-500 ease-out ${position === 0 ? "cursor-pointer hover:scale-105" : ""}`}
                    style={{
                      transform,
                      zIndex,
                      opacity,
                      transformStyle: "preserve-3d",
                    }}
                  >
                    <div
                      className="w-full h-48 bg-gradient-to-br"
                      style={{
                        background: `linear-gradient(135deg, hsl(${(index * 60) % 360}, 70%, 60%), hsl(${(index * 60 + 30) % 360}, 70%, 70%))`,
                      }}
                    />
                    <div className="p-6">
                      <h4 className="text-xl font-bold mb-2">{friend.username}</h4>
                      <p className="text-sm opacity-60">Posted on time! ⏰</p>
                    </div>
                    {position !== 0 && <div className="absolute inset-0 bg-black/30 rounded-3xl pointer-events-none" />}
                  </div>
                );
              })}
            </div>

            {/* Carousel indicators and arrows below */}
            <div className="flex justify-center gap-2 mt-6">
              {allPosts.map((_, index) => (
                <div
                  key={index}
                  className={`w-3 h-3 rounded-full transition-all ${
                    index === currentSlide ? "bg-primary scale-125" : "bg-gray-300"
                  }`}
                  style={index === currentSlide ? { background: "hsl(var(--primary))" } : {}}
                />
              ))}
            </div>
            {/* Arrow navigation below carousel */}
            <div className="flex justify-center gap-4 mt-4">
              <button
                onClick={() => setCurrentSlide(currentSlide > 0 ? currentSlide - 1 : allPosts.length - 1)}
                className="w-10 h-10 rounded-full flex items-center justify-center transition-all opacity-30 hover:opacity-70 text-2xl"
                style={{ background: "rgba(0, 0, 0, 0.1)" }}
              >
                ←
              </button>
              <button
                onClick={() => setCurrentSlide(currentSlide < allPosts.length - 1 ? currentSlide + 1 : 0)}
                className="w-10 h-10 rounded-full flex items-center justify-center transition-all opacity-30 hover:opacity-70 text-2xl"
                style={{ background: "rgba(0, 0, 0, 0.1)" }}
              >
                →
              </button>
            </div>
          </div>
        )}

        {/* $howUp button */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileSelect}
          className="hidden"
        />
        <div className="flex justify-center mb-8">
          <button
            onClick={handleCameraClick}
            className="w-full max-w-lg py-8 px-6 rounded-3xl text-4xl font-bold text-white transition-all hover:scale-105 shadow-2xl animate-pulse-green"
            style={{ background: "hsl(var(--primary))" }}
          >
            <span className="font-handwritten">
              <span style={{ color: "white" }}>$</span>howUp
            </span>{" "}
            📸
          </button>
        </div>

        {/* Staking info - narrower container */}
        <div className="flex justify-center mb-8">
          <div className="w-full max-w-lg bg-white/90 backdrop-blur-sm rounded-3xl p-6 shadow-lg">
            <h3 className="text-xl font-bold mb-4">Staking Info</h3>
            <div className="grid grid-cols-2 gap-4 text-lg mb-4">
              <div>
                <p className="opacity-60 text-sm">Currency:</p>
                <p className="font-bold">ETH</p>
              </div>
              <div>
                <p className="opacity-60 text-sm">Already Staked:</p>
                <p className="font-bold">{stakeAmount.toFixed(4)} ETH</p>
              </div>
            </div>

            {/* Add to stake input */}
            <div className="mt-4">
              <label className="block mb-2 font-semibold">Add to Stake:</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.0001"
                  min="0"
                  placeholder="0.0000"
                  value={additionalStake}
                  onChange={e => setAdditionalStake(e.target.value)}
                  className="flex-1 px-4 py-3 border-2 rounded-2xl text-lg bg-white/80"
                  style={{ borderColor: "hsl(var(--border))" }}
                />
                <button
                  disabled={!additionalStake || parseFloat(additionalStake) <= 0}
                  className="px-6 py-3 rounded-2xl font-semibold text-white transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ background: "hsl(var(--primary))" }}
                >
                  Add
                </button>
              </div>
              <p className="text-xs opacity-60 mt-2">{stakeAmount.toFixed(4)} ETH already on the stake</p>
            </div>

            {needsTopUp && (
              <div className="mt-4 p-3 rounded-2xl" style={{ background: "hsl(var(--brand-red) / 0.1)" }}>
                <p className="font-semibold" style={{ color: "hsl(var(--brand-red))" }}>
                  Top up needed: {topUpAmount.toFixed(4)} ETH
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quit confirmation */}
      {showQuitConfirmation && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-6">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full mx-auto shadow-2xl">
            <h3 className="text-2xl font-bold mb-4 text-center">Quit Group?</h3>
            <p className="text-lg mb-6 opacity-70 text-center">Are you sure you want to leave this group?</p>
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
