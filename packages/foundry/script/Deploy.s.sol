// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./DeployHelpers.s.sol";
import "../contracts/ShowUpStaking.sol";
import "../contracts/PlaintextStaking.sol";
import "../contracts/ShowUpToken.sol";

/**
 * @notice Default deploy script for ShowUpStaking contract
 * @dev Inherits ScaffoldETHDeploy which:
 *      - Includes forge-std/Script.sol for deployment
 *      - Includes ScaffoldEthDeployerRunner modifier
 *      - Provides `deployer` variable
 *
 * IMPORTANT: You must first deploy StakingFinal via Hardhat, then use its address here
 * Example:
 * yarn deploy  # local anvil chain
 * yarn deploy --network base # live network (requires keystore)
 */
contract Deploy is ScaffoldETHDeploy {
    /**
     * @dev Deployer setup based on `ETH_KEYSTORE_ACCOUNT` in `.env`:
     *      - "scaffold-eth-default": Uses Anvil's account #9 (0xa0Ee7A142d267C1f36714E4a8F75612F20a79720), no password prompt
     *      - "scaffold-eth-custom": requires password used while creating keystore
     *
     * Note: Must use ScaffoldEthDeployerRunner modifier to:
     *      - Setup correct `deployer` account and fund it
     *      - Export contract addresses & ABIs to `nextjs` packages
     */
    function run() external ScaffoldEthDeployerRunner {
        // TODO: Replace with actual StakingFinal address after deploying via Hardhat
        // For now, use a placeholder address
        address stakingFinalAddress = address(0x0); // REPLACE THIS!

        console.log("\n=== IMPORTANT ===");
        console.log("Deploy StakingFinal via Hardhat first, then update stakingFinalAddress above!");
        console.log("=================\n");

        // Deploy ShowUpStaking (coordinator only)
        ShowUpStaking showUpStaking = new ShowUpStaking(deployer, stakingFinalAddress);
        console.log("ShowUpStaking deployed at:", address(showUpStaking));
        console.log("Owner:", deployer);
        console.log("StakingFinal address:", stakingFinalAddress);
        console.log("Submission Window:", showUpStaking.submissionWindow(), "seconds");

        console.log("\n=== DEPLOYMENT COMPLETE ===");
        console.log("All stake management is handled by StakingFinal at:", stakingFinalAddress);
    }
}
