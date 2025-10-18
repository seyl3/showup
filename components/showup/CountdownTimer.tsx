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
      <div style={{
        backgroundColor: '#f3f4f6',
        border: '2px solid #d1d5db',
        borderRadius: '8px',
        padding: '16px',
        textAlign: 'center'
      }}>
        <div style={{ color: '#6b7280', fontWeight: 'bold' }}>No Active Round</div>
      </div>
    );
  }

  if (isExpired) {
    return (
      <div style={{
        backgroundColor: '#fee2e2',
        border: '2px solid #fca5a5',
        borderRadius: '8px',
        padding: '16px',
        textAlign: 'center'
      }}>
        <div style={{ color: '#b91c1c', fontWeight: 'bold', fontSize: '1.25rem' }}>⏰ TIME&apos;S UP!</div>
        <div style={{ color: '#dc2626', fontSize: '0.875rem', marginTop: '4px' }}>Submission window closed</div>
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
      return { bg: '#fee2e2', border: '#ef4444', text: '#b91c1c', timer: '#dc2626', pulse: true };
    } else if (timeLeft <= 60) {
      return { bg: '#ffedd5', border: '#f97316', text: '#c2410c', timer: '#ea580c', pulse: false };
    } else {
      return { bg: '#d1fae5', border: '#10b981', text: '#065f46', timer: '#059669', pulse: false };
    }
  };

  const style = getUrgencyStyle();

  return (
    <div style={{
      backgroundColor: style.bg,
      border: `2px solid ${style.border}`,
      borderRadius: '8px',
      padding: '24px'
    }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '0.875rem', fontWeight: 'bold', color: style.text, marginBottom: '8px' }}>
          ⏱️ TIME REMAINING
        </div>
        <div style={{
          fontSize: '3rem',
          fontFamily: 'monospace',
          fontWeight: 'bold',
          color: style.timer,
          animation: style.pulse ? 'pulse 1s infinite' : 'none'
        }}>
          {formattedTime}
        </div>
        <div style={{ fontSize: '0.75rem', color: style.text, marginTop: '8px' }}>
          {timeLeft <= 30 ? "🚨 HURRY UP!" : timeLeft <= 60 ? "⚠️ Less than a minute!" : "Submit your post now!"}
        </div>

        {/* Progress bar */}
        <div style={{
          marginTop: '16px',
          backgroundColor: '#e5e7eb',
          borderRadius: '9999px',
          height: '8px',
          overflow: 'hidden'
        }}>
          <div style={{
            height: '100%',
            backgroundColor: timeLeft <= 30 ? '#ef4444' : timeLeft <= 60 ? '#f97316' : '#10b981',
            width: `${(timeLeft / Number(submissionWindow)) * 100}%`,
            transition: 'width 1s'
          }} />
        </div>
      </div>
    </div>
  );
};
