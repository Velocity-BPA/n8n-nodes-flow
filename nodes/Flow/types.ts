/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

import { IDataObject } from 'n8n-workflow';

// Account Types
export interface FlowAccount {
  address: string;
  balance: string;
  keys: FlowAccountKey[];
  contracts: Record<string, string>;
  _expandable?: {
    keys?: string;
    contracts?: string;
  };
  _links?: {
    _self?: string;
  };
}

export interface FlowAccountKey {
  index: string;
  public_key: string;
  signing_algorithm: string;
  hashing_algorithm: string;
  sequence_number: string;
  weight: string;
  revoked: boolean;
}

export interface FlowStorageInfo {
  used: string;
  capacity: string;
}

// Block Types
export interface FlowBlock {
  header: FlowBlockHeader;
  payload: FlowBlockPayload;
  execution_result?: FlowExecutionResult;
  _expandable?: {
    payload?: string;
    execution_result?: string;
  };
  _links?: {
    _self?: string;
  };
}

export interface FlowBlockHeader {
  id: string;
  parent_id: string;
  height: string;
  timestamp: string;
  parent_voter_signature: string;
}

export interface FlowBlockPayload {
  collection_guarantees: FlowCollectionGuarantee[];
  block_seals: FlowBlockSeal[];
}

export interface FlowCollectionGuarantee {
  collection_id: string;
  signer_ids: string[];
  signature: string;
}

export interface FlowBlockSeal {
  block_id: string;
  result_id: string;
  final_state: string;
  aggregated_approval_signatures: FlowAggregatedSignature[];
}

export interface FlowAggregatedSignature {
  verifier_signatures: string[];
  signer_ids: string[];
}

export interface FlowExecutionResult {
  id: string;
  block_id: string;
  events: FlowEvent[];
  chunks: FlowChunk[];
  previous_result_id: string;
  _links?: {
    _self?: string;
  };
}

export interface FlowChunk {
  block_id: string;
  collection_index: string;
  start_state: string;
  end_state: string;
  event_collection: string;
  index: string;
  number_of_transactions: string;
  total_computation_used: string;
}

// Transaction Types
export interface FlowTransaction {
  id: string;
  script: string;
  arguments: string[];
  reference_block_id: string;
  gas_limit: string;
  payer: string;
  proposal_key: FlowProposalKey;
  authorizers: string[];
  payload_signatures: FlowTransactionSignature[];
  envelope_signatures: FlowTransactionSignature[];
  _expandable?: {
    result?: string;
  };
  _links?: {
    _self?: string;
  };
}

export interface FlowProposalKey {
  address: string;
  key_index: string;
  sequence_number: string;
}

export interface FlowTransactionSignature {
  address: string;
  key_index: string;
  signature: string;
}

export interface FlowTransactionResult {
  block_id: string;
  block_height: string;
  execution: string;
  status: string;
  status_code: number;
  error_message: string;
  computation_used: string;
  events: FlowEvent[];
  _links?: {
    _self?: string;
  };
}

export type FlowTransactionStatus = 
  | 'Pending'
  | 'Finalized'
  | 'Executed'
  | 'Sealed'
  | 'Expired';

// Event Types
export interface FlowEvent {
  type: string;
  transaction_id: string;
  transaction_index: string;
  event_index: string;
  payload: string;
}

export interface FlowEventResult {
  block_id: string;
  block_height: string;
  block_timestamp: string;
  events: FlowEvent[];
  _links?: {
    _self?: string;
  };
}

// Collection Types
export interface FlowCollection {
  id: string;
  transactions: FlowTransaction[];
  _expandable?: {
    transactions?: string;
  };
  _links?: {
    _self?: string;
  };
}

// Script Types
export interface FlowScriptResult {
  value: string;
}

// Network Types
export interface FlowNetworkParameters {
  chain_id: string;
}

// Staking Types
export interface FlowStakingInfo {
  id: string;
  role: string;
  networking_address: string;
  networking_key: string;
  staking_key: string;
  tokens_staked: string;
  tokens_committed: string;
  tokens_unstaking: string;
  tokens_unstaked: string;
  tokens_rewarded: string;
}

export interface FlowEpochInfo {
  counter: string;
  current_epoch_phase: string;
  final_view: string;
  first_view: string;
}

export interface FlowNodeInfo {
  id: string;
  role: string;
  address: string;
  stake: string;
}

// NFT Types
export interface FlowNFTMetadata {
  id: string;
  name: string;
  description: string;
  image: string;
  external_url?: string;
  attributes?: FlowNFTAttribute[];
  collection?: FlowNFTCollection;
}

export interface FlowNFTAttribute {
  trait_type: string;
  value: string | number;
  display_type?: string;
}

export interface FlowNFTCollection {
  name: string;
  description: string;
  external_url?: string;
  banner_image?: string;
  square_image?: string;
}

// NBA Top Shot Types
export interface TopShotMoment {
  id: string;
  playId: string;
  serialNumber: string;
  setId: string;
  player: string;
  team: string;
  playCategory: string;
  playType: string;
  dateOfMoment: string;
  tier: string;
}

export interface TopShotSet {
  id: string;
  name: string;
  seriesNumber: string;
  plays: string[];
}

// Cadence Types
export interface CadenceValue {
  type: string;
  value: CadenceValueType;
}

export type CadenceValueType =
  | string
  | number
  | boolean
  | null
  | CadenceValue
  | CadenceValue[]
  | CadenceCompositeValue
  | CadenceDictionaryValue
  | CadencePathValue
  | CadenceTypeValue;

export interface CadenceCompositeValue {
  id: string;
  fields: CadenceField[];
}

export interface CadenceField {
  name: string;
  value: CadenceValue;
}

export interface CadenceDictionaryValue {
  key: CadenceValue;
  value: CadenceValue;
}

export interface CadencePathValue {
  domain: string;
  identifier: string;
}

export interface CadenceTypeValue {
  staticType: string;
}

// API Response Types
export interface FlowApiResponse<T = IDataObject> {
  data: T;
  status: number;
}

export interface FlowApiError {
  code: number;
  message: string;
}

// Request Types
export interface FlowTransactionRequest {
  script: string;
  arguments: string[];
  reference_block_id: string;
  gas_limit: string;
  payer: string;
  proposal_key: FlowProposalKey;
  authorizers: string[];
  payload_signatures: FlowTransactionSignature[];
  envelope_signatures: FlowTransactionSignature[];
}

export interface FlowScriptRequest {
  script: string;
  arguments: string[];
}

// Utility Types
export interface FlowSignature {
  signature: string;
  address: string;
  keyIndex: number;
}

export interface FlowCredentials {
  network: 'mainnet' | 'testnet' | 'custom';
  accessNodeEndpoint?: string;
  accountAddress: string;
  privateKey: string;
  keyIndex: number;
  hashAlgorithm: 'SHA3_256' | 'SHA2_256';
  signatureAlgorithm: 'ECDSA_P256' | 'ECDSA_secp256k1';
}
