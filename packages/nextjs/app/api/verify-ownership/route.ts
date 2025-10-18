import { NextResponse } from "next/server";
import { createPublicClient, http, namehash } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";

const NAMEWRAPPER_ADDRESS = "0x0635513f179D50A207757E05759CbD106d7dFcE8";

const NAMEWRAPPER_ABI = [
  {
    inputs: [{ name: "node", type: "bytes32" }],
    name: "ownerOf",
    outputs: [{ name: "", type: "address" }],
    stateMutability: "view",
    type: "function",
  },
] as const;

export async function GET() {
  try {
    const privateKey = process.env.PRIVATE_KEY_SHOWUP_OWNER;
    if (!privateKey) {
      return NextResponse.json({ error: "Private key not configured" }, { status: 500 });
    }

    // Get wallet address from private key
    const account = privateKeyToAccount(privateKey as `0x${string}`);
    const walletAddress = account.address;

    // Create public client
    const client = createPublicClient({
      chain: sepolia,
      transport: http(),
    });

    // Get owner of wrapped showup.eth
    const showupEthNode = namehash("showup.eth");
    let wrappedOwner = null;
    let isWrapped = false;

    try {
      wrappedOwner = await client.readContract({
        address: NAMEWRAPPER_ADDRESS,
        abi: NAMEWRAPPER_ABI,
        functionName: "ownerOf",
        args: [showupEthNode],
      });
      isWrapped = true;
    } catch (error) {
      isWrapped = false;
    }

    return NextResponse.json({
      walletAddress,
      showupEthNode,
      isWrapped,
      wrappedOwner,
      ownsWrappedDomain: wrappedOwner?.toLowerCase() === walletAddress.toLowerCase(),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
