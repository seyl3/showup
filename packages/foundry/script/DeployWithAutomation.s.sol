// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./DeployHelpers.s.sol";
import "../contracts/ShowUpStaking.sol";
import "../contracts/ChainlinkMocks.sol";
import "../contracts/ShowUpAutomation.sol";

/**
 * @notice Deploy script with Chainlink automation enabled
 * @dev Deploys:
 *      1. VRFCoordinatorV2Mock (for random hour generation)
 *      2. AutomationRegistryMock (for scheduled triggers)
 *      3. ShowUpStaking (main staking contract)
 *      4. ShowUpAutomation (automation logic)
 *
 * Usage:
 *   forge script script/DeployWithAutomation.s.sol:DeployWithAutomation --broadcast --rpc-url anvil
 *   Or via Make/yarn:
 *   yarn deploy:automation
 */
contract DeployWithAutomation is ScaffoldETHDeploy {
    function run() external ScaffoldEthDeployerRunner {
        console.log("\n=== Deploying ShowUp with Chainlink Automation ===\n");

        // 1. Deploy VRF Coordinator Mock
        console.log("1. Deploying VRFCoordinatorV2Mock...");
        VRFCoordinatorV2Mock vrfCoordinator = new VRFCoordinatorV2Mock();
        console.log("   VRFCoordinatorV2Mock deployed at:", address(vrfCoordinator));

        // 2. Deploy Automation Registry Mock
        console.log("\n2. Deploying AutomationRegistryMock...");
        AutomationRegistryMock automationRegistry = new AutomationRegistryMock();
        console.log("   AutomationRegistryMock deployed at:", address(automationRegistry));

        // 3. Deploy ShowUpStaking
        console.log("\n3. Deploying ShowUpStaking...");
        ShowUpStaking showUpStaking = new ShowUpStaking(deployer);
        console.log("   ShowUpStaking deployed at:", address(showUpStaking));
        console.log("   Owner:", deployer);
        console.log("   Stake Amount:", showUpStaking.stakeAmount());
        console.log("   Slashing Fraction:", showUpStaking.slashingFraction(), "%");
        console.log("   Submission Window:", showUpStaking.submissionWindow(), "seconds");

        // 4. Deploy ShowUpAutomation
        console.log("\n4. Deploying ShowUpAutomation...");
        ShowUpAutomation automation = new ShowUpAutomation(
            address(showUpStaking),
            address(vrfCoordinator)
        );
        console.log("   ShowUpAutomation deployed at:", address(automation));

        // 5. Link ShowUpStaking to Automation contract
        console.log("\n5. Linking ShowUpStaking to Automation...");
        showUpStaking.setAutomationContract(address(automation));
        console.log("   Automation contract set in ShowUpStaking");

        // 6. Configure VRF (using mock values)
        console.log("\n6. Configuring VRF parameters...");
        bytes32 keyHash = bytes32(0); // Not used in mock
        uint64 subscriptionId = 0; // Not used in mock
        uint16 requestConfirmations = 3;
        uint32 callbackGasLimit = 200000;

        automation.updateVRFConfig(
            keyHash,
            subscriptionId,
            requestConfirmations,
            callbackGasLimit
        );
        console.log("   VRF configuration updated");

        // Summary
        console.log("\n=== Deployment Complete ===");
        console.log("\nContract Addresses:");
        console.log("  VRFCoordinatorV2Mock:    ", address(vrfCoordinator));
        console.log("  AutomationRegistryMock:  ", address(automationRegistry));
        console.log("  ShowUpStaking:           ", address(showUpStaking));
        console.log("  ShowUpAutomation:        ", address(automation));

        console.log("\n=== Next Steps ===");
        console.log("1. Group creator registers automation:");
        console.log("   automation.registerGroupAutomation(groupId)");
        console.log("\n2. Fulfill VRF request (in separate transaction):");
        console.log("   vrfCoordinator.fulfillRandomWordsWithMockData(requestId, 1)");
        console.log("\n3. Manually trigger upkeep for testing:");
        console.log("   automation.manualTrigger(groupId)");
        console.log("\n4. Or use automation registry:");
        console.log("   uint256 upkeepId = automationRegistry.registerUpkeep(");
        console.log("     address(automation),");
        console.log("     abi.encode([groupId])");
        console.log("   )");
        console.log("   automationRegistry.performUpkeepManual(upkeepId)");
        console.log("\n");
    }
}
