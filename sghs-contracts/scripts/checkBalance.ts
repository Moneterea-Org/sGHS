import { ethers } from "hardhat";

async function main() {
    const [deployer, masterMinter] = await ethers.getSigners();
    const balance = await ethers.provider.getBalance(deployer.address);

    console.log("Deployer address:", deployer.address);
    console.log("Deployer balance:", ethers.formatEther(balance), "ETH");

    console.log("\nMaster Minter address:", masterMinter.address);
    const masterMinterBalance = await ethers.provider.getBalance(masterMinter.address);
    console.log("Master Minter balance:", ethers.formatEther(masterMinterBalance), "ETH");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
