/**
 * Tests for Flow signing utility functions
 */

import {
  hashMessage,
  signMessage,
  verifySignature,
  signUserMessage,
  verifyUserMessage,
  generateKeyPair,
  getHashAlgorithmCode,
  getSignatureAlgorithmCode,
} from '../../nodes/Flow/utils/signingUtils';
import type { FlowCredentials } from '../../nodes/Flow/types';

describe('Signing Utils', () => {
  describe('hashMessage', () => {
    it('should hash message with SHA3-256', () => {
      const message = Buffer.from('test message');
      const hash = hashMessage(message, 'SHA3_256');
      expect(hash).toBeInstanceOf(Buffer);
      expect(hash.length).toBe(32);
    });

    it('should hash message with SHA2-256', () => {
      const message = Buffer.from('test message');
      const hash = hashMessage(message, 'SHA2_256');
      expect(hash).toBeInstanceOf(Buffer);
      expect(hash.length).toBe(32);
    });

    it('should produce different hashes for different algorithms', () => {
      const message = Buffer.from('test message');
      const sha3Hash = hashMessage(message, 'SHA3_256');
      const sha2Hash = hashMessage(message, 'SHA2_256');
      expect(sha3Hash.toString('hex')).not.toBe(sha2Hash.toString('hex'));
    });

    it('should produce consistent hashes', () => {
      const message = Buffer.from('test message');
      const hash1 = hashMessage(message, 'SHA3_256');
      const hash2 = hashMessage(message, 'SHA3_256');
      expect(hash1.toString('hex')).toBe(hash2.toString('hex'));
    });
  });

  describe('generateKeyPair', () => {
    it('should generate valid P-256 key pair', () => {
      const keyPair = generateKeyPair('ECDSA_P256');
      expect(keyPair.privateKey).toBeDefined();
      expect(keyPair.publicKey).toBeDefined();
      expect(typeof keyPair.privateKey).toBe('string');
      expect(typeof keyPair.publicKey).toBe('string');
    });

    it('should generate valid secp256k1 key pair', () => {
      const keyPair = generateKeyPair('ECDSA_secp256k1');
      expect(keyPair.privateKey).toBeDefined();
      expect(keyPair.publicKey).toBeDefined();
    });

    it('should generate different key pairs each time', () => {
      const keyPair1 = generateKeyPair('ECDSA_P256');
      const keyPair2 = generateKeyPair('ECDSA_P256');
      expect(keyPair1.privateKey).not.toBe(keyPair2.privateKey);
      expect(keyPair1.publicKey).not.toBe(keyPair2.publicKey);
    });
  });

  describe('signMessage and verifySignature', () => {
    it('should sign and verify with P-256', () => {
      const keyPair = generateKeyPair('ECDSA_P256');
      const message = Buffer.from('test message');
      
      const signature = signMessage(message, keyPair.privateKey, 'SHA3_256', 'ECDSA_P256');
      expect(signature).toBeDefined();
      expect(typeof signature).toBe('string');
      
      const isValid = verifySignature(message, signature, keyPair.publicKey, 'SHA3_256', 'ECDSA_P256');
      expect(isValid).toBe(true);
    });

    it('should sign and verify with secp256k1', () => {
      const keyPair = generateKeyPair('ECDSA_secp256k1');
      const message = Buffer.from('test message');
      
      const signature = signMessage(message, keyPair.privateKey, 'SHA3_256', 'ECDSA_secp256k1');
      const isValid = verifySignature(message, signature, keyPair.publicKey, 'SHA3_256', 'ECDSA_secp256k1');
      expect(isValid).toBe(true);
    });

    it('should reject invalid signature', () => {
      const keyPair = generateKeyPair('ECDSA_P256');
      const message = Buffer.from('test message');
      
      const signature = signMessage(message, keyPair.privateKey, 'SHA3_256', 'ECDSA_P256');
      const isValid = verifySignature(Buffer.from('different message'), signature, keyPair.publicKey, 'SHA3_256', 'ECDSA_P256');
      expect(isValid).toBe(false);
    });

    it('should reject with wrong public key', () => {
      const keyPair1 = generateKeyPair('ECDSA_P256');
      const keyPair2 = generateKeyPair('ECDSA_P256');
      const message = Buffer.from('test message');
      
      const signature = signMessage(message, keyPair1.privateKey, 'SHA3_256', 'ECDSA_P256');
      const isValid = verifySignature(message, signature, keyPair2.publicKey, 'SHA3_256', 'ECDSA_P256');
      expect(isValid).toBe(false);
    });
  });

  describe('signUserMessage and verifyUserMessage', () => {
    const mockCredentials: FlowCredentials = {
      network: 'mainnet',
      accountAddress: '0x1654653399040a61',
      privateKey: generateKeyPair('ECDSA_P256').privateKey,
      keyIndex: 0,
      hashAlgorithm: 'SHA3_256',
      signatureAlgorithm: 'ECDSA_P256',
    };

    it('should sign user message', () => {
      const message = 'Hello, Flow!';
      const signature = signUserMessage(message, mockCredentials);
      expect(signature).toBeDefined();
      expect(typeof signature).toBe('string');
    });

    it('should verify valid user message signature', () => {
      const keyPair = generateKeyPair('ECDSA_P256');
      const credentials: FlowCredentials = {
        network: 'mainnet',
        accountAddress: '0x1654653399040a61',
        privateKey: keyPair.privateKey,
        keyIndex: 0,
        hashAlgorithm: 'SHA3_256',
        signatureAlgorithm: 'ECDSA_P256',
      };
      
      const message = 'Hello, Flow!';
      const signature = signUserMessage(message, credentials);
      const isValid = verifyUserMessage(message, signature, keyPair.publicKey, 'SHA3_256', 'ECDSA_P256');
      expect(isValid).toBe(true);
    });

    it('should reject invalid user message signature', () => {
      const keyPair = generateKeyPair('ECDSA_P256');
      const credentials: FlowCredentials = {
        network: 'mainnet',
        accountAddress: '0x1654653399040a61',
        privateKey: keyPair.privateKey,
        keyIndex: 0,
        hashAlgorithm: 'SHA3_256',
        signatureAlgorithm: 'ECDSA_P256',
      };
      
      const message = 'Hello, Flow!';
      const signature = signUserMessage(message, credentials);
      const isValid = verifyUserMessage('Different message', signature, keyPair.publicKey, 'SHA3_256', 'ECDSA_P256');
      expect(isValid).toBe(false);
    });
  });

  describe('getHashAlgorithmCode', () => {
    it('should return correct code for SHA3-256', () => {
      expect(getHashAlgorithmCode('SHA3_256')).toBe(1);
    });

    it('should return correct code for SHA2-256', () => {
      expect(getHashAlgorithmCode('SHA2_256')).toBe(2);
    });

    it('should return default for unknown algorithm', () => {
      expect(getHashAlgorithmCode('UNKNOWN')).toBe(1);
    });
  });

  describe('getSignatureAlgorithmCode', () => {
    it('should return correct code for ECDSA_P256', () => {
      expect(getSignatureAlgorithmCode('ECDSA_P256')).toBe(2);
    });

    it('should return correct code for ECDSA_secp256k1', () => {
      expect(getSignatureAlgorithmCode('ECDSA_secp256k1')).toBe(3);
    });

    it('should return default for unknown algorithm', () => {
      expect(getSignatureAlgorithmCode('UNKNOWN')).toBe(2);
    });
  });
});
