"use client";

import React, { useState } from "react";
import { Address } from "~~/components/scaffold-eth";

interface WelcomeSetupProps {
  connectedAddress: string;
  onComplete: (username: string) => void;
}

export const WelcomeSetup: React.FC<WelcomeSetupProps> = ({ connectedAddress, onComplete }) => {
  const [username, setUsername] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState("");

  const isValidUsername = /^[a-z0-9]{3,20}$/.test(username);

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
        <div className="bg-white/90 backdrop-blur-sm rounded-3xl p-12 max-w-md text-center shadow-lg">
          <h1 className="text-4xl font-handwritten mb-6">Welcome!</h1>
          <p className="text-lg mb-6">Preparing your NFT mascot...</p>

          {/* Fun animated mascot placeholder */}
          <div className="mb-6 h-48 flex items-center justify-center">
            <div className="text-8xl animate-float">🎨</div>
          </div>

          <div className="flex justify-center gap-2">
            <div className="w-3 h-3 rounded-full animate-pulse" style={{ background: "hsl(var(--primary))" }}></div>
            <div
              className="w-3 h-3 rounded-full animate-pulse"
              style={{ background: "hsl(var(--primary))", animationDelay: "150ms" }}
            ></div>
            <div
              className="w-3 h-3 rounded-full animate-pulse"
              style={{ background: "hsl(var(--primary))", animationDelay: "300ms" }}
            ></div>
          </div>
          <p className="text-sm opacity-60 mt-4">Building your unique NFT...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 animate-fade-in">
      <div
        className="bg-white/90 backdrop-blur-sm rounded-3xl p-8 max-w-lg shadow-lg"
        style={{ border: "2px solid hsl(var(--primary))" }}
      >
        <h1 className="text-4xl font-handwritten mb-8 text-center">
          <span>Welcome!</span>
        </h1>

        <div className="bg-white/60 border rounded-2xl p-4 mb-6" style={{ borderColor: "hsl(var(--border))" }}>
          <p className="text-sm mb-2 opacity-70">Connected Wallet:</p>
          <Address address={connectedAddress as any} />
        </div>

        <div className="mb-6">
          <label className="block text-lg font-semibold mb-3">username:</label>
          <div className="flex gap-2 items-center mb-2">
            <input
              type="text"
              placeholder="username"
              value={username}
              onChange={e => setUsername(e.target.value.toLowerCase())}
              className="flex-1 px-4 py-3 border-2 rounded-2xl text-lg font-mono bg-white/80"
              style={{ borderColor: "hsl(var(--border))" }}
              maxLength={20}
            />
            <span className="text-lg font-mono opacity-70 whitespace-nowrap">.showup.eth</span>
          </div>

          {username && !isValidUsername && (
            <p className="text-sm mt-2" style={{ color: "hsl(var(--brand-red))" }}>
              Must be 3-20 characters, lowercase letters and numbers only
            </p>
          )}
        </div>

        {error && (
          <div
            className="mb-4 p-3 rounded-2xl"
            style={{ background: "hsl(var(--brand-red) / 0.1)", border: "1px solid hsl(var(--brand-red))" }}
          >
            <p className="text-sm" style={{ color: "hsl(var(--brand-red))" }}>
              {error}
            </p>
          </div>
        )}

        <button
          onClick={handleValidate}
          disabled={!isValidUsername}
          className={`w-full py-4 px-6 rounded-2xl text-lg font-semibold transition-all ${
            isValidUsername ? "hover:scale-105 shadow-lg" : "opacity-50 cursor-not-allowed"
          }`}
          style={{
            background: isValidUsername ? "hsl(var(--primary))" : "hsl(var(--border))",
            color: isValidUsername ? "white" : "hsl(var(--foreground) / 0.5)",
          }}
        >
          Validate
        </button>

        <div className="mt-6 text-center">
          <p className="text-lg font-semibold mb-2">Gift</p>
          <p className="text-sm opacity-60">Your unique NFT mascot awaits...</p>
        </div>
      </div>
    </div>
  );
};
