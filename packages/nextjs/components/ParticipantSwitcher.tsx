"use client";

import { TEST_ACCOUNTS, TestAccountKey, useHardcodedAccount } from "~~/contexts/HardcodedAccountContext";

export function ParticipantSwitcher() {
  const { currentAccountKey, accountInfo, switchAccount } = useHardcodedAccount();

  const handleSwitchAccount = (participantKey: string) => {
    switchAccount(participantKey as TestAccountKey);
  };

  return (
    <div className="bg-gradient-to-r from-indigo-500 to-purple-600 border-2 border-indigo-700 rounded-lg p-6 shadow-lg">
      <h2 className="text-2xl font-bold mb-4 text-white">👤 PARTICIPANT SWITCHER</h2>

      {/* Current Participant */}
      <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3 mb-4">
        <div className="text-sm font-semibold text-white/80">Currently Active As:</div>
        <div className="text-xl font-bold text-white">{accountInfo.name}</div>
        <div className="text-xs font-mono text-white/70 break-all">{accountInfo.address}</div>
      </div>

      {/* Participant Buttons */}
      <div className="space-y-2 mb-4">
        <div className="text-sm font-semibold text-white mb-2">Quick Switch To:</div>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(TEST_ACCOUNTS).map(([key, account]) => {
            const isActive = currentAccountKey === key;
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

      {/* Instructions */}
      <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3 mt-4">
        <div className="text-xs font-bold text-white mb-1">💡 HOW TO USE:</div>
        <div className="text-xs text-white/90">
          Click a participant name to instantly switch accounts. No MetaMask needed - perfect for hackathon demos!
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
