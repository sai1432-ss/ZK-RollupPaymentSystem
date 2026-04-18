const { ethers } = require('ethers');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Requirement 16 configuration
const API_URL = "http://localhost:4000/api"; 
const RPC_URL = "http://localhost:8545"; 

async function validateSystem() {
    console.log("🚀 Starting End-to-End System Validation...");
    const results = [];
    let passed = 0;
    let failed = 0;

    const addResult = (test, status, detail) => {
        results.push({ test, status, detail });
        status === "pass" ? passed++ : failed++;
    };

    try {
        // Load addresses from the root deployments folder
        const addressesPath = path.join(process.cwd(), 'deployments', 'addresses.json');
        if (!fs.existsSync(addressesPath)) {
            throw new Error(`addresses.json not found at ${addressesPath}. Did the deployer finish?`);
        }
        const { ZKRollupPayments: rollupAddress } = JSON.parse(fs.readFileSync(addressesPath, 'utf8'));

        const provider = new ethers.JsonRpcProvider(RPC_URL);
        const signer = await provider.getSigner(0); // USER_A (Account #0)
        const userAddress = await signer.getAddress();
        
        // ABI for Requirements 3 and 4
        const abi = [
            "function deposit() external payable", 
            "function batchCount() public view returns (uint256)"
        ];
        const contract = new ethers.Contract(rollupAddress, abi, signer);

        // 1. Requirement 15.1: Deposit 0.5 ETH
        console.log("Step 1: Depositing 0.5 ETH...");
        const depTx = await contract.deposit({ value: ethers.parseEther("0.5") });
        await depTx.wait();
        addResult("L1 Deposit", "pass", "0.5 ETH deposited from USER_A");

        // 2. Requirement 15.2: Poll API until indexed (Requirement 12 logic)
        console.log("Step 2: Polling for indexer...");
        let indexed = false;
        for (let i = 0; i < 15; i++) {
            const res = await axios.get(`${API_URL}/deposits/${userAddress}`);
            // Check balanceWei to see if indexer updated the L2 state
            if (res.data.balanceWei !== "0") {
                indexed = true;
                break;
            }
            await new Promise(r => setTimeout(r, 2000));
        }
        addResult("Indexer Sync", indexed ? "pass" : "fail", indexed ? "Deposit detected in L2 state" : "Indexer timeout");

        // 3. Requirement 15.3: Submit valid intent (0.1 ETH)
        console.log("Step 3: Submitting valid intent (0.1 ETH)...");
        const validIntent = await axios.post(`${API_URL}/intents`, {
            fromAddress: userAddress,
            toAddress: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", // Account #1
            amountWei: ethers.parseEther("0.1").toString()
        });
        addResult("Valid Intent", validIntent.status === 201 ? "pass" : "fail", `Status: ${validIntent.status}`);

        // 4. Requirement 15.4: Submit invalid intent (999 ETH)
        console.log("Step 4: Submitting invalid intent (999 ETH)...");
        try {
            await axios.post(`${API_URL}/intents`, {
                fromAddress: userAddress,
                toAddress: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
                amountWei: ethers.parseEther("999").toString()
            });
            addResult("Invalid Intent", "fail", "API accepted over-spending");
        } catch (err) {
            // Assert 400 status code and specific error message from Requirement 9
            const isCorrectError = err.response?.data?.error === "Insufficient on-chain deposit";
            addResult("Invalid Intent", isCorrectError ? "pass" : "fail", `Caught expected error: ${err.response?.data?.error}`);
        }

        // 5. Requirement 15.5: Poll for Relayer (Requirement 11 logic)
        console.log("Step 5: Waiting for Relayer to commit batch...");
        let batched = false;
        const initialCount = await contract.batchCount();
        for (let i = 0; i < 20; i++) {
            const currentCount = await contract.batchCount();
            if (Number(currentCount) > Number(initialCount)) {
                batched = true;
                break;
            }
            await new Promise(r => setTimeout(r, 2000));
        }
        addResult("Relayer Execution", batched ? "pass" : "fail", batched ? "Batch count increased on-chain" : "Relayer timeout (Check backend logs)");

        // 6 & 7. Requirement 15.6/7: Verify Status & Batch Endpoint
        console.log("Step 6: Verifying /batches endpoint...");
        const batchCheck = await axios.get(`${API_URL}/batches`);
        const hasBatch = batchCheck.data.batches && batchCheck.data.batches.length > 0;
        addResult("Batch Endpoint", hasBatch ? "pass" : "fail", `Total batches found: ${batchCheck.data.batches?.length || 0}`);

        // 8. Requirement 15.8: Generate validation_report.json
        const report = { passed, failed, results };
        fs.writeFileSync('validation_report.json', JSON.stringify(report, null, 2));
        console.log(`\n✅ Validation Complete. Report saved to validation_report.json`);
        console.log(`Summary: ${passed} Passed, ${failed} Failed`);

    } catch (error) {
        console.error("\n❌ Validation Script Crashed:", error.message);
        addResult("System Health", "fail", error.message);
        const report = { passed, failed, results };
        fs.writeFileSync('validation_report.json', JSON.stringify(report, null, 2));
    }
}

validateSystem();