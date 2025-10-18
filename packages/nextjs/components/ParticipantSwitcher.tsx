"use client";

import { useState } from "react";
import { createWalletClient, http, parseEther } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { foundry } from "viem/chains";
import { useAccount, useDisconnect, useConnect } from "wagmi";

// Pre-funded Anvil test accounts
const TEST_ACCOUNTS = {
  alice: {
    name: "Alice",
    privateKey: "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
    address: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
  },
  bob: {
    name: "Bob",
    privateKey: "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d",
    address: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
  },
  charlie: {
    name: "Charlie",
    privateKey: "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a",
    address: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
  },
  david: {
    name: "David",
    privateKey: "0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6",
    address: "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
  },
  eve: {
    name: "Eve",
    privateKey: "0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a",
    address: "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65",
  },
  frank: {
    name: "Frank",
    privateKey: "0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba",
    address: "0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc",
  },
};

export function ParticipantSwitcher() {
  const [selectedParticipant, setSelectedParticipant] = useState<string>("");
  const { address: connectedAddress } = useAccount();
  const { disconnect } = useDisconnect();
  const { connectors, connect } = useConnect();

  const handleSwitchAccount = async (participantKey: string) => {
    const account = TEST_ACCOUNTS[participantKey as keyof typeof TEST_ACCOUNTS];
    if (!account) return;

    setSelectedParticipant(participantKey);
    console.log(`Switch to ${account.name} (${account.address})`);
    console.log(`Private Key: ${account.privateKey}`);
  };

  const getCurrentParticipant = () => {
    if (!connectedAddress) return null;
    return Object.entries(TEST_ACCOUNTS).find(([_, account]) =>
      account.address.toLowerCase() === connectedAddress.toLowerCase()
    );
  };

  const currentParticipant = getCurrentParticipant();

  return (
    <div className="bg-gradient-to-r from-indigo-500 to-purple-600 border-2 border-indigo-700 rounded-lg p-6 shadow-lg">
      <h2 className="text-2xl font-bold mb-4 text-white">👤 PARTICIPANT SWITCHER</h2>

      {/* Current Participant */}
      {currentParticipant && (
        <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3 mb-4">
          <div className="text-sm font-semibold text-white/80">Currently Connected As:</div>
          <div className="text-xl font-bold text-white">{currentParticipant[1].name}</div>
          <div className="text-xs font-mono text-white/70 break-all">{currentParticipant[1].address}</div>
        </div>
      )}

      {/* Participant Buttons */}
      <div className="space-y-2 mb-4">
        <div className="text-sm font-semibold text-white mb-2">Quick Switch To:</div>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(TEST_ACCOUNTS).map(([key, account]) => {
            const isActive = connectedAddress?.toLowerCase() === account.address.toLowerCase();
            return (
              <button
                key={key}
                onClick={() => handleSwitchAccount(key)}
                className={`
                  px-4 py-3 rounded-lg font-bold text-sm border-2 transition-all
                  ${
                    isActive
                      ? "bg-green-500 border-green-700 text-white shadow-lg scale-105"
                      : "bg-white/90 border-white hover:bg-white hover:scale-105 text-indigo-900"
                  }
                `}
                disabled={isActive}
              >
                {isActive && "✓ "}
                {account.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Participant Private Key */}
      {selectedParticipant && (
        <div className="bg-yellow-100 border-2 border-yellow-400 rounded-lg p-4 mt-4">
          <div className="text-sm font-bold text-yellow-900 mb-2">
            🔑 {TEST_ACCOUNTS[selectedParticipant as keyof typeof TEST_ACCOUNTS].name}'s Private Key:
          </div>
          <div className="bg-white rounded p-3 font-mono text-xs break-all text-black border-2 border-yellow-300">
            {TEST_ACCOUNTS[selectedParticipant as keyof typeof TEST_ACCOUNTS].privateKey}
          </div>
          <div className="text-xs text-yellow-800 mt-2">
            📋 Copy this key and import it in MetaMask: Account Menu → Import Account → Private Key
          </div>
        </div>
      )}

      {/* Instructions */}
      <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3 mt-4">
        <div className="text-xs font-bold text-white mb-1">💡 HOW TO USE:</div>
        <div className="text-xs text-white/90">
          Click a participant name to reveal their private key below. Copy and import it into MetaMask to switch
          accounts!
        </div>
      </div>

      {/* Account List */}
      <div className="mt-4 bg-black/20 rounded-lg p-3">
        <div className="text-xs font-bold text-white mb-2">Available Test Accounts:</div>
        <div className="space-y-1 max-h-40 overflow-y-auto">
          {Object.entries(TEST_ACCOUNTS).map(([key, account]) => (
            <div key={key} className="text-xs font-mono text-white/70 flex items-center gap-2">
              <span className="font-bold text-white/90">{account.name}:</span>
              <span className="truncate">{account.address}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
