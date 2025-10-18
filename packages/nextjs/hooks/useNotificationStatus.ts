import { useBlockNumber } from "wagmi";
import { useScaffoldReadContract } from "~~/hooks/scaffold-eth";

export interface NotificationStatus {
  canTrigger: boolean;
  blocksUntilNext: bigint;
  currentBlock: bigint;
  lastTriggerBlock: bigint;
  nextAllowedBlock: bigint;
}

const BLOCKS_PER_DAY = 7200n;

export function useNotificationStatus(groupId: bigint) {
  const { data: blockNumber } = useBlockNumber({ watch: true });

  const { data: notificationData } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "canTriggerNotification",
    args: [groupId],
    watch: true,
  });

  const { data: lastTrigger } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "lastTriggerBlock",
    args: [groupId],
    watch: true,
  });

  if (!notificationData || !blockNumber || lastTrigger === undefined) {
    return null;
  }

  const [canTrigger, blocksUntilNext] = notificationData;
  const nextAllowedBlock = lastTrigger === 0n ? 0n : lastTrigger + BLOCKS_PER_DAY;

  return {
    canTrigger,
    blocksUntilNext,
    currentBlock: blockNumber,
    lastTriggerBlock: lastTrigger,
    nextAllowedBlock,
  };
}

/**
 * Convert blocks to human-readable time
 * Assumes 12 sec/block (Sepolia timing)
 */
export function formatBlocksToTime(blocks: bigint | number): string {
  const numBlocks = typeof blocks === "bigint" ? Number(blocks) : blocks;
  const seconds = numBlocks * 12;

  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }

  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
}

/**
 * Get progress percentage for window countdown
 */
export function getWindowProgress(blocksUntilNext: bigint): number {
  const BLOCKS_PER_DAY_NUM = 7200;
  const blocksNum = Number(blocksUntilNext);
  return ((BLOCKS_PER_DAY_NUM - blocksNum) / BLOCKS_PER_DAY_NUM) * 100;
}
