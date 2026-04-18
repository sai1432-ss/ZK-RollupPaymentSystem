// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./interfaces/IZKVerifier.sol";

contract ZKRollupPayments {
    address public owner;
    
    // Core State Variables from Requirement 3
    IZKVerifier public verifier;
    bytes32 public currentStateRoot;
    uint256 public batchCount;

    struct BatchRecord {
        bytes32 oldStateRoot;
        bytes32 newStateRoot;
        uint256 txCount;
        bytes32 batchHash;
        uint256 committedAt;
        address relayer;
    }

    // Mappings from Requirement 3
    mapping(uint256 => BatchRecord) public batches;
    mapping(address => uint256) public deposits;

    event Deposit(address indexed user, uint256 amount);
    event BatchSubmitted(uint256 indexed batchId, bytes32 newStateRoot);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor(address _verifier, bytes32 _initialStateRoot) {
        owner = msg.sender;
        verifier = IZKVerifier(_verifier);
        currentStateRoot = _initialStateRoot;
        batchCount = 0;
    }

    /** 
     * @dev Users call this to move funds into the Rollup.
     */
    function deposit() external payable {
        require(msg.value > 0, "Amount must be > 0");
        deposits[msg.sender] += msg.value;
        emit Deposit(msg.sender, msg.value);
    }

    /**
     * @dev The Relayer calls this to update the off-chain state.
     */
    function submitBatch(
        bytes32 newStateRoot, 
        bytes calldata proof, 
        uint256[] calldata publicInputs,
        uint256 txCount
    ) external onlyOwner {
        // Verify ZK Proof via the interface
        require(verifier.verifyProof(proof, publicInputs), "Invalid proof");

        uint256 batchId = batchCount;
        
        // Record the batch details in the struct
        batches[batchId] = BatchRecord({
            oldStateRoot: currentStateRoot,
            newStateRoot: newStateRoot,
            txCount: txCount,
            batchHash: keccak256(abi.encodePacked(currentStateRoot, newStateRoot, txCount)),
            committedAt: block.timestamp,
            relayer: msg.sender
        });

        // Update global state
        currentStateRoot = newStateRoot;
        batchCount++;

        emit BatchSubmitted(batchId, newStateRoot);
    }

    /**
     * @dev Update the verifier contract address if needed.
     */
    function updateVerifier(address _newVerifier) external onlyOwner {
        verifier = IZKVerifier(_newVerifier);
    }
}