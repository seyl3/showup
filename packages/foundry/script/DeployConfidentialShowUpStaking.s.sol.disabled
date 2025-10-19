// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./DeployHelpers.s.sol";
import "../contracts/ShowUpStaking.sol";
import "../contracts/PlaintextStaking.sol";
import "../contracts/ConfidentialShowUpToken.sol";

/**
 * @notice Deploy script for ShowUpStaking with Confidential Token
 * @dev Deploys ERC7984 confidential token instead of plain ERC20
 * Example:
 * yarn deploy --file DeployConfidentialShowUpStaking.s.sol  # local anvil chain
 * yarn deploy --file DeployConfidentialShowUpStaking.s.sol --network sepolia # testnet
 */
contract DeployConfidentialShowUpStaking is ScaffoldETHDeploy {
    function run() external ScaffoldEthDeployerRunner {
        // Deploy ConfidentialShowUpToken (with encrypted balances)
        ConfidentialShowUpToken stakingToken = new ConfidentialShowUpToken(
            "Confidential ShowUp Token",  // name
            "cSUT"                         // symbol
        );
        console.log("ConfidentialShowUpToken deployed at:", address(stakingToken));
        console.log("Owner:", deployer);

        // Mint initial supply (1 million tokens)
        uint64 initialSupply = 1000000;
        stakingToken.mint(initialSupply);
        console.log("Initial supply minted (encrypted):", initialSupply);

        // Deploy PlaintextStaking module
        // Note: Can swap this for StakingFinal (FHE module) later
        PlaintextStaking stakingModule = new PlaintextStaking();
        console.log("PlaintextStaking module deployed at:", address(stakingModule));

        // Deploy ShowUpStaking with staking module and confidential token
        ShowUpStaking showUpStaking = new ShowUpStaking(
            deployer,
            address(stakingModule),
            address(stakingToken)
        );
        console.log("ShowUpStaking deployed at:", address(showUpStaking));
        console.log("Staking Token:", address(stakingToken));
        console.log("Stake Amount:", showUpStaking.stakeAmount());
        console.log("Slashing Fraction:", showUpStaking.slashingFraction(), "%");
        console.log("Submission Window:", showUpStaking.submissionWindow(), "seconds");

        console.log("\n=== DEPLOYMENT COMPLETE ===");
        console.log("NOTE: Balances are now encrypted!");
        console.log("Use fhevmjs on frontend to encrypt/decrypt amounts");
    }
}
