// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./DeployHelpers.s.sol";
import "../contracts/ShowUpStaking.sol";
import "../contracts/PlaintextStaking.sol";
import "../contracts/ShowUpToken.sol";

/**
 * @notice Deploy script for ShowUpStaking contract
 * @dev Inherits ScaffoldETHDeploy which:
 *      - Includes forge-std/Script.sol for deployment
 *      - Includes ScaffoldEthDeployerRunner modifier
 *      - Provides `deployer` variable
 * Example:
 * yarn deploy --file DeployShowUpStaking.s.sol  # local anvil chain
 * yarn deploy --file DeployShowUpStaking.s.sol --network base # live network (requires keystore)
 */
contract DeployShowUpStaking is ScaffoldETHDeploy {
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
        // Deploy ShowUpToken (test token with public mint)
        ShowUpToken stakingToken = new ShowUpToken();
        console.log("ShowUpToken deployed at:", address(stakingToken));
        console.log("Initial supply minted to deployer:", stakingToken.balanceOf(deployer));

        // Deploy PlaintextStaking module
        PlaintextStaking stakingModule = new PlaintextStaking();
        console.log("PlaintextStaking module deployed at:", address(stakingModule));

        // Deploy ShowUpStaking with staking module and token
        ShowUpStaking showUpStaking = new ShowUpStaking(deployer, address(stakingModule), address(stakingToken));
        console.log("ShowUpStaking deployed at:", address(showUpStaking));
        console.log("Owner:", deployer);
        console.log("Staking Token:", address(stakingToken));
        console.log("Stake Amount:", showUpStaking.stakeAmount());
        console.log("Slashing Fraction:", showUpStaking.slashingFraction(), "%");
        console.log("Submission Window:", showUpStaking.submissionWindow(), "seconds");
    }
}
