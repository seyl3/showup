"use client";

import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { useMiniKit } from "@coinbase/onchainkit/minikit";
import { useComposeCast } from "@coinbase/onchainkit/minikit";
import { useRouter } from "next/navigation";
import { useShowUpWrite } from "../../hooks/useShowUpContract";

interface FarcasterUser {
  fid: number;
  username: string;
  display_name: string;
  pfp_url: string;
}

export default function CreateGroup() {
  const { address } = useAccount();
  const { context } = useMiniKit();
  const router = useRouter();
  const { writeContractAsync } = useShowUpWrite();
  const { composeCastAsync } = useComposeCast();

  const [step, setStep] = useState<"details" | "invite" | "share">("details");
  const [groupName, setGroupName] = useState("");
  const [stakeAmount, setStakeAmount] = useState("0.01");
  const [inviteUsernames, setInviteUsernames] = useState<string[]>([]);
  const [usernameInput, setUsernameInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [createdGroupId, setCreatedGroupId] = useState<number | null>(null);

  const addUsername = () => {
    const username = usernameInput.trim().replace('@', '');
    if (!username) return;

    if (inviteUsernames.includes(username)) {
      alert('User already added');
      return;
    }

    setInviteUsernames(prev => [...prev, username]);
    setUsernameInput('');
  };

  const removeUsername = (username: string) => {
    setInviteUsernames(prev => prev.filter(u => u !== username));
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      alert("Please enter a group name");
      return;
    }

    const stakeAmountNum = parseFloat(stakeAmount);
    if (isNaN(stakeAmountNum) || stakeAmountNum <= 0) {
      alert("Please enter a valid stake amount");
      return;
    }

    setIsLoading(true);
    try {
      const stakeInWei = BigInt(Math.floor(stakeAmountNum * 1e18));

      const tx = await writeContractAsync({
        functionName: "createGroup",
        args: [groupName, stakeInWei],
      });

      console.log("Group created:", tx);

      // For now, we'll use a placeholder group ID
      // In production, you'd get this from the transaction receipt
      setCreatedGroupId(Date.now()); // Temporary placeholder
      setStep("share");
    } catch (error) {
      console.error("Error creating group:", error);
      alert("Failed to create group. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleShareInvite = async () => {
    if (!createdGroupId) return;

    try {
      const mentions = inviteUsernames.map(u => `@${u}`).join(" ");
      const text = `Hey ${mentions}!\n\nJoin my ShowUp group "${groupName}" 💪\n\nPost daily or get slashed! 🔥\n\nStake ${stakeAmount} ETH and we start when everyone's ready! 🚀`;

      const result = await composeCastAsync({
        text: text,
        embeds: [process.env.NEXT_PUBLIC_URL || ""]
      });

      // result.cast can be null if user cancels
      if (result?.cast) {
        console.log("Cast created successfully:", result.cast.hash);
      } else {
        console.log("User cancelled the cast");
      }

      router.push("/dashboard");
    } catch (error) {
      console.error("Error sharing cast:", error);
      // Skip sharing and go to dashboard
      router.push("/dashboard");
    }
  };

  const handleSkipShare = () => {
    router.push("/dashboard");
  };

  if (!address) {
    return (
      <div style={{ padding: '40px 20px', textAlign: 'center' }}>
        <h1>Please connect your wallet</h1>
      </div>
    );
  }

  return (
    <div style={{
      padding: '20px',
      maxWidth: '600px',
      margin: '0 auto'
    }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <button
          onClick={() => step === "details" ? router.push("/dashboard") : setStep("details")}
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
          ← {step === "details" ? "Back to Dashboard" : "Back"}
        </button>
        <h1 style={{ fontSize: '2rem', fontWeight: 'bold', margin: 0 }}>
          Create New Group
        </h1>
      </div>

      {/* Step 1: Group Details */}
      {step === "details" && (
        <div>
          <div style={{
            backgroundColor: '#f3f4f6',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '24px'
          }}>
            <label style={{
              display: 'block',
              fontWeight: '600',
              marginBottom: '8px',
              color: '#374151'
            }}>
              Group Name
            </label>
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="e.g., Daily Fitness Squad"
              maxLength={50}
              style={{
                width: '100%',
                padding: '12px',
                border: '2px solid #d1d5db',
                borderRadius: '8px',
                fontSize: '1rem',
                fontFamily: 'inherit',
                marginBottom: '16px'
              }}
            />
            <p style={{
              fontSize: '0.75rem',
              color: '#6b7280',
              marginBottom: '16px'
            }}>
              {groupName.length}/50 characters
            </p>

            <label style={{
              display: 'block',
              fontWeight: '600',
              marginBottom: '8px',
              color: '#374151'
            }}>
              Stake Amount (ETH)
            </label>
            <input
              type="number"
              value={stakeAmount}
              onChange={(e) => setStakeAmount(e.target.value)}
              placeholder="0.01"
              step="0.001"
              min="0.001"
              style={{
                width: '100%',
                padding: '12px',
                border: '2px solid #d1d5db',
                borderRadius: '8px',
                fontSize: '1rem',
                fontFamily: 'inherit'
              }}
            />
            <p style={{
              fontSize: '0.75rem',
              color: '#6b7280',
              marginTop: '4px'
            }}>
              Each member must stake this amount to participate
            </p>
          </div>

          <div style={{
            backgroundColor: '#dbeafe',
            border: '2px solid #3b82f6',
            borderRadius: '8px',
            padding: '16px',
            marginBottom: '24px'
          }}>
            <p style={{ fontSize: '0.875rem', color: '#1e40af', margin: 0 }}>
              <strong>How it works:</strong><br />
              1. Create your group with a custom stake amount<br />
              2. Invite members<br />
              3. Everyone stakes the required amount<br />
              4. Round starts automatically when all staked!
            </p>
          </div>

          <button
            onClick={() => setStep("invite")}
            disabled={!groupName.trim()}
            style={{
              width: '100%',
              backgroundColor: groupName.trim() ? '#3b82f6' : '#9ca3af',
              color: 'white',
              padding: '14px',
              borderRadius: '8px',
              border: 'none',
              fontWeight: 'bold',
              fontSize: '1rem',
              cursor: groupName.trim() ? 'pointer' : 'not-allowed'
            }}
          >
            Next: Invite Members
          </button>
        </div>
      )}

      {/* Step 2: Invite Members */}
      {step === "invite" && (
        <div>
          <div style={{
            backgroundColor: '#f3f4f6',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '24px'
          }}>
            <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '16px' }}>
              Add Farcaster usernames to invite to <strong>{groupName}</strong>
            </p>

            {/* Username Input */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <input
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addUsername();
                  }
                }}
                placeholder="Enter username (e.g., dwr, vitalik.eth)"
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  border: '2px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '0.875rem'
                }}
              />
              <button
                onClick={addUsername}
                style={{
                  backgroundColor: '#3b82f6',
                  color: 'white',
                  padding: '10px 20px',
                  borderRadius: '8px',
                  border: 'none',
                  fontWeight: '600',
                  cursor: 'pointer',
                  fontSize: '0.875rem'
                }}
              >
                Add
              </button>
            </div>

            {/* Added Usernames */}
            {inviteUsernames.length > 0 && (
              <div style={{ marginBottom: '16px' }}>
                <p style={{ fontSize: '0.75rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                  Will be invited ({inviteUsernames.length}):
                </p>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {inviteUsernames.map(username => (
                    <span
                      key={username}
                      style={{
                        backgroundColor: '#3b82f6',
                        color: 'white',
                        padding: '6px 12px',
                        borderRadius: '16px',
                        fontSize: '0.875rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      @{username}
                      <button
                        onClick={() => removeUsername(username)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'white',
                          cursor: 'pointer',
                          padding: '0 4px',
                          fontSize: '1.125rem',
                          lineHeight: '1'
                        }}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div style={{
              backgroundColor: '#dbeafe',
              border: '1px solid #93c5fd',
              borderRadius: '8px',
              padding: '12px',
              fontSize: '0.75rem',
              color: '#1e40af'
            }}>
              💡 Tip: You can invite them via Farcaster cast after creating the group
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              onClick={handleCreateGroup}
              disabled={isLoading}
              style={{
                flex: 1,
                backgroundColor: '#3b82f6',
                color: 'white',
                padding: '14px',
                borderRadius: '8px',
                border: 'none',
                fontWeight: 'bold',
                fontSize: '1rem',
                cursor: isLoading ? 'not-allowed' : 'pointer'
              }}
            >
              {isLoading ? "Creating..." : inviteUsernames.length > 0 ? "Create & Invite" : "Create Group"}
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Share Invite */}
      {step === "share" && (
        <div>
          <div style={{
            backgroundColor: '#d1fae5',
            border: '2px solid #10b981',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '24px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>✅</div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#065f46', marginBottom: '8px' }}>
              Group Created!
            </h2>
            <p style={{ color: '#047857', fontSize: '0.875rem' }}>
              {groupName} is ready to go
            </p>
          </div>

          {inviteUsernames.length > 0 && (
            <div>
              <div style={{
                backgroundColor: '#f3f4f6',
                borderRadius: '12px',
                padding: '20px',
                marginBottom: '24px'
              }}>
                <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '12px' }}>
                  Share on Farcaster
                </h3>
                <div style={{
                  backgroundColor: 'white',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  padding: '16px',
                  fontSize: '0.875rem',
                  color: '#374151',
                  whiteSpace: 'pre-wrap',
                  marginBottom: '16px'
                }}>
                  Hey {inviteUsernames.map(u => `@${u}`).join(" ")}!{'\n\n'}
                  Join my ShowUp group &quot;{groupName}&quot; 💪{'\n\n'}
                  Post daily or get slashed! 🔥{'\n\n'}
                  Stake {stakeAmount} ETH and we start when everyone&apos;s ready! 🚀
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  onClick={handleSkipShare}
                  style={{
                    flex: 1,
                    backgroundColor: '#e5e7eb',
                    color: '#374151',
                    padding: '14px',
                    borderRadius: '8px',
                    border: 'none',
                    fontWeight: '600',
                    fontSize: '1rem',
                    cursor: 'pointer'
                  }}
                >
                  Skip
                </button>
                <button
                  onClick={handleShareInvite}
                  style={{
                    flex: 2,
                    backgroundColor: '#3b82f6',
                    color: 'white',
                    padding: '14px',
                    borderRadius: '8px',
                    border: 'none',
                    fontWeight: 'bold',
                    fontSize: '1rem',
                    cursor: 'pointer'
                  }}
                >
                  📱 Post Cast
                </button>
              </div>
            </div>
          )}

          {inviteUsernames.length === 0 && (
            <button
              onClick={handleSkipShare}
              style={{
                width: '100%',
                backgroundColor: '#3b82f6',
                color: 'white',
                padding: '14px',
                borderRadius: '8px',
                border: 'none',
                fontWeight: 'bold',
                fontSize: '1rem',
                cursor: 'pointer'
              }}
            >
              Go to Dashboard
            </button>
          )}
        </div>
      )}
    </div>
  );
}
