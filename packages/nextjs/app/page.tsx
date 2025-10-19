"use client";

import { useState } from "react";
import type { NextPage } from "next";
import { parseEther } from "viem";
import { CountdownTimer } from "~~/components/CountdownTimer";
import { ParticipantSwitcher } from "~~/components/ParticipantSwitcher";
import { Address } from "~~/components/scaffold-eth";
import { useDeployedContractInfo, useHardcodedWriteContract, useScaffoldReadContract } from "~~/hooks/scaffold-eth";
import { useHardcodedWallet } from "~~/hooks/useHardcodedWallet";
import { notification } from "~~/utils/scaffold-eth";

const Home: NextPage = () => {
  const { address: connectedAddress } = useHardcodedWallet();
  const [groupIdInput, setGroupIdInput] = useState<string>("1");
  const [newGroupName, setNewGroupName] = useState<string>("");
  const [joinGroupId, setJoinGroupId] = useState<string>("");
  const [leaveGroupId, setLeaveGroupId] = useState<string>("");
  const [stakeGroupId, setStakeGroupId] = useState<string>("");
  const [stakeAmount, setStakeAmount] = useState<string>("0.01");
  const [submitGroupId, setSubmitGroupId] = useState<string>("");
  const [submitContent, setSubmitContent] = useState<string>("");
  const [adminGroupId, setAdminGroupId] = useState<string>("");

  // Read contract data
  const { data: totalGroups } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "getTotalGroups",
  });

  const { data: groupCounter } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "groupCounter",
  });

  const { data: requiredStakeAmount } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "stakeAmount",
  });

  const { data: submissionWindow } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "submissionWindow",
  });

  const { data: currentRound } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "currentRound",
  });

  // Get specific group info
  const { data: groupInfo } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "getGroup",
    args: [BigInt(groupIdInput || "0")],
  });

  const { data: groupMembers } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "getGroupMembers",
    args: [BigInt(groupIdInput || "0")],
  });

  const { data: userGroups } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "getUserGroups",
    args: [connectedAddress],
  });

  // Get user's stake for the inspected group
  const { data: userGroupStake } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "getGroupStake",
    args: [BigInt(groupIdInput || "0"), connectedAddress],
  });

  // Get round information for the inspected group
  const { data: groupRoundInfo } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "getGroupRoundInfo",
    args: [BigInt(groupIdInput || "0")],
  });

  // Check if user needs to top up stake
  const { data: needsTopUp } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "needsStakeTopUp",
    args: [BigInt(groupIdInput || "0"), connectedAddress],
  });

  // Get user's round status
  const { data: userRoundStatus } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "getUserRoundStatus",
    args: [BigInt(groupIdInput || "0"), connectedAddress],
  });

  // Get ShowUpStaking contract address
  const { data: stakingContractInfo } = useDeployedContractInfo("ShowUpStaking");
  const stakingContractAddress = stakingContractInfo?.address;

  // Token-related reads
  const { data: tokenBalance, refetch: refetchTokenBalance } = useScaffoldReadContract({
    contractName: "ShowUpToken",
    functionName: "balanceOf",
    args: [connectedAddress],
  });

  const { data: tokenAllowance, refetch: refetchAllowance } = useScaffoldReadContract({
    contractName: "ShowUpToken",
    functionName: "allowance",
    args: [connectedAddress, stakingContractAddress],
  });

  // Write functions using hardcoded accounts
  const { writeContractAsync: createGroup } = useHardcodedWriteContract({ contractName: "ShowUpStaking" });
  const { writeContractAsync: joinGroup } = useHardcodedWriteContract({ contractName: "ShowUpStaking" });
  const { writeContractAsync: leaveGroup } = useHardcodedWriteContract({ contractName: "ShowUpStaking" });
  const { writeContractAsync: stakeForGroup } = useHardcodedWriteContract({ contractName: "ShowUpStaking" });
  const { writeContractAsync: submitPost } = useHardcodedWriteContract({ contractName: "ShowUpStaking" });
  const { writeContractAsync: triggerNotification } = useHardcodedWriteContract({ contractName: "ShowUpStaking" });
  const { writeContractAsync: resolveRound } = useHardcodedWriteContract({ contractName: "ShowUpStaking" });
  const { writeContractAsync: approveToken } = useHardcodedWriteContract({ contractName: "ShowUpToken" });
  const { writeContractAsync: mintTokens } = useHardcodedWriteContract({ contractName: "ShowUpToken" });

  const handleCreateGroup = async () => {
    if (!newGroupName) return;
    try {
      await createGroup({
        functionName: "createGroup",
        args: [newGroupName],
      });
      setNewGroupName("");
    } catch (e) {
      console.error("Error creating group:", e);
    }
  };

  const handleJoinGroup = async () => {
    if (!joinGroupId) return;
    try {
      await joinGroup({
        functionName: "joinGroup",
        args: [BigInt(joinGroupId)],
      });
      setJoinGroupId("");
    } catch (e) {
      console.error("Error joining group:", e);
    }
  };

  const handleLeaveGroup = async () => {
    if (!leaveGroupId) return;
    try {
      await leaveGroup({
        functionName: "leaveGroup",
        args: [BigInt(leaveGroupId)],
      });
      setLeaveGroupId("");
    } catch (e) {
      console.error("Error leaving group:", e);
    }
  };

  const handleStakeForGroup = async () => {
    if (!stakeGroupId || !stakeAmount || !stakingContractAddress) return;

    const loadingToast = notification.loading("Processing...");

    try {
      const amountWei = parseEther(stakeAmount);
      const currentAllowance = tokenAllowance || 0n;

      // Step 1: Check if approval is needed
      if (currentAllowance < amountWei) {
        notification.remove(loadingToast);
        const approvalToast = notification.loading("Approving tokens...");

        await approveToken({
          functionName: "approve",
          args: [stakingContractAddress, amountWei],
        });

        notification.remove(approvalToast);
        notification.success("Tokens approved!", { duration: 2000 });

        // Wait a bit for blockchain confirmation
        await new Promise(resolve => setTimeout(resolve, 1000));
        await refetchAllowance();
      }

      // Step 2: Stake tokens
      notification.remove(loadingToast);
      const stakingToast = notification.loading("Staking tokens...");

      await stakeForGroup({
        functionName: "stakeForGroup",
        args: [BigInt(stakeGroupId), amountWei],
      });

      notification.remove(stakingToast);
      notification.success("Successfully staked!", { duration: 2000 });

      // Refetch balances
      await refetchTokenBalance();
      await refetchAllowance();
      setStakeGroupId("");
      setStakeAmount("0.01");
    } catch (e: any) {
      notification.remove(loadingToast);
      console.error("Error staking for group:", e);

      // Better error messages
      let errorMsg = "Failed to stake";
      if (e?.message?.includes("InsufficientAllowance")) {
        errorMsg = "Insufficient token allowance";
      } else if (e?.message?.includes("MustBeGroupMember")) {
        errorMsg = "You must be a group member to stake";
      } else if (e?.message?.includes("InvalidAmount")) {
        errorMsg = "Invalid stake amount";
      }

      notification.error(errorMsg);
    }
  };

  const handleSubmitPost = async () => {
    if (!submitGroupId || !submitContent) return;
    try {
      // Create a simple hash from the content (in production, this would be a proper content hash)
      const contentHash = `0x${submitContent.padEnd(64, "0")}` as `0x${string}`;
      await submitPost({
        functionName: "submitPost",
        args: [BigInt(submitGroupId), contentHash],
      });
      setSubmitContent("");
    } catch (e) {
      console.error("Error submitting post:", e);
    }
  };

  const handleTriggerNotification = async () => {
    if (!adminGroupId) return;
    try {
      await triggerNotification({
        functionName: "triggerNotification",
        args: [BigInt(adminGroupId)],
      });
    } catch (e) {
      console.error("Error triggering notification:", e);
    }
  };

  const handleResolveRound = async () => {
    if (!adminGroupId) return;
    try {
      await resolveRound({
        functionName: "resolveRound",
        args: [BigInt(adminGroupId)],
      });
    } catch (e) {
      console.error("Error resolving round:", e);
    }
  };

  const handleMintTokens = async () => {
    if (!connectedAddress) return;

    try {
      notification.info("Minting 100 SUT tokens...");
      await mintTokens({
        functionName: "mintTokens",
        args: [connectedAddress, 100n],
      });
      notification.success("✅ Minted 100 SUT tokens!");
      await refetchTokenBalance();
    } catch (e: any) {
      console.error("Error minting tokens:", e);
      notification.error(e?.message || "Failed to mint tokens");
    }
  };

  const handleNuclearReset = async () => {
    const confirmed = window.confirm(
      "🚨 NUCLEAR RESET\n\n" +
        "This will REDEPLOY all contracts and WIPE ALL DATA:\n" +
        "• All groups deleted\n" +
        "• All stakes lost\n" +
        "• All rounds cleared\n\n" +
        "Are you ABSOLUTELY sure?"
    );

    if (!confirmed) return;

    const loadingToast = notification.loading("🚨 Nuclear reset in progress... This may take 30-60 seconds");

    try {
      const response = await fetch("/api/nuke", {
        method: "POST",
      });

      const data = await response.json();

      notification.remove(loadingToast);

      if (data.success) {
        notification.success("✅ Nuclear reset complete! Contracts redeployed. Refresh the page.", {
          duration: 2000,
        });

        // Reload the page after 2 seconds to pick up new contract addresses
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      } else {
        notification.error(`❌ Nuclear reset failed: ${data.message}`);
        console.error("Reset error:", data);
      }
    } catch (e: any) {
      notification.remove(loadingToast);
      notification.error("Failed to execute nuclear reset");
      console.error("Nuclear reset error:", e);
    }
  };

  return (
    <div className="flex flex-col gap-6 p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-2 text-black">ShowUp DevTest Console</h1>
        <p className="text-gray-500">Contract Testing Interface</p>
      </div>

      {/* Nuclear Reset Button - Danger Zone */}
      <div className="bg-red-50 border-2 border-red-500 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-red-700 flex items-center gap-2">
              ☢️ Danger Zone - Nuclear Reset
            </h3>
            <p className="text-sm text-red-600">
              Redeploys all contracts. Wipes all groups, stakes, and rounds. Cannot be undone.
            </p>
          </div>
          <button
            onClick={handleNuclearReset}
            className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-200 shadow-lg hover:shadow-xl"
          >
            🚨 NUCLEAR RESET
          </button>
        </div>
      </div>

      {/* Global Counters */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-blue-100 border-2 border-blue-300 rounded-lg p-4">
          <div className="text-xs font-semibold text-blue-600 uppercase">Total Groups</div>
          <div className="text-3xl font-bold text-blue-900">{totalGroups?.toString() || "0"}</div>
        </div>
        <div className="bg-green-100 border-2 border-green-300 rounded-lg p-4">
          <div className="text-xs font-semibold text-green-600 uppercase">Group Counter</div>
          <div className="text-3xl font-bold text-green-900">{groupCounter?.toString() || "0"}</div>
        </div>
        <div className="bg-purple-100 border-2 border-purple-300 rounded-lg p-4">
          <div className="text-xs font-semibold text-purple-600 uppercase">Current Round</div>
          <div className="text-3xl font-bold text-purple-900">{currentRound?.toString() || "0"}</div>
        </div>
        <div className="bg-orange-100 border-2 border-orange-300 rounded-lg p-4">
          <div className="text-xs font-semibold text-orange-600 uppercase">Stake Amount</div>
          <div className="text-2xl font-bold text-orange-900">
            {requiredStakeAmount ? (Number(requiredStakeAmount) / 1e18).toFixed(4) : "0"} ETH
          </div>
        </div>
      </div>

      {/* Your Groups */}
      <div className="bg-gray-100 border-2 border-gray-300 rounded-lg p-4">
        <h3 className="text-lg font-bold mb-2 text-black">Your Groups</h3>
        <div className="flex gap-2 flex-wrap">
          {userGroups && userGroups.length > 0 ? (
            userGroups.map((groupId, idx) => (
              <span key={idx} className="bg-blue-500 text-white px-3 py-1 rounded-full font-semibold">
                #{groupId.toString()}
              </span>
            ))
          ) : (
            <span className="text-gray-500 italic">No groups joined</span>
          )}
        </div>
      </div>

      {/* Participant Switcher */}
      <ParticipantSwitcher />

      <div className="grid grid-cols-2 gap-6">
        {/* Left Column - Actions */}
        <div className="space-y-4">
          {/* Create Group */}
          <div className="bg-green-50 border-2 border-green-500 rounded-lg p-6">
            <h2 className="text-2xl font-bold mb-4 text-green-900">CREATE GROUP</h2>
            <input
              type="text"
              placeholder="Group Name"
              value={newGroupName}
              onChange={e => setNewGroupName(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg mb-3 text-lg font-mono text-black"
            />
            <button
              onClick={handleCreateGroup}
              className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-6 rounded-lg text-lg border-2 border-black shadow-lg"
            >
              ✨ CREATE GROUP
            </button>
          </div>

          {/* Join Group */}
          <div className="bg-blue-50 border-2 border-blue-500 rounded-lg p-6">
            <h2 className="text-2xl font-bold mb-4 text-blue-900">JOIN GROUP</h2>
            <input
              type="number"
              placeholder="Group ID"
              value={joinGroupId}
              onChange={e => setJoinGroupId(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg mb-3 text-lg font-mono text-black"
            />
            <button
              onClick={handleJoinGroup}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-6 rounded-lg text-lg border-2 border-black shadow-lg"
            >
              🚀 JOIN GROUP
            </button>
          </div>

          {/* Leave Group */}
          <div className="bg-red-50 border-2 border-red-500 rounded-lg p-6">
            <h2 className="text-2xl font-bold mb-4 text-red-900">LEAVE GROUP</h2>
            <input
              type="number"
              placeholder="Group ID"
              value={leaveGroupId}
              onChange={e => setLeaveGroupId(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg mb-3 text-lg font-mono text-black"
            />
            <button
              onClick={handleLeaveGroup}
              className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-6 rounded-lg text-lg border-2 border-black shadow-lg"
            >
              🚪 LEAVE GROUP
            </button>
          </div>

          {/* Mint Tokens */}
          <div className="bg-yellow-50 border-2 border-yellow-500 rounded-lg p-6">
            <h2 className="text-2xl font-bold mb-4 text-yellow-900">💰 MINT TOKENS</h2>
            <div className="mb-4 p-3 bg-white rounded-lg border border-yellow-300">
              <div className="text-sm text-gray-600">Your SUT Balance:</div>
              <div className="text-2xl font-bold text-yellow-900">
                {tokenBalance ? tokenBalance.toString() : "0"} SUT
              </div>
            </div>
            <button
              onClick={handleMintTokens}
              className="w-full bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-3 px-6 rounded-lg text-lg border-2 border-black shadow-lg"
            >
              🪙 MINT 100 SUT TOKENS
            </button>
            <p className="text-xs text-yellow-700 mt-2">
              ⚠️ Mint tokens before staking! You need ShowUpToken (SUT) to participate.
            </p>
          </div>

          {/* Stake for Group */}
          <div className="bg-indigo-50 border-2 border-indigo-500 rounded-lg p-6">
            <h2 className="text-2xl font-bold mb-4 text-indigo-900">STAKE / TOP-UP</h2>

            {/* Token Info */}
            <div className="mb-4 p-3 bg-white rounded-lg border border-indigo-300 text-sm">
              <div className="flex justify-between mb-1">
                <span className="text-gray-600">Token Balance:</span>
                <span className="font-bold text-indigo-900">{tokenBalance ? tokenBalance.toString() : "0"} SUT</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Allowance:</span>
                <span className="font-bold text-indigo-900">
                  {tokenAllowance ? (Number(tokenAllowance) / 1e18).toFixed(4) : "0"} SUT
                </span>
              </div>
            </div>

            <input
              type="number"
              placeholder="Group ID"
              value={stakeGroupId}
              onChange={e => setStakeGroupId(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg mb-3 text-lg font-mono text-black"
            />
            <input
              type="number"
              step="0.001"
              placeholder="Amount in SUT (e.g., 0.01)"
              value={stakeAmount}
              onChange={e => setStakeAmount(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg mb-3 text-lg font-mono text-black"
            />
            <button
              onClick={handleStakeForGroup}
              className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-3 px-6 rounded-lg text-lg border-2 border-black shadow-lg"
            >
              💰 STAKE FOR GROUP
            </button>
            <p className="text-xs text-indigo-700 mt-2">
              Will auto-approve if needed. Requires SUT tokens (mint above).
            </p>
          </div>

          {/* Submit Post */}
          <div className="bg-pink-50 border-2 border-pink-500 rounded-lg p-6">
            <h2 className="text-2xl font-bold mb-4 text-pink-900">SUBMIT POST</h2>
            <input
              type="number"
              placeholder="Group ID"
              value={submitGroupId}
              onChange={e => setSubmitGroupId(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg mb-3 text-lg font-mono text-black"
            />
            <input
              type="text"
              placeholder="Content (e.g., 'my-post-hash')"
              value={submitContent}
              onChange={e => setSubmitContent(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg mb-3 text-lg font-mono text-black"
            />
            <button
              onClick={handleSubmitPost}
              className="w-full bg-pink-500 hover:bg-pink-600 text-white font-bold py-3 px-6 rounded-lg text-lg border-2 border-black shadow-lg"
            >
              📝 SUBMIT POST
            </button>
          </div>

          {/* Admin Controls */}
          <div className="bg-orange-50 border-2 border-orange-500 rounded-lg p-6">
            <h2 className="text-2xl font-bold mb-4 text-orange-900">ADMIN CONTROLS</h2>
            <input
              type="number"
              placeholder="Group ID"
              value={adminGroupId}
              onChange={e => setAdminGroupId(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg mb-3 text-lg font-mono text-black"
            />
            <div className="space-y-2">
              <button
                onClick={handleTriggerNotification}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-6 rounded-lg text-lg border-2 border-black shadow-lg"
              >
                🔔 TRIGGER NOTIFICATION
              </button>
              <button
                onClick={handleResolveRound}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 px-6 rounded-lg text-lg border-2 border-black shadow-lg"
              >
                ⚖️ RESOLVE ROUND
              </button>
            </div>
            <div className="text-xs text-orange-800 mt-2">⚠️ Owner-only functions</div>
          </div>
        </div>

        {/* Right Column - Group Inspector */}
        <div className="bg-purple-50 border-2 border-purple-500 rounded-lg p-6">
          <h2 className="text-2xl font-bold mb-4 text-purple-900">GROUP INSPECTOR</h2>

          {/* Group ID Input */}
          <div className="mb-4">
            <label className="block text-sm font-bold mb-2 text-purple-900">Enter Group ID to Inspect:</label>
            <input
              type="number"
              placeholder="Group ID"
              value={groupIdInput}
              onChange={e => setGroupIdInput(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg text-lg font-mono text-black"
            />
          </div>

          {/* Group Info Display */}
          {groupInfo ? (
            <div className="space-y-4">
              <div className="bg-gray-50 border-2 border-gray-200 rounded-lg p-4">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <div className="font-bold text-gray-600">Group ID</div>
                    <div className="text-xl font-mono text-black">{groupInfo[0]?.toString()}</div>
                  </div>
                  <div>
                    <div className="font-bold text-gray-600">Status</div>
                    <div className="text-xl">
                      {groupInfo[5] ? (
                        <span className="text-green-600 font-bold">✓ ACTIVE</span>
                      ) : (
                        <span className="text-red-600 font-bold">✗ INACTIVE</span>
                      )}
                    </div>
                  </div>
                  <div className="col-span-2">
                    <div className="font-bold text-gray-600">Name</div>
                    <div className="text-2xl font-bold break-words text-black">{groupInfo[1]}</div>
                  </div>
                  <div className="col-span-2">
                    <div className="font-bold text-gray-600">Creator</div>
                    <Address address={groupInfo[2]} />
                  </div>
                  <div>
                    <div className="font-bold text-gray-600">Member Count</div>
                    <div className="text-2xl font-mono font-bold text-black">{groupInfo[3]?.toString()}</div>
                  </div>
                  <div>
                    <div className="font-bold text-gray-600">Created At</div>
                    <div className="text-sm font-mono text-black">
                      {new Date(Number(groupInfo[4]) * 1000).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              {/* User Stake Info */}
              {connectedAddress && userGroupStake && (
                <div className="bg-indigo-50 border-2 border-indigo-300 rounded-lg p-4">
                  <h3 className="font-bold text-lg mb-3 text-indigo-900">Your Stake in This Group</h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <div className="font-bold text-indigo-600">Stake Amount</div>
                      <div className="text-2xl font-mono font-bold text-black">
                        {userGroupStake[0] ? (Number(userGroupStake[0]) / 1e18).toFixed(4) : "0"} ETH
                      </div>
                    </div>
                    <div>
                      <div className="font-bold text-indigo-600">Status</div>
                      <div className="text-xl">
                        {userGroupStake[1] ? (
                          <span className="text-green-600 font-bold">✓ ACTIVE</span>
                        ) : (
                          <span className="text-red-600 font-bold">✗ INACTIVE</span>
                        )}
                      </div>
                    </div>
                  </div>
                  {needsTopUp && needsTopUp[0] && (
                    <div className="mt-3 bg-yellow-100 border border-yellow-400 rounded p-2">
                      <div className="text-sm font-bold text-yellow-900">
                        ⚠️ Top-up needed: {needsTopUp[1] ? (Number(needsTopUp[1]) / 1e18).toFixed(4) : "0"} ETH
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Round Info */}
              {groupRoundInfo && (
                <div className="bg-pink-50 border-2 border-pink-300 rounded-lg p-4">
                  <h3 className="font-bold text-lg mb-3 text-pink-900">Current Round Status</h3>
                  <div className="grid grid-cols-2 gap-3 text-sm mb-4">
                    <div>
                      <div className="font-bold text-pink-600">Round Number</div>
                      <div className="text-2xl font-mono font-bold text-black">{groupRoundInfo[0]?.toString()}</div>
                    </div>
                    <div>
                      <div className="font-bold text-pink-600">Round Active</div>
                      <div className="text-xl">
                        {groupRoundInfo[2] ? (
                          <span className="text-green-600 font-bold">✓ ACTIVE</span>
                        ) : (
                          <span className="text-gray-600 font-bold">○ INACTIVE</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="font-bold text-pink-600">Notified Members</div>
                      <div className="text-2xl font-mono font-bold text-black">{groupRoundInfo[3]?.toString()}</div>
                    </div>
                    <div>
                      <div className="font-bold text-pink-600">Participants</div>
                      <div className="text-2xl font-mono font-bold text-black">{groupRoundInfo[4]?.toString()}</div>
                    </div>
                    <div className="col-span-2">
                      <div className="font-bold text-pink-600">Submissions</div>
                      <div className="text-2xl font-mono font-bold text-black">{groupRoundInfo[5]?.toString()}</div>
                    </div>
                  </div>

                  {/* Countdown Timer */}
                  {groupRoundInfo[2] && submissionWindow && (
                    <div className="mb-4">
                      <CountdownTimer
                        notificationTime={groupRoundInfo[1]}
                        submissionWindow={submissionWindow}
                        isActive={groupRoundInfo[2]}
                      />
                    </div>
                  )}

                  {userRoundStatus && (
                    <div className="mt-3 bg-white border border-pink-200 rounded p-2">
                      <div className="text-xs font-bold text-pink-900 mb-1">Your Round Status:</div>
                      <div className="flex gap-2 text-xs">
                        <span className={userRoundStatus[0] ? "text-green-600 font-bold" : "text-gray-500"}>
                          {userRoundStatus[0] ? "✓" : "○"} Notified
                        </span>
                        <span className={userRoundStatus[1] ? "text-green-600 font-bold" : "text-gray-500"}>
                          {userRoundStatus[1] ? "✓" : "○"} Participant
                        </span>
                        <span className={userRoundStatus[2] ? "text-green-600 font-bold" : "text-gray-500"}>
                          {userRoundStatus[2] ? "✓" : "○"} Submitted
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Members List */}
              <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-4">
                <h3 className="font-bold text-lg mb-3 text-yellow-900">
                  👥 PARTICIPANTS ({groupMembers?.length || 0})
                </h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {groupMembers && groupMembers.length > 0 ? (
                    groupMembers.map((member, idx) => (
                      <div
                        key={idx}
                        className="bg-white border border-yellow-200 rounded px-3 py-2 font-mono text-sm flex items-center gap-2"
                      >
                        <span className="font-bold text-yellow-700">#{idx + 1}</span>
                        <Address address={member} />
                      </div>
                    ))
                  ) : (
                    <div className="text-gray-500 italic text-center py-4">No members yet</div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-gray-100 border-2 border-gray-300 rounded-lg p-8 text-center">
              <p className="text-gray-500 text-lg">Enter a Group ID above to inspect</p>
            </div>
          )}
        </div>
      </div>

      {/* Connected Account Info */}
      <div className="bg-gray-800 text-white border-2 border-black rounded-lg p-4">
        <div className="text-sm font-bold mb-1">CONNECTED ACCOUNT</div>
        {connectedAddress ? <Address address={connectedAddress} /> : <span className="italic">Not connected</span>}
      </div>
    </div>
  );
};

export default Home;
