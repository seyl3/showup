"use client";

import { useEffect, useState } from "react";

interface CountdownTimerProps {
  notificationTime: bigint; // When the round started (in seconds)
  submissionWindow: bigint; // Duration in seconds (e.g., 120 for 2 minutes)
  isActive: boolean; // Whether the round is active
  onExpired?: () => void; // Optional callback when timer expires
}

export const CountdownTimer = ({ notificationTime, submissionWindow, isActive, onExpired }: CountdownTimerProps) => {
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    if (!isActive) {
      setTimeLeft(0);
      setIsExpired(false);
      return;
    }

    // Calculate deadline (in milliseconds)
    const notificationTimeMs = Number(notificationTime) * 1000;
    const submissionWindowMs = Number(submissionWindow) * 1000;
    const deadline = notificationTimeMs + submissionWindowMs;

    const updateTimer = () => {
      const now = Date.now();
      const remaining = deadline - now;

      if (remaining <= 0) {
        setTimeLeft(0);
        setIsExpired(true);
        if (onExpired) {
          onExpired();
        }
      } else {
        setTimeLeft(Math.floor(remaining / 1000)); // Convert to seconds
        setIsExpired(false);
      }
    };

    // Initial update
    updateTimer();

    // Update every second
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [notificationTime, submissionWindow, isActive, onExpired]);

  if (!isActive) {
    return (
      <div className="bg-gray-100 border-2 border-gray-300 rounded-lg p-4 text-center">
        <div className="text-gray-500 font-bold">No Active Round</div>
      </div>
    );
  }

  if (isExpired) {
    return (
      <div className="bg-red-100 border-2 border-red-400 rounded-lg p-4 text-center">
        <div className="text-red-700 font-bold text-xl">⏰ TIME&apos;S UP!</div>
        <div className="text-red-600 text-sm mt-1">Submission window closed</div>
      </div>
    );
  }

  // Format time as MM:SS
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;

  // Determine urgency level for styling
  const getUrgencyStyle = () => {
    if (timeLeft <= 30) {
      // Last 30 seconds - RED and pulsing
      return {
        bgColor: "bg-red-100",
        borderColor: "border-red-500",
        textColor: "text-red-700",
        timerColor: "text-red-600",
        pulse: true,
      };
    } else if (timeLeft <= 60) {
      // Last minute - ORANGE
      return {
        bgColor: "bg-orange-100",
        borderColor: "border-orange-500",
        textColor: "text-orange-700",
        timerColor: "text-orange-600",
        pulse: false,
      };
    } else {
      // More than 1 minute - GREEN
      return {
        bgColor: "bg-green-100",
        borderColor: "border-green-500",
        textColor: "text-green-700",
        timerColor: "text-green-600",
        pulse: false,
      };
    }
  };

  const style = getUrgencyStyle();

  return (
    <div className={`${style.bgColor} border-2 ${style.borderColor} rounded-lg p-6`}>
      <div className="text-center">
        <div className={`text-sm font-bold ${style.textColor} mb-2`}>⏱️ TIME REMAINING</div>
        <div className={`text-6xl font-mono font-bold ${style.timerColor} ${style.pulse ? "animate-pulse" : ""}`}>
          {formattedTime}
        </div>
        <div className={`text-xs ${style.textColor} mt-2`}>
          {timeLeft <= 30 ? "🚨 HURRY UP!" : timeLeft <= 60 ? "⚠️ Less than a minute!" : "Submit your post now!"}
        </div>

        {/* Progress bar */}
        <div className="mt-4 bg-gray-200 rounded-full h-2 overflow-hidden">
          <div
            className={`h-full transition-all duration-1000 ${
              timeLeft <= 30 ? "bg-red-500" : timeLeft <= 60 ? "bg-orange-500" : "bg-green-500"
            }`}
            style={{
              width: `${(timeLeft / Number(submissionWindow)) * 100}%`,
            }}
          />
        </div>
      </div>
    </div>
  );
};
