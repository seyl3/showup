// SPDX-License-Identifier: MIT
pragma solidity ^0.8.13;

import "forge-std/Test.sol";
import "../contracts/ShowUpStaking.sol";

/**
 * @title ShowUpStaking Tests
 * @notice Tests for the lightweight coordinator contract
 * @dev This contract ONLY tests group management, round timing, and submission tracking
 *      Stake management is handled by StakingFinal (tested separately in Hardhat)
 */
contract ShowUpStakingTest is Test {
    ShowUpStaking public stakingContract;
    MockStakingFinal public mockStakingFinal;

    // Test users
    address public owner;
    address public alice;
    address public bob;
    address public charlie;

    // Constants
    uint256 constant SUBMISSION_WINDOW = 2 minutes;

    // Events to test
    event GroupCreated(uint256 indexed groupId, string name, address indexed creator, uint256 timestamp);
    event UserJoinedGroup(uint256 indexed groupId, address indexed user, uint256 timestamp);
    event UserLeftGroup(uint256 indexed groupId, address indexed user, uint256 timestamp);
    event NotificationTriggered(uint256 indexed groupId, uint256 indexed roundNumber, uint256 timestamp, uint256 deadline);
    event UserNotifiedCanParticipate(uint256 indexed groupId, uint256 indexed roundNumber, address indexed user);
    event PostSubmitted(uint256 indexed groupId, uint256 indexed roundNumber, address indexed user, bytes32 contentHash, uint256 timestamp);
    event RoundResolved(uint256 indexed groupId, uint256 indexed roundNumber, uint256 slashedAmount, uint256 rewardPerUser, uint256 punctualUsers);

    function setUp() public {
        // Setup test accounts
        owner = address(this);
        alice = makeAddr("alice");
        bob = makeAddr("bob");
        charlie = makeAddr("charlie");

        // Deploy mock StakingFinal
        mockStakingFinal = new MockStakingFinal();

        // Deploy ShowUpStaking with mock
        stakingContract = new ShowUpStaking(owner, address(mockStakingFinal));
    }

    // ========== GROUP MANAGEMENT TESTS ==========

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
        assertEq(memberCount, 1); // Creator auto-joins
        assertGt(createdAt, 0);
    }

    function testCreateGroupEmitEvent() public {
        vm.expectEmit(true, true, false, false);
        emit GroupCreated(1, "Test Group", bob, block.timestamp);

        vm.prank(bob);
        stakingContract.createGroup("Test Group");
    }

    function testCannotCreateGroupWithEmptyName() public {
        vm.expectRevert(ShowUpStaking.GroupNameEmpty.selector);
        vm.prank(alice);
        stakingContract.createGroup("");
    }

    function testCannotCreateGroupWithTooLongName() public {
        string memory longName = "This is a really really really really really really long name";

        vm.expectRevert(ShowUpStaking.GroupNameTooLong.selector);
        vm.prank(alice);
        stakingContract.createGroup(longName);
    }

    function testJoinGroup() public {
        // Alice creates group
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        // Bob joins
        vm.expectEmit(true, true, false, false);
        emit UserJoinedGroup(groupId, bob, block.timestamp);

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        // Verify membership
        assertTrue(stakingContract.isGroupMember(groupId, bob));

        // Check member count
        (, , , uint256 memberCount, ) = stakingContract.getGroup(groupId);
        assertEq(memberCount, 2); // Alice + Bob
    }

    function testCannotJoinNonexistentGroup() public {
        vm.expectRevert(ShowUpStaking.InvalidGroupId.selector);
        vm.prank(bob);
        stakingContract.joinGroup(999);
    }

    function testCannotJoinGroupTwice() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        vm.expectRevert(ShowUpStaking.AlreadyMember.selector);
        vm.prank(alice); // Creator tries to join again
        stakingContract.joinGroup(groupId);
    }

    function testLeaveGroup() public {
        // Alice creates group and Bob joins
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        // Bob leaves
        vm.expectEmit(true, true, false, false);
        emit UserLeftGroup(groupId, bob, block.timestamp);

        vm.prank(bob);
        stakingContract.leaveGroup(groupId);

        // Verify Bob is no longer member
        assertFalse(stakingContract.isGroupMember(groupId, bob));

        // Check member count
        (, , , uint256 memberCount, ) = stakingContract.getGroup(groupId);
        assertEq(memberCount, 1); // Only Alice
    }

    function testCannotLeaveGroupNotMember() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        vm.expectRevert(ShowUpStaking.NotMember.selector);
        vm.prank(bob);
        stakingContract.leaveGroup(groupId);
    }

    // ========== ROUND MANAGEMENT TESTS ==========

    function testTriggerNotification() public {
        // Create group
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        // Add members
        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        // Trigger notification
        vm.expectEmit(true, true, false, false);
        emit NotificationTriggered(groupId, 1, block.timestamp, block.timestamp + SUBMISSION_WINDOW);

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        // Verify round info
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
        assertEq(notifiedCount, 2); // Alice + Bob
        assertEq(participantCount, 2); // All members can participate
        assertEq(submitterCount, 0); // No one submitted yet
    }

    function testOnlyGroupCreatorCanTrigger() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        vm.expectRevert(ShowUpStaking.NotAuthorized.selector);
        vm.prank(bob); // Not creator
        stakingContract.triggerNotification(groupId);
    }

    function testCannotTriggerWhenRoundActive() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        vm.expectRevert(ShowUpStaking.RoundAlreadyActive.selector);
        vm.prank(alice);
        stakingContract.triggerNotification(groupId);
    }

    // ========== SUBMISSION TESTS ==========

    function testSubmitContent() public {
        // Setup: Create group and trigger round
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        // Alice submits
        bytes32 contentHash = keccak256("alice_photo.jpg");

        vm.expectEmit(true, true, true, false);
        emit PostSubmitted(groupId, 1, alice, contentHash, block.timestamp);

        vm.prank(alice);
        stakingContract.submitPost(groupId, contentHash);

        // Verify submission
        (
            , , , , ,
            uint256 submitterCount
        ) = stakingContract.getGroupRoundInfo(groupId);
        assertEq(submitterCount, 1);
    }

    function testCannotSubmitWithoutActiveRound() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        bytes32 contentHash = keccak256("alice_photo.jpg");

        vm.expectRevert(ShowUpStaking.NoActiveRound.selector);
        vm.prank(alice);
        stakingContract.submitPost(groupId, contentHash);
    }

    function testCannotSubmitAfterWindow() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        // Fast forward past submission window
        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);

        bytes32 contentHash = keccak256("alice_photo.jpg");

        vm.expectRevert(ShowUpStaking.SubmissionWindowClosed.selector);
        vm.prank(alice);
        stakingContract.submitPost(groupId, contentHash);
    }

    function testCannotSubmitTwice() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        bytes32 contentHash = keccak256("alice_photo.jpg");

        vm.prank(alice);
        stakingContract.submitPost(groupId, contentHash);

        vm.expectRevert(ShowUpStaking.AlreadySubmitted.selector);
        vm.prank(alice);
        stakingContract.submitPost(groupId, contentHash);
    }

    function testCannotSubmitIfNotMember() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        bytes32 contentHash = keccak256("bob_photo.jpg");

        vm.expectRevert(ShowUpStaking.MustBeGroupMember.selector);
        vm.prank(bob); // Not a member
        stakingContract.submitPost(groupId, contentHash);
    }

    // ========== ROUND RESOLUTION TESTS ==========

    function testResolveRound() public {
        // Setup: Create group with members
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        // Trigger round
        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        // Alice submits, Bob doesn't
        vm.prank(alice);
        stakingContract.submitPost(groupId, keccak256("alice_photo.jpg"));

        // Fast forward past submission window
        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);

        // Resolve round (with mock encrypted values)
        bytes32 encryptedSlash = bytes32(uint256(30)); // Mock: 30%
        bytes memory proof = "mock_proof";

        vm.expectEmit(true, true, false, false);
        emit RoundResolved(groupId, 1, 0, 0, 1);

        vm.prank(alice);
        stakingContract.resolveRound(groupId, encryptedSlash, proof);

        // Verify round is no longer active
        (, , bool isActive, , , ) = stakingContract.getGroupRoundInfo(groupId);
        assertFalse(isActive);
    }

    function testCannotResolveWhileWindowOpen() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        bytes32 encryptedSlash = bytes32(uint256(30));
        bytes memory proof = "mock_proof";

        vm.expectRevert(ShowUpStaking.SubmissionWindowStillOpen.selector);
        vm.prank(alice);
        stakingContract.resolveRound(groupId, encryptedSlash, proof);
    }

    function testOnlyGroupCreatorCanResolve() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);

        bytes32 encryptedSlash = bytes32(uint256(30));
        bytes memory proof = "mock_proof";

        vm.expectRevert(ShowUpStaking.NotGroupCreator.selector);
        vm.prank(bob); // Not creator
        stakingContract.resolveRound(groupId, encryptedSlash, proof);
    }

    // ========== VIEW FUNCTION TESTS ==========

    function testGetTimeRemaining() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        // Immediately after trigger
        uint256 timeLeft = stakingContract.getTimeRemaining(groupId);
        assertEq(timeLeft, SUBMISSION_WINDOW);

        // After 1 minute
        vm.warp(block.timestamp + 1 minutes);
        timeLeft = stakingContract.getTimeRemaining(groupId);
        assertEq(timeLeft, 1 minutes);

        // After deadline
        vm.warp(block.timestamp + 2 minutes);
        timeLeft = stakingContract.getTimeRemaining(groupId);
        assertEq(timeLeft, 0);
    }

    function testCanParticipateInRound() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        // No active round
        (bool canParticipate, string memory reason) = stakingContract.canParticipateInRound(groupId, alice);
        assertFalse(canParticipate);
        assertEq(reason, "No active round");

        // Trigger round
        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        // Can participate (stake check happens in StakingFinal)
        (canParticipate, reason) = stakingContract.canParticipateInRound(groupId, alice);
        assertTrue(canParticipate);

        // After window closes
        vm.warp(block.timestamp + SUBMISSION_WINDOW + 1);
        (canParticipate, reason) = stakingContract.canParticipateInRound(groupId, alice);
        assertFalse(canParticipate);
        assertEq(reason, "Submission window closed");
    }

    function testGetUserRoundStatus() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        vm.prank(alice);
        stakingContract.triggerNotification(groupId);

        // Before submission
        (
            bool isNotified,
            bool isParticipant,
            bool hasSubmitted
        ) = stakingContract.getUserRoundStatus(groupId, alice);

        assertTrue(isNotified);
        assertTrue(isParticipant);
        assertFalse(hasSubmitted);

        // After submission
        vm.prank(alice);
        stakingContract.submitPost(groupId, keccak256("alice_photo.jpg"));

        (isNotified, isParticipant, hasSubmitted) = stakingContract.getUserRoundStatus(groupId, alice);
        assertTrue(isNotified);
        assertTrue(isParticipant);
        assertTrue(hasSubmitted);
    }

    // ========== CONFIGURATION TESTS ==========

    function testUpdateSubmissionWindow() public {
        uint256 newWindow = 5 minutes;

        vm.prank(owner);
        stakingContract.updateSubmissionWindow(newWindow);

        assertEq(stakingContract.submissionWindow(), newWindow);
    }

    function testCannotSetWindowTooShort() public {
        vm.expectRevert(ShowUpStaking.WindowTooShort.selector);
        vm.prank(owner);
        stakingContract.updateSubmissionWindow(30 seconds);
    }

    function testOnlyOwnerCanUpdateWindow() public {
        vm.expectRevert(ShowUpStaking.NotOwner.selector);
        vm.prank(alice);
        stakingContract.updateSubmissionWindow(5 minutes);
    }

    function testUpdateStakingFinal() public {
        address newStakingFinal = makeAddr("newStakingFinal");

        vm.prank(owner);
        stakingContract.updateStakingFinal(newStakingFinal);

        assertEq(stakingContract.stakingFinalAddress(), newStakingFinal);
    }

    // ========== GROUP UTILITY TESTS ==========

    function testGroupExists() public {
        assertFalse(stakingContract.groupExists(1));

        vm.prank(alice);
        stakingContract.createGroup("Alice's Squad");

        assertTrue(stakingContract.groupExists(1));
    }

    function testGetTotalGroups() public {
        assertEq(stakingContract.getTotalGroups(), 0);

        vm.prank(alice);
        stakingContract.createGroup("Group 1");
        assertEq(stakingContract.getTotalGroups(), 1);

        vm.prank(bob);
        stakingContract.createGroup("Group 2");
        assertEq(stakingContract.getTotalGroups(), 2);
    }

    function testGetGroupMembers() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Squad");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        vm.prank(charlie);
        stakingContract.joinGroup(groupId);

        address[] memory members = stakingContract.getGroupMembers(groupId);
        assertEq(members.length, 3);
        assertEq(members[0], alice);
        assertEq(members[1], bob);
        assertEq(members[2], charlie);
    }
}

/**
 * @title MockStakingFinal
 * @notice Mock contract that simulates StakingFinal's processRound function
 * @dev Used for testing ShowUpStaking without deploying actual FHE contract
 */
contract MockStakingFinal {
    // Just return success for processRound calls
    fallback() external {
        // Return true (success)
        assembly {
            mstore(0x00, 1)
            return(0x00, 0x20)
        }
    }

    // Support processRound signature
    function processRound(
        uint256, // groupId
        address[] calldata, // users
        bool[] calldata, // submittedOnTime
        bytes32, // encryptedSlashPercentage
        bytes calldata // proof
    ) external pure returns (bool) {
        return true;
    }
}
