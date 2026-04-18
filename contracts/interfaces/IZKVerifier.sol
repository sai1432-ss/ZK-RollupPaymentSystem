// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IZKVerifier {
    /**
     * @dev Verifies a zero-knowledge proof.
     * @param proof The byte-encoded proof.
     * @param input The public signals/inputs related to the proof.
     * @return bool True if the proof is valid.
     */
    function verifyProof(bytes calldata proof, uint256[] calldata input) external view returns (bool);
}