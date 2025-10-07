// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./PropertyToken.sol";

contract RealEstateTokenization {
    // --- State Variables ---
    PropertyToken public immutable token;
    address payable public owner;

    uint public fundingGoalInUsdCents; // Goal in USD cents to avoid decimals
    uint public totalRaisedInUsdCents;
    uint public tokenPriceInUsdCents = 1000; // $10.00
    
    // SIMPLIFIED PRICE ORACLE: 1 ETH = 2000 USD
    // In production, use Chainlink.
    uint public ethUsdPrice = 2000;

    bool public isFundingActive = true;

    // --- Events ---
    event TokensPurchased(address indexed buyer, uint usdCentsInvested, uint tokensIssued);
    event FundingGoalReached();

    // --- Modifiers ---
    modifier onlyOwner() {
        require(msg.sender == owner, "Only the owner can call this function");
        _;
    }

    constructor(address _tokenAddress, uint _fundingGoalInUsd) {
        owner = payable(msg.sender);
        token = PropertyToken(_tokenAddress);
        fundingGoalInUsdCents = _fundingGoalInUsd * 100;
    }

    /**
     * @dev Main function for investors to buy tokens.
     */
    function buyTokens() external payable {
        require(isFundingActive, "Funding is not active");

        // Calculate how many USD cents the sent ETH is worth
        // (msg.value * 10**18 * ethUsdPrice) / 10**18 -> msg.value * ethUsdPrice
        uint usdCentsInvested = (msg.value * ethUsdPrice * 100) / 1 ether;
        require(usdCentsInvested > 0, "Send a valid amount of ETH");

        // Calculate the amount of tokens to be issued
        uint tokensToIssue = usdCentsInvested / tokenPriceInUsdCents;
        require(tokensToIssue > 0, "Investment too low to issue one token");
        
        totalRaisedInUsdCents += usdCentsInvested;
        
        // Mint the tokens for the buyer
        token.mint(msg.sender, tokensToIssue);

        emit TokensPurchased(msg.sender, usdCentsInvested, tokensToIssue);

        if (totalRaisedInUsdCents >= fundingGoalInUsdCents) {
            isFundingActive = false;
            emit FundingGoalReached();
        }
    }

    /**
     * @dev Allows the owner to withdraw the funds after the funding period ends.
     */
    function withdrawFunds() external onlyOwner {
        require(!isFundingActive, "Funding is still active");
        (bool success, ) = owner.call{value: address(this).balance}("");
        require(success, "Failed to withdraw funds");
    }

    // --- View Functions ---
    function getEthAmountForUsd(uint usdAmount) public view returns (uint) {
        // Returns the required amount of WEI for a USD value
        return (usdAmount * 1 ether) / ethUsdPrice;
    }
}