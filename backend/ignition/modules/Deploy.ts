import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { ethers } from "hardhat";

// Property Data
const FUNDING_GOAL_USD = 850000;

const DeployModule = buildModule("DeployModule", (m) => {
  const initialOwner = m.getAccount(0);

  // 1. Deploys the ERC20 Token contract, giving initial ownership to the deployer.
  const propertyToken = m.contract("PropertyToken", [initialOwner]);

  // 2. Deploys the Tokenization contract, passing the token address and the funding goal.
  const tokenizationContract = m.contract("RealEstateTokenization", [
    propertyToken,
    FUNDING_GOAL_USD,
  ]);

  // 3. Transfers ownership of the Token contract to the Tokenization contract.
  // This way, only the Tokenization contract can create (mint) new tokens.
  m.call(propertyToken, "transferOwnership", [tokenizationContract]);
  
  return { propertyToken, tokenizationContract };
});

export default DeployModule;