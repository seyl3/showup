"use client";

import { useState } from "react";
import type { NextPage } from "next";
import { useAccount } from "wagmi";
import { Address } from "~~/components/scaffold-eth";
import { ParticipantSwitcher } from "~~/components/ParticipantSwitcher";
import { useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";

const Home: NextPage = () => {
  const { address: connectedAddress } = useAccount();
  const [groupIdInput, setGroupIdInput] = useState<string>("1");
  const [newGroupName, setNewGroupName] = useState<string>("");
  const [joinGroupId, setJoinGroupId] = useState<string>("");
  const [leaveGroupId, setLeaveGroupId] = useState<string>("");

  // Read contract data
  const { data: totalGroups } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "getTotalGroups",
  });

  const { data: groupCounter } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "groupCounter",
  });

  const { data: stakeAmount } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "stakeAmount",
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

  // Write functions
  const { writeContractAsync: createGroup } = useScaffoldWriteContract("ShowUpStaking");
  const { writeContractAsync: joinGroup } = useScaffoldWriteContract("ShowUpStaking");
  const { writeContractAsync: leaveGroup } = useScaffoldWriteContract("ShowUpStaking");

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

  return (
    <div className="flex flex-col gap-6 p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-2 text-black">ShowUp DevTest Console</h1>
        <p className="text-gray-500">Contract Testing Interface</p>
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
            {stakeAmount ? (Number(stakeAmount) / 1e18).toFixed(4) : "0"} ETH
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
