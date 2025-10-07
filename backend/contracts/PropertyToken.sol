// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract PropertyToken is ERC20, Ownable {
    constructor(address initialOwner) ERC20("Real Estate Token", "RET") Ownable(initialOwner) {}

    /**
     * Creates new tokens and assigns them to an account.
     * Only the contract owner (the tokenization contract) can call this function..
     */
    function mint(address to, uint256 amount) public onlyOwner {
        _mint(to, amount);
    }
}