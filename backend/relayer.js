import { ethers } from 'ethers';
import pool from './db.js';
import fs from 'fs';
import path from 'path';

// This absolute path matches the volume mount we defined in docker-compose
const addressesPath = '/deployments/addresses.json';
const { ZKRollupPayments: rollupAddress, rpcUrl } = JSON.parse(fs.readFileSync(addressesPath, 'utf8'));

const provider = new ethers.JsonRpcProvider(rpcUrl);
// Use Private Key from Environment or default Hardhat Account #0
const RELAYER_PRIVATE_KEY = process.env.RELAYER_PRIVATE_KEY || "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const signer = new ethers.Wallet(RELAYER_PRIVATE_KEY, provider);

const abi = [
    "function currentStateRoot() public view returns (bytes32)",
    "function batchCount() public view returns (uint256)",
    "function commitBatch(bytes32 newStateRoot, bytes32 batchHash, uint256 txCount, bytes calldata proof, uint256[] calldata publicInputs) external"
];
const contract = new ethers.Contract(rollupAddress, abi, signer);

export const startRelayer = () => {
    console.log("👷 Relayer: Worker started (Period: 15s)...");

    setInterval(async () => {
        let intents = [];
        try {
            // 2. Fetch up to 10 'pending' intents (Match Requirement 8 status name)
            const result = await pool.query(
                "SELECT * FROM payment_intents WHERE status = 'pending' LIMIT 10"
            );
            intents = result.rows;

            if (intents.length === 0) return;

            console.log(`📦 Relayer: Batching ${intents.length} intents...`);

            // 3. Cryptographic Logic (Requirement 11.3)
            const currentRoot = await contract.currentStateRoot();
            const batchHash = ethers.keccak256(
                ethers.solidityPacked(["uuid[]"], [intents.map(i => i.id)])
            );
            const newStateRoot = ethers.keccak256(
                ethers.solidityPacked(["bytes32", "bytes32"], [currentRoot, batchHash])
            );

            // 4. Call commitBatch (Requirement 4 & 11)
            const mockProof = "0x1234";
            const publicInputs = [];
            
            const tx = await contract.commitBatch(
                newStateRoot, 
                batchHash, 
                intents.length, 
                mockProof, 
                publicInputs
            );
            const receipt = await tx.wait();

            // 5. Success: Insert Batch Record & Update Intents (Match Requirement 8 Schema)
            const batchIndex = await contract.batchCount();
            const { rows: batchRecord } = await pool.query(
                `INSERT INTO batches (batch_index, old_state_root, new_state_root, batch_hash, tx_count, relayer_address, tx_hash, status) 
                 VALUES ($1, $2, $3, $4, $5, $6, $7, 'confirmed') RETURNING id`,
                [Number(batchIndex) - 1, currentRoot, newStateRoot, batchHash, intents.length, signer.address, receipt.hash]
            );

            await pool.query(
                "UPDATE payment_intents SET status = 'batched', batch_id = $1, updated_at = NOW() WHERE id = ANY($2)",
                [batchRecord[0].id, intents.map(i => i.id)]
            );

            console.log(`✅ Relayer: Batch confirmed! Hash: ${receipt.hash}`);

        } catch (error) {
            console.error("❌ Relayer Error:", error.message);
            
            // 6. On failure, update intents to 'failed'
            if (intents.length > 0) {
                await pool.query(
                    "UPDATE payment_intents SET status = 'failed', updated_at = NOW() WHERE id = ANY($2)",
                    [intents.map(i => i.id)]
                );
            }
        }
    }, 15000); // 1. Run periodically every 15 seconds
};