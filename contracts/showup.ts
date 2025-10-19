/**
 * ShowUp Staking Contract Configuration
 * Adapted for Farcaster Mini App
 */

// Contract address - Deployed on Base Mainnet
export const SHOWUP_CONTRACT_ADDRESS = "0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496" as const;

// Chain configuration
// For local development (chain ID 31337 - Anvil/Hardhat)
// For Base Sepolia testnet: 84532
// For Base Mainnet: 8453
export const SUPPORTED_CHAIN_ID = 8453; // Base Mainnet

export const SHOWUP_ABI = [
  {
    type: "constructor",
    inputs: [{ name: "_owner", type: "address", internalType: "address" }],
    stateMutability: "nonpayable",
  },
  // Read functions
  {
    type: "function",
    name: "getTotalGroups",
    inputs: [],
    outputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "groupCounter",
    inputs: [],
    outputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "stakeAmount",
    inputs: [],
    outputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "submissionWindow",
    inputs: [],
    outputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getGroup",
    inputs: [{ name: "groupId", type: "uint256", internalType: "uint256" }],
    outputs: [
      { name: "id", type: "uint256", internalType: "uint256" },
      { name: "name", type: "string", internalType: "string" },
      { name: "creator", type: "address", internalType: "address" },
      { name: "memberCount", type: "uint256", internalType: "uint256" },
      { name: "createdAt", type: "uint256", internalType: "uint256" },
      { name: "requiredStake", type: "uint256", internalType: "uint256" },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getGroupMembers",
    inputs: [{ name: "groupId", type: "uint256", internalType: "uint256" }],
    outputs: [{ name: "", type: "address[]", internalType: "address[]" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getUserGroups",
    inputs: [{ name: "user", type: "address", internalType: "address" }],
    outputs: [{ name: "", type: "uint256[]", internalType: "uint256[]" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getGroupStake",
    inputs: [
      { name: "groupId", type: "uint256", internalType: "uint256" },
      { name: "user", type: "address", internalType: "address" },
    ],
    outputs: [
      { name: "amount", type: "uint256", internalType: "uint256" },
      { name: "isActive", type: "bool", internalType: "bool" },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getGroupRoundInfo",
    inputs: [{ name: "groupId", type: "uint256", internalType: "uint256" }],
    outputs: [
      { name: "roundNumber", type: "uint256", internalType: "uint256" },
      { name: "notificationTime", type: "uint256", internalType: "uint256" },
      { name: "isActive", type: "bool", internalType: "bool" },
      { name: "notifiedCount", type: "uint256", internalType: "uint256" },
      { name: "participantCount", type: "uint256", internalType: "uint256" },
      { name: "submitterCount", type: "uint256", internalType: "uint256" },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getUserRoundStatus",
    inputs: [
      { name: "groupId", type: "uint256", internalType: "uint256" },
      { name: "user", type: "address", internalType: "address" },
    ],
    outputs: [
      { name: "isNotified", type: "bool", internalType: "bool" },
      { name: "isParticipant", type: "bool", internalType: "bool" },
      { name: "userHasSubmitted", type: "bool", internalType: "bool" },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "needsStakeTopUp",
    inputs: [
      { name: "groupId", type: "uint256", internalType: "uint256" },
      { name: "user", type: "address", internalType: "address" },
    ],
    outputs: [
      { name: "needsTopUp", type: "bool", internalType: "bool" },
      { name: "currentStake", type: "uint256", internalType: "uint256" },
      { name: "deficit", type: "uint256", internalType: "uint256" },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "canTriggerNotification",
    inputs: [{ name: "groupId", type: "uint256", internalType: "uint256" }],
    outputs: [
      { name: "canTrigger", type: "bool", internalType: "bool" },
      { name: "blocksUntilNext", type: "uint256", internalType: "uint256" },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "lastTriggerBlock",
    inputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    outputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "BLOCKS_PER_DAY",
    inputs: [],
    outputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "areAllMembersStaked",
    inputs: [{ name: "groupId", type: "uint256", internalType: "uint256" }],
    outputs: [
      { name: "allStaked", type: "bool", internalType: "bool" },
      { name: "stakedCount", type: "uint256", internalType: "uint256" },
      { name: "totalMembers", type: "uint256", internalType: "uint256" },
    ],
    stateMutability: "view",
  },
  // Write functions
  {
    type: "function",
    name: "createGroup",
    inputs: [
      { name: "name", type: "string", internalType: "string" },
      { name: "requiredStake", type: "uint256", internalType: "uint256" },
    ],
    outputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "joinGroup",
    inputs: [{ name: "groupId", type: "uint256", internalType: "uint256" }],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "leaveGroup",
    inputs: [{ name: "groupId", type: "uint256", internalType: "uint256" }],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "stakeForGroup",
    inputs: [{ name: "groupId", type: "uint256", internalType: "uint256" }],
    outputs: [],
    stateMutability: "payable",
  },
  {
    type: "function",
    name: "submitPost",
    inputs: [
      { name: "groupId", type: "uint256", internalType: "uint256" },
      { name: "contentHash", type: "bytes32", internalType: "bytes32" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "triggerNotification",
    inputs: [{ name: "groupId", type: "uint256", internalType: "uint256" }],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "resolveRound",
    inputs: [{ name: "groupId", type: "uint256", internalType: "uint256" }],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "nuclearReset",
    inputs: [],
    outputs: [],
    stateMutability: "nonpayable",
  },
  // Events
  {
    type: "event",
    name: "GroupCreated",
    inputs: [
      { name: "groupId", type: "uint256", indexed: true, internalType: "uint256" },
      { name: "name", type: "string", indexed: false, internalType: "string" },
      { name: "creator", type: "address", indexed: true, internalType: "address" },
      { name: "timestamp", type: "uint256", indexed: false, internalType: "uint256" },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "NotificationTriggered",
    inputs: [
      { name: "groupId", type: "uint256", indexed: true, internalType: "uint256" },
      { name: "roundNumber", type: "uint256", indexed: true, internalType: "uint256" },
      { name: "timestamp", type: "uint256", indexed: false, internalType: "uint256" },
      { name: "deadline", type: "uint256", indexed: false, internalType: "uint256" },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "PostSubmitted",
    inputs: [
      { name: "groupId", type: "uint256", indexed: true, internalType: "uint256" },
      { name: "roundNumber", type: "uint256", indexed: true, internalType: "uint256" },
      { name: "user", type: "address", indexed: true, internalType: "address" },
      { name: "contentHash", type: "bytes32", indexed: false, internalType: "bytes32" },
      { name: "timestamp", type: "uint256", indexed: false, internalType: "uint256" },
    ],
    anonymous: false,
  },
  // Errors
  {
    type: "error",
    name: "InvalidGroupId",
    inputs: [],
  },
  {
    type: "error",
    name: "MustBeGroupMember",
    inputs: [],
  },
  {
    type: "error",
    name: "AlreadyMember",
    inputs: [],
  },
  {
    type: "error",
    name: "MustSendETH",
    inputs: [],
  },
  {
    type: "error",
    name: "SubmissionWindowClosed",
    inputs: [],
  },
  {
    type: "error",
    name: "NoActiveRound",
    inputs: [],
  },
] as const;
