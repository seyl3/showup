"use client";

import { useState } from "react";
import { BlockBasedNotificationTrigger } from "./BlockBasedNotificationTrigger";
import { ManualNotificationTrigger } from "./ManualNotificationTrigger";

type NotificationMode = "manual" | "block-based";

export function NotificationModeSelector({ groupId }: { groupId: bigint }) {
  const [mode, setMode] = useState<NotificationMode>("block-based");

  return (
    <div className="flex flex-col gap-4">
      {/* Mode Selector */}
      <div className="card bg-base-300 shadow-xl">
        <div className="card-body">
          <h2 className="card-title">Notification Mode</h2>
          <div className="form-control">
            <label className="label cursor-pointer justify-start gap-4">
              <input
                type="radio"
                name="notification-mode"
                className="radio radio-primary"
                checked={mode === "block-based"}
                onChange={() => setMode("block-based")}
              />
              <div>
                <span className="label-text font-bold">Block-Based (Recommended)</span>
                <p className="text-xs opacity-70">Oracle-free daily notifications every 24 hours</p>
              </div>
            </label>
          </div>
          <div className="divider my-0"></div>
          <div className="form-control">
            <label className="label cursor-pointer justify-start gap-4">
              <input
                type="radio"
                name="notification-mode"
                className="radio radio-primary"
                checked={mode === "manual"}
                onChange={() => setMode("manual")}
              />
              <div>
                <span className="label-text font-bold">Manual Trigger</span>
                <p className="text-xs opacity-70">Trigger notifications on demand (for testing)</p>
              </div>
            </label>
          </div>
        </div>
      </div>

      {/* Mode-Specific Component */}
      {mode === "block-based" ? (
        <BlockBasedNotificationTrigger groupId={groupId} />
      ) : (
        <ManualNotificationTrigger groupId={groupId} />
      )}

      {/* Explanation Card */}
      <div className="card bg-base-100 shadow-xl">
        <div className="card-body">
          <h3 className="card-title text-sm">ℹ️ How It Works</h3>
          {mode === "block-based" ? (
            <div className="text-sm space-y-2">
              <p>
                <strong>Block-Based Mode:</strong> After the first trigger, notifications can be triggered anytime
                after <strong>7200 blocks</strong> (~24 hours) have passed since the last trigger.
              </p>
              <ul className="list-disc list-inside opacity-70">
                <li>Fully on-chain - no oracles needed</li>
                <li>24-hour cooldown between notifications</li>
                <li>Trigger anytime after cooldown expires</li>
                <li>No windows - simple and flexible</li>
              </ul>
            </div>
          ) : (
            <div className="text-sm space-y-2">
              <p>
                <strong>Manual Mode:</strong> You control when notifications are triggered. The first trigger can happen
                anytime, then you must wait 7200 blocks between triggers.
              </p>
              <ul className="list-disc list-inside opacity-70">
                <li>Perfect for testing and development</li>
                <li>No waiting for random windows</li>
                <li>Still enforces 24-hour cooldown</li>
                <li>Subject to block timing constraints</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
