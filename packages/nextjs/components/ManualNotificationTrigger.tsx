"use client";

import { useState } from "react";
import { useHardcodedWriteContract } from "~~/hooks/scaffold-eth";
import { notification } from "~~/utils/scaffold-eth";

export function ManualNotificationTrigger({ groupId }: { groupId: bigint }) {
  const { writeContractAsync } = useHardcodedWriteContract({ contractName: "ShowUpStaking" });
  const [isTriggering, setIsTriggering] = useState(false);

  const handleManualTrigger = async () => {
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
    <div className="card bg-base-200 shadow-xl">
      <div className="card-body">
        <h3 className="card-title">📱 Manual Trigger Mode</h3>
        <p className="text-sm opacity-70">
          Trigger notifications anytime you want (must wait 24 hours between triggers).
          <br />
          Perfect for testing or controlled schedules.
        </p>
        <div className="divider"></div>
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
            <div className="font-bold">No waiting for windows</div>
            <div className="text-sm">First trigger can happen anytime, then every 7200 blocks (~24h)</div>
          </div>
        </div>
        <button className="btn btn-primary btn-lg" onClick={handleManualTrigger} disabled={isTriggering}>
          {isTriggering ? (
            <span className="loading loading-spinner loading-md"></span>
          ) : (
            <>
              📣 Trigger Notification Now
            </>
          )}
        </button>
      </div>
    </div>
  );
}
