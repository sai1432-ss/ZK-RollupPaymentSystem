const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  // 1. Deploy StubZKVerifier
  const StubVerifier = await hre.ethers.getContractFactory("StubZKVerifier");
  const verifier = await StubVerifier.deploy();
  await verifier.waitForDeployment();
  const verifierAddress = await verifier.getAddress();

  // 2. Deploy ZKRollupPayments
  const initialStateRoot = hre.ethers.ZeroHash;
  const ZKRollup = await hre.ethers.getContractFactory("ZKRollupPayments");
  const rollup = await ZKRollup.deploy(verifierAddress, initialStateRoot);
  await rollup.waitForDeployment();
  const rollupAddress = await rollup.getAddress();

  // 3. Create JSON following the EXACT required schema
  const deploymentsDir = path.join(__dirname, "..", "deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir);
  }

  const output = {
    network: "localhost",
    chainId: 31337,
    rpcUrl: process.env.RPC_URL || "http://hardhat:8545", // Required by schema
    ZKRollupPayments: rollupAddress,                    // Required key name
    StubZKVerifier: verifierAddress,                    // Required key name
    deployedAt: new Date().toISOString()                // Required ISO 8601 format
  };

  fs.writeFileSync(
    path.join(deploymentsDir, "addresses.json"),
    JSON.stringify(output, null, 2)
  );

  console.log("✅ Deployment successful. Schema-compliant JSON saved.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});