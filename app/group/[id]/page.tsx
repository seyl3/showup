"use client";

import { use } from "react";
import { useAccount } from "wagmi";
import { useMiniKit } from "@coinbase/onchainkit/minikit";
import { useRouter } from "next/navigation";
import { useShowUpRead, useShowUpWrite, notification } from "../../../hooks/useShowUpContract";
import { CountdownTimer } from "../../../components/showup/CountdownTimer";

export default function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { address } = useAccount();
  const { context } = useMiniKit();
  const router = useRouter();
  const { writeContractAsync } = useShowUpWrite();

  const groupId = BigInt(id);

  // Fetch group data
  const { data: groupInfo } = useShowUpRead("getGroup", [groupId]);
  const { data: groupMembers } = useShowUpRead("getGroupMembers", [groupId]);
  const { data: roundInfo } = useShowUpRead("getGroupRoundInfo", [groupId]);
  const { data: stakingStatus } = useShowUpRead("areAllMembersStaked", [groupId]);
  const { data: userStake } = useShowUpRead("getGroupStake", [groupId, address]);
  const { data: userRoundStatus } = useShowUpRead("getUserRoundStatus", [groupId, address]);

  if (!address) {
    return (
      <div style={{ padding: '40px 20px', textAlign: 'center' }}>
        <h1>Please connect your wallet</h1>
      </div>
    );
  }

  if (!groupInfo) {
    return (
      <div style={{ padding: '40px 20px', textAlign: 'center' }}>
        <p>Loading group...</p>
      </div>
    );
  }

  const group = groupInfo as readonly unknown[];
  const members = (groupMembers as `0x${string}`[]) || [];
  const round = roundInfo as readonly unknown[];
  const staking = stakingStatus as readonly unknown[];
  const stake = userStake as readonly unknown[];
  const userStatus = userRoundStatus as readonly unknown[];

  const groupName = group[1] as string;
  const creator = group[2] as `0x${string}`;
  const requiredStake = group[5] as bigint;
  const isCreator = creator.toLowerCase() === address.toLowerCase();
  const isActive = round[2] as boolean;
  const allStaked = staking?.[0] as boolean;
  const stakedCount = staking?.[1] ? Number(staking[1]) : 0;
  const totalMembers = staking?.[2] ? Number(staking[2]) : members.length;
  const hasStaked = stake?.[1] as boolean;
  const userHasSubmitted = userStatus?.[2] as boolean;

  const handleStake = async () => {
    try {
      await writeContractAsync({
        functionName: "stakeForGroup",
        args: [groupId],
        value: requiredStake,
      });
      notification.success(`Successfully staked ${(Number(requiredStake) / 1e18).toFixed(3)} ETH!`);
    } catch (error) {
      console.error("Error staking:", error);
      notification.error("Failed to stake. Please try again.");
    }
  };

  const handleStartRound = async () => {
    if (!allStaked) {
      notification.error("All members must stake before starting the round");
      return;
    }

    try {
      await writeContractAsync({
        functionName: "triggerNotification",
        args: [groupId],
      });
      notification.success("Round started! ⏰");
    } catch (error) {
      console.error("Error starting round:", error);
      notification.error("Failed to start round. Please try again.");
    }
  };

  const handleSubmitPost = async () => {
    const content = prompt("Enter post content (will be hashed):");
    if (!content) return;

    try {
      const contentHash = `0x${content.padEnd(64, "0")}` as `0x${string}`;
      await writeContractAsync({
        functionName: "submitPost",
        args: [groupId, contentHash],
      });
      notification.success("Post submitted! ✅");
    } catch (error) {
      console.error("Error submitting post:", error);
      notification.error("Failed to submit post.");
    }
  };

  const handleLeaveGroup = async () => {
    if (!confirm("Are you sure you want to leave this group?")) return;

    try {
      await writeContractAsync({
        functionName: "leaveGroup",
        args: [groupId],
      });
      notification.success("Left group successfully");
      router.push("/dashboard");
    } catch (error) {
      console.error("Error leaving group:", error);
      notification.error("Failed to leave group");
    }
  };

  return (
    <div style={{
      padding: '20px',
      maxWidth: '800px',
      margin: '0 auto'
    }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <button
          onClick={() => router.push("/dashboard")}
          style={{
            backgroundColor: 'transparent',
            border: 'none',
            color: '#3b82f6',
            cursor: 'pointer',
            fontSize: '0.875rem',
            padding: 0,
            marginBottom: '16px'
          }}
        >
          ← Back to Dashboard
        </button>
        <h1 style={{ fontSize: '2rem', fontWeight: 'bold', margin: '0 0 8px 0' }}>
          {groupName}
        </h1>
        <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>
          Created by {isCreator ? "you" : `${creator.slice(0, 6)}...${creator.slice(-4)}`}
        </p>
      </div>

      {/* Waiting Room (No Active Round) */}
      {!isActive && (
        <div>
          {/* Staking Status */}
          <div style={{
            backgroundColor: allStaked ? '#d1fae5' : '#fef3c7',
            border: `2px solid ${allStaked ? '#10b981' : '#f59e0b'}`,
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '24px'
          }}>
            <h2 style={{
              fontSize: '1.25rem',
              fontWeight: 'bold',
              marginBottom: '16px',
              color: allStaked ? '#065f46' : '#92400e'
            }}>
              {allStaked ? '✅ Ready to Start!' : '⏳ Waiting for Everyone to Stake'}
            </h2>
            <div style={{
              fontSize: '2rem',
              fontWeight: 'bold',
              marginBottom: '16px',
              color: allStaked ? '#047857' : '#b45309'
            }}>
              {stakedCount}/{totalMembers} Staked
            </div>

            {!hasStaked && (
              <div style={{
                backgroundColor: 'white',
                borderRadius: '8px',
                padding: '16px',
                marginBottom: '16px'
              }}>
                <p style={{ fontSize: '0.875rem', marginBottom: '12px', fontWeight: '600' }}>
                  ⚠️ You haven&apos;t staked yet!
                </p>
                <button
                  onClick={handleStake}
                  style={{
                    width: '100%',
                    backgroundColor: '#3b82f6',
                    color: 'white',
                    padding: '12px',
                    borderRadius: '8px',
                    border: 'none',
                    fontWeight: 'bold',
                    cursor: 'pointer'
                  }}
                >
                  💰 Stake {(Number(requiredStake) / 1e18).toFixed(3)} ETH to Join
                </button>
              </div>
            )}

            {allStaked && isCreator && (
              <button
                onClick={handleStartRound}
                style={{
                  width: '100%',
                  backgroundColor: '#10b981',
                  color: 'white',
                  padding: '14px',
                  borderRadius: '8px',
                  border: 'none',
                  fontWeight: 'bold',
                  fontSize: '1.125rem',
                  cursor: 'pointer'
                }}
              >
                🚀 Start Round Now
              </button>
            )}

            {allStaked && !isCreator && (
              <div style={{
                backgroundColor: 'white',
                borderRadius: '8px',
                padding: '12px',
                textAlign: 'center',
                fontSize: '0.875rem',
                color: '#065f46'
              }}>
                Waiting for group creator to start the round...
              </div>
            )}
          </div>

          {/* Members List */}
          <div style={{
            backgroundColor: 'white',
            border: '2px solid #e5e7eb',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '24px'
          }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 'bold', marginBottom: '16px' }}>
              👥 Members ({members.length})
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {members.map((member, idx) => {
                const memberStake = useShowUpRead("getGroupStake", [groupId, member]);
                const hasStaked = (memberStake.data as readonly unknown[])?.[1] as boolean;
                const isYou = member.toLowerCase() === address.toLowerCase();

                return (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px',
                      backgroundColor: '#f9fafb',
                      borderRadius: '8px'
                    }}
                  >
                    <span style={{ fontSize: '0.875rem' }}>
                      {member.slice(0, 6)}...{member.slice(-4)}
                      {isYou && <strong> (you)</strong>}
                    </span>
                    <span style={{
                      fontSize: '0.75rem',
                      padding: '4px 12px',
                      borderRadius: '12px',
                      backgroundColor: hasStaked ? '#d1fae5' : '#fee2e2',
                      color: hasStaked ? '#065f46' : '#991b1b',
                      fontWeight: '600'
                    }}>
                      {hasStaked ? '✅ Staked' : '⏳ Not staked'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Leave Group */}
          <button
            onClick={handleLeaveGroup}
            style={{
              width: '100%',
              backgroundColor: '#fee2e2',
              color: '#991b1b',
              padding: '12px',
              borderRadius: '8px',
              border: '2px solid #fca5a5',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Leave Group
          </button>
        </div>
      )}

      {/* Active Round */}
      {isActive && (
        <div>
          {/* Countdown Timer */}
          <div style={{ marginBottom: '24px' }}>
            <CountdownTimer
              notificationTime={round[1] as bigint}
              submissionWindow={BigInt(120)} // 2 minutes
              isActive={true}
            />
          </div>

          {/* Submit Post */}
          {!userHasSubmitted ? (
            <div style={{
              backgroundColor: '#dbeafe',
              border: '2px solid #3b82f6',
              borderRadius: '12px',
              padding: '24px',
              marginBottom: '24px',
              textAlign: 'center'
            }}>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#1e40af', marginBottom: '16px' }}>
                📝 Submit Your Post
              </h2>
              <button
                onClick={handleSubmitPost}
                style={{
                  backgroundColor: '#3b82f6',
                  color: 'white',
                  padding: '14px 32px',
                  borderRadius: '8px',
                  border: 'none',
                  fontWeight: 'bold',
                  fontSize: '1.125rem',
                  cursor: 'pointer'
                }}
              >
                📸 Submit Post Now
              </button>
            </div>
          ) : (
            <div style={{
              backgroundColor: '#d1fae5',
              border: '2px solid #10b981',
              borderRadius: '12px',
              padding: '24px',
              marginBottom: '24px',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '3rem', marginBottom: '8px' }}>✅</div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#065f46' }}>
                Post Submitted!
              </h2>
              <p style={{ color: '#047857', fontSize: '0.875rem' }}>
                You&apos;re safe from slashing this round
              </p>
            </div>
          )}

          {/* Members Status */}
          <div style={{
            backgroundColor: 'white',
            border: '2px solid #e5e7eb',
            borderRadius: '12px',
            padding: '20px'
          }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 'bold', marginBottom: '16px' }}>
              Round Status
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {members.map((member, idx) => {
                const memberStatus = useShowUpRead("getUserRoundStatus", [groupId, member]);
                const submitted = (memberStatus.data as readonly unknown[])?.[2] as boolean;
                const isYou = member.toLowerCase() === address.toLowerCase();

                return (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px',
                      backgroundColor: '#f9fafb',
                      borderRadius: '8px'
                    }}
                  >
                    <span style={{ fontSize: '0.875rem' }}>
                      {member.slice(0, 6)}...{member.slice(-4)}
                      {isYou && <strong> (you)</strong>}
                    </span>
                    <span style={{
                      fontSize: '0.75rem',
                      padding: '4px 12px',
                      borderRadius: '12px',
                      backgroundColor: submitted ? '#d1fae5' : '#fef3c7',
                      color: submitted ? '#065f46' : '#92400e',
                      fontWeight: '600'
                    }}>
                      {submitted ? '✅ Submitted' : '⏳ Pending'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
