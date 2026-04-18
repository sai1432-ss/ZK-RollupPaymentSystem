ZK-Rollup Payment System
This project is a decentralized Layer 2 (L2) payment system built with Ethereum (Solidity), Node.js, PostgreSQL, and Flutter. It utilizes a ZK-Rollup architecture where transactions are batched, hashed, and committed to a Layer 1 (L1) smart contract.

🚀 Getting Started: Step-by-Step
1. Prerequisites
Ensure you have the following installed on your host machine:

Docker & Docker Compose

Node.js (v20+)

Git

2. Clone and Setup
Clone the repository and install the root dependencies required for the validation scripts.

Bash
# Clone the repository
git clone https://github.com/sai1432-ss/ZK-RollupPaymentSystem
cd ZK-RollupPaymentSystem

# Install root dependencies
npm install
3. Environment Configuration
Create a .env file in the project root based on the template. This file is required for both the Docker containers and your local validation scripts.

Bash
cp .env.example .env
Key Variables in .env:

DB_NAME=zkrollup: Must match the POSTGRES_DB in docker-compose.

API_PORT=4000: The port where the backend service is exposed.

RPC_URL=http://localhost:8545: The endpoint for the local Hardhat node.

4. Orchestration with Docker
The entire stack is orchestrated using a single command. This handles the blockchain node, database initialization, contract deployment, and service startup.

Bash
# Start all services (Hardhat, Postgres, Backend, Flutter)
docker-compose up --build
What happens during this process?

Hardhat: Starts a local Ethereum node at localhost:8545.

Postgres: Initializes the zkrollup database.

Deployer: A one-off task that compiles and deploys the ZKRollupPayments contract, then saves the address to deployments/addresses.json.

Backend: Runs Requirement 8 database migrations and starts the API/Relayer/Indexer.

Flutter: Builds the web dashboard and serves it at localhost:8080.

5. Verifying the Services
Once Docker shows all services are running, verify the backend is healthy:

Bash
# In a new terminal, check the Rollup state
curl http://localhost:4000/api/state
Success Response: You should see currentStateRoot, batchCount: 0, and the contractAddress.

6. Automated System Validation
Run the End-to-End (E2E) validation script to confirm the system meets all 17 requirements. This script simulates a user deposit, submits valid/invalid intents, and verifies the relayer's batching logic.

Bash
# Ensure "type": "module" is in your root package.json
node scripts/validate.js
Check the Report:
Upon completion, a validation_report.json file is generated in the root directory. Verify that the failed count is 0.

🛠 Project Structure
/contracts: Solidity smart contracts for L1 settlement.

/backend: Node.js Express API, Indexer (event listener), and Relayer (batch producer).

/frontend: Flutter Web application for the user dashboard.

/scripts: Deployment and E2E validation scripts.

/deployments: Shared volume containing addresses.json.

🖥 User Interface (Flutter Web)
Access the dashboard at http://localhost:8080.

Features:

Dashboard: View the current L1 State Root and batch count.

Send: Submit L2 payment intents.

History: Track intent status from pending to batched.

Batch Explorer: Inspect L1 transaction hashes for committed batches.