//SPDX-License-Identifier: MIT
pragma solidity >=0.8.0 <0.9.0;

/**
 * @title IStakingOperations
 * @notice Interface for staking operations
 * @dev Can be implemented with plaintext (uint256) or encrypted (euint64) values
 *      This allows swapping between PlaintextStaking and FHE-based StakingFinal
 */
interface IStakingOperations {
    // ============ Events ============

    event StakeSet(uint256 indexed groupId, address indexed user, uint256 amount);
    event StakeUpdated(uint256 indexed groupId, address indexed user, uint256 amount);
    event Slashed(uint256 indexed groupId, address indexed user, uint256 slashedAmount);
    event RewardAdded(uint256 indexed groupId, address indexed user, uint256 rewardAmount);

    // ============ Errors ============

    error StakeNotFound();
    error InvalidInput();
    error InsufficientStake();

    // ============ Core Operations ============

    /**
     * @notice Set stake for a user in a group
     * @param groupId The group ID
     * @param user The user address
     * @param amount The stake amount
     */
    function setStake(
        uint256 groupId,
        address user,
        uint256 amount
    ) external;

    /**
     * @notice Add amount to existing stake
     * @param groupId The group ID
     * @param user The user address
     * @param addAmount Amount to add
     * @return newStake The updated stake amount
     */
    function addToStake(
        uint256 groupId,
        address user,
        uint256 addAmount
    ) external returns (uint256 newStake);

    /**
     * @notice Slash a user's stake by the slashing percentage
     * @param groupId The group ID
     * @param user The user to slash
     * @param slashPercentage The percentage to slash (0-100)
     * @return slashedAmount The amount that was slashed
     * @return newStake The new stake after slashing
     */
    function slash(
        uint256 groupId,
        address user,
        uint256 slashPercentage
    ) external returns (uint256 slashedAmount, uint256 newStake);

    /**
     * @notice Add reward to user's stake
     * @param groupId The group ID
     * @param user The user receiving reward
     * @param rewardAmount Amount to add as reward
     * @return newStake The updated stake after reward
     */
    function addReward(
        uint256 groupId,
        address user,
        uint256 rewardAmount
    ) external returns (uint256 newStake);

    /**
     * @notice Subtract amount from stake
     * @param groupId The group ID
     * @param user The user address
     * @param subtractAmount Amount to subtract
     * @return newStake The updated stake
     */
    function subtractFromStake(
        uint256 groupId,
        address user,
        uint256 subtractAmount
    ) external returns (uint256 newStake);

    /**
     * @notice Remove stake entry completely
     * @param groupId The group ID
     * @param user The user address
     */
    function removeStake(uint256 groupId, address user) external;

    // ============ View Functions ============

    /**
     * @notice Get stake amount for a user
     * @param groupId The group ID
     * @param user The user address
     * @return amount Stake amount
     * @return exists Whether stake exists
     */
    function getStake(uint256 groupId, address user)
        external
        view
        returns (uint256 amount, bool exists);

    /**
     * @notice Check if stake exists for user in group
     * @param groupId The group ID
     * @param user The user address
     * @return exists Whether stake exists
     */
    function stakeExists(uint256 groupId, address user)
        external
        view
        returns (bool exists);

    /**
     * @notice Check if user has sufficient stake
     * @param groupId The group ID
     * @param user The user address
     * @param requiredAmount The minimum required amount
     * @return hasSufficient Whether user has sufficient stake
     */
    function hasSufficientStake(
        uint256 groupId,
        address user,
        uint256 requiredAmount
    ) external view returns (bool hasSufficient);
}
