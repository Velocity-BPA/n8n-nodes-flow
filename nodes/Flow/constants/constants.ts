/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

// API Endpoints
export const FLOW_MAINNET_API = 'https://rest-mainnet.onflow.org/v1';
export const FLOW_TESTNET_API = 'https://rest-testnet.onflow.org/v1';

export const FLOW_API_ENDPOINTS = {
  mainnet: FLOW_MAINNET_API,
  testnet: FLOW_TESTNET_API,
} as const;

// Contract Addresses by Network - exported as both names for compatibility
export const CONTRACT_ADDRESSES: Record<string, Record<string, string>> = {
  mainnet: {
    FungibleToken: '0xf233dcee88fe0abe',
    FlowToken: '0x1654653399040a61',
    NonFungibleToken: '0x1d7e57aa55817448',
    MetadataViews: '0x1d7e57aa55817448',
    FlowFees: '0xf919ee77447b7497',
    FlowServiceAccount: '0xe467b9dd11fa00df',
    FlowIDTableStaking: '0x8624b52f9ddcd04a',
    FlowEpoch: '0x8624b52f9ddcd04a',
    TopShot: '0x0b2a3299cc857e29',
    TopShotMarketV3: '0xc1e4f4f4c4257510',
  },
  testnet: {
    FungibleToken: '0x9a0766d93b6608b7',
    FlowToken: '0x7e60df042a9c0868',
    NonFungibleToken: '0x631e88ae7f1d7c20',
    MetadataViews: '0x631e88ae7f1d7c20',
    FlowFees: '0x912d5440f7e3769e',
    FlowServiceAccount: '0x8c5303eaa26202d6',
    FlowIDTableStaking: '0x9eca2b38b18b5dfe',
    FlowEpoch: '0x9eca2b38b18b5dfe',
    TopShot: '0x877931736ee77cff',
    TopShotMarketV3: '0x547f177b243b4d80',
  },
};

// Alias for compatibility
export const FLOW_CONTRACTS = CONTRACT_ADDRESSES;

// Event Types - both flat and network-specific for compatibility
export const FLOW_EVENT_TYPES_FLAT = {
  // Core Flow Events
  ACCOUNT_CREATED: 'flow.AccountCreated',
  ACCOUNT_KEY_ADDED: 'flow.AccountKeyAdded',
  ACCOUNT_KEY_REMOVED: 'flow.AccountKeyRemoved',
  ACCOUNT_CONTRACT_ADDED: 'flow.AccountContractAdded',
  ACCOUNT_CONTRACT_UPDATED: 'flow.AccountContractUpdated',
  ACCOUNT_CONTRACT_REMOVED: 'flow.AccountContractRemoved',
  
  // Token Events
  FLOW_TOKEN_DEPOSITED: 'A.1654653399040a61.FlowToken.TokensDeposited',
  FLOW_TOKEN_WITHDRAWN: 'A.1654653399040a61.FlowToken.TokensWithdrawn',
  
  // NFT Events
  NFT_DEPOSITED: 'Deposited',
  NFT_WITHDRAWN: 'Withdrawn',
  NFT_MINTED: 'Minted',
  
  // Staking Events
  TOKENS_STAKED: 'TokensStaked',
  TOKENS_UNSTAKED: 'TokensUnstaked',
  REWARDS_PAID: 'RewardsPaid',
  
  // Top Shot Events
  MOMENT_MINTED: 'A.0b2a3299cc857e29.TopShot.MomentMinted',
  MOMENT_DEPOSITED: 'A.0b2a3299cc857e29.TopShot.Deposit',
  MOMENT_WITHDRAWN: 'A.0b2a3299cc857e29.TopShot.Withdraw',
};

// Network-specific event types for trigger node
export const FLOW_EVENT_TYPES = {
  mainnet: {
    FLOW_DEPOSIT: 'A.1654653399040a61.FlowToken.TokensDeposited',
    FLOW_WITHDRAW: 'A.1654653399040a61.FlowToken.TokensWithdrawn',
    NFT_DEPOSIT: 'Deposited',
    NFT_WITHDRAW: 'Withdrawn',
    ...FLOW_EVENT_TYPES_FLAT,
  },
  testnet: {
    FLOW_DEPOSIT: 'A.7e60df042a9c0868.FlowToken.TokensDeposited',
    FLOW_WITHDRAW: 'A.7e60df042a9c0868.FlowToken.TokensWithdrawn',
    NFT_DEPOSIT: 'Deposited',
    NFT_WITHDRAW: 'Withdrawn',
    ...FLOW_EVENT_TYPES_FLAT,
  },
};

// Hash Algorithms
export const HASH_ALGORITHMS = {
  SHA3_256: 1,
  SHA2_256: 2,
  SHA3_384: 3,
  SHA2_384: 4,
} as const;

// Signature Algorithms
export const SIGNATURE_ALGORITHMS = {
  ECDSA_P256: 2,
  ECDSA_secp256k1: 3,
} as const;

// Node Roles
export const NODE_ROLES = {
  COLLECTION: 1,
  CONSENSUS: 2,
  EXECUTION: 3,
  VERIFICATION: 4,
  ACCESS: 5,
} as const;

// Transaction Status
export const TRANSACTION_STATUS = {
  UNKNOWN: 0,
  PENDING: 1,
  FINALIZED: 2,
  EXECUTED: 3,
  SEALED: 4,
  EXPIRED: 5,
} as const;

// Cadence Type Identifiers
export const CADENCE_TYPES = {
  VOID: 'Void',
  BOOL: 'Bool',
  STRING: 'String',
  ADDRESS: 'Address',
  INT: 'Int',
  INT8: 'Int8',
  INT16: 'Int16',
  INT32: 'Int32',
  INT64: 'Int64',
  INT128: 'Int128',
  INT256: 'Int256',
  UINT: 'UInt',
  UINT8: 'UInt8',
  UINT16: 'UInt16',
  UINT32: 'UInt32',
  UINT64: 'UInt64',
  UINT128: 'UInt128',
  UINT256: 'UInt256',
  WORD8: 'Word8',
  WORD16: 'Word16',
  WORD32: 'Word32',
  WORD64: 'Word64',
  FIX64: 'Fix64',
  UFIX64: 'UFix64',
  ARRAY: 'Array',
  DICTIONARY: 'Dictionary',
  STRUCT: 'Struct',
  RESOURCE: 'Resource',
  EVENT: 'Event',
  CONTRACT: 'Contract',
  ENUM: 'Enum',
  PATH: 'Path',
  TYPE: 'Type',
  CAPABILITY: 'Capability',
  OPTIONAL: 'Optional',
} as const;

// Default Gas Limit
export const DEFAULT_GAS_LIMIT = '9999';

// Licensing Notice (logged once per node load)
export const LICENSING_NOTICE = `[Velocity BPA Licensing Notice]

This n8n node is licensed under the Business Source License 1.1 (BSL 1.1).

Use of this node by for-profit organizations in production environments requires a commercial license from Velocity BPA.

For licensing information, visit https://velobpa.com/licensing or contact licensing@velobpa.com.`;

// Log licensing notice once
let licensingNoticeLogged = false;

export function logLicensingNotice(): void {
  if (!licensingNoticeLogged) {
    // Using console.warn as per licensing requirements
    console.warn(LICENSING_NOTICE);
    licensingNoticeLogged = true;
  }
}
