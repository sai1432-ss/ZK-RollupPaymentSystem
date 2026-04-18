const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const addressesPath = path.join(__dirname, "..", "deployments", "addresses.json");
  const { rollup: rollupAddress } = JSON.parse(fs.readFileSync(addressesPath, 'utf8'));

  const [signer] = await hre.ethers.getSigners();
  const rollup = await hre.ethers.getContractAt("ZKRollupPayments", rollupAddress);

  console.log("🚀 Sending 1 ETH deposit...");
  const tx = await rollup.deposit({ value: hre.ethers.parseEther("1.0") });
  await tx.wait();
  console.log("✅ Deposit transaction confirmed!");
}

main().catch((error) => { console.error(error); process.exit(1); });