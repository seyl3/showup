"use client";

import { useState } from "react";
import type { NextPage } from "next";
import { useAccount } from "wagmi";
import { CountdownTimer } from "~~/components/CountdownTimer";
import { Address } from "~~/components/scaffold-eth";
import { useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";
import { useAutoDetectShowUpENS } from "~~/hooks/useAutoDetectShowUpENS";

const Home: NextPage = () => {
  const { address: connectedAddress, isConnected } = useAccount();
  const [groupIdInput, setGroupIdInput] = useState<string>("1");
  const [newGroupName, setNewGroupName] = useState<string>("");
  const [joinGroupId, setJoinGroupId] = useState<string>("");
  const [leaveGroupId, setLeaveGroupId] = useState<string>("");
  const [stakeGroupId, setStakeGroupId] = useState<string>("");
  const [stakeAmount, setStakeAmount] = useState<string>("0.01");
  const [submitGroupId, setSubmitGroupId] = useState<string>("");
  const [submitContent, setSubmitContent] = useState<string>("");
  const [adminGroupId, setAdminGroupId] = useState<string>("");
  const [desiredUsername, setDesiredUsername] = useState<string>("");
  const [isCreating, setIsCreating] = useState(false);
  const [creationError, setCreationError] = useState<string>("");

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

  // Automatically detect if connected wallet owns any .showup.eth subdomain
  const { ownsShowUpDomain, username, isLoading: ensLoading, fullDomain } = useAutoDetectShowUpENS();

  // Simple username validation
  const isValidUsername = /^[a-z0-9]{3,20}$/.test(desiredUsername);

  // Write functions using real wallet connection
  const { writeContractAsync: createGroup } = useScaffoldWriteContract({ contractName: "ShowUpStaking" });
  const { writeContractAsync: joinGroup } = useScaffoldWriteContract({ contractName: "ShowUpStaking" });
  const { writeContractAsync: leaveGroup } = useScaffoldWriteContract({ contractName: "ShowUpStaking" });
  const { writeContractAsync: stakeForGroup } = useScaffoldWriteContract({ contractName: "ShowUpStaking" });
  const { writeContractAsync: submitPost } = useScaffoldWriteContract({ contractName: "ShowUpStaking" });
  const { writeContractAsync: triggerNotification } = useScaffoldWriteContract({ contractName: "ShowUpStaking" });
  const { writeContractAsync: resolveRound } = useScaffoldWriteContract({ contractName: "ShowUpStaking" });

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
    if (!stakeGroupId || !stakeAmount) return;
    try {
      await stakeForGroup({
        functionName: "stakeForGroup",
        args: [BigInt(stakeGroupId)],
        value: BigInt(Math.floor(parseFloat(stakeAmount) * 1e18)),
      });
    } catch (e) {
      console.error("Error staking for group:", e);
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

  const handleCreateUsername = async () => {
    if (!desiredUsername || !isValidUsername || !connectedAddress) return;

    setIsCreating(true);
    setCreationError("");

    try {
      const response = await fetch("/api/create-subdomain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: desiredUsername.toLowerCase(),
          userAddress: connectedAddress,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create username");
      }

      // Success! Wait a moment then reload to check ownership
      setTimeout(() => {
        window.location.reload();
      }, 3000);
    } catch (error: any) {
      setCreationError(error.message || "Failed to create username");
      setIsCreating(false);
    }
  };

  // Gatekeeping: Show access denied if no .showup.eth username
  if (!connectedAddress) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-8">
        <div className="bg-blue-50 border-2 border-blue-500 rounded-lg p-8 max-w-md text-center">
          <h1 className="text-3xl font-bold mb-4 text-blue-900">Welcome to ShowUp</h1>
          <p className="text-lg text-gray-700 mb-6">Please connect your wallet to continue</p>
          <p className="text-sm text-gray-500">Use the "Connect Wallet" button in the header</p>
        </div>
      </div>
    );
  }

  if (ensLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-8">
        <div className="bg-gray-50 border-2 border-gray-300 rounded-lg p-8 max-w-md text-center">
          <h1 className="text-2xl font-bold mb-4 text-gray-900">Checking Username...</h1>
          <p className="text-gray-600">Verifying your .showup.eth ownership</p>
        </div>
      </div>
    );
  }

  if (!ownsShowUpDomain) {
    if (isCreating) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen p-8">
          <div className="bg-blue-50 border-2 border-blue-500 rounded-lg p-8 max-w-md text-center">
            <h1 className="text-3xl font-bold mb-4 text-blue-900">Creating Your Username...</h1>
            <p className="text-lg text-gray-700 mb-6">Please wait while we mint your .showup.eth subdomain</p>
            <div className="animate-pulse text-4xl mb-4">⏳</div>
            <p className="text-sm text-gray-600">This may take a few moments...</p>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-8">
        <div className="bg-gradient-to-br from-purple-50 to-blue-50 border-2 border-purple-500 rounded-lg p-8 max-w-lg">
          <h1 className="text-3xl font-bold mb-4 text-purple-900 text-center">Create Your ShowUp Username</h1>

          <div className="bg-white border border-purple-300 rounded-lg p-4 mb-6">
            <p className="text-sm text-gray-600 mb-2">Connected Wallet:</p>
            <Address address={connectedAddress} />
          </div>

          <div className="mb-6">
            <label className="block text-sm font-bold mb-2 text-gray-700">Choose your username:</label>
            <div className="flex gap-2 items-center mb-2">
              <input
                type="text"
                placeholder="username"
                value={desiredUsername}
                onChange={e => setDesiredUsername(e.target.value.toLowerCase())}
                className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-lg text-lg font-mono text-black"
                maxLength={20}
              />
              <span className="text-lg font-mono text-gray-600 whitespace-nowrap">.showup.eth</span>
            </div>

            {/* Username validation feedback */}
            {desiredUsername && !isValidUsername && (
              <p className="text-sm text-red-600 mt-2">
                Must be 3-20 characters, lowercase letters and numbers only
              </p>
            )}
          </div>

          {creationError && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 rounded-lg">
              <p className="text-sm text-red-700">{creationError}</p>
            </div>
          )}

          <button
            onClick={handleCreateUsername}
            disabled={!isValidUsername || isCreating}
            className={`w-full py-3 px-6 rounded-lg text-lg font-bold border-2 ${
              isValidUsername && !isCreating
                ? "bg-purple-500 hover:bg-purple-600 text-white border-purple-700"
                : "bg-gray-300 text-gray-500 border-gray-400 cursor-not-allowed"
            }`}
          >
            {isCreating ? "Creating..." : "Create Username (Free)"}
          </button>

          <p className="text-xs text-gray-500 text-center mt-4">
            Your username will be minted as an NFT on Sepolia and transferred to your wallet
          </p>
        </div>
      </div>
    );
  }

  // User has .showup.eth - grant access to the app
  return (
    <div className="flex flex-col gap-6 p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-2 text-black">ShowUp</h1>
        <p className="text-gray-500">Welcome, {fullDomain}!</p>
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

          {/* Stake for Group */}
          <div className="bg-indigo-50 border-2 border-indigo-500 rounded-lg p-6">
            <h2 className="text-2xl font-bold mb-4 text-indigo-900">STAKE / TOP-UP</h2>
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
              placeholder="Amount in ETH (e.g., 0.01)"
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

    </div>
  );
};

export default Home;
