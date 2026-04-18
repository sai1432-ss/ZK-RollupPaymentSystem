// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./interfaces/IZKVerifier.sol";

contract StubZKVerifier is IZKVerifier {
    /**
     * @dev Always returns true to simulate a valid ZK-proof verification.
     */
    function verifyProof(bytes calldata, uint256[] calldata) external pure override returns (bool) {
        return true;
    }
}