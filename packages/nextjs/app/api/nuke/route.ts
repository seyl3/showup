import { exec } from "child_process";
import { promisify } from "util";
import { NextResponse } from "next/server";

const execAsync = promisify(exec);

// Increase timeout for this API route
export const maxDuration = 60; // 60 seconds
export const dynamic = "force-dynamic";

/**
 * Nuclear reset endpoint - redeploys all contracts
 * ⚠️ DEV ONLY - DO NOT USE IN PRODUCTION
 */
export async function POST() {
  try {
    console.log("🚨 NUCLEAR RESET: Starting contract redeployment...");

    // Get the foundry package path
    const foundryPath = process.cwd().replace("/packages/nextjs", "/packages/foundry");
    console.log("📁 Foundry path:", foundryPath);

    // Run the nuke script
    const scriptPath = `${foundryPath}/scripts/nuke.sh`;
    console.log("📜 Running script:", scriptPath);

    const { stdout, stderr } = await execAsync(`bash ${scriptPath}`, {
      cwd: foundryPath,
      timeout: 60000, // 60 second timeout
      env: { ...process.env, FORCE_COLOR: "0" }, // Disable color codes
    });

    console.log("✅ Deployment output:", stdout);
    if (stderr) console.log("⚠️ Deployment stderr:", stderr);

    return NextResponse.json({
      success: true,
      message: "Nuclear reset complete! All contracts redeployed.",
      output: stdout,
    });
  } catch (error: any) {
    console.error("❌ Nuclear reset failed:", error);
    console.error("Error details:", error.stdout, error.stderr);
    return NextResponse.json(
      {
        success: false,
        message: "Nuclear reset failed",
        error: error.message,
        stdout: error.stdout,
        stderr: error.stderr,
      },
      { status: 500 },
    );
  }
}
