"use client";

import { useHardcodedAccount } from "~~/contexts/HardcodedAccountContext";
import { usePublicClient, useWalletClient } from "wagmi";
import { useMemo } from "react";
import { createWalletClient, http, WalletClient } from "viem";
import { foundry } from "viem/chains";

/**
 * Custom hook that returns the hardcoded account as if it were a wagmi account
 * This replaces useAccount from wagmi for hardcoded demo mode
 */
export function useHardcodedWallet() {
  const { currentAccount, accountInfo, currentAccountKey, switchAccount } = useHardcodedAccount();

  return {
    address: currentAccount.address as `0x${string}`,
    isConnected: true,
    isConnecting: false,
    isDisconnected: false,
    isReconnecting: false,
    status: "connected" as const,
    chain: foundry,
    connector: undefined,
    // Additional info for debugging
    accountInfo,
    currentAccountKey,
    switchAccount,
  };
}

/**
 * Custom hook that creates a wallet client for the current hardcoded account
 * This allows us to send transactions using the hardcoded private key
 */
export function useHardcodedWalletClient() {
  const { currentAccount } = useHardcodedAccount();

  const walletClient = useMemo(() => {
    return createWalletClient({
      account: currentAccount,
      chain: foundry,
      transport: http("http://127.0.0.1:8545"),
    });
  }, [currentAccount]);

  return {
    data: walletClient,
    isLoading: false,
    isError: false,
  };
}
