import express from 'express';
import { ethers } from 'ethers';
import pool from './db.js';
import fs from 'fs';
import path from 'path';

const router = express.Router();

// --- Configuration & Contract Setup ---
// This absolute path matches the volume mount we defined in docker-compose
const addressesPath = '/deployments/addresses.json';
const { 
    ZKRollupPayments: rollupAddress, 
    rpcUrl 
} = JSON.parse(fs.readFileSync(addressesPath, 'utf8'));

// Use the rpcUrl defined in your deployments (e.g., http://hardhat:8545)
const provider = new ethers.JsonRpcProvider(rpcUrl);

// ABI focused on the required view functions
const abi = [
    "function deposits(address) public view returns (uint256)",
    "function currentStateRoot() public view returns (bytes32)",
    "function batchCount() public view returns (uint256)"
];
const contract = new ethers.Contract(rollupAddress, abi, provider);

/**
 * 1. POST /intents - Submits a new payment intent
 * Logic: Checks L1 balance before inserting into DB.
 */
router.post('/intents', async (req, res) => {
    const { fromAddress, toAddress, amountWei } = req.body;

    try {
        // Requirement 9 BEHAVIOR: Live call to verify sufficient deposit
        const onChainBalance = await contract.deposits(fromAddress);

        if (onChainBalance < BigInt(amountWei)) {
            // Requirement 9 FAILURE RESPONSE
            return res.status(400).json({ error: "Insufficient on-chain deposit" });
        }

        // Requirement 8 SCHEMA: Insert with 'pending' status
        const result = await pool.query(
            `INSERT INTO payment_intents (from_address, to_address, amount_wei, status) 
             VALUES ($1, $2, $3, 'pending') RETURNING id, status`,
            [fromAddress, toAddress, amountWei]
        );

        // Requirement 9 SUCCESS RESPONSE (201 Created)
        res.status(201).json({ 
            intentId: result.rows[0].id, 
            status: result.rows[0].status 
        });

    } catch (err) {
        console.error("API Error:", err);
        res.status(500).json({ error: "Internal server error" });
    }
});

/**
 * 2. GET /intents - Retrieves a list of payment intents with filtering
 */
router.get('/intents', async (req, res) => {
    const { address, status } = req.query;
    let query = "SELECT * FROM payment_intents WHERE 1=1";
    const params = [];

    if (address) {
        params.push(address);
        query += ` AND from_address = $${params.length}`;
    }

    if (status) {
        params.push(status);
        query += ` AND status = $${params.length}`;
    }

    try {
        const result = await pool.query(query, params);
        // Requirement 9 SUCCESS RESPONSE
        res.status(200).json({ intents: result.rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * 3. GET /batches - Returns all committed batches
 */
router.get('/batches', async (req, res) => {
    try {
        // Sort by batch_index for the Batch Explorer
        const result = await pool.query("SELECT * FROM batches ORDER BY batch_index DESC");
        res.status(200).json({ batches: result.rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * 4. GET /batches/:batchIndex - Single batch details + associated intents
 */
router.get('/batches/:batchIndex', async (req, res) => {
    const { batchIndex } = req.params;
    try {
        const batchResult = await pool.query("SELECT * FROM batches WHERE batch_index = $1", [batchIndex]);
        
        if (batchResult.rows.length === 0) {
            return res.status(404).json({ error: "Batch not found" });
        }

        // Link intents to batch using the internal ID
        const intentResult = await pool.query(
            "SELECT * FROM payment_intents WHERE batch_id = $1", 
            [batchResult.rows[0].id]
        );

        res.status(200).json({ 
            batch: batchResult.rows[0], 
            intents: intentResult.rows 
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * 5. GET /deposits/:address - Live balance check for the Flutter UI
 */
router.get('/deposits/:address', async (req, res) => {
    const { address } = req.params;
    try {
        const balanceWei = await contract.deposits(address);
        
        res.status(200).json({
            address: address,
            balanceWei: balanceWei.toString(),
            balanceEth: ethers.formatEther(balanceWei)
        });
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch on-chain balance" });
    }
});

/**
 * 6. GET /state - Live Rollup state for Dashboard
 */
router.get('/state', async (req, res) => {
    try {
        const [stateRoot, count] = await Promise.all([
            contract.currentStateRoot(),
            contract.batchCount()
        ]);

        res.status(200).json({
            currentStateRoot: stateRoot,
            batchCount: Number(count),
            contractAddress: rollupAddress
        });
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch rollup state" });
    }
});

export default router;