import { ethers } from 'ethers';
import pool from './db.js';
import fs from 'fs';
import path from 'path';

// This absolute path matches the volume mount we defined in docker-compose
const addressesPath = '/deployments/addresses.json';
const { ZKRollupPayments: rollupAddress, rpcUrl } = JSON.parse(fs.readFileSync(addressesPath, 'utf8'));

// ABI including all events required by Step 12
const abi = [
    "event Deposited(address indexed user, uint256 amount, uint256 newBalance)",
    "event BatchCommitted(uint256 indexed batchIndex, bytes32 newStateRoot, bytes32 batchHash, uint256 txCount, address relayer)",
    "event Withdrawn(address indexed user, uint256 amount)"
];

const provider = new ethers.JsonRpcProvider(rpcUrl);
const contract = new ethers.Contract(rollupAddress, abi, provider);

export const startIndexer = async () => {
    console.log("🔍 Indexer: Listening for Rollup events...");

    let lastProcessedBlock = await provider.getBlockNumber();

    setInterval(async () => {
        try {
            const currentBlock = await provider.getBlockNumber();
            
            if (currentBlock > lastProcessedBlock) {
                const startBlock = lastProcessedBlock + 1;
                const endBlock = currentBlock;

                // 1. Handle 'Deposited' Event
                const depositLogs = await contract.queryFilter("Deposited", startBlock, endBlock);
                for (const log of depositLogs) {
                    const { user, amount } = log.args;
                    await pool.query(
                        `INSERT INTO deposits (user_address, amount_wei, tx_hash, block_number) 
                         VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
                        [user, amount.toString(), log.transactionHash, log.blockNumber]
                    );
                    console.log(`✅ Indexed Deposit: ${ethers.formatEther(amount)} ETH for ${user}`);
                }

                // 2. Handle 'BatchCommitted' Event (Update batches table)
                const batchLogs = await contract.queryFilter("BatchCommitted", startBlock, endBlock);
                for (const log of batchLogs) {
                    const { batchIndex, batchHash } = log.args;
                    // Requirement 12.3: Update committed_at timestamp (Upsert logic)
                    await pool.query(
                        `UPDATE batches SET committed_at = NOW(), tx_hash = $1, status = 'confirmed' 
                         WHERE batch_index = $2`,
                        [log.transactionHash, Number(batchIndex)]
                    );
                    console.log(`📦 Indexed Batch: #${batchIndex} confirmed on-chain.`);
                }

                // 3. Handle 'Withdrawn' Event (Requirement 12.4: Log to stdout)
                const withdrawLogs = await contract.queryFilter("Withdrawn", startBlock, endBlock);
                for (const log of withdrawLogs) {
                    const { user, amount } = log.args;
                    console.log(`[WITHDRAW] address=${user} amount=${amount.toString()}`);
                }

                lastProcessedBlock = endBlock;
            }
        } catch (err) {
            console.error("⚠️ Indexer Error:", err.message);
        }
    }, 5000); 
};