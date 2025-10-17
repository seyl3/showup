// SPDX-License-Identifier: MIT
pragma solidity ^0.8.13;

import "forge-std/Test.sol";
import "../contracts/ShowUpStaking.sol";

contract ShowUpStakingTest is Test {
    ShowUpStaking public stakingContract;

    // Test users
    address public owner;
    address public alice;
    address public bob;
    address public charlie;
    address public david;
    address public eve;
    address public frank;
    address public grace;

    // Events to test
    event GroupCreated(uint256 indexed groupId, string name, address indexed creator, uint256 timestamp);
    event UserJoinedGroup(uint256 indexed groupId, address indexed user, uint256 timestamp);
    event UserLeftGroup(uint256 indexed groupId, address indexed user, uint256 timestamp);
    event GroupDeactivated(uint256 indexed groupId, uint256 timestamp);

    function setUp() public {
        // Setup test accounts
        owner = address(this);
        alice = makeAddr("alice");
        bob = makeAddr("bob");
        charlie = makeAddr("charlie");
        david = makeAddr("david");
        eve = makeAddr("eve");
        frank = makeAddr("frank");
        grace = makeAddr("grace");

        // Deploy contract
        stakingContract = new ShowUpStaking(owner);

        // Give everyone some ETH for testing
        vm.deal(alice, 100 ether);
        vm.deal(bob, 100 ether);
        vm.deal(charlie, 100 ether);
        vm.deal(david, 100 ether);
        vm.deal(eve, 100 ether);
        vm.deal(frank, 100 ether);
        vm.deal(grace, 100 ether);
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
            ,
            bool isActive
        ) = stakingContract.getGroup(groupId);

        assertEq(id, 1);
        assertEq(name, "Alice's Squad");
        assertEq(creator, alice);
        assertEq(memberCount, 1);
        assertTrue(isActive);
    }

    function testCreateGroupEmitsEvent() public {
        vm.prank(alice);
        vm.expectEmit(true, true, false, true);
        emit GroupCreated(1, "Test Group", alice, block.timestamp);
        stakingContract.createGroup("Test Group");
    }

    function testCreateMultipleGroups() public {
        vm.prank(alice);
        uint256 group1 = stakingContract.createGroup("Group 1");

        vm.prank(bob);
        uint256 group2 = stakingContract.createGroup("Group 2");

        vm.prank(charlie);
        uint256 group3 = stakingContract.createGroup("Group 3");

        assertEq(group1, 1);
        assertEq(group2, 2);
        assertEq(group3, 3);
        assertEq(stakingContract.getTotalGroups(), 3);
    }

    function testCreateGroupWithEmptyName() public {
        vm.prank(alice);
        vm.expectRevert("Group name cannot be empty");
        stakingContract.createGroup("");
    }

    function testCreateGroupWithLongName() public {
        vm.prank(alice);
        string memory longName = "This is a very long group name that exceeds the maximum allowed length of 50 characters";
        vm.expectRevert("Group name too long");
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

        (,,,uint256 memberCount,,) = stakingContract.getGroup(groupId);
        assertEq(memberCount, 2);
    }

    function testJoinGroupEmitsEvent() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(bob);
        vm.expectEmit(true, true, false, true);
        emit UserJoinedGroup(groupId, bob, block.timestamp);
        stakingContract.joinGroup(groupId);
    }

    function testMultipleUsersJoinGroup() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Popular Group");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        vm.prank(charlie);
        stakingContract.joinGroup(groupId);

        vm.prank(david);
        stakingContract.joinGroup(groupId);

        vm.prank(eve);
        stakingContract.joinGroup(groupId);

        address[] memory members = stakingContract.getGroupMembers(groupId);
        assertEq(members.length, 5); // alice + 4 others

        (,,,uint256 memberCount,,) = stakingContract.getGroup(groupId);
        assertEq(memberCount, 5);

        assertTrue(stakingContract.isMemberOfGroup(groupId, alice));
        assertTrue(stakingContract.isMemberOfGroup(groupId, bob));
        assertTrue(stakingContract.isMemberOfGroup(groupId, charlie));
        assertTrue(stakingContract.isMemberOfGroup(groupId, david));
        assertTrue(stakingContract.isMemberOfGroup(groupId, eve));
    }

    function testJoinInvalidGroup() public {
        vm.prank(bob);
        vm.expectRevert("Invalid group ID");
        stakingContract.joinGroup(999);
    }

    function testJoinGroupTwice() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        vm.prank(bob);
        vm.expectRevert("Already a member of this group");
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

        (,,,uint256 memberCount,,) = stakingContract.getGroup(groupId);
        assertEq(memberCount, 1); // Only alice remains
    }

    function testLeaveGroupEmitsEvent() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        vm.prank(bob);
        vm.expectEmit(true, true, false, true);
        emit UserLeftGroup(groupId, bob, block.timestamp);
        stakingContract.leaveGroup(groupId);
    }

    function testLeaveNonMemberGroup() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(bob);
        vm.expectRevert("Not a member of this group");
        stakingContract.leaveGroup(groupId);
    }

    function testLeaveInvalidGroup() public {
        vm.prank(alice);
        vm.expectRevert("Invalid group ID");
        stakingContract.leaveGroup(999);
    }

    function testMembersArrayUpdatesCorrectlyOnLeave() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        vm.prank(charlie);
        stakingContract.joinGroup(groupId);

        vm.prank(david);
        stakingContract.joinGroup(groupId);

        // Bob leaves
        vm.prank(bob);
        stakingContract.leaveGroup(groupId);

        address[] memory members = stakingContract.getGroupMembers(groupId);
        assertEq(members.length, 3);

        // Check bob is not in members
        bool bobFound = false;
        for (uint256 i = 0; i < members.length; i++) {
            if (members[i] == bob) {
                bobFound = true;
            }
        }
        assertFalse(bobFound);
    }

    function testCreatorLeavesEmptyGroupDeactivatesIt() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(alice);
        vm.expectEmit(true, false, false, true);
        emit GroupDeactivated(groupId, block.timestamp);
        stakingContract.leaveGroup(groupId);

        (,,,,,bool isActive) = stakingContract.getGroup(groupId);
        assertFalse(isActive);
    }

    function testCreatorLeavesNonEmptyGroupDoesNotDeactivate() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        vm.prank(alice);
        stakingContract.leaveGroup(groupId);

        (,,,,,bool isActive) = stakingContract.getGroup(groupId);
        assertTrue(isActive);
    }

    function testCannotJoinDeactivatedGroup() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        vm.prank(alice);
        stakingContract.leaveGroup(groupId);

        vm.prank(bob);
        vm.expectRevert("Group is not active");
        stakingContract.joinGroup(groupId);
    }

    // ========== VIEW FUNCTIONS TESTS ==========

    function testGetGroup() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Alice's Group");

        (
            uint256 id,
            string memory name,
            address creator,
            uint256 memberCount,
            uint256 createdAt,
            bool isActive
        ) = stakingContract.getGroup(groupId);

        assertEq(id, groupId);
        assertEq(name, "Alice's Group");
        assertEq(creator, alice);
        assertEq(memberCount, 1);
        assertGt(createdAt, 0);
        assertTrue(isActive);
    }

    function testGetGroupMembers() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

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

    function testGetUserGroups() public {
        vm.prank(alice);
        uint256 group1 = stakingContract.createGroup("Group 1");

        vm.prank(bob);
        uint256 group2 = stakingContract.createGroup("Group 2");

        vm.prank(charlie);
        uint256 group3 = stakingContract.createGroup("Group 3");

        // Bob joins alice's and charlie's groups
        vm.startPrank(bob);
        stakingContract.joinGroup(group1);
        stakingContract.joinGroup(group3);
        vm.stopPrank();

        uint256[] memory bobGroups = stakingContract.getUserGroups(bob);
        assertEq(bobGroups.length, 3); // his own group + 2 joined
    }

    function testIsMemberOfGroup() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        assertTrue(stakingContract.isMemberOfGroup(groupId, alice));
        assertFalse(stakingContract.isMemberOfGroup(groupId, bob));

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        assertTrue(stakingContract.isMemberOfGroup(groupId, bob));
    }

    function testGetTotalGroups() public {
        assertEq(stakingContract.getTotalGroups(), 0);

        vm.prank(alice);
        stakingContract.createGroup("Group 1");
        assertEq(stakingContract.getTotalGroups(), 1);

        vm.prank(bob);
        stakingContract.createGroup("Group 2");
        assertEq(stakingContract.getTotalGroups(), 2);

        vm.prank(charlie);
        stakingContract.createGroup("Group 3");
        assertEq(stakingContract.getTotalGroups(), 3);
    }

    // ========== COMPLEX SCENARIOS ==========

    function testComplexMultiGroupScenario() public {
        // Create multiple groups
        vm.prank(alice);
        uint256 aliceGroup = stakingContract.createGroup("Alice's Friends");

        vm.prank(bob);
        uint256 bobGroup = stakingContract.createGroup("Bob's Squad");

        vm.prank(charlie);
        uint256 charlieGroup = stakingContract.createGroup("Charlie's Crew");

        // Multiple users join multiple groups
        vm.prank(david);
        stakingContract.joinGroup(aliceGroup);

        vm.prank(david);
        stakingContract.joinGroup(bobGroup);

        vm.prank(eve);
        stakingContract.joinGroup(aliceGroup);

        vm.prank(eve);
        stakingContract.joinGroup(charlieGroup);

        vm.prank(frank);
        stakingContract.joinGroup(bobGroup);

        vm.prank(frank);
        stakingContract.joinGroup(charlieGroup);

        // Verify alice's group
        address[] memory aliceMembers = stakingContract.getGroupMembers(aliceGroup);
        assertEq(aliceMembers.length, 3); // alice, david, eve

        // Verify bob's group
        address[] memory bobMembers = stakingContract.getGroupMembers(bobGroup);
        assertEq(bobMembers.length, 3); // bob, david, frank

        // Verify charlie's group
        address[] memory charlieMembers = stakingContract.getGroupMembers(charlieGroup);
        assertEq(charlieMembers.length, 3); // charlie, eve, frank

        // Check david's groups
        uint256[] memory davidGroups = stakingContract.getUserGroups(david);
        assertEq(davidGroups.length, 2);

        // David leaves alice's group
        vm.prank(david);
        stakingContract.leaveGroup(aliceGroup);

        aliceMembers = stakingContract.getGroupMembers(aliceGroup);
        assertEq(aliceMembers.length, 2);
        assertFalse(stakingContract.isMemberOfGroup(aliceGroup, david));
    }

    function testJoinLeaveJoinAgain() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Test Group");

        // Bob joins
        vm.prank(bob);
        stakingContract.joinGroup(groupId);
        assertTrue(stakingContract.isMemberOfGroup(groupId, bob));

        // Bob leaves
        vm.prank(bob);
        stakingContract.leaveGroup(groupId);
        assertFalse(stakingContract.isMemberOfGroup(groupId, bob));

        // Bob joins again
        vm.prank(bob);
        stakingContract.joinGroup(groupId);
        assertTrue(stakingContract.isMemberOfGroup(groupId, bob));

        (,,,uint256 memberCount,,) = stakingContract.getGroup(groupId);
        assertEq(memberCount, 2);
    }

    function testLargeGroupManagement() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Large Group");

        // Add 6 more members (alice + 6 = 7 total)
        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        vm.prank(charlie);
        stakingContract.joinGroup(groupId);

        vm.prank(david);
        stakingContract.joinGroup(groupId);

        vm.prank(eve);
        stakingContract.joinGroup(groupId);

        vm.prank(frank);
        stakingContract.joinGroup(groupId);

        vm.prank(grace);
        stakingContract.joinGroup(groupId);

        address[] memory members = stakingContract.getGroupMembers(groupId);
        assertEq(members.length, 7);

        // Random members leave
        vm.prank(charlie);
        stakingContract.leaveGroup(groupId);

        vm.prank(eve);
        stakingContract.leaveGroup(groupId);

        members = stakingContract.getGroupMembers(groupId);
        assertEq(members.length, 5);

        (,,,uint256 memberCount,,) = stakingContract.getGroup(groupId);
        assertEq(memberCount, 5);
    }

    function testEveryoneLeaves() public {
        vm.prank(alice);
        uint256 groupId = stakingContract.createGroup("Empty Group");

        vm.prank(bob);
        stakingContract.joinGroup(groupId);

        vm.prank(charlie);
        stakingContract.joinGroup(groupId);

        // Everyone leaves except alice
        vm.prank(bob);
        stakingContract.leaveGroup(groupId);

        vm.prank(charlie);
        stakingContract.leaveGroup(groupId);

        (,,,uint256 memberCount,,bool isActive) = stakingContract.getGroup(groupId);
        assertEq(memberCount, 1);
        assertTrue(isActive);

        // Alice leaves last - should deactivate
        vm.prank(alice);
        stakingContract.leaveGroup(groupId);

        (,,,memberCount,,isActive) = stakingContract.getGroup(groupId);
        assertEq(memberCount, 0);
        assertFalse(isActive);
    }

    function testGroupIdIncrementsCorrectly() public {
        vm.prank(alice);
        uint256 id1 = stakingContract.createGroup("Group 1");

        vm.prank(bob);
        uint256 id2 = stakingContract.createGroup("Group 2");

        vm.prank(charlie);
        uint256 id3 = stakingContract.createGroup("Group 3");

        assertEq(id1, 1);
        assertEq(id2, 2);
        assertEq(id3, 3);
    }
}
