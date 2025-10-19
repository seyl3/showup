// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable2Step, Ownable} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import "fhevm/library-solidity/lib/FHE.sol";
import {CoprocessorSetup} from "fhevm/library-solidity/examples/CoprocessorSetup.sol";

/**
 * @title ConfidentialShowUpToken
 * @notice Confidential ERC20-like token using Zama's FHE for encrypted balances
 * @dev Based on Zama's EncryptedERC20.sol with added testing features
 *      All balances and allowances are encrypted (euint64)
 */
contract ConfidentialShowUpToken is Ownable2Step {

    // ============ Events ============

    event Transfer(address indexed from, address indexed to);
    event Approval(address indexed owner, address indexed spender);
    event Mint(address indexed to, uint64 amount);

    // ============ State Variables ============

    uint64 private _totalSupply;
    string private _name;
    string private _symbol;
    uint8 public constant decimals = 18;

    /// @dev Encrypted balances for each address
    mapping(address => euint64) internal balances;

    /// @dev Encrypted allowances: owner => spender => amount
    mapping(address => mapping(address => euint64)) internal allowances;

    // ============ Constructor ============

    constructor(string memory name_, string memory symbol_) Ownable(msg.sender) {
        FHE.setCoprocessor(CoprocessorSetup.defaultConfig());
        _name = name_;
        _symbol = symbol_;
    }

    // ============ View Functions ============

    function name() public view virtual returns (string memory) {
        return _name;
    }

    function symbol() public view virtual returns (string memory) {
        return _symbol;
    }

    function totalSupply() public view virtual returns (uint64) {
        return _totalSupply;
    }

    /// @notice Get encrypted balance of an address
    function balanceOf(address wallet) public view virtual returns (euint64) {
        return balances[wallet];
    }

    /// @notice Get encrypted allowance
    function allowance(address owner, address spender) public view virtual returns (euint64) {
        return _allowance(owner, spender);
    }

    // ============ Mint Functions (TESTING) ============

    /// @notice Mint tokens with plaintext amount (TESTING ONLY!)
    function mint(uint64 mintedAmount) public virtual onlyOwner {
        balances[owner()] = FHE.add(balances[owner()], mintedAmount);
        FHE.allowThis(balances[owner()]);
        FHE.allow(balances[owner()], owner());
        _totalSupply = _totalSupply + mintedAmount;
        emit Mint(owner(), mintedAmount);
    }

    /// @notice Mint tokens to specific address (TESTING ONLY!)
    function mintTokens(address to, uint64 amount) public virtual onlyOwner {
        balances[to] = FHE.add(balances[to], amount);
        FHE.allowThis(balances[to]);
        FHE.allow(balances[to], to);
        _totalSupply = _totalSupply + amount;
        emit Mint(to, amount);
    }

    // ============ Transfer Functions ============

    /// @notice Transfer with external encrypted input
    function transfer(
        address to,
        externalEuint64 encryptedAmount,
        bytes calldata inputProof
    ) public virtual returns (bool) {
        transfer(to, FHE.fromExternal(encryptedAmount, inputProof));
        return true;
    }

    /// @notice Transfer with already-encrypted amount
    function transfer(address to, euint64 amount) public virtual returns (bool) {
        require(FHE.isSenderAllowed(amount), "Sender not allowed");
        ebool canTransfer = FHE.le(amount, balances[msg.sender]);
        _transfer(msg.sender, to, amount, canTransfer);
        return true;
    }

    /// @notice TransferFrom with external encrypted input
    function transferFrom(
        address from,
        address to,
        externalEuint64 encryptedAmount,
        bytes calldata inputProof
    ) public virtual returns (bool) {
        transferFrom(from, to, FHE.fromExternal(encryptedAmount, inputProof));
        return true;
    }

    /// @notice TransferFrom with already-encrypted amount
    function transferFrom(address from, address to, euint64 amount) public virtual returns (bool) {
        require(FHE.isSenderAllowed(amount), "Sender not allowed");
        address spender = msg.sender;
        ebool isTransferable = _updateAllowance(from, spender, amount);
        _transfer(from, to, amount, isTransferable);
        return true;
    }

    // ============ Approval Functions ============

    /// @notice Approve with external encrypted input
    function approve(
        address spender,
        externalEuint64 encryptedAmount,
        bytes calldata inputProof
    ) public virtual returns (bool) {
        approve(spender, FHE.fromExternal(encryptedAmount, inputProof));
        return true;
    }

    /// @notice Approve with already-encrypted amount
    function approve(address spender, euint64 amount) public virtual returns (bool) {
        require(FHE.isSenderAllowed(amount), "Sender not allowed");
        address owner = msg.sender;
        _approve(owner, spender, amount);
        emit Approval(owner, spender);
        return true;
    }

    // ============ Internal Functions ============

    function _approve(address owner, address spender, euint64 amount) internal virtual {
        allowances[owner][spender] = amount;
        FHE.allowThis(amount);
        FHE.allow(amount, owner);
        FHE.allow(amount, spender);
    }

    function _allowance(address owner, address spender) internal view virtual returns (euint64) {
        return allowances[owner][spender];
    }

    function _updateAllowance(address owner, address spender, euint64 amount) internal virtual returns (ebool) {
        euint64 currentAllowance = _allowance(owner, spender);
        ebool allowedTransfer = FHE.le(amount, currentAllowance);
        ebool canTransfer = FHE.le(amount, balances[owner]);
        ebool isTransferable = FHE.and(canTransfer, allowedTransfer);
        _approve(owner, spender, FHE.select(isTransferable, FHE.sub(currentAllowance, amount), currentAllowance));
        return isTransferable;
    }

    function _transfer(address from, address to, euint64 amount, ebool isTransferable) internal virtual {
        euint64 transferValue = FHE.select(isTransferable, amount, FHE.asEuint64(0));
        euint64 newBalanceTo = FHE.add(balances[to], transferValue);
        balances[to] = newBalanceTo;
        FHE.allowThis(newBalanceTo);
        FHE.allow(newBalanceTo, to);
        euint64 newBalanceFrom = FHE.sub(balances[from], transferValue);
        balances[from] = newBalanceFrom;
        FHE.allowThis(newBalanceFrom);
        FHE.allow(newBalanceFrom, from);
        emit Transfer(from, to);
    }
}
