/**
 * Custom Wagmi hooks for ShowUp contract interactions
 * Replaces Scaffold-ETH hooks with direct wagmi usage
 */

import { useReadContract, useWriteContract, useWaitForTransactionReceipt, useBlockNumber, useAccount } from "wagmi";
import { SHOWUP_CONTRACT_ADDRESS, SHOWUP_ABI } from "../contracts/showup";

/**
 * Hook to read from ShowUp contract
 * Replaces useScaffoldReadContract
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useShowUpRead<T = any>(
  functionName: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  args?: any[],
  options?: { watch?: boolean }
) {
  return useReadContract({
    address: SHOWUP_CONTRACT_ADDRESS,
    abi: SHOWUP_ABI,
    functionName: functionName as never,
    args: args as readonly unknown[],
    query: {
      refetchInterval: options?.watch ? 1000 : false,
    },
  }) as { data: T | undefined; isLoading: boolean; error: Error | null; refetch: () => void };
}

/**
 * Hook to write to ShowUp contract
 * Replaces useScaffoldWriteContract
 */
export function useShowUpWrite() {
  const { writeContractAsync, ...rest } = useWriteContract();

  const write = async ({
    functionName,
    args,
    value,
  }: {
    functionName: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    args?: any[];
    value?: bigint;
  }) => {
    return writeContractAsync({
      address: SHOWUP_CONTRACT_ADDRESS,
      abi: SHOWUP_ABI,
      functionName: functionName as never,
      args: args as readonly unknown[],
      value,
    });
  };

  return {
    writeContractAsync: write,
    ...rest,
  };
}

/**
 * Hook to get current block number
 * Replaces useBlockNumber from scaffold-eth
 */
export function useCurrentBlockNumber(options?: { watch?: boolean }) {
  return useBlockNumber({
    query: {
      refetchInterval: options?.watch ? 1000 : false,
    },
  });
}

/**
 * Hook to wait for transaction confirmation
 */
export function useTransactionConfirmation(hash?: `0x${string}`) {
  return useWaitForTransactionReceipt({
    hash,
  });
}

/**
 * Specialized hooks for common ShowUp reads
 */

export function useShowUpGlobalStats() {
  const { data: totalGroups } = useShowUpRead("getTotalGroups");
  const { data: groupCounter } = useShowUpRead("groupCounter");
  const { data: stakeAmount } = useShowUpRead("stakeAmount");
  const { data: submissionWindow } = useShowUpRead("submissionWindow");

  return {
    totalGroups,
    groupCounter,
    stakeAmount,
    submissionWindow,
  };
}

export function useShowUpGroup(groupId: bigint | undefined) {
  const { data: groupInfo } = useShowUpRead(
    "getGroup",
    groupId !== undefined ? [groupId] : undefined
  );
  const { data: groupMembers } = useShowUpRead(
    "getGroupMembers",
    groupId !== undefined ? [groupId] : undefined
  );
  const { data: groupRoundInfo } = useShowUpRead(
    "getGroupRoundInfo",
    groupId !== undefined ? [groupId] : undefined,
    { watch: true }
  );

  return {
    groupInfo,
    groupMembers,
    groupRoundInfo,
  };
}

export function useShowUpUserData(address?: `0x${string}`, options?: { watch?: boolean }) {
  const { data: userGroups, refetch } = useShowUpRead("getUserGroups", address ? [address] : undefined, options);

  return {
    userGroups,
    refetchUserGroups: refetch,
  };
}

export function useShowUpUserGroupStatus(groupId: bigint | undefined, address?: `0x${string}`) {
  const { data: userGroupStake } = useShowUpRead(
    "getGroupStake",
    groupId !== undefined && address ? [groupId, address] : undefined
  );

  const { data: userRoundStatus } = useShowUpRead(
    "getUserRoundStatus",
    groupId !== undefined && address ? [groupId, address] : undefined,
    { watch: true }
  );

  const { data: needsTopUp } = useShowUpRead(
    "needsStakeTopUp",
    groupId !== undefined && address ? [groupId, address] : undefined
  );

  return {
    userGroupStake,
    userRoundStatus,
    needsTopUp,
  };
}

/**
 * Hook for block-based notification system
 */
export function useNotificationStatus(groupId: bigint | undefined) {
  const { data: blockNumber } = useCurrentBlockNumber({ watch: true });
  const { data: notificationData } = useShowUpRead(
    "canTriggerNotification",
    groupId !== undefined ? [groupId] : undefined,
    { watch: true }
  );
  const { data: lastTrigger } = useShowUpRead(
    "lastTriggerBlock",
    groupId !== undefined ? [groupId] : undefined
  );
  const { data: blocksPerDay } = useShowUpRead("BLOCKS_PER_DAY");

  if (!notificationData || !blockNumber || !blocksPerDay) return null;

  const [canTrigger, blocksUntilNext] = notificationData as [boolean, bigint];

  return {
    canTrigger,
    blocksUntilNext: Number(blocksUntilNext),
    inWindow: canTrigger && Number(blocksUntilNext) === 0,
    currentBlock: Number(blockNumber),
    lastTriggerBlock: Number(lastTrigger || BigInt(0)),
    windowStartBlock: Number(lastTrigger || BigInt(0)) + Number(blocksPerDay),
    windowEndBlock: Number(lastTrigger || BigInt(0)) + Number(blocksPerDay) + 10,
  };
}

/**
 * Utility function to convert blocks to time
 * Assumes 12 seconds/block (Sepolia timing)
 */
export function formatBlocksToTime(blocks: number): string {
  const seconds = blocks * 12;

  if (seconds < 60) return `${seconds} seconds`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours`;

  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  return `${days}d ${hours}h`;
}

/**
 * Simple notification utility
 * Replaces notification from scaffold-eth
 */
export const notification = {
  success: (message: string) => {
    console.log("✅", message);
    if (typeof window !== "undefined") {
      alert(message);
    }
  },
  error: (message: string) => {
    console.error("❌", message);
    if (typeof window !== "undefined") {
      alert(message);
    }
  },
  info: (message: string) => {
    console.info("ℹ️", message);
  },
};
