// SPDX-License-Identifier: MIT
pragma solidity ^0.8.13;

import "forge-std/Test.sol";
import "../contracts/ShowUpStaking.sol";
import "../contracts/PlaintextStaking.sol";
import "../contracts/ShowUpToken.sol";

contract ShowUpStakingTest is Test {
    ShowUpStaking public stakingContract;
    PlaintextStaking public stakingModule;
    ShowUpToken public stakingToken;

    // Test users
    address public owner;
    address public alice;
    address public bob;
    address public charlie;
    address public david;
    address public eve;
    address public frank;

    // Constants
    uint256 constant STAKE_AMOUNT = 0.01 ether;
    uint256 constant SLASHING_FRACTION = 30; // 30%
    uint256 constant SUBMISSION_WINDOW = 2 minutes;

    // Events to test
    event GroupCreated(uint256 indexed groupId, string name, address indexed creator, uint256 timestamp);
    event UserJoinedGroup(uint256 indexed groupId, address indexed user, uint256 timestamp);
    event UserLeftGroup(uint256 indexed groupId, address indexed user, uint256 timestamp);
    event StakeDeposited(uint256 indexed groupId, address indexed user, uint256 amount);
    event NotificationTriggered(uint256 indexed groupId, uint256 indexed roundNumber, uint256 timestamp, uint256 deadline);
    event UserNotifiedCanParticipate(uint256 indexed groupId, uint256 indexed roundNumber, address indexed user);
    event UserNotifiedInsufficientStake(uint256 indexed groupId, uint256 indexed roundNumber, address indexed user, uint256 currentStake, uint256 deficit);
    event PostSubmitted(uint256 indexed groupId, uint256 indexed roundNumber, address indexed user, bytes32 contentHash, uint256 timestamp);
    event UserSlashed(uint256 indexed groupId, uint256 indexed roundNumber, address indexed user, uint256 amount);
    event RewardClaimed(uint256 indexed groupId, uint256 indexed roundNumber, address indexed user, uint256 amount);
    event RoundResolved(uint256 indexed groupId, uint256 indexed roundNumber, uint256 slashedAmount, uint256 rewardPerUser, uint256 punctualUsers);
    event StakeWithdrawn(uint256 indexed groupId, address indexed user, uint256 amount);

    function setUp() public {
        // Setup test accounts
        owner = address(this);
        alice = makeAddr("alice");
        bob = makeAddr("bob");
        charlie = makeAddr("charlie");
        david = makeAddr("david");
        eve = makeAddr("eve");
        frank = makeAddr("frank");

        // Deploy ShowUpToken (test token)
        stakingToken = new ShowUpToken();

        // Deploy PlaintextStaking module
        stakingModule = new PlaintextStaking();

        // Deploy contract with staking module and token
        stakingContract = new ShowUpStaking(owner, address(stakingModule), address(stakingToken));

        // Give everyone some tokens for testing (1000 tokens each)
        stakingToken.mintTokens(alice, 1000);
        stakingToken.mintTokens(bob, 1000);
        stakingToken.mintTokens(charlie, 1000);
        stakingToken.mintTokens(david, 1000);
        stakingToken.mintTokens(eve, 1000);
        stakingToken.mintTokens(frank, 1000);
    }

    // ========== HELPER FUNCTIONS ==========

    /// @notice Helper to approve and stake tokens for a user
    /// @dev Uses vm.startPrank/stopPrank to handle the full flow
    function _stakeForGroup(address user, uint256 groupId, uint256 amount) internal {
        vm.startPrank(user);
        stakingToken.approve(address(stakingContract), amount);
        stakingContract.stakeForGroup(groupId, amount);
        vm.stopPrank();
    }

    // ========== GROUP CREATION TESTS ==========

    function testCreateGroup() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        assertEq(groupId, 1);
        assertEq(stakingContract.getTotalGroups(), 1);

        (
            uint256 id,
            string memory name,
            address creator,
            uint256 memberCount,
            uint256 createdAt
        ) = stakingContract.getGroup(groupId);

        assertEq(id, 1);
        assertEq(name, "Alice's Squad");
        assertEq(creator, alice);
        assertEq(memberCount, 1);
        assertGt(createdAt, 0);
    }

    function testCreateGroupEmitsEvent() public {
        vm.prank(alice);
        vm.expectEmit(true, true, false, true);
        emit GroupCreated(1, "Test Group", alice, block.timestamp);
        stakingContract.createGroup("Test Group");
    }

    function testCreateGroupWithEmptyName() public {
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSignature("GroupNameEmpty()"));
        stakingContract.createGroup("");
    }

    function testCreateGroupWithLongName() public {
        vm.prank(alice);
        string memory longName = "This is a very long group name that exceeds the maximum allowed length of 50 characters";
        vm.expectRevert(abi.encodeWithSignature("GroupNameTooLong()"));
        stakingContract.createGroup(longName);
    }

    function testCreatorIsAutoAddedToGroup() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        assertTrue(stakingContract.isMemberOfGroup(groupId, alice));

        address[] memory members = stakingContract.getGroupMembers(groupId);
        assertEq(members.length, 1);
        assertEq(members[0], alice);
    }

    // ========== JOIN GROUP TESTS ==========

    function testJoinGroup() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Open Group");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        assertTrue(stakingContract.isMemberOfGroup(groupId, bob));

        (,,,uint256 memberCount,) = stakingContract.getGroup(groupId);
        assertEq(memberCount, 2);
    }

    function testJoinInvalidGroup() public {
        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSignature("InvalidGroupId()"));
        stakingContract.joinGroup(999);
    }

    function testJoinGroupTwice() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSignature("AlreadyMember()"));
        stakingContract.joinGroup(groupId);
    }

    function testUserCanJoinMultipleGroups() public {
        vm.prank(alice);
        uint256 group1 = stakingContract.createGroup("Group 1");

        vm.prank(bob);
        uint256 group2 = stakingContract.createGroup("Group 2");

        vm.prank(charlie);
        uint256 group3 = stakingContract.createGroup("Group 3");

        // Alice joins all three groups
        vm.startPrank(alice);
        stakingContract.joinGroup(group2);
        stakingContract.joinGroup(group3);
        vm.stopPrank();

        uint256[] memory aliceGroups = stakingContract.getUserGroups(alice);
        assertEq(aliceGroups.length, 3);

        assertTrue(stakingContract.isMemberOfGroup(group1, alice));
        assertTrue(stakingContract.isMemberOfGroup(group2, alice));
        assertTrue(stakingContract.isMemberOfGroup(group3, alice));
    }

    // ========== LEAVE GROUP TESTS ==========

    function testLeaveGroup() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        vm.prank(bob);
        stakingContract.leaveGroup(groupId);

        assertFalse(stakingContract.isMemberOfGroup(groupId, bob));

        (,,,uint256 memberCount,) = stakingContract.getGroup(groupId);
        assertEq(memberCount, 1); // Only alice remains
    }

    function testLeaveNonMemberGroup() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSignature("NotMember()"));
        stakingContract.leaveGroup(groupId);
    }

    function testGroupDeletedWhenEveryoneLeaves() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Empty Group");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        vm.prank(charlie);
        stakingContract.joinGroup(groupId);

        // Everyone leaves
        vm.prank(bob);
        stakingContract.leaveGroup(groupId);

        vm.prank(charlie);
        stakingContract.leaveGroup(groupId);

        vm.prank(alice);
        stakingContract.leaveGroup(groupId);

        // Group should be deleted - getGroup should revert
        vm.expectRevert(abi.encodeWithSignature("GroupDoesNotExist()"));
        stakingContract.getGroup(groupId);
    }

    function testCannotJoinDeletedGroup() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(alice);
        stakingContract.leaveGroup(groupId);

        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSignature("GroupDoesNotExist()"));
        stakingContract.joinGroup(groupId);
    }

    // ========== STAKING TESTS ==========

    function testStakeForGroup() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        vm.expectEmit(true, true, false, true);
        emit StakeDeposited(groupId, alice, STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        (uint256 amount, bool isActive) = stakingContract.getGroupStake(groupId, alice);
        assertEq(amount, STAKE_AMOUNT);
        assertTrue(isActive);
    }

    function testStakeForGroupNotMember() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSignature("MustBeGroupMember()"));
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
    }

    function testStakeInvalidGroup() public {
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSignature("InvalidGroupId()"));
        stakingContract.stakeForGroup(999, STAKE_AMOUNT);
    }

    function testStakeWithZeroAmount() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSignature("InvalidAmount()"));
        stakingContract.stakeForGroup(groupId, 0);
    }

    function testCumulativeStaking() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        // First stake
        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        (uint256 amount1,) = stakingContract.getGroupStake(groupId, alice);
        assertEq(amount1, STAKE_AMOUNT);

        // Top up stake
        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), 0.005 ether);
        stakingContract.stakeForGroup(groupId, 0.005 ether);
        vm.stopPrank();

        (uint256 amount2,) = stakingContract.getGroupStake(groupId, alice);
        assertEq(amount2, STAKE_AMOUNT + 0.005 ether);

        // Another top up
        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), 0.003 ether);
        stakingContract.stakeForGroup(groupId, 0.003 ether);
        vm.stopPrank();

        (uint256 amount3,) = stakingContract.getGroupStake(groupId, alice);
        assertEq(amount3, STAKE_AMOUNT + 0.008 ether);
    }

    function testNeedsStakeTopUp() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        // No stake yet
        (bool needsTopUp1, uint256 currentStake1, uint256 deficit1) = stakingContract.needsStakeTopUp(groupId, alice);
        assertTrue(needsTopUp1);
        assertEq(currentStake1, 0);
        assertEq(deficit1, STAKE_AMOUNT);

        // Stake full amount
        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        (bool needsTopUp2, uint256 currentStake2, uint256 deficit2) = stakingContract.needsStakeTopUp(groupId, alice);
        assertFalse(needsTopUp2);
        assertEq(currentStake2, STAKE_AMOUNT);
        assertEq(deficit2, 0);

        // Stake more than required
        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), 0.005 ether);
        stakingContract.stakeForGroup(groupId, 0.005 ether);
        vm.stopPrank();

        (bool needsTopUp3, uint256 currentStake3, uint256 deficit3) = stakingContract.needsStakeTopUp(groupId, alice);
        assertFalse(needsTopUp3);
        assertEq(currentStake3, STAKE_AMOUNT + 0.005 ether);
        assertEq(deficit3, 0);
    }

    function testWithdrawGroupStake() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        uint256 balanceBefore = stakingToken.balanceOf(alice);

        vm.prank(alice);
        vm.expectEmit(true, true, false, true);
        emit StakeWithdrawn(groupId, alice, STAKE_AMOUNT);
        stakingContract.withdrawGroupStake(groupId);

        uint256 balanceAfter = stakingToken.balanceOf(alice);
        assertEq(balanceAfter - balanceBefore, STAKE_AMOUNT);

        (uint256 amount, bool isActive) = stakingContract.getGroupStake(groupId, alice);
        assertEq(amount, 0);
        assertFalse(isActive);
    }

    function testWithdrawGroupStakeNoStake() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSignature("NoActiveStake()"));
        stakingContract.withdrawGroupStake(groupId);
    }

    function testWithdrawGroupStakeDuringActiveRound() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        // Trigger notification
        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSignature("CannotWithdrawDuringRound()"));
        stakingContract.withdrawGroupStake(groupId);
    }

    // ========== NOTIFICATION & ROUND TESTS ==========

    function testTriggerNotification() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.prank(alice);
        vm.expectEmit(true, true, false, true);
        emit NotificationTriggered(groupId, 1, block.timestamp, block.timestamp + SUBMISSION_WINDOW);
        stakingContract.triggerNotification(groupId);

        (
            uint256 roundNumber,
            uint256 notificationTime,
            bool isActive,
            uint256 notifiedCount,
            uint256 participantCount,
            uint256 submitterCount
        ) = stakingContract.getGroupRoundInfo(groupId);

        assertEq(roundNumber, 1);
        assertEq(notificationTime, block.timestamp);
        assertTrue(isActive);
        assertEq(notifiedCount, 1);
        assertEq(participantCount, 1);
        assertEq(submitterCount, 0);
    }

    function testTriggerNotificationOnlyGroupCreator() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSignature("NotAuthorized()"));
        stakingContract.triggerNotification(groupId);
    }

    function testTriggerNotificationInvalidGroup() public {
        vm.expectRevert(abi.encodeWithSignature("InvalidGroupId()"));
        stakingContract.triggerNotification(999);
    }

    function testTriggerNotificationAlreadyActive() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSignature("RoundAlreadyActive()"));
        stakingContract.triggerNotification(groupId);
    }

    function testNotificationWithSufficientStake() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        // Alice stakes
        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        // Bob doesn't stake

        vm.prank(alice);
        vm.expectEmit(true, true, true, false);
        emit UserNotifiedCanParticipate(groupId, 1, alice);
        stakingContract.triggerNotification(groupId);

        (bool isNotified1, bool isParticipant1,) = stakingContract.getUserRoundStatus(groupId, alice);
        assertTrue(isNotified1);
        assertTrue(isParticipant1);

        (bool isNotified2, bool isParticipant2,) = stakingContract.getUserRoundStatus(groupId, bob);
        assertTrue(isNotified2);
        assertFalse(isParticipant2);
    }

    function testNotificationWithInsufficientStake() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        // Bob stakes insufficient amount
        vm.startPrank(bob);
        stakingToken.approve(address(stakingContract), 0.005 ether);
        stakingContract.stakeForGroup(groupId, 0.005 ether);
        vm.stopPrank();

        vm.prank(alice);
        vm.expectEmit(true, true, true, false);
        emit UserNotifiedInsufficientStake(groupId, 1, bob, 0.005 ether, 0.005 ether);
        stakingContract.triggerNotification(groupId);

        (bool isNotified, bool isParticipant,) = stakingContract.getUserRoundStatus(groupId, bob);
        assertTrue(isNotified);
        assertFalse(isParticipant);
    }

    function testMultipleRounds() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        // Round 1
        vm.prank(alice);
        stakingContract.triggerNotification(groupId);
        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);
        vm.prank(alice);
        stakingContract.resolveRound(groupId);

        // Round 2
        vm.prank(alice);
        stakingContract.triggerNotification(groupId);
        (uint256 roundNumber,,,,, ) = stakingContract.getGroupRoundInfo(groupId);
        assertEq(roundNumber, 2);

        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);
        vm.prank(alice);
        stakingContract.resolveRound(groupId);

        // Round 3
        vm.prank(alice);
        stakingContract.triggerNotification(groupId);
        (roundNumber,,,,, ) = stakingContract.getGroupRoundInfo(groupId);
        assertEq(roundNumber, 3);
    }

    // ========== SUBMISSION TESTS ==========

    function testSubmitPost() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        bytes32 contentHash = keccak256("alice's post");

        vm.prank(alice);
        vm.expectEmit(true, true, true, false);
        emit PostSubmitted(groupId, 1, alice, contentHash, block.timestamp);
        stakingContract.submitPost(groupId, contentHash);

        (bool isNotified, bool isParticipant, bool hasSubmitted) = stakingContract.getUserRoundStatus(groupId, alice);
        assertTrue(isNotified);
        assertTrue(isParticipant);
        assertTrue(hasSubmitted);

        (bytes32 hash, uint256 timestamp, bool submitted) = stakingContract.getSubmission(groupId, 1, alice);
        assertEq(hash, contentHash);
        assertGt(timestamp, 0);
        assertTrue(submitted);
    }

    function testSubmitPostNoStake() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        bytes32 contentHash = keccak256("alice's post");

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSignature("NoActiveStake()"));
        stakingContract.submitPost(groupId, contentHash);
    }

    function testSubmitPostInsufficientStake() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), 0.005 ether);
        stakingContract.stakeForGroup(groupId, 0.005 ether);
        vm.stopPrank();

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        bytes32 contentHash = keccak256("alice's post");

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSignature("InsufficientStake()"));
        stakingContract.submitPost(groupId, contentHash);
    }

    function testSubmitPostNoActiveRound() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        bytes32 contentHash = keccak256("alice's post");

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSignature("NoActiveRound()"));
        stakingContract.submitPost(groupId, contentHash);
    }

    function testSubmitPostAfterWindowClosed() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        // Warp past submission window
        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);

        bytes32 contentHash = keccak256("alice's post");

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSignature("SubmissionWindowClosed()"));
        stakingContract.submitPost(groupId, contentHash);
    }

    function testSubmitPostTwice() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        bytes32 contentHash = keccak256("alice's post");

        vm.prank(alice);
        stakingContract.submitPost(groupId, contentHash);

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSignature("AlreadySubmitted()"));
        stakingContract.submitPost(groupId, contentHash);
    }

    function testSubmitPostInvalidHash() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSignature("InvalidContentHash()"));
        stakingContract.submitPost(groupId, bytes32(0));
    }

    // ========== SLASHING & REWARD TESTS ==========

    function testResolveRoundBasic() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        vm.prank(alice);
        stakingContract.submitPost(groupId, keccak256("alice's post"));

        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);

        vm.prank(alice);
        stakingContract.resolveRound(groupId);

        // Alice submitted on time - no slashing
        (uint256 amount,) = stakingContract.getGroupStake(groupId, alice);
        assertEq(amount, STAKE_AMOUNT); // No change
    }

    function testSlashingForLateUser() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.startPrank(bob);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        // Only Alice submits
        vm.prank(alice);
        stakingContract.submitPost(groupId, keccak256("alice's post"));

        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);

        vm.prank(alice);
        vm.expectEmit(true, true, true, false);
        emit UserSlashed(groupId, 1, bob, (STAKE_AMOUNT * SLASHING_FRACTION) / 100);
        stakingContract.resolveRound(groupId);

        // Bob should be slashed 30%
        (uint256 bobStake,) = stakingContract.getGroupStake(groupId, bob);
        assertEq(bobStake, STAKE_AMOUNT - (STAKE_AMOUNT * SLASHING_FRACTION) / 100);
        assertEq(bobStake, 0.007 ether);
    }

    function testRewardDistribution() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        vm.prank(charlie);
        stakingContract.joinGroup(groupId);

        // All stake
        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.startPrank(bob);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.startPrank(charlie);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        // Alice and Bob submit, Charlie doesn't
        vm.prank(alice);
        stakingContract.submitPost(groupId, keccak256("alice's post"));

        vm.prank(bob);
        stakingContract.submitPost(groupId, keccak256("bob's post"));

        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);

        uint256 slashedAmount = (STAKE_AMOUNT * SLASHING_FRACTION) / 100;
        uint256 rewardPerUser = slashedAmount / 2;

        vm.prank(alice);
        stakingContract.resolveRound(groupId);

        // Alice and Bob should receive rewards
        (uint256 aliceStake,) = stakingContract.getGroupStake(groupId, alice);
        (uint256 bobStake,) = stakingContract.getGroupStake(groupId, bob);
        (uint256 charlieStake,) = stakingContract.getGroupStake(groupId, charlie);

        assertEq(aliceStake, STAKE_AMOUNT + rewardPerUser);
        assertEq(bobStake, STAKE_AMOUNT + rewardPerUser);
        assertEq(charlieStake, STAKE_AMOUNT - slashedAmount);
    }

    function testMultipleSlashingReducesStake() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        // Round 1 - Alice doesn't submit
        vm.prank(alice);
        stakingContract.triggerNotification(groupId);
        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);
        vm.prank(alice);
        stakingContract.resolveRound(groupId);

        uint256 afterRound1 = STAKE_AMOUNT - (STAKE_AMOUNT * SLASHING_FRACTION) / 100;
        (uint256 stake1,) = stakingContract.getGroupStake(groupId, alice);
        assertEq(stake1, afterRound1); // 0.007 ETH

        // Round 2 - Alice has insufficient stake, won't be slashed
        // She needs to top up to participate
        vm.prank(alice);
        stakingContract.triggerNotification(groupId);
        (bool isNotified, bool isParticipant,) = stakingContract.getUserRoundStatus(groupId, alice);
        assertTrue(isNotified); // She gets notified
        assertFalse(isParticipant); // But can't participate (stake < minimum)

        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);
        vm.prank(alice);
        stakingContract.resolveRound(groupId);

        (uint256 stake2,) = stakingContract.getGroupStake(groupId, alice);
        assertEq(stake2, afterRound1); // No change - not slashed because not participating

        // Round 3 - Still insufficient, still not slashed
        vm.prank(alice);
        stakingContract.triggerNotification(groupId);
        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);
        vm.prank(alice);
        stakingContract.resolveRound(groupId);

        (uint256 stake3,) = stakingContract.getGroupStake(groupId, alice);
        assertEq(stake3, afterRound1); // Still no change

        // Stake is reduced from Round 1 but stops there
        assertLt(stake3, STAKE_AMOUNT); // Less than original
        assertEq(stake3, 0.007 ether); // Exactly 70% of original
    }

    function testStakeAutoDeactivationWhenTooLow() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        // To reach auto-deactivation threshold (< 0.0001 ETH = 1% of 0.01 ETH),
        // we need very high slashing. Change to 99.5% slashing to ensure we go BELOW threshold

        uint256 highSlashing = 100; // Use 100% slashing to guarantee going below threshold
        stakingContract.updateParameters(STAKE_AMOUNT, highSlashing, SUBMISSION_WINDOW);

        // Round 1 - Alice doesn't submit
        vm.prank(alice);
        stakingContract.triggerNotification(groupId);
        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);
        vm.prank(alice);
        stakingContract.resolveRound(groupId);

        // After 100% slash: 0.01 - (0.01 * 100 / 100) = 0
        // This will definitely trigger auto-deactivation
        (uint256 amount, bool isActive) = stakingContract.getGroupStake(groupId, alice);

        assertFalse(isActive); // Should be auto-deactivated
        assertEq(amount, 0); // Stake fully slashed
        assertLt(amount, STAKE_AMOUNT / 100); // Definitely less than 1% threshold
    }

    function testTopUpAfterSlashing() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        // Get slashed
        vm.prank(alice);
        stakingContract.triggerNotification(groupId);
        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);
        vm.prank(alice);
        stakingContract.resolveRound(groupId);

        uint256 slashedAmount = (STAKE_AMOUNT * SLASHING_FRACTION) / 100;
        (uint256 afterSlashing,) = stakingContract.getGroupStake(groupId, alice);
        assertEq(afterSlashing, STAKE_AMOUNT - slashedAmount);

        // Top up to get back to minimum
        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), slashedAmount);
        stakingContract.stakeForGroup(groupId, slashedAmount);
        vm.stopPrank();

        (uint256 afterTopUp,) = stakingContract.getGroupStake(groupId, alice);
        assertEq(afterTopUp, STAKE_AMOUNT);
    }

    function testResolveRoundOnlyGroupCreator() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);
        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);

        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSignature("NotGroupCreator()"));
        stakingContract.resolveRound(groupId);
    }

    function testResolveRoundNoActiveRound() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSignature("NoActiveRound()"));
        stakingContract.resolveRound(groupId);
    }

    function testResolveRoundWindowStillOpen() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSignature("SubmissionWindowStillOpen()"));
        stakingContract.resolveRound(groupId);
    }

    // ========== PARTICIPATION & ACCESS CONTROL TESTS ==========

    function testCanParticipateInRound() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        (bool canParticipate, string memory reason) = stakingContract.canParticipateInRound(groupId, alice);
        assertTrue(canParticipate);
        assertEq(reason, "Can participate");
    }

    function testCanParticipateNotMember() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        (bool canParticipate, string memory reason) = stakingContract.canParticipateInRound(groupId, bob);
        assertFalse(canParticipate);
        assertEq(reason, "Not a member of this group");
    }

    function testCanParticipateNoActiveRound() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        (bool canParticipate, string memory reason) = stakingContract.canParticipateInRound(groupId, alice);
        assertFalse(canParticipate);
        assertEq(reason, "No active round");
    }

    function testCanParticipateInsufficientStake() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), 0.005 ether);
        stakingContract.stakeForGroup(groupId, 0.005 ether);
        vm.stopPrank();

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        (bool canParticipate,) = stakingContract.canParticipateInRound(groupId, alice);
        assertFalse(canParticipate);
    }

    function testCanParticipateWindowClosed() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);
        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);

        (bool canParticipate, string memory reason) = stakingContract.canParticipateInRound(groupId, alice);
        assertFalse(canParticipate);
        assertEq(reason, "Submission window closed");
    }

    function testCanViewRoundPosts() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        (bool canView, string memory reason) = stakingContract.canViewRoundPosts(groupId, alice);
        assertTrue(canView);
        assertEq(reason, "Can view posts");
    }

    function testCanViewRoundPostsInsufficientStake() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        (bool canView,) = stakingContract.canViewRoundPosts(groupId, alice);
        assertFalse(canView);
    }

    function testGetUserRoundStatus() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        (bool isNotified1, bool isParticipant1, bool hasSubmitted1) = stakingContract.getUserRoundStatus(groupId, alice);
        assertTrue(isNotified1);
        assertTrue(isParticipant1);
        assertFalse(hasSubmitted1);

        (bool isNotified2, bool isParticipant2, bool hasSubmitted2) = stakingContract.getUserRoundStatus(groupId, bob);
        assertTrue(isNotified2);
        assertFalse(isParticipant2);
        assertFalse(hasSubmitted2);

        vm.prank(alice);
        stakingContract.submitPost(groupId, keccak256("alice's post"));

        (,, bool hasSubmitted3) = stakingContract.getUserRoundStatus(groupId, alice);
        assertTrue(hasSubmitted3);
    }

    // ========== ADMIN FUNCTION TESTS ==========

    function testCancelRound() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        vm.prank(alice);
        stakingContract.cancelRound(groupId);

        (,,bool isActive,,,) = stakingContract.getGroupRoundInfo(groupId);
        assertFalse(isActive);
    }

    function testCancelRoundOnlyGroupCreator() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSignature("NotGroupCreator()"));
        stakingContract.cancelRound(groupId);
    }

    function testCancelRoundNoActiveRound() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSignature("NoActiveRound()"));
        stakingContract.cancelRound(groupId);
    }

    function testUpdateParameters() public {
        stakingContract.updateParameters(0.02 ether, 40, 3 minutes);

        assertEq(stakingContract.stakeAmount(), 0.02 ether);
        assertEq(stakingContract.slashingFraction(), 40);
        assertEq(stakingContract.submissionWindow(), 3 minutes);
    }

    function testUpdateParametersOnlyOwner() public {
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSignature("NotOwner()"));
        stakingContract.updateParameters(0.02 ether, 40, 3 minutes);
    }

    function testUpdateParametersInvalidSlashing() public {
        vm.expectRevert(abi.encodeWithSignature("SlashingTooHigh()"));
        stakingContract.updateParameters(0.02 ether, 101, 3 minutes);
    }

    function testUpdateParametersInvalidWindow() public {
        vm.expectRevert(abi.encodeWithSignature("WindowTooShort()"));
        stakingContract.updateParameters(0.02 ether, 40, 30 seconds);
    }

    // ========== COMPLEX SCENARIOS ==========

    function testCompleteRoundCycle() public {
        // Setup group with 4 members
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        vm.prank(charlie);
        stakingContract.joinGroup(groupId);

        vm.prank(david);
        stakingContract.joinGroup(groupId);

        // All stake
        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.startPrank(bob);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.startPrank(charlie);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.startPrank(david);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        // Trigger notification
        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        // Alice and Bob submit on time
        vm.prank(alice);
        stakingContract.submitPost(groupId, keccak256("alice's post"));

        vm.prank(bob);
        stakingContract.submitPost(groupId, keccak256("bob's post"));

        // Charlie and David are late

        // Resolve round
        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);
        vm.prank(alice);
        stakingContract.resolveRound(groupId);

        // Check results
        uint256 slashedPerUser = (STAKE_AMOUNT * SLASHING_FRACTION) / 100;
        uint256 totalSlashed = slashedPerUser * 2;
        uint256 rewardPerUser = totalSlashed / 2;

        (uint256 aliceStake,) = stakingContract.getGroupStake(groupId, alice);
        (uint256 bobStake,) = stakingContract.getGroupStake(groupId, bob);
        (uint256 charlieStake,) = stakingContract.getGroupStake(groupId, charlie);
        (uint256 davidStake,) = stakingContract.getGroupStake(groupId, david);

        assertEq(aliceStake, STAKE_AMOUNT + rewardPerUser);
        assertEq(bobStake, STAKE_AMOUNT + rewardPerUser);
        assertEq(charlieStake, STAKE_AMOUNT - slashedPerUser);
        assertEq(davidStake, STAKE_AMOUNT - slashedPerUser);
    }

    function testUserTopUpAfterSlashingAndParticipatesAgain() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        // Round 1 - Alice gets slashed
        vm.prank(alice);
        stakingContract.triggerNotification(groupId);
        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);
        vm.prank(alice);
        stakingContract.resolveRound(groupId);

        uint256 slashedAmount = (STAKE_AMOUNT * SLASHING_FRACTION) / 100;
        (uint256 stakeAfterSlash,) = stakingContract.getGroupStake(groupId, alice);
        assertEq(stakeAfterSlash, STAKE_AMOUNT - slashedAmount);

        // Alice tops up
        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), slashedAmount);
        stakingContract.stakeForGroup(groupId, slashedAmount);
        vm.stopPrank();
        (uint256 stakeAfterTopUp,) = stakingContract.getGroupStake(groupId, alice);
        console.log("Stake after top-up:", stakeAfterTopUp);
        assertEq(stakeAfterTopUp, STAKE_AMOUNT);

        // Round 2 - Alice participates
        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        (bool isNotified, bool isParticipant,) = stakingContract.getUserRoundStatus(groupId, alice);
        assertTrue(isNotified);
        assertTrue(isParticipant);

        // Alice submits this time
        vm.prank(alice);
        stakingContract.submitPost(groupId, keccak256("alice's post round 2"));

        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);
        vm.prank(alice);
        stakingContract.resolveRound(groupId);

        // No slashing this time
        (uint256 finalStake,) = stakingContract.getGroupStake(groupId, alice);
        assertEq(finalStake, STAKE_AMOUNT);
    }

    function testMixedParticipationOverMultipleRounds() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        vm.startPrank(bob);
        stakingToken.approve(address(stakingContract), STAKE_AMOUNT);
        stakingContract.stakeForGroup(groupId, STAKE_AMOUNT);
        vm.stopPrank();

        // Round 1: Alice submits, Bob doesn't
        vm.prank(alice);
        stakingContract.triggerNotification(groupId);
        vm.prank(alice);
        stakingContract.submitPost(groupId, keccak256("alice round 1"));
        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);
        vm.prank(alice);
        stakingContract.resolveRound(groupId);

        uint256 slashed = (STAKE_AMOUNT * SLASHING_FRACTION) / 100;
        (uint256 aliceStake1,) = stakingContract.getGroupStake(groupId, alice);
        (uint256 bobStake1,) = stakingContract.getGroupStake(groupId, bob);
        assertEq(aliceStake1, STAKE_AMOUNT + slashed);
        assertEq(bobStake1, STAKE_AMOUNT - slashed);
        console.log("made it past round 1");

        // Round 2: Bob needs to top up first (was slashed to 0.007, needs 0.01 to participate)
        vm.startPrank(bob);
        stakingToken.approve(address(stakingContract), 0.003 ether);
        stakingContract.stakeForGroup(groupId, 0.003 ether);
        vm.stopPrank(); // Top up back to 0.01

        (uint256 bobStakeAfterTopUp,) = stakingContract.getGroupStake(groupId, bob);
        assertEq(bobStakeAfterTopUp, STAKE_AMOUNT); // Back to 0.01

        // Now Bob can participate - Bob submits, Alice doesn't
        vm.prank(alice);
        stakingContract.triggerNotification(groupId);
        vm.prank(bob);
        stakingContract.submitPost(groupId, keccak256("bob round 2"));
        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);
        vm.prank(alice);
        stakingContract.resolveRound(groupId);

        uint256 aliceSlashed = (aliceStake1 * SLASHING_FRACTION) / 100;
        (uint256 aliceStake2,) = stakingContract.getGroupStake(groupId, alice);
        (uint256 bobStake2,) = stakingContract.getGroupStake(groupId, bob);
        assertEq(aliceStake2, aliceStake1 - aliceSlashed);
        assertEq(bobStake2, STAKE_AMOUNT + aliceSlashed); // Bob topped up to 0.01, then got reward
        console.log("made it past round 2");

        // Round 3: Alice also needs to top up (she now has aliceStake2 which is < 0.01)
        uint256 aliceDeficit = STAKE_AMOUNT - aliceStake2;
        vm.startPrank(alice);
        stakingToken.approve(address(stakingContract), aliceDeficit);
        stakingContract.stakeForGroup(groupId, aliceDeficit);
        vm.stopPrank();

        // Verify Alice topped up to STAKE_AMOUNT
        (uint256 aliceStakeAfterTopUp,) = stakingContract.getGroupStake(groupId, alice);
        assertEq(aliceStakeAfterTopUp, STAKE_AMOUNT);

        // Both submit
        vm.prank(alice);
        stakingContract.triggerNotification(groupId);
        vm.prank(alice);
        stakingContract.submitPost(groupId, keccak256("alice round 3"));
        vm.prank(bob);
        stakingContract.submitPost(groupId, keccak256("bob round 3"));
        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);
        vm.prank(alice);
        stakingContract.resolveRound(groupId);
        console.log("made it past round 3");

        // No changes - both submitted
        (uint256 aliceStake3,) = stakingContract.getGroupStake(groupId, alice);
        (uint256 bobStake3,) = stakingContract.getGroupStake(groupId, bob);
        assertEq(aliceStake3, STAKE_AMOUNT); // Alice topped up to STAKE_AMOUNT, no change from Round 3
        assertEq(bobStake3, bobStake2); // Bob's stake unchanged from Round 2
        console.log("made it past round 4");
    }
}
