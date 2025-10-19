//SPDX-License-Identifier: MIT
pragma solidity >=0.8.0 <0.9.0;

import "./IStakingOperations.sol";

/**
 * @title PlaintextStaking
 * @notice Plaintext implementation of staking operations using uint256
 * @dev Drop-in replacement for FHE-based StakingFinal
 *      Same interface, different implementation (plaintext vs encrypted)
 */
contract PlaintextStaking is IStakingOperations {
    // ============ Structs ============

    /// @notice Stake data per user per group
    struct Stake {
        uint256 amount;  // Stake amount (plaintext)
        bool exists;     // Track if stake exists
    }

    // ============ Storage ============

    // groupId => user => stake
    mapping(uint256 => mapping(address => Stake)) private stakes;

    // ============ Core Operations ============

    /// @inheritdoc IStakingOperations
    function setStake(
        uint256 groupId,
        address user,
        uint256 amount
    ) external override {
        stakes[groupId][user] = Stake({
            amount: amount,
            exists: true
        });

        emit StakeSet(groupId, user, amount);
    }

    /// @inheritdoc IStakingOperations
    function addToStake(
        uint256 groupId,
        address user,
        uint256 addAmount
    ) external override returns (uint256 newStake) {
        if (!stakes[groupId][user].exists) revert StakeNotFound();

        uint256 currentStake = stakes[groupId][user].amount;
        newStake = currentStake + addAmount;

        stakes[groupId][user].amount = newStake;

        emit StakeUpdated(groupId, user, newStake);
        return newStake;
    }

    /// @inheritdoc IStakingOperations
    function slash(
        uint256 groupId,
        address user,
        uint256 slashPercentage
    ) external override returns (uint256 slashedAmount, uint256 newStake) {
        if (!stakes[groupId][user].exists) revert StakeNotFound();

        uint256 currentStake = stakes[groupId][user].amount;

        // Calculate slashed amount: currentStake * slashPercentage / 100
        slashedAmount = (currentStake * slashPercentage) / 100;

        // Calculate new stake: currentStake - slashedAmount
        newStake = currentStake - slashedAmount;

        // Update stake
        stakes[groupId][user].amount = newStake;

        emit Slashed(groupId, user, slashedAmount);
        return (slashedAmount, newStake);
    }

    /// @inheritdoc IStakingOperations
    function addReward(
        uint256 groupId,
        address user,
        uint256 rewardAmount
    ) external override returns (uint256 newStake) {
        if (!stakes[groupId][user].exists) revert StakeNotFound();

        uint256 currentStake = stakes[groupId][user].amount;
        newStake = currentStake + rewardAmount;

        stakes[groupId][user].amount = newStake;

        emit RewardAdded(groupId, user, rewardAmount);
        return newStake;
    }

    /// @inheritdoc IStakingOperations
    function subtractFromStake(
        uint256 groupId,
        address user,
        uint256 subtractAmount
    ) external override returns (uint256 newStake) {
        if (!stakes[groupId][user].exists) revert StakeNotFound();

        uint256 currentStake = stakes[groupId][user].amount;

        if (currentStake < subtractAmount) revert InsufficientStake();

        newStake = currentStake - subtractAmount;

        stakes[groupId][user].amount = newStake;

        emit StakeUpdated(groupId, user, newStake);
        return newStake;
    }

    /// @inheritdoc IStakingOperations
    function removeStake(uint256 groupId, address user) external override {
        stakes[groupId][user].exists = false;
        stakes[groupId][user].amount = 0;
    }

    // ============ View Functions ============

    /// @inheritdoc IStakingOperations
    function getStake(uint256 groupId, address user)
        external
        view
        override
        returns (uint256 amount, bool exists)
    {
        Stake memory stake = stakes[groupId][user];
        return (stake.amount, stake.exists);
    }

    /// @inheritdoc IStakingOperations
    function stakeExists(uint256 groupId, address user)
        external
        view
        override
        returns (bool exists)
    {
        return stakes[groupId][user].exists;
    }

    /// @inheritdoc IStakingOperations
    function hasSufficientStake(
        uint256 groupId,
        address user,
        uint256 requiredAmount
    ) external view override returns (bool hasSufficient) {
        Stake memory stake = stakes[groupId][user];
        return stake.exists && stake.amount >= requiredAmount;
    }
}
