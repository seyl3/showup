"use client";

import React, { useState } from "react";
import { Address } from "~~/components/scaffold-eth";

interface WelcomeSetupProps {
  connectedAddress: string;
  onComplete: (username: string) => void;
}

export const WelcomeSetup: React.FC<WelcomeSetupProps> = ({ connectedAddress, onComplete }) => {
  const [username, setUsername] = useState("");
  const [profilePicture, setProfilePicture] = useState<File | null>(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState<string>("");
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState("");

  const isValidUsername = /^[a-z0-9]{3,20}$/.test(username);
  const isFormValid = isValidUsername && profilePicture !== null;

  const handleProfilePictureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProfilePicture(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePicturePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleValidate = async () => {
    if (!isValidUsername) return;

    setIsValidating(true);
    setError("");

    try {
      const response = await fetch("/api/create-subdomain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.toLowerCase(),
          userAddress: connectedAddress,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create username");
      }

      // Simulate NFT generation animation
      setTimeout(() => {
        onComplete(username);
      }, 3000);
    } catch (err: any) {
      setError(err.message || "Failed to create username");
      setIsValidating(false);
    }
  };

  if (isValidating) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 animate-fade-in">
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 max-w-sm text-center shadow-lg">
          <h1 className="text-2xl font-handwritten mb-4">Welcome!</h1>
          <p className="text-base mb-4">Setting up your profile...</p>

          {/* Loading GIF or animation */}
          <div className="mb-4 h-48 flex items-center justify-center relative">
            {/* Replace this src with your actual GIF path */}
            <img
              src="/loading.gif"
              alt="Creating your NFT..."
              className="w-40 h-40 object-contain"
              onError={(e) => {
                // Fallback if GIF doesn't exist - show profile picture with animation
                e.currentTarget.style.display = 'none';
                const fallback = e.currentTarget.nextElementSibling;
                if (fallback) (fallback as HTMLElement).style.display = 'block';
              }}
            />
            {/* Fallback content */}
            <div style={{ display: 'none' }} className="w-full h-full flex items-center justify-center">
              {profilePicturePreview && (
                <img
                  src={profilePicturePreview}
                  alt="Profile"
                  className="w-28 h-28 rounded-full object-cover border-4"
                  style={{ borderColor: "hsl(var(--primary))" }}
                />
              )}
              {/* Animated mascot overlay */}
              <div className="absolute -top-2 -right-2 text-4xl animate-float">✨</div>
            </div>
          </div>

          <div className="flex justify-center gap-2">
            <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: "hsl(var(--primary))" }}></div>
            <div
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ background: "hsl(var(--primary))", animationDelay: "150ms" }}
            ></div>
            <div
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ background: "hsl(var(--primary))", animationDelay: "300ms" }}
            ></div>
          </div>
          <p className="text-xs opacity-60 mt-3">Registering {username}.showup.eth...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 animate-fade-in">
      <div
        className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 max-w-md shadow-lg"
        style={{ border: "2px solid hsl(var(--primary))" }}
      >
        <h1 className="text-2xl font-handwritten mb-4 text-center">
          <span>Welcome!</span>
        </h1>

        <div className="bg-white/60 border rounded-2xl p-3 mb-4" style={{ borderColor: "hsl(var(--border))" }}>
          <p className="text-xs mb-1 opacity-70">Connected Wallet:</p>
          <Address address={connectedAddress as any} />
        </div>

        <div className="mb-4">
          <label className="block text-base font-semibold mb-2">username:</label>
          <div className="flex gap-2 items-center mb-2">
            <input
              type="text"
              placeholder="username"
              value={username}
              onChange={e => setUsername(e.target.value.toLowerCase())}
              className="flex-1 px-3 py-2 border-2 rounded-2xl text-base font-mono bg-white/80"
              style={{ borderColor: "hsl(var(--border))" }}
              maxLength={20}
            />
            <span className="text-sm font-mono opacity-70 whitespace-nowrap">.showup.eth</span>
          </div>

          {username && !isValidUsername && (
            <p className="text-xs mt-1" style={{ color: "hsl(var(--brand-red))" }}>
              Must be 3-20 characters, lowercase letters and numbers only
            </p>
          )}
        </div>

        {/* Profile Picture Upload */}
        <div className="mb-4">
          <label className="block text-base font-semibold mb-2">Profile Picture: *</label>
          <div className="flex items-center gap-3">
            {profilePicturePreview && (
              <img
                src={profilePicturePreview}
                alt="Profile preview"
                className="w-16 h-16 rounded-full object-cover border-2"
                style={{ borderColor: "hsl(var(--primary))" }}
              />
            )}
            <label
              className="flex-1 px-3 py-2 border-2 rounded-2xl text-center cursor-pointer hover:bg-gray-50 transition-colors"
              style={{ borderColor: "hsl(var(--border))" }}
            >
              <input type="file" accept="image/*" onChange={handleProfilePictureChange} className="hidden" />
              <span className="text-xs">{profilePicture ? "Change Photo" : "Choose Photo"}</span>
            </label>
          </div>
          {!profilePicture && <p className="text-xs mt-1 opacity-60">Required</p>}
        </div>

        {error && (
          <div
            className="mb-3 p-2 rounded-2xl"
            style={{ background: "hsl(var(--brand-red) / 0.1)", border: "1px solid hsl(var(--brand-red))" }}
          >
            <p className="text-xs" style={{ color: "hsl(var(--brand-red))" }}>
              {error}
            </p>
          </div>
        )}

        <button
          onClick={handleValidate}
          disabled={!isFormValid}
          className={`w-full py-3 px-4 rounded-2xl text-base font-semibold transition-all ${
            isFormValid ? "hover:scale-105 shadow-lg" : "opacity-50 cursor-not-allowed"
          }`}
          style={{
            background: isFormValid ? "hsl(var(--primary))" : "hsl(var(--border))",
            color: isFormValid ? "white" : "hsl(var(--foreground) / 0.5)",
          }}
        >
          Validate
        </button>
      </div>
    </div>
  );
};
