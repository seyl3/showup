"use client";

import { useEffect, useState } from "react";
import { useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";
import { notification } from "~~/utils/scaffold-eth";

interface AutomationStatusProps {
  groupId: bigint;
  groupCreator: string;
  currentUserAddress?: string;
}

export const AutomationStatus = ({ groupId, groupCreator, currentUserAddress }: AutomationStatusProps) => {
  const [timeRemaining, setTimeRemaining] = useState<string>("");
  const [nextHourFormatted, setNextHourFormatted] = useState<string>("");

  // Read automation status
  const { data: automationData, refetch } = useScaffoldReadContract({
    contractName: "ShowUpAutomation",
    functionName: "getGroupAutomation",
    args: [groupId],
  });

  const { writeContractAsync: registerAutomation } = useScaffoldWriteContract("ShowUpAutomation");
  const { writeContractAsync: deactivateAutomation } = useScaffoldWriteContract("ShowUpAutomation");
  const { writeContractAsync: manualTrigger } = useScaffoldWriteContract("ShowUpAutomation");

  const isActive = automationData?.[0] || false;
  const lastTriggerTime = automationData?.[1] ? Number(automationData[1]) : 0;
  const nextTriggerHour = automationData?.[2] ? Number(automationData[2]) : 0;
  const waitingForRandomness = automationData?.[3] || false;
  const timeUntilNextTrigger = automationData?.[4] ? Number(automationData[4]) : 0;

  const isGroupCreator = currentUserAddress?.toLowerCase() === groupCreator?.toLowerCase();

  // Update countdown timer
  useEffect(() => {
    if (!isActive || waitingForRandomness || timeUntilNextTrigger === 0) {
      setTimeRemaining("");
      return;
    }

    const updateTimer = () => {
      const now = Math.floor(Date.now() / 1000);
      const targetTime = now + timeUntilNextTrigger;
      const diff = targetTime - now;

      if (diff <= 0) {
        setTimeRemaining("Triggering soon...");
        refetch(); // Refetch to get updated status
        return;
      }

      const hours = Math.floor(diff / 3600);
      const minutes = Math.floor((diff % 3600) / 60);
      const seconds = diff % 60;

      if (hours > 0) {
        setTimeRemaining(`${hours}h ${minutes}m ${seconds}s`);
      } else if (minutes > 0) {
        setTimeRemaining(`${minutes}m ${seconds}s`);
      } else {
        setTimeRemaining(`${seconds}s`);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [isActive, waitingForRandomness, timeUntilNextTrigger, refetch]);

  // Format next trigger hour
  useEffect(() => {
    if (nextTriggerHour >= 0 && nextTriggerHour < 24) {
      const period = nextTriggerHour >= 12 ? "PM" : "AM";
      const hour12 = nextTriggerHour === 0 ? 12 : nextTriggerHour > 12 ? nextTriggerHour - 12 : nextTriggerHour;
      setNextHourFormatted(`${hour12}:00 ${period}`);
    }
  }, [nextTriggerHour]);

  const handleRegisterAutomation = async () => {
    try {
      await registerAutomation({
        functionName: "registerGroupAutomation",
        args: [groupId],
      });
      notification.success("Automation registered! Waiting for random hour...");
      setTimeout(() => refetch(), 2000);
    } catch (error) {
      console.error("Error registering automation:", error);
      notification.error("Failed to register automation");
    }
  };

  const handleDeactivateAutomation = async () => {
    try {
      await deactivateAutomation({
        functionName: "deactivateGroupAutomation",
        args: [groupId],
      });
      notification.success("Automation deactivated");
      setTimeout(() => refetch(), 2000);
    } catch (error) {
      console.error("Error deactivating automation:", error);
      notification.error("Failed to deactivate automation");
    }
  };

  const handleManualTrigger = async () => {
    try {
      await manualTrigger({
        functionName: "manualTrigger",
        args: [groupId],
      });
      notification.success("Notification triggered manually!");
      setTimeout(() => refetch(), 2000);
    } catch (error) {
      console.error("Error triggering manually:", error);
      notification.error("Failed to trigger notification");
    }
  };

  // Not group creator - show minimal info
  if (!isGroupCreator) {
    if (!isActive) {
      return (
        <div className="card bg-base-200 shadow-sm">
          <div className="card-body p-4">
            <p className="text-sm text-base-content/70">Automated notifications not enabled for this group</p>
          </div>
        </div>
      );
    }

    return (
      <div className="card bg-base-200 shadow-sm">
        <div className="card-body p-4">
          <div className="flex items-center gap-2">
            <div className="badge badge-success badge-sm">Auto-Enabled</div>
            {!waitingForRandomness && nextHourFormatted && (
              <p className="text-sm">
                Daily at <span className="font-semibold">{nextHourFormatted}</span>
              </p>
            )}
          </div>
          {waitingForRandomness && <p className="text-sm text-base-content/70">Setting random notification time...</p>}
          {timeRemaining && (
            <div className="mt-2">
              <p className="text-xs text-base-content/60">Next notification in:</p>
              <p className="text-lg font-mono font-bold text-primary">{timeRemaining}</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Group creator - show full controls
  if (!isActive) {
    return (
      <div className="card bg-base-200 shadow-sm">
        <div className="card-body p-4">
          <h3 className="card-title text-base">Chainlink Automation</h3>
          <p className="text-sm text-base-content/70">
            Enable automated daily notifications at a random hour using Chainlink VRF & Automation
          </p>
          <div className="card-actions justify-end mt-2">
            <button className="btn btn-primary btn-sm" onClick={handleRegisterAutomation}>
              Enable Automation
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card bg-gradient-to-br from-primary/10 to-secondary/10 shadow-md border border-primary/20">
      <div className="card-body p-4">
        <div className="flex items-center justify-between">
          <h3 className="card-title text-base">Automation Active</h3>
          <div className="badge badge-success gap-1">
            <span className="inline-block w-2 h-2 bg-success-content rounded-full animate-pulse"></span>
            Live
          </div>
        </div>

        {waitingForRandomness ? (
          <div className="alert alert-info shadow-sm py-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              className="stroke-current shrink-0 w-5 h-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              ></path>
            </svg>
            <span className="text-sm">Requesting random hour from Chainlink VRF...</span>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 my-3">
              <div>
                <p className="text-xs text-base-content/60 mb-1">Daily Trigger Time</p>
                <p className="text-xl font-bold text-primary">{nextHourFormatted}</p>
              </div>
              <div>
                <p className="text-xs text-base-content/60 mb-1">Next Notification In</p>
                <p className="text-xl font-bold font-mono text-secondary">{timeRemaining || "Calculating..."}</p>
              </div>
            </div>

            {lastTriggerTime > 0 && (
              <div className="text-xs text-base-content/60">
                Last triggered: {new Date(lastTriggerTime * 1000).toLocaleString()}
              </div>
            )}
          </>
        )}

        <div className="card-actions justify-between mt-3 pt-3 border-t border-base-content/10">
          <button className="btn btn-ghost btn-xs" onClick={handleDeactivateAutomation}>
            Deactivate
          </button>
          <button className="btn btn-primary btn-sm" onClick={handleManualTrigger} disabled={waitingForRandomness}>
            Trigger Now (Test)
          </button>
        </div>
      </div>
    </div>
  );
};
