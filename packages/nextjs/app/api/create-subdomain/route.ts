import { NextRequest, NextResponse } from "next/server";
import { createWalletClient, http, namehash, publicActions } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";

// NameWrapper contract on Sepolia
const NAMEWRAPPER_ADDRESS = "0x0635513f179D50A207757E05759CbD106d7dFcE8";

// NameWrapper ABI - setSubnodeOwner function
const NAMEWRAPPER_ABI = [
  {
    inputs: [
      { name: "parentNode", type: "bytes32" },
      { name: "label", type: "string" },
      { name: "owner", type: "address" },
      { name: "fuses", type: "uint32" },
      { name: "expiry", type: "uint64" },
    ],
    name: "setSubnodeOwner",
    outputs: [{ name: "node", type: "bytes32" }],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ name: "node", type: "bytes32" }],
    name: "ownerOf",
    outputs: [{ name: "", type: "address" }],
    stateMutability: "view",
    type: "function",
  },
] as const;

// Parent node hash for "showup.eth"
const SHOWUP_ETH_NODE = namehash("showup.eth");

export async function POST(request: NextRequest) {
  try {
    const { username, userAddress } = await request.json();

    // Validate inputs
    if (!username || typeof username !== "string") {
      return NextResponse.json({ error: "Username is required" }, { status: 400 });
    }

    if (!userAddress || typeof userAddress !== "string") {
      return NextResponse.json({ error: "User address is required" }, { status: 400 });
    }

    // Validate username format (alphanumeric, lowercase, 3-20 chars)
    const usernameRegex = /^[a-z0-9]{3,20}$/;
    if (!usernameRegex.test(username)) {
      return NextResponse.json(
        { error: "Username must be 3-20 characters, lowercase alphanumeric only" },
        { status: 400 },
      );
    }

    // Get private key from environment
    const privateKey = process.env.PRIVATE_KEY_SHOWUP_OWNER;
    if (!privateKey) {
      console.error("PRIVATE_KEY_SHOWUP_OWNER not configured");
      return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
    }

    // Create wallet client
    const account = privateKeyToAccount(privateKey as `0x${string}`);
    const client = createWalletClient({
      account,
      chain: sepolia,
      transport: http(),
    }).extend(publicActions);

    // Check if subdomain already exists
    // Note: ownerOf reverts if the subdomain doesn't exist, so we wrap in try-catch
    const subdomainNode = namehash(`${username}.showup.eth`);
    try {
      const currentOwner = await client.readContract({
        address: NAMEWRAPPER_ADDRESS,
        abi: NAMEWRAPPER_ABI,
        functionName: "ownerOf",
        args: [subdomainNode],
      });

      // If we get here without reverting, the subdomain exists
      if (currentOwner !== "0x0000000000000000000000000000000000000000") {
        return NextResponse.json({ error: "Username is already taken" }, { status: 409 });
      }
    } catch (error) {
      // ownerOf reverts if subdomain doesn't exist - this is expected, continue with creation
    }

    // Create the subdomain
    const hash = await client.writeContract({
      address: NAMEWRAPPER_ADDRESS,
      abi: NAMEWRAPPER_ABI,
      functionName: "setSubnodeOwner",
      args: [
        SHOWUP_ETH_NODE, // parentNode: showup.eth
        username, // label: the chosen username
        userAddress as `0x${string}`, // owner: user's address
        0, // fuses: no restrictions
        BigInt(0), // expiry: no expiry (0 means inherit from parent)
      ],
    });

    // Wait for transaction confirmation
    const receipt = await client.waitForTransactionReceipt({ hash });

    if (receipt.status === "success") {
      return NextResponse.json({
        success: true,
        subdomain: `${username}.showup.eth`,
        transactionHash: hash,
      });
    } else {
      return NextResponse.json({ error: "Transaction failed" }, { status: 500 });
    }
  } catch (error: any) {
    console.error("Error creating subdomain:", error);
    return NextResponse.json({ error: error.message || "Failed to create subdomain" }, { status: 500 });
  }
}
