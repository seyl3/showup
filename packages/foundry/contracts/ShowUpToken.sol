//SPDX-License-Identifier: MIT
pragma solidity >=0.8.0 <0.9.0;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title ShowUpToken
 * @notice Simple ERC20 token for testing ShowUp staking
 * @dev TESTING ONLY - Has public mint function for easy testing
 *      In production, use a proper token with controlled minting
 */
contract ShowUpToken is ERC20 {
    constructor() ERC20("ShowUp Token", "SUT") {
        // Mint initial supply to deployer for testing
        _mint(msg.sender, 1000000 * 10**18); // 1 million tokens
    }

    /**
     * @notice Mint tokens to any address (TESTING ONLY!)
     * @param to Address to receive tokens
     * @param amount Amount of tokens to mint (in wei, 18 decimals)
     */
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    /**
     * @notice Helper to mint tokens with readable amounts
     * @param to Address to receive tokens
     * @param amountInTokens Amount in whole tokens (e.g., 100 for 100 tokens)
     */
    function mintTokens(address to, uint256 amountInTokens) external {
        _mint(to, amountInTokens * 10**18);
    }
}
