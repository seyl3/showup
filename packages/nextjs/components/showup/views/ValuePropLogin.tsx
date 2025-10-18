"use client";

import React from "react";
import { DiamondButton } from "../DiamondButton";
import { GreenFrame } from "../GreenFrame";

interface ValuePropLoginProps {
  onLogin: () => void;
}

export const ValuePropLogin: React.FC<ValuePropLoginProps> = ({ onLogin }) => {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 animate-fade-in">
      <GreenFrame>
        <div className="max-w-2xl mx-auto text-center py-12">
          {/* Left curved text */}
          <div className="fixed left-24 md:left-32 top-1/4 -rotate-12 text-xl md:text-2xl font-semibold space-y-4">
            <p className="transform -rotate-6">Challenge</p>
            <p className="transform rotate-3">Your Friends</p>
            <p className="transform -rotate-6 mt-8">Post On Time</p>
          </div>

          {/* Center notification mock */}
          <div className="mb-12">
            <div
              className="inline-block bg-white/90 backdrop-blur-sm px-8 py-6 rounded-3xl shadow-2xl border-2"
              style={{ borderColor: "hsl(var(--primary))" }}
            >
              <div className="flex items-center gap-3">
                <span className="text-3xl font-handwritten" style={{ color: "hsl(var(--primary-bright))" }}>
                  $
                </span>
                <span className="text-3xl font-handwritten" style={{ color: "hsl(var(--foreground))" }}>
                  how
                </span>
              </div>
              <p className="text-lg mt-2 font-semibold">You have 2 mins to Post!</p>
              <p className="text-sm opacity-60 mt-1">Time to be real</p>
            </div>
          </div>

          {/* Right curved text */}
          <div className="fixed right-24 md:right-32 top-1/3 rotate-12 text-xl md:text-2xl font-semibold space-y-4">
            <p className="transform rotate-6">Stake Journey</p>
            <p className="transform -rotate-3 mt-8">Have Fun</p>
          </div>

          {/* Diamond Login Button */}
          <div className="flex justify-center mt-16">
            <DiamondButton onClick={onLogin}>Login</DiamondButton>
          </div>
        </div>
      </GreenFrame>
    </div>
  );
};
