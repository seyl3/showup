"use client";

import { useState } from "react";
import { useShowUpWrite, notification } from "../../hooks/useShowUpContract";

export function ManualNotificationTrigger({ groupId }: { groupId: bigint }) {
  const { writeContractAsync } = useShowUpWrite();
  const [isTriggering, setIsTriggering] = useState(false);

  const handleManualTrigger = async () => {
    try {
      setIsTriggering(true);
      await writeContractAsync({
        functionName: "triggerNotification",
        args: [groupId],
      });
      notification.success("Notification triggered successfully!");
    } catch (err: unknown) {
      console.error("Failed to trigger:", err);
      const error = err as Error & { message?: string };
      if (error?.message?.includes("TooEarlyToTrigger")) {
        notification.error("Too early! Must wait 7200 blocks (~24h) since last trigger.");
      } else if (error?.message?.includes("NotificationWindowClosed")) {
        notification.error("Notification window has closed. Wait for the next one.");
      } else if (error?.message?.includes("RoundAlreadyActive")) {
        notification.error("A round is already active. Resolve it first.");
      } else {
        notification.error("Failed to trigger notification");
      }
    } finally {
      setIsTriggering(false);
    }
  };

  return (
    <div style={{
      backgroundColor: '#dbeafe',
      border: '2px solid #3b82f6',
      borderRadius: '8px',
      padding: '20px'
    }}>
      <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '12px', color: '#1e40af' }}>
        📱 Manual Trigger Mode
      </h3>
      <p style={{ fontSize: '0.875rem', color: '#1e3a8a', marginBottom: '12px' }}>
        Trigger notifications anytime you want (must wait 24 hours between triggers).
        <br />
        Perfect for testing or controlled schedules.
      </p>
      <div style={{
        backgroundColor: '#e0e7ff',
        border: '1px solid #818cf8',
        borderRadius: '6px',
        padding: '12px',
        marginBottom: '16px'
      }}>
        <div style={{ fontSize: '0.875rem', fontWeight: 'bold', color: '#4338ca', marginBottom: '4px' }}>
          No waiting for windows
        </div>
        <div style={{ fontSize: '0.75rem', color: '#4338ca' }}>
          First trigger can happen anytime, then every 7200 blocks (~24h)
        </div>
      </div>
      <button
        onClick={handleManualTrigger}
        disabled={isTriggering}
        style={{
          width: '100%',
          backgroundColor: '#3b82f6',
          color: 'white',
          padding: '14px',
          borderRadius: '6px',
          border: 'none',
          fontWeight: 'bold',
          fontSize: '1.1rem',
          cursor: isTriggering ? 'not-allowed' : 'pointer'
        }}
      >
        {isTriggering ? "Triggering..." : "📣 Trigger Notification Now"}
      </button>
    </div>
  );
}
