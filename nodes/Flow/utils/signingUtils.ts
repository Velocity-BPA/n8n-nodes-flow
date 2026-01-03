/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

import { ec as EC } from 'elliptic';
import { SHA3 } from 'sha3';
import * as crypto from 'crypto';
import {
  FlowTransaction,
  FlowTransactionSignature,
  FlowCredentials,
} from '../types';
import { HASH_ALGORITHMS, SIGNATURE_ALGORITHMS } from '../constants/constants';

// Initialize elliptic curves
const p256 = new EC('p256');
const secp256k1 = new EC('secp256k1');

/**
 * Get the elliptic curve based on algorithm
 */
function getCurve(algorithm: string): EC {
  return algorithm === 'ECDSA_secp256k1' ? secp256k1 : p256;
}

/**
 * Hash message using the specified algorithm
 */
export function hashMessage(message: Buffer, algorithm: string): Buffer {
  if (algorithm === 'SHA2_256') {
    return crypto.createHash('sha256').update(message).digest();
  }
  // Default to SHA3-256
  const sha3 = new SHA3(256);
  sha3.update(message);
  return Buffer.from(sha3.digest('hex'), 'hex');
}

/**
 * Sign a message with a private key
 */
export function signMessage(
  message: Buffer,
  privateKey: string,
  hashAlgorithm: string,
  signatureAlgorithm: string,
): string {
  const hash = hashMessage(message, hashAlgorithm);
  const curve = getCurve(signatureAlgorithm);
  
  // Remove 0x prefix if present
  const cleanPrivateKey = privateKey.replace(/^0x/, '');
  const keyPair = curve.keyFromPrivate(cleanPrivateKey, 'hex');
  
  const signature = keyPair.sign(hash);
  
  // Combine r and s into a single signature
  const r = signature.r.toArrayLike(Buffer, 'be', 32);
  const s = signature.s.toArrayLike(Buffer, 'be', 32);
  
  return Buffer.concat([r, s]).toString('hex');
}

/**
 * Verify a signature
 */
export function verifySignature(
  message: Buffer,
  signature: string,
  publicKey: string,
  hashAlgorithm: string,
  signatureAlgorithm: string,
): boolean {
  try {
    const hash = hashMessage(message, hashAlgorithm);
    const curve = getCurve(signatureAlgorithm);
    
    // Parse signature
    const sigBuffer = Buffer.from(signature, 'hex');
    const r = sigBuffer.slice(0, 32);
    const s = sigBuffer.slice(32, 64);
    
    // Parse public key
    const cleanPublicKey = publicKey.replace(/^0x/, '');
    const key = curve.keyFromPublic(cleanPublicKey, 'hex');
    
    return key.verify(hash, { r, s });
  } catch {
    return false;
  }
}

/**
 * Build the domain tag for transaction signing
 */
function buildDomainTag(tag: string): Buffer {
  const tagBuffer = Buffer.from(tag, 'utf-8');
  // Pad to 32 bytes
  const padded = Buffer.alloc(32);
  tagBuffer.copy(padded, 32 - tagBuffer.length);
  return padded;
}

/**
 * Encode transaction payload for signing
 */
export function encodeTransactionPayload(tx: Partial<FlowTransaction>): Buffer {
  // RLP encode the transaction payload
  const payload = [
    tx.script || '',
    tx.arguments || [],
    tx.reference_block_id || '',
    tx.gas_limit || '9999',
    tx.proposal_key?.address || '',
    tx.proposal_key?.key_index || '0',
    tx.proposal_key?.sequence_number || '0',
    tx.payer || '',
    tx.authorizers || [],
  ];
  
  return Buffer.from(JSON.stringify(payload), 'utf-8');
}

/**
 * Encode transaction envelope for signing
 */
export function encodeTransactionEnvelope(
  tx: Partial<FlowTransaction>,
  payloadSignatures: FlowTransactionSignature[],
): Buffer {
  const payload = encodeTransactionPayload(tx);
  const signatures = payloadSignatures.map((sig) => [
    sig.address,
    sig.key_index,
    sig.signature,
  ]);
  
  const envelope = [payload.toString('hex'), signatures];
  return Buffer.from(JSON.stringify(envelope), 'utf-8');
}

/**
 * Sign a transaction payload
 */
export function signTransactionPayload(
  tx: Partial<FlowTransaction>,
  credentials: FlowCredentials,
): FlowTransactionSignature {
  const domainTag = buildDomainTag('FLOW-V0.0-transaction');
  const payload = encodeTransactionPayload(tx);
  const message = Buffer.concat([domainTag, payload]);
  
  const signature = signMessage(
    message,
    credentials.privateKey,
    credentials.hashAlgorithm,
    credentials.signatureAlgorithm,
  );
  
  return {
    address: credentials.accountAddress,
    key_index: String(credentials.keyIndex),
    signature,
  };
}

/**
 * Sign a transaction envelope
 */
export function signTransactionEnvelope(
  tx: Partial<FlowTransaction>,
  payloadSignatures: FlowTransactionSignature[],
  credentials: FlowCredentials,
): FlowTransactionSignature {
  const domainTag = buildDomainTag('FLOW-V0.0-transaction');
  const envelope = encodeTransactionEnvelope(tx, payloadSignatures);
  const message = Buffer.concat([domainTag, envelope]);
  
  const signature = signMessage(
    message,
    credentials.privateKey,
    credentials.hashAlgorithm,
    credentials.signatureAlgorithm,
  );
  
  return {
    address: credentials.accountAddress,
    key_index: String(credentials.keyIndex),
    signature,
  };
}

/**
 * Sign an arbitrary message with user domain tag
 */
export function signUserMessage(
  message: string,
  credentials: FlowCredentials,
): string {
  const domainTag = buildDomainTag('FLOW-V0.0-user');
  const messageBuffer = Buffer.from(message, 'utf-8');
  const taggedMessage = Buffer.concat([domainTag, messageBuffer]);
  
  return signMessage(
    taggedMessage,
    credentials.privateKey,
    credentials.hashAlgorithm,
    credentials.signatureAlgorithm,
  );
}

/**
 * Verify a user message signature
 */
export function verifyUserMessage(
  message: string,
  signature: string,
  publicKey: string,
  hashAlgorithm: string = 'SHA3_256',
  signatureAlgorithm: string = 'ECDSA_P256',
): boolean {
  const domainTag = buildDomainTag('FLOW-V0.0-user');
  const messageBuffer = Buffer.from(message, 'utf-8');
  const taggedMessage = Buffer.concat([domainTag, messageBuffer]);
  
  return verifySignature(
    taggedMessage,
    signature,
    publicKey,
    hashAlgorithm,
    signatureAlgorithm,
  );
}

/**
 * Get hash algorithm code
 */
export function getHashAlgorithmCode(algorithm: string): number {
  return HASH_ALGORITHMS[algorithm as keyof typeof HASH_ALGORITHMS] || 1;
}

/**
 * Get signature algorithm code
 */
export function getSignatureAlgorithmCode(algorithm: string): number {
  return SIGNATURE_ALGORITHMS[algorithm as keyof typeof SIGNATURE_ALGORITHMS] || 2;
}

/**
 * Generate a new key pair
 */
export function generateKeyPair(signatureAlgorithm: string = 'ECDSA_P256'): {
  privateKey: string;
  publicKey: string;
} {
  const curve = getCurve(signatureAlgorithm);
  const keyPair = curve.genKeyPair();
  
  return {
    privateKey: keyPair.getPrivate('hex'),
    publicKey: keyPair.getPublic(true, 'hex'),
  };
}
