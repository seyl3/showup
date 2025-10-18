"use client";

import { useState } from "react";
import { useAccount } from "wagmi";
import { useMiniKit } from "@coinbase/onchainkit/minikit";
import { CountdownTimer } from "../../components/showup/CountdownTimer";
import { BlockBasedNotificationTrigger } from "../../components/showup/BlockBasedNotificationTrigger";
import { ManualNotificationTrigger } from "../../components/showup/ManualNotificationTrigger";
import { Address } from "../../components/showup/Address";
import {
  useShowUpGlobalStats,
  useShowUpGroup,
  useShowUpUserData,
  useShowUpUserGroupStatus,
  useShowUpWrite,
  notification,
} from "../../hooks/useShowUpContract";

export default function ShowUpPage() {
  const { address: connectedAddress } = useAccount();
  const { context } = useMiniKit();

  // Format display name from MiniKit context
  const displayUsername = context?.user?.username
    ? `@${context.user.username}`
    : context?.user?.displayName
    ? context.user.displayName
    : context?.user?.fid
    ? `User #${context.user.fid}`
    : "Guest";
  const [groupIdInput, setGroupIdInput] = useState<string>("1");
  const [newGroupName, setNewGroupName] = useState<string>("");
  const [joinGroupId, setJoinGroupId] = useState<string>("");
  const [leaveGroupId, setLeaveGroupId] = useState<string>("");
  const [stakeGroupId, setStakeGroupId] = useState<string>("");
  const [stakeAmount, setStakeAmount] = useState<string>("0.01");
  const [submitGroupId, setSubmitGroupId] = useState<string>("");
  const [submitContent, setSubmitContent] = useState<string>("");
  const [adminGroupId, setAdminGroupId] = useState<string>("");
  const [notificationMode, setNotificationMode] = useState<"block" | "manual">("block");

  // Get global stats
  const { totalGroups, groupCounter, stakeAmount: requiredStakeAmount, submissionWindow } = useShowUpGlobalStats();

  // Get specific group info
  const { groupInfo, groupMembers, groupRoundInfo } = useShowUpGroup(
    groupIdInput ? BigInt(groupIdInput) : undefined
  );

  // Get user data
  const { userGroups } = useShowUpUserData(connectedAddress);

  // Get user's stake for the inspected group
  const { userGroupStake, userRoundStatus, needsTopUp } = useShowUpUserGroupStatus(
    groupIdInput ? BigInt(groupIdInput) : undefined,
    connectedAddress
  );

  // Write functions
  const { writeContractAsync } = useShowUpWrite();

  const handleCreateGroup = async () => {
    if (!newGroupName) return;
    try {
      await writeContractAsync({
        functionName: "createGroup",
        args: [newGroupName],
      });
      setNewGroupName("");
      notification.success("Group created successfully!");
    } catch (e) {
      console.error("Error creating group:", e);
      notification.error("Failed to create group");
    }
  };

  const handleJoinGroup = async () => {
    if (!joinGroupId) return;
    try {
      await writeContractAsync({
        functionName: "joinGroup",
        args: [BigInt(joinGroupId)],
      });
      setJoinGroupId("");
      notification.success("Joined group successfully!");
    } catch (e) {
      console.error("Error joining group:", e);
      notification.error("Failed to join group");
    }
  };

  const handleLeaveGroup = async () => {
    if (!leaveGroupId) return;
    try {
      await writeContractAsync({
        functionName: "leaveGroup",
        args: [BigInt(leaveGroupId)],
      });
      setLeaveGroupId("");
      notification.success("Left group successfully!");
    } catch (e) {
      console.error("Error leaving group:", e);
      notification.error("Failed to leave group");
    }
  };

  const handleStakeForGroup = async () => {
    if (!stakeGroupId || !stakeAmount) return;
    try {
      await writeContractAsync({
        functionName: "stakeForGroup",
        args: [BigInt(stakeGroupId)],
        value: BigInt(Math.floor(parseFloat(stakeAmount) * 1e18)),
      });
      notification.success(`Successfully staked ${stakeAmount} ETH for group ${stakeGroupId}!`);
    } catch (e: any) {
      console.error("Error staking for group:", e);
      if (e?.message?.includes("MustBeGroupMember")) {
        notification.error(`❌ You must JOIN group ${stakeGroupId} first before staking!`);
      } else if (e?.message?.includes("InvalidGroupId")) {
        notification.error(`❌ Group ${stakeGroupId} does not exist!`);
      } else if (e?.message?.includes("MustSendETH")) {
        notification.error(`❌ You must send ETH to stake!`);
      } else {
        notification.error("Failed to stake for group");
      }
    }
  };

  const handleSubmitPost = async () => {
    if (!submitGroupId || !submitContent) return;
    try {
      const contentHash = `0x${submitContent.padEnd(64, "0")}` as `0x${string}`;
      await writeContractAsync({
        functionName: "submitPost",
        args: [BigInt(submitGroupId), contentHash],
      });
      setSubmitContent("");
      notification.success("Post submitted successfully!");
    } catch (e) {
      console.error("Error submitting post:", e);
      notification.error("Failed to submit post");
    }
  };

  const handleResolveRound = async () => {
    if (!adminGroupId) return;
    try {
      await writeContractAsync({
        functionName: "resolveRound",
        args: [BigInt(adminGroupId)],
      });
      notification.success("Round resolved successfully!");
    } catch (e) {
      console.error("Error resolving round:", e);
      notification.error("Failed to resolve round");
    }
  };

  const handleNuclearReset = async () => {
    const confirmed = window.confirm(
      "⚠️ NUCLEAR RESET WARNING ⚠️\n\n" +
        "This will PERMANENTLY DELETE:\n" +
        "• All groups\n" +
        "• All stakes\n" +
        "• All rounds\n" +
        "• All counters\n\n" +
        "This action CANNOT be undone!\n\n" +
        "Are you absolutely sure?"
    );

    if (!confirmed) return;

    try {
      await writeContractAsync({
        functionName: "nuclearReset",
      });
      notification.success("☢️ Nuclear reset executed! All data cleared.");
    } catch (e) {
      console.error("Error executing nuclear reset:", e);
      notification.error("Failed to execute nuclear reset");
    }
  };

  if (!connectedAddress) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <div style={{
          backgroundColor: '#dbeafe',
          border: '2px solid #3b82f6',
          borderRadius: '8px',
          padding: '32px',
          maxWidth: '400px',
          margin: '0 auto'
        }}>
          <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', marginBottom: '16px', color: '#1e40af' }}>
            Welcome to ShowUp
          </h1>
          <p style={{ fontSize: '1.125rem', color: '#1e3a8a', marginBottom: '24px' }}>
            Please connect your wallet to continue
          </p>
          <p style={{ fontSize: '0.875rem', color: '#60a5fa' }}>
            Connected via Farcaster as: {context?.user?.displayName || "Guest"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '16px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '24px' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '8px' }}>
          ShowUp
        </h1>
        <p style={{ color: '#6b7280' }}>Block-Based Notifications | Oracle-Free</p>

        {/* User Profile Info */}
        {context?.user && (
          <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            {/* Profile Picture */}
            {context.user.pfpUrl && (
              <img
                src={context.user.pfpUrl}
                alt="Profile"
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  border: '2px solid #3b82f6'
                }}
              />
            )}

            {/* Display Name / Username */}
            <div style={{
              fontSize: '1.125rem',
              fontWeight: '600',
              color: '#1f2937'
            }}>
              {displayUsername}
            </div>

            {/* FID Badge */}
            <div style={{
              backgroundColor: '#dbeafe',
              color: '#1e40af',
              padding: '4px 12px',
              borderRadius: '12px',
              fontSize: '0.75rem',
              fontWeight: '600'
            }}>
              FID: {context.user.fid}
            </div>

            {/* Wallet Address */}
            {connectedAddress && (
              <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                <Address address={connectedAddress} />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Global Stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: '12px',
        marginBottom: '24px'
      }}>
        <div style={{ backgroundColor: '#dbeafe', border: '2px solid #3b82f6', borderRadius: '8px', padding: '16px' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#1e40af', textTransform: 'uppercase' }}>
            Total Groups
          </div>
          <div style={{ fontSize: '1.875rem', fontWeight: 'bold', color: '#1e3a8a' }}>
            {totalGroups?.toString() || "0"}
          </div>
        </div>
        <div style={{ backgroundColor: '#d1fae5', border: '2px solid #10b981', borderRadius: '8px', padding: '16px' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#065f46', textTransform: 'uppercase' }}>
            Group Counter
          </div>
          <div style={{ fontSize: '1.875rem', fontWeight: 'bold', color: '#047857' }}>
            {groupCounter?.toString() || "0"}
          </div>
        </div>
        <div style={{ backgroundColor: '#fef3c7', border: '2px solid #f59e0b', borderRadius: '8px', padding: '16px' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#92400e', textTransform: 'uppercase' }}>
            Stake Amount
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#b45309' }}>
            {requiredStakeAmount ? (Number(requiredStakeAmount) / 1e18).toFixed(4) : "0"} ETH
          </div>
        </div>
      </div>

      {/* Your Groups */}
      <div style={{
        backgroundColor: '#f3f4f6',
        border: '2px solid #d1d5db',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '24px'
      }}>
        <h3 style={{ fontWeight: 'bold', marginBottom: '12px' }}>Your Groups</h3>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {userGroups && (userGroups as bigint[]).length > 0 ? (
            (userGroups as bigint[]).map((groupId, idx) => (
              <span
                key={idx}
                style={{
                  backgroundColor: '#3b82f6',
                  color: 'white',
                  padding: '6px 12px',
                  borderRadius: '9999px',
                  fontWeight: '600'
                }}
              >
                #{groupId.toString()}
              </span>
            ))
          ) : (
            <span style={{ color: '#6b7280', fontStyle: 'italic' }}>No groups joined</span>
          )}
        </div>
      </div>

      {/* Nuclear Reset Button */}
      <div style={{
        backgroundColor: '#fee2e2',
        border: '2px solid #ef4444',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <h3 style={{ fontWeight: 'bold', color: '#991b1b' }}>Testing Only</h3>
          <div style={{ fontSize: '0.75rem', color: '#7f1d1d' }}>Reset all contract data instantly</div>
        </div>
        <button
          onClick={handleNuclearReset}
          style={{
            backgroundColor: '#f59e0b',
            color: 'white',
            padding: '8px 16px',
            borderRadius: '6px',
            border: 'none',
            fontWeight: 'bold',
            cursor: 'pointer'
          }}
        >
          ☢️ NUCLEAR RESET
        </button>
      </div>

      {/* Action Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px', marginBottom: '24px' }}>
        {/* Create Group */}
        <div style={{ backgroundColor: '#d1fae5', border: '2px solid #10b981', borderRadius: '8px', padding: '20px' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '16px', color: '#065f46' }}>
            CREATE GROUP
          </h2>
          <input
            type="text"
            placeholder="Group Name"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            style={{
              width: '100%',
              padding: '12px',
              border: '2px solid #d1d5db',
              borderRadius: '6px',
              marginBottom: '12px',
              fontFamily: 'monospace'
            }}
          />
          <button
            onClick={handleCreateGroup}
            style={{
              width: '100%',
              backgroundColor: '#10b981',
              color: 'white',
              fontWeight: 'bold',
              padding: '12px',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            ✨ CREATE GROUP
          </button>
        </div>

        {/* Join Group */}
        <div style={{ backgroundColor: '#dbeafe', border: '2px solid #3b82f6', borderRadius: '8px', padding: '20px' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '16px', color: '#1e40af' }}>
            JOIN GROUP
          </h2>
          <input
            type="number"
            placeholder="Group ID"
            value={joinGroupId}
            onChange={(e) => setJoinGroupId(e.target.value)}
            style={{
              width: '100%',
              padding: '12px',
              border: '2px solid #d1d5db',
              borderRadius: '6px',
              marginBottom: '12px',
              fontFamily: 'monospace'
            }}
          />
          <button
            onClick={handleJoinGroup}
            style={{
              width: '100%',
              backgroundColor: '#3b82f6',
              color: 'white',
              fontWeight: 'bold',
              padding: '12px',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            🚀 JOIN GROUP
          </button>
        </div>

        {/* Stake for Group */}
        <div style={{ backgroundColor: '#e0e7ff', border: '2px solid #6366f1', borderRadius: '8px', padding: '20px' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '16px', color: '#3730a3' }}>
            STAKE / TOP-UP
          </h2>
          <div style={{ backgroundColor: '#fef3c7', border: '1px solid #f59e0b', borderRadius: '6px', padding: '12px', marginBottom: '12px', fontSize: '0.875rem' }}>
            ⚠️ You must be a member! If you <strong>created</strong> the group, you're auto-joined. Otherwise <strong>JOIN</strong> first!
          </div>
          <input
            type="number"
            placeholder="Group ID"
            value={stakeGroupId}
            onChange={(e) => setStakeGroupId(e.target.value)}
            style={{
              width: '100%',
              padding: '12px',
              border: '2px solid #d1d5db',
              borderRadius: '6px',
              marginBottom: '12px',
              fontFamily: 'monospace'
            }}
          />
          <input
            type="number"
            step="0.001"
            placeholder="Amount in ETH (e.g., 0.01)"
            value={stakeAmount}
            onChange={(e) => setStakeAmount(e.target.value)}
            style={{
              width: '100%',
              padding: '12px',
              border: '2px solid #d1d5db',
              borderRadius: '6px',
              marginBottom: '12px',
              fontFamily: 'monospace'
            }}
          />
          <button
            onClick={handleStakeForGroup}
            style={{
              width: '100%',
              backgroundColor: '#6366f1',
              color: 'white',
              fontWeight: 'bold',
              padding: '12px',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            💰 STAKE FOR GROUP
          </button>
        </div>

        {/* Submit Post */}
        <div style={{ backgroundColor: '#fce7f3', border: '2px solid #ec4899', borderRadius: '8px', padding: '20px' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '16px', color: '#9f1239' }}>
            SUBMIT POST
          </h2>
          <input
            type="number"
            placeholder="Group ID"
            value={submitGroupId}
            onChange={(e) => setSubmitGroupId(e.target.value)}
            style={{
              width: '100%',
              padding: '12px',
              border: '2px solid #d1d5db',
              borderRadius: '6px',
              marginBottom: '12px',
              fontFamily: 'monospace'
            }}
          />
          <input
            type="text"
            placeholder="Content (e.g., 'my-post-hash')"
            value={submitContent}
            onChange={(e) => setSubmitContent(e.target.value)}
            style={{
              width: '100%',
              padding: '12px',
              border: '2px solid #d1d5db',
              borderRadius: '6px',
              marginBottom: '12px',
              fontFamily: 'monospace'
            }}
          />
          <button
            onClick={handleSubmitPost}
            style={{
              width: '100%',
              backgroundColor: '#ec4899',
              color: 'white',
              fontWeight: 'bold',
              padding: '12px',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            📝 SUBMIT POST
          </button>
        </div>

        {/* Admin Controls */}
        <div style={{ backgroundColor: '#fed7aa', border: '2px solid #f97316', borderRadius: '8px', padding: '20px' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '16px', color: '#9a3412' }}>
            ADMIN CONTROLS
          </h2>
          <input
            type="number"
            placeholder="Group ID"
            value={adminGroupId}
            onChange={(e) => setAdminGroupId(e.target.value)}
            style={{
              width: '100%',
              padding: '12px',
              border: '2px solid #d1d5db',
              borderRadius: '6px',
              marginBottom: '12px',
              fontFamily: 'monospace'
            }}
          />
          <button
            onClick={handleResolveRound}
            style={{
              width: '100%',
              backgroundColor: '#ea580c',
              color: 'white',
              fontWeight: 'bold',
              padding: '12px',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              marginBottom: '8px'
            }}
          >
            ⚖️ RESOLVE ROUND
          </button>
          <div style={{ fontSize: '0.75rem', color: '#9a3412', textAlign: 'center' }}>
            ⚠️ Group creator only
          </div>
        </div>
      </div>

      {/* Notification System */}
      <div style={{
        background: 'linear-gradient(to right, #c7d2fe, #ddd6fe)',
        border: '2px solid #6366f1',
        borderRadius: '8px',
        padding: '24px',
        marginBottom: '24px'
      }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '16px', color: '#3730a3' }}>
          🔔 NOTIFICATION SYSTEM
        </h2>
        <p style={{ fontSize: '0.875rem', color: '#4338ca', marginBottom: '16px' }}>
          Choose between block-based random notifications or manual triggering
        </p>

        {/* Mode Selector */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'flex', alignItems: 'center', marginBottom: '8px', cursor: 'pointer' }}>
            <input
              type="radio"
              name="mode"
              checked={notificationMode === "block"}
              onChange={() => setNotificationMode("block")}
              style={{ marginRight: '8px' }}
            />
            <span style={{ fontWeight: '600' }}>Block-Based (Random)</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
            <input
              type="radio"
              name="mode"
              checked={notificationMode === "manual"}
              onChange={() => setNotificationMode("manual")}
              style={{ marginRight: '8px' }}
            />
            <span style={{ fontWeight: '600' }}>Manual Triggering</span>
          </label>
        </div>

        {adminGroupId ? (
          notificationMode === "block" ? (
            <BlockBasedNotificationTrigger groupId={BigInt(adminGroupId)} />
          ) : (
            <ManualNotificationTrigger groupId={BigInt(adminGroupId)} />
          )
        ) : (
          <div style={{
            backgroundColor: '#fef3c7',
            border: '2px solid #f59e0b',
            borderRadius: '8px',
            padding: '16px'
          }}>
            <span style={{ color: '#92400e' }}>
              Enter a Group ID in Admin Controls to use notification system
            </span>
          </div>
        )}
      </div>

      {/* Group Inspector */}
      <div style={{
        backgroundColor: '#f3e8ff',
        border: '2px solid #a855f7',
        borderRadius: '8px',
        padding: '24px'
      }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '16px', color: '#6b21a8' }}>
          GROUP INSPECTOR
        </h2>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 'bold', marginBottom: '8px', color: '#6b21a8' }}>
            Enter Group ID to Inspect:
          </label>
          <input
            type="number"
            placeholder="Group ID"
            value={groupIdInput}
            onChange={(e) => setGroupIdInput(e.target.value)}
            style={{
              width: '100%',
              padding: '12px',
              border: '2px solid #d1d5db',
              borderRadius: '6px',
              fontFamily: 'monospace'
            }}
          />
        </div>

        {groupInfo ? (
          <div>
            {/* Group Info */}
            <div style={{
              backgroundColor: 'white',
              border: '2px solid #e9d5ff',
              borderRadius: '8px',
              padding: '16px',
              marginBottom: '16px'
            }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.875rem' }}>
                <div>
                  <div style={{ fontWeight: 'bold', color: '#6b7280' }}>Group ID</div>
                  <div style={{ fontSize: '1.25rem', fontFamily: 'monospace' }}>{(groupInfo as any)[0]?.toString()}</div>
                </div>
                <div>
                  <div style={{ fontWeight: 'bold', color: '#6b7280' }}>Members</div>
                  <div style={{ fontSize: '1.25rem', fontFamily: 'monospace', fontWeight: 'bold' }}>
                    {(groupInfo as any)[3]?.toString()}
                  </div>
                </div>
                <div style={{ gridColumn: 'span 2' }}>
                  <div style={{ fontWeight: 'bold', color: '#6b7280' }}>Name</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold', wordBreak: 'break-all' }}>
                    {(groupInfo as any)[1]}
                  </div>
                </div>
                <div style={{ gridColumn: 'span 2' }}>
                  <div style={{ fontWeight: 'bold', color: '#6b7280' }}>Creator</div>
                  <Address address={(groupInfo as any)[2]} />
                </div>
              </div>
            </div>

            {/* User Stake Info */}
            {userGroupStake && (
              <div style={{
                backgroundColor: '#e0e7ff',
                border: '2px solid #818cf8',
                borderRadius: '8px',
                padding: '16px',
                marginBottom: '16px'
              }}>
                <h3 style={{ fontWeight: 'bold', fontSize: '1.125rem', marginBottom: '12px', color: '#3730a3' }}>
                  Your Stake in This Group
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.875rem' }}>
                  <div>
                    <div style={{ fontWeight: 'bold', color: '#4338ca' }}>Stake Amount</div>
                    <div style={{ fontSize: '1.5rem', fontFamily: 'monospace', fontWeight: 'bold' }}>
                      {(userGroupStake as any)[0] ? (Number((userGroupStake as any)[0]) / 1e18).toFixed(4) : "0"} ETH
                    </div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 'bold', color: '#4338ca' }}>Status</div>
                    <div style={{ fontSize: '1.25rem' }}>
                      {(userGroupStake as any)[1] ? (
                        <span style={{ color: '#10b981', fontWeight: 'bold' }}>✓ ACTIVE</span>
                      ) : (
                        <span style={{ color: '#ef4444', fontWeight: 'bold' }}>✗ INACTIVE</span>
                      )}
                    </div>
                  </div>
                </div>
                {needsTopUp && (needsTopUp as any)[0] && (
                  <div style={{
                    marginTop: '12px',
                    backgroundColor: '#fef3c7',
                    border: '1px solid #f59e0b',
                    borderRadius: '6px',
                    padding: '8px'
                  }}>
                    <div style={{ fontSize: '0.875rem', fontWeight: 'bold', color: '#92400e' }}>
                      ⚠️ Top-up needed: {(needsTopUp as any)[1] ? (Number((needsTopUp as any)[1]) / 1e18).toFixed(4) : "0"} ETH
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Round Info */}
            {groupRoundInfo && (
              <div style={{
                backgroundColor: '#fce7f3',
                border: '2px solid #f472b6',
                borderRadius: '8px',
                padding: '16px',
                marginBottom: '16px'
              }}>
                <h3 style={{ fontWeight: 'bold', fontSize: '1.125rem', marginBottom: '12px', color: '#9f1239' }}>
                  Current Round Status
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.875rem', marginBottom: '16px' }}>
                  <div>
                    <div style={{ fontWeight: 'bold', color: '#be185d' }}>Round Number</div>
                    <div style={{ fontSize: '1.5rem', fontFamily: 'monospace', fontWeight: 'bold' }}>
                      {(groupRoundInfo as any)[0]?.toString()}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 'bold', color: '#be185d' }}>Round Active</div>
                    <div style={{ fontSize: '1.25rem' }}>
                      {(groupRoundInfo as any)[2] ? (
                        <span style={{ color: '#10b981', fontWeight: 'bold' }}>✓ ACTIVE</span>
                      ) : (
                        <span style={{ color: '#6b7280', fontWeight: 'bold' }}>○ INACTIVE</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 'bold', color: '#be185d' }}>Notified Members</div>
                    <div style={{ fontSize: '1.5rem', fontFamily: 'monospace', fontWeight: 'bold' }}>
                      {(groupRoundInfo as any)[3]?.toString()}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 'bold', color: '#be185d' }}>Submissions</div>
                    <div style={{ fontSize: '1.5rem', fontFamily: 'monospace', fontWeight: 'bold' }}>
                      {(groupRoundInfo as any)[5]?.toString()}
                    </div>
                  </div>
                </div>

                {/* Countdown Timer */}
                {(groupRoundInfo as any)[2] && submissionWindow && (
                  <div style={{ marginBottom: '16px' }}>
                    <CountdownTimer
                      notificationTime={(groupRoundInfo as any)[1]}
                      submissionWindow={submissionWindow}
                      isActive={(groupRoundInfo as any)[2]}
                    />
                  </div>
                )}

                {userRoundStatus && (
                  <div style={{
                    backgroundColor: 'white',
                    border: '1px solid #fbcfe8',
                    borderRadius: '6px',
                    padding: '8px'
                  }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#9f1239', marginBottom: '4px' }}>
                      Your Round Status:
                    </div>
                    <div style={{ display: 'flex', gap: '8px', fontSize: '0.75rem' }}>
                      <span style={{ color: (userRoundStatus as any)[0] ? '#10b981' : '#6b7280', fontWeight: 'bold' }}>
                        {(userRoundStatus as any)[0] ? "✓" : "○"} Notified
                      </span>
                      <span style={{ color: (userRoundStatus as any)[1] ? '#10b981' : '#6b7280', fontWeight: 'bold' }}>
                        {(userRoundStatus as any)[1] ? "✓" : "○"} Participant
                      </span>
                      <span style={{ color: (userRoundStatus as any)[2] ? '#10b981' : '#6b7280', fontWeight: 'bold' }}>
                        {(userRoundStatus as any)[2] ? "✓" : "○"} Submitted
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Members List */}
            <div style={{
              backgroundColor: '#fef3c7',
              border: '2px solid #fbbf24',
              borderRadius: '8px',
              padding: '16px'
            }}>
              <h3 style={{ fontWeight: 'bold', fontSize: '1.125rem', marginBottom: '12px', color: '#92400e' }}>
                👥 PARTICIPANTS ({(groupMembers as `0x${string}`[])?.length || 0})
              </h3>
              <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                {groupMembers && (groupMembers as `0x${string}`[]).length > 0 ? (
                  (groupMembers as `0x${string}`[]).map((member, idx) => (
                    <div
                      key={idx}
                      style={{
                        backgroundColor: 'white',
                        border: '1px solid #fde68a',
                        borderRadius: '6px',
                        padding: '8px 12px',
                        marginBottom: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                    >
                      <span style={{ fontWeight: 'bold', color: '#b45309' }}>#{idx + 1}</span>
                      <Address address={member} />
                    </div>
                  ))
                ) : (
                  <div style={{ color: '#6b7280', fontStyle: 'italic', textAlign: 'center', padding: '16px' }}>
                    No members yet
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div style={{
            backgroundColor: '#f3f4f6',
            border: '2px solid #d1d5db',
            borderRadius: '8px',
            padding: '32px',
            textAlign: 'center'
          }}>
            <p style={{ color: '#6b7280', fontSize: '1.125rem' }}>Enter a Group ID above to inspect</p>
          </div>
        )}
      </div>
    </div>
  );
}
