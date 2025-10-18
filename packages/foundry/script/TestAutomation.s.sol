// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Script.sol";
import "forge-std/console.sol";
import "../contracts/ShowUpStaking.sol";
import "../contracts/ChainlinkMocks.sol";
import "../contracts/ShowUpAutomation.sol";

/**
 * @notice Helper script for testing automation locally
 * @dev Run after deploying with DeployWithAutomation.s.sol
 *
 * Usage:
 *   1. Set environment variables for deployed contract addresses
 *   2. Run: forge script script/TestAutomation.s.sol --rpc-url localhost --broadcast
 */
contract TestAutomation is Script {
    // Set these to your deployed contract addresses
    address constant STAKING_ADDRESS = address(0); // Update after deployment
    address constant VRF_ADDRESS = address(0);     // Update after deployment
    address constant AUTOMATION_ADDRESS = address(0); // Update after deployment

    function run() external {
        // Get deployer private key from env
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        vm.startBroadcast(deployerPrivateKey);

        console.log("\n=== Testing Automation System ===\n");
        console.log("Deployer:", deployer);

        // Load contracts
        ShowUpStaking staking = ShowUpStaking(STAKING_ADDRESS);
        VRFCoordinatorV2Mock vrf = VRFCoordinatorV2Mock(VRF_ADDRESS);
        ShowUpAutomation automation = ShowUpAutomation(AUTOMATION_ADDRESS);

        // Create a test group
        console.log("\n1. Creating test group...");
        uint256 groupId = staking.createGroup("Automation Test Group");
        console.log("   Group created:", groupId);

        // Stake
        console.log("\n2. Staking for group...");
        staking.stakeForGroup{value: 0.01 ether}(groupId);
        console.log("   Staked 0.01 ETH");

        // Register automation
        console.log("\n3. Registering automation...");
        automation.registerGroupAutomation(groupId);
        console.log("   Automation registered");

        // Get VRF request ID (first request is ID 1)
        uint256 requestId = 1;

        // Fulfill VRF
        console.log("\n4. Fulfilling VRF request...");
        vrf.fulfillRandomWordsWithMockData(requestId, 1);
        console.log("   VRF fulfilled");

        // Check automation status
        console.log("\n5. Checking automation status...");
        (
            bool isActive,
            uint256 lastTriggerTime,
            uint256 nextTriggerHour,
            bool waitingForRandomness,
            uint256 timeUntilNextTrigger
        ) = automation.getGroupAutomation(groupId);

        console.log("   Active:", isActive);
        console.log("   Next hour:", nextTriggerHour);
        console.log("   Waiting for VRF:", waitingForRandomness);
        console.log("   Time until trigger:", timeUntilNextTrigger / 1 hours, "hours");

        // Manual trigger for testing
        console.log("\n6. Manually triggering notification...");
        automation.manualTrigger(groupId);
        console.log("   Notification triggered!");

        // Check round was created
        (uint256 roundNumber, , bool roundActive) = staking.activeGroupRounds(groupId);
        console.log("   Round number:", roundNumber);
        console.log("   Round active:", roundActive);

        console.log("\n=== Test Complete ===\n");

        vm.stopBroadcast();
    }
}
