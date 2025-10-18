// SPDX-License-Identifier: MIT
pragma solidity ^0.8.13;

import "forge-std/Script.sol";
import "../contracts/ShowUpStakingWithOracles.sol";

contract DeployShowUpWithOracles is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        // Base Sepolia Chainlink configuration
        address vrfCoordinator = 0x5C210eF41CD1a72de73bF76eC39637bB0d3d7BEE;
        uint64 subscriptionId = 1; // Replace with your actual subscription ID
        bytes32 keyHash = 0xc799bd1e3bd4d1a41cd4968997a4e03dfd2a3c7c04b695881138580163f42887;

        // For Base Mainnet, use:
        // address vrfCoordinator = 0xd5D517aBE5cF79B7e95eC98dB0f0277788aFF634;
        // bytes32 keyHash = 0x8077df514608a09f83e4e8d300645594e5d7234665448ba83f51a50f842bd3d9;

        console.log("Deploying ShowUpStaking with Chainlink Oracles...");
        console.log("Deployer address:", deployer);
        console.log("VRF Coordinator:", vrfCoordinator);
        console.log("Subscription ID:", subscriptionId);

        vm.startBroadcast(deployerPrivateKey);

        ShowUpStakingWithOracles stakingContract = new ShowUpStakingWithOracles(
            deployer,           // owner
            vrfCoordinator,     // VRF coordinator
            subscriptionId,     // VRF subscription ID
            keyHash            // VRF key hash
        );

        console.log("Contract deployed at:", address(stakingContract));

        vm.stopBroadcast();

        console.log("\n=== NEXT STEPS ===");
        console.log("1. Fund your VRF subscription at: https://vrf.chain.link/");
        console.log("2. Add this contract as a consumer:");
        console.log("   Contract address:", address(stakingContract));
        console.log("3. Register Chainlink Automation at: https://automation.chain.link/");
        console.log("4. Test with: forge test");
    }
}
