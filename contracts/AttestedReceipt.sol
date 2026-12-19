// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

/// @title AttestedReceipt
/// @notice Records an attester's assertion that a shielded ZEC payment
/// settled an invoice. This contract does NOT verify the ZEC payment:
/// shielded memo contents are encrypted and Halo2/Groth16 verification
/// is out of EVM scope. Verification happens off-chain by scanning with
/// the seller's viewing key (see verify script); this registry makes the
/// attestation immutable, timestamped, and unique per invoice.
contract AttestedReceipt {
    struct Receipt {
        bytes32 invoiceHash;
        bytes32 zecTxid;
        address seller;
        uint64 paidAt;
        address attester;
    }

    address public owner;
    mapping(address => bool) public isAttester;
    mapping(bytes32 => Receipt) private _receipts;
    mapping(bytes32 => bool) public invoiceRecorded;
    mapping(bytes32 => bool) public txidRecorded;

    event ReceiptRecorded(
        bytes32 indexed invoiceHash,
        bytes32 indexed zecTxid,
        address indexed seller,
        uint64 paidAt,
        address attester
    );
    event AttesterSet(address indexed attester, bool allowed);

    error NotOwner();
    error NotAttester();
    error DuplicateInvoice();
    error DuplicateTxid();
    error ZeroHash();
    error ZeroSeller();

    constructor() {
        owner = msg.sender;
        isAttester[msg.sender] = true;
        emit AttesterSet(msg.sender, true);
    }

    function setAttester(address attester, bool allowed) external {
        if (msg.sender != owner) revert NotOwner();
        isAttester[attester] = allowed;
        emit AttesterSet(attester, allowed);
    }

    function recordReceipt(
        bytes32 invoiceHash,
        bytes32 zecTxid,
        address seller,
        uint64 paidAt
    ) external {
        if (!isAttester[msg.sender]) revert NotAttester();
        if (invoiceHash == bytes32(0) || zecTxid == bytes32(0)) revert ZeroHash();
        if (seller == address(0)) revert ZeroSeller();
        if (invoiceRecorded[invoiceHash]) revert DuplicateInvoice();
        if (txidRecorded[zecTxid]) revert DuplicateTxid();

        invoiceRecorded[invoiceHash] = true;
        txidRecorded[zecTxid] = true;
        _receipts[invoiceHash] = Receipt({
            invoiceHash: invoiceHash,
            zecTxid: zecTxid,
            seller: seller,
            paidAt: paidAt,
            attester: msg.sender
        });
        emit ReceiptRecorded(invoiceHash, zecTxid, seller, paidAt, msg.sender);
    }

    function getReceipt(bytes32 invoiceHash) external view returns (Receipt memory) {
        return _receipts[invoiceHash];
    }
}
