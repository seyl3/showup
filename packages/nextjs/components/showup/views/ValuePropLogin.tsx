"use client";

import React from "react";
import { DiamondButton } from "../DiamondButton";

interface ValuePropLoginProps {
  onLogin: () => void;
}

export const ValuePropLogin: React.FC<ValuePropLoginProps> = ({ onLogin }) => {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12 animate-fade-in"
      style={{ background: "hsl(var(--background))" }}
    >
      {/* Center content with more spacing */}
      <div className="flex-1 flex items-center justify-center">
        <div className="max-w-2xl mx-auto text-center space-y-3 mb-12">
          {/* Centered text with Cooper BT font and curved effect */}
          <div className="flex justify-center">
            <svg viewBox="0 0 450 85" className="w-full max-w-lg">
              <defs>
                <path id="curve1" d="M 20 65 Q 225 20, 430 65" fill="transparent" />
              </defs>
              <text fill="hsl(var(--foreground))" fontSize="34" fontWeight="400" className="font-handwritten">
                <textPath href="#curve1" startOffset="50%" textAnchor="middle">
                  Challenge Your Friends
                </textPath>
              </text>
            </svg>
          </div>
          <div className="flex justify-center">
            <svg viewBox="0 0 450 85" className="w-full max-w-lg">
              <defs>
                <path id="curve2" d="M 20 65 Q 225 20, 430 65" fill="transparent" />
              </defs>
              <text fill="hsl(var(--foreground))" fontSize="34" fontWeight="400" className="font-handwritten">
                <textPath href="#curve2" startOffset="50%" textAnchor="middle">
                  Post On Time
                </textPath>
              </text>
            </svg>
          </div>
          <div className="flex justify-center">
            <svg viewBox="0 0 450 85" className="w-full max-w-lg">
              <defs>
                <path id="curve3" d="M 20 65 Q 225 20, 430 65" fill="transparent" />
              </defs>
              <text fill="hsl(var(--foreground))" fontSize="34" fontWeight="400" className="font-handwritten">
                <textPath href="#curve3" startOffset="50%" textAnchor="middle">
                  Stake Journey
                </textPath>
              </text>
            </svg>
          </div>
          <div className="flex justify-center">
            <svg viewBox="0 0 450 85" className="w-full max-w-lg">
              <defs>
                <path id="curve4" d="M 20 65 Q 225 20, 430 65" fill="transparent" />
              </defs>
              <text fill="hsl(var(--foreground))" fontSize="34" fontWeight="400" className="font-handwritten">
                <textPath href="#curve4" startOffset="50%" textAnchor="middle">
                  Have Fun
                </textPath>
              </text>
            </svg>
          </div>
        </div>
      </div>

      {/* Diamond Login Button higher up */}
      <div className="flex justify-center mb-24">
        <DiamondButton onClick={onLogin}>
          <span className="block">Login</span>
        </DiamondButton>
      </div>
    </div>
  );
};
