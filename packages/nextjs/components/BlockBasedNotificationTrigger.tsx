"use client";

import { useState } from "react";
import { useHardcodedWriteContract } from "~~/hooks/scaffold-eth";
import { formatBlocksToTime, getWindowProgress, useNotificationStatus } from "~~/hooks/useNotificationStatus";
import { notification } from "~~/utils/scaffold-eth";

export function BlockBasedNotificationTrigger({ groupId }: { groupId: bigint }) {
  const status = useNotificationStatus(groupId);
  const { writeContractAsync } = useHardcodedWriteContract({ contractName: "ShowUpStaking" });
  const [isTriggering, setIsTriggering] = useState(false);

  const handleTrigger = async () => {
    try {
      setIsTriggering(true);
      await writeContractAsync({
        functionName: "triggerNotification",
        args: [groupId],
      });
      notification.success("Notification triggered successfully!");
    } catch (error: any) {
      console.error("Failed to trigger:", error);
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
      <div className="card bg-base-200 shadow-xl">
        <div className="card-body">
          <div className="flex items-center gap-2">
            <span className="loading loading-spinner loading-sm"></span>
            <span>Loading notification status...</span>
          </div>
        </div>
      </div>
    );
  }

  // First trigger ever - can trigger anytime
  if (status.lastTriggerBlock === 0n) {
    return (
      <div className="card bg-success text-success-content shadow-xl">
        <div className="card-body">
          <h3 className="card-title">🎉 First Notification!</h3>
          <p>This is the first notification for this group. You can trigger it anytime.</p>
          <button className="btn btn-primary" onClick={handleTrigger} disabled={isTriggering}>
            {isTriggering ? <span className="loading loading-spinner loading-sm"></span> : "Trigger First Notification"}
          </button>
        </div>
      </div>
    );
  }

  // Show countdown when waiting for cooldown
  if (!status.canTrigger && status.blocksUntilNext > 0n) {
    const estimatedTime = formatBlocksToTime(status.blocksUntilNext);
    const progress = getWindowProgress(status.blocksUntilNext);

    return (
      <div className="card bg-base-200 shadow-xl">
        <div className="card-body">
          <h3 className="card-title">⏳ Daily Cooldown Active</h3>
          <div className="stats stats-vertical shadow">
            <div className="stat">
              <div className="stat-title">Can trigger in</div>
              <div className="stat-value text-2xl">{status.blocksUntilNext.toString()} blocks</div>
              <div className="stat-desc">{estimatedTime}</div>
            </div>
            <div className="stat">
              <div className="stat-title">Next Trigger Available</div>
              <div className="stat-value text-sm">Block {status.nextAllowedBlock.toString()}</div>
              <div className="stat-desc">Current: {status.currentBlock.toString()}</div>
            </div>
          </div>
          <progress className="progress progress-primary" value={progress} max={100}></progress>
          <div className="text-xs opacity-70 text-center">{Math.floor(progress)}% of daily cycle complete</div>
        </div>
      </div>
    );
  }

  // Show trigger button when cooldown passed
  if (status.canTrigger) {
    return (
      <div className="card bg-gradient-to-r from-success to-primary text-success-content shadow-xl">
        <div className="card-body">
          <h3 className="card-title">⚡ Ready to Trigger!</h3>
          <div className="alert alert-info">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              className="stroke-current shrink-0 w-6 h-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              ></path>
            </svg>
            <div>
              <div className="font-bold">24-hour cooldown has passed!</div>
              <div className="text-sm">You can trigger the notification now</div>
            </div>
          </div>
          <button className="btn btn-primary btn-lg" onClick={handleTrigger} disabled={isTriggering}>
            {isTriggering ? (
              <span className="loading loading-spinner loading-md"></span>
            ) : (
              <>
                📣 Trigger Daily Notification
              </>
            )}
          </button>
          <div className="text-xs opacity-70 text-center">Current Block: {status.currentBlock.toString()}</div>
        </div>
      </div>
    );
  }

  return null;
}
