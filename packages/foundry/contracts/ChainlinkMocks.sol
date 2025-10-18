// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title ChainlinkMocks
 * @notice Mock Chainlink VRF and Automation contracts for local Anvil testing
 * @dev These mocks simulate Chainlink oracle behavior without requiring testnet deployment
 */

// ============================================================================
// VRF Mock - Simulates Chainlink VRF for random number generation
// ============================================================================

interface VRFCoordinatorV2Interface {
    function requestRandomWords(
        bytes32 keyHash,
        uint64 subId,
        uint16 minimumRequestConfirmations,
        uint32 callbackGasLimit,
        uint32 numWords
    ) external returns (uint256 requestId);
}

abstract contract VRFConsumerBaseV2 {
    error OnlyCoordinatorCanFulfill(address have, address want);
    address private immutable vrfCoordinator;

    constructor(address _vrfCoordinator) {
        vrfCoordinator = _vrfCoordinator;
    }

    function fulfillRandomWords(uint256 requestId, uint256[] memory randomWords) internal virtual;

    function rawFulfillRandomWords(uint256 requestId, uint256[] memory randomWords) external {
        if (msg.sender != vrfCoordinator) {
            revert OnlyCoordinatorCanFulfill(msg.sender, vrfCoordinator);
        }
        fulfillRandomWords(requestId, randomWords);
    }
}

contract VRFCoordinatorV2Mock is VRFCoordinatorV2Interface {
    uint256 private requestCounter;
    mapping(uint256 => address) public requestIdToConsumer;

    event RandomWordsRequested(
        uint256 indexed requestId,
        address indexed consumer,
        uint32 numWords
    );

    event RandomWordsFulfilled(
        uint256 indexed requestId,
        uint256[] randomWords
    );

    function requestRandomWords(
        bytes32, // keyHash - not used in mock
        uint64, // subId - not used in mock
        uint16, // minimumRequestConfirmations - not used in mock
        uint32, // callbackGasLimit - not used in mock
        uint32 numWords
    ) external override returns (uint256 requestId) {
        requestCounter++;
        requestId = requestCounter;
        requestIdToConsumer[requestId] = msg.sender;

        emit RandomWordsRequested(requestId, msg.sender, numWords);

        return requestId;
    }

    /**
     * @notice Manually fulfill a VRF request (for testing)
     * @dev In production, Chainlink nodes do this automatically
     */
    function fulfillRandomWords(uint256 requestId, uint256[] memory randomWords) external {
        address consumer = requestIdToConsumer[requestId];
        require(consumer != address(0), "Request not found");

        emit RandomWordsFulfilled(requestId, randomWords);

        VRFConsumerBaseV2(consumer).rawFulfillRandomWords(requestId, randomWords);
    }

    /**
     * @notice Helper to fulfill with pseudo-random number (for testing)
     * @dev Uses block data for randomness - NOT SECURE, only for local testing
     */
    function fulfillRandomWordsWithMockData(uint256 requestId, uint32 numWords) external {
        uint256[] memory randomWords = new uint256[](numWords);
        for (uint32 i = 0; i < numWords; i++) {
            randomWords[i] = uint256(keccak256(abi.encodePacked(
                block.timestamp,
                block.prevrandao,
                requestId,
                i
            )));
        }
        this.fulfillRandomWords(requestId, randomWords);
    }
}

// ============================================================================
// Automation Mock - Simulates Chainlink Automation (Keepers)
// ============================================================================

interface AutomationCompatibleInterface {
    function checkUpkeep(bytes calldata checkData) external returns (bool upkeepNeeded, bytes memory performData);
    function performUpkeep(bytes calldata performData) external;
}

/**
 * @title AutomationRegistryMock
 * @notice Mock for Chainlink Automation Registry
 * @dev Allows manual triggering of upkeep for testing
 */
contract AutomationRegistryMock {
    struct Upkeep {
        address target;
        bytes checkData;
        bool isActive;
    }

    mapping(uint256 => Upkeep) public upkeeps;
    uint256 public upkeepCounter;

    event UpkeepRegistered(uint256 indexed upkeepId, address indexed target);
    event UpkeepPerformed(uint256 indexed upkeepId, address indexed target);
    event UpkeepCancelled(uint256 indexed upkeepId);

    /**
     * @notice Register a new upkeep
     * @param target The contract to call for upkeep
     * @param checkData Data to pass to checkUpkeep
     */
    function registerUpkeep(
        address target,
        bytes memory checkData
    ) external returns (uint256 upkeepId) {
        upkeepCounter++;
        upkeepId = upkeepCounter;

        upkeeps[upkeepId] = Upkeep({
            target: target,
            checkData: checkData,
            isActive: true
        });

        emit UpkeepRegistered(upkeepId, target);
        return upkeepId;
    }

    /**
     * @notice Manually trigger upkeep check and perform (for testing)
     * @dev In production, Chainlink nodes do this automatically
     */
    function performUpkeepManual(uint256 upkeepId) external {
        Upkeep memory upkeep = upkeeps[upkeepId];
        require(upkeep.isActive, "Upkeep not active");
        require(upkeep.target != address(0), "Upkeep not found");

        // Check if upkeep is needed
        (bool upkeepNeeded, bytes memory performData) = AutomationCompatibleInterface(upkeep.target)
            .checkUpkeep(upkeep.checkData);

        if (upkeepNeeded) {
            // Perform the upkeep
            AutomationCompatibleInterface(upkeep.target).performUpkeep(performData);
            emit UpkeepPerformed(upkeepId, upkeep.target);
        }
    }

    /**
     * @notice Cancel an upkeep
     */
    function cancelUpkeep(uint256 upkeepId) external {
        require(upkeeps[upkeepId].target != address(0), "Upkeep not found");
        upkeeps[upkeepId].isActive = false;
        emit UpkeepCancelled(upkeepId);
    }

    /**
     * @notice Check if upkeep is needed without performing it
     * @dev Cannot be view because it makes external call
     */
    function checkUpkeep(uint256 upkeepId) external returns (bool upkeepNeeded, bytes memory performData) {
        Upkeep memory upkeep = upkeeps[upkeepId];
        require(upkeep.isActive, "Upkeep not active");
        require(upkeep.target != address(0), "Upkeep not found");

        return AutomationCompatibleInterface(upkeep.target).checkUpkeep(upkeep.checkData);
    }
}
