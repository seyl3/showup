"use client";

import { useState } from "react";
import { useNotificationStatus, formatBlocksToTime, notification } from "../../hooks/useShowUpContract";
import { useShowUpWrite } from "../../hooks/useShowUpContract";

export function BlockBasedNotificationTrigger({ groupId }: { groupId: bigint }) {
  const status = useNotificationStatus(groupId);
  const { writeContractAsync } = useShowUpWrite();
  const [isTriggering, setIsTriggering] = useState(false);

  const handleTrigger = async () => {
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
        notification.error("Too early! Must wait 24 hours (7200 blocks) since last trigger.");
      } else {
        notification.error("Failed to trigger notification");
      }
    } finally {
      setIsTriggering(false);
    }
  };

  if (!status) {
    return (
      <div style={{
        backgroundColor: '#f3f4f6',
        borderRadius: '8px',
        padding: '16px',
        textAlign: 'center'
      }}>
        <span>Loading notification status...</span>
      </div>
    );
  }

  // First trigger ever - can trigger anytime
  if (status.lastTriggerBlock === 0) {
    return (
      <div style={{
        backgroundColor: '#d1fae5',
        border: '2px solid #10b981',
        borderRadius: '8px',
        padding: '20px'
      }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '12px' }}>🎉 First Notification!</h3>
        <p style={{ marginBottom: '16px' }}>This is the first notification for this group. You can trigger it anytime.</p>
        <button
          onClick={handleTrigger}
          disabled={isTriggering}
          style={{
            width: '100%',
            backgroundColor: '#10b981',
            color: 'white',
            padding: '12px',
            borderRadius: '6px',
            border: 'none',
            fontWeight: 'bold',
            cursor: isTriggering ? 'not-allowed' : 'pointer'
          }}
        >
          {isTriggering ? "Triggering..." : "Trigger First Notification"}
        </button>
      </div>
    );
  }

  // Show countdown when waiting
  if (!status.canTrigger && status.blocksUntilNext > 0) {
    const estimatedTime = formatBlocksToTime(status.blocksUntilNext);
    const progress = ((7200 - status.blocksUntilNext) / 7200) * 100;

    return (
      <div style={{
        backgroundColor: '#f3f4f6',
        borderRadius: '8px',
        padding: '20px'
      }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '16px' }}>⏳ Next Window Opens In:</h3>
        <div style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '8px' }}>
          {status.blocksUntilNext} blocks
        </div>
        <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '16px' }}>
          {estimatedTime}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '8px' }}>
          Window: Blocks {status.windowStartBlock}-{status.windowEndBlock}
        </div>
        <div style={{
          width: '100%',
          height: '8px',
          backgroundColor: '#e5e7eb',
          borderRadius: '4px',
          overflow: 'hidden'
        }}>
          <div style={{
            width: `${progress}%`,
            height: '100%',
            backgroundColor: '#3b82f6',
            transition: 'width 0.3s'
          }} />
        </div>
        <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '8px', textAlign: 'center' }}>
          {Math.floor(progress)}% complete
        </div>
      </div>
    );
  }

  // Show trigger button when in window
  if (status.canTrigger) {
    return (
      <div style={{
        background: 'linear-gradient(to right, #10b981, #3b82f6)',
        borderRadius: '8px',
        padding: '20px',
        color: 'white'
      }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '12px' }}>⚡ Notification Ready!</h3>
        <p style={{ marginBottom: '16px', fontSize: '0.875rem' }}>
          24-hour cooldown has passed! You can trigger the notification now.
        </p>
        <button
          onClick={handleTrigger}
          disabled={isTriggering}
          style={{
            width: '100%',
            backgroundColor: 'white',
            color: '#3b82f6',
            padding: '14px',
            borderRadius: '6px',
            border: 'none',
            fontWeight: 'bold',
            fontSize: '1.1rem',
            cursor: isTriggering ? 'not-allowed' : 'pointer'
          }}
        >
          {isTriggering ? "Triggering..." : "📣 Trigger Daily Notification"}
        </button>
        <div style={{ fontSize: '0.75rem', marginTop: '12px', textAlign: 'center', opacity: 0.8 }}>
          Current Block: {status.currentBlock}
        </div>
      </div>
    );
  }

  return null;
}
