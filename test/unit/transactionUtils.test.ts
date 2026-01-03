/**
 * Tests for Flow transaction utility functions
 */

import {
  buildTransaction,
  signTransaction,
  buildAndSignTransaction,
  replaceImportAddresses,
  parseTransactionStatus,
  TRANSACTION_TEMPLATES,
} from '../../nodes/Flow/utils/transactionUtils';
import { generateKeyPair } from '../../nodes/Flow/utils/signingUtils';
import type { FlowCredentials } from '../../nodes/Flow/types';

describe('Transaction Utils', () => {
  const keyPair = generateKeyPair('ECDSA_P256');
  
  const mockCredentials: FlowCredentials = {
    network: 'mainnet',
    accountAddress: '0x1654653399040a61',
    privateKey: keyPair.privateKey,
    keyIndex: 0,
    hashAlgorithm: 'SHA3_256',
    signatureAlgorithm: 'ECDSA_P256',
  };

  const validOptions = {
    script: 'access(all) fun main() {}',
    referenceBlockId: 'abc123def456',
    proposerSequenceNumber: '0',
  };

  describe('buildTransaction', () => {
    it('should build a basic transaction', () => {
      const tx = buildTransaction(validOptions, mockCredentials);
      expect(tx).toBeDefined();
      expect(tx.script).toBeDefined();
      expect(tx.reference_block_id).toBe('abc123def456');
      expect(tx.payer).toBe(mockCredentials.accountAddress);
    });

    it('should use default gas limit', () => {
      const tx = buildTransaction(validOptions, mockCredentials);
      expect(tx.gas_limit).toBe('9999');
    });

    it('should use custom gas limit when provided', () => {
      const tx = buildTransaction({ ...validOptions, gasLimit: '1000' }, mockCredentials);
      expect(tx.gas_limit).toBe('1000');
    });

    it('should set proposal key correctly', () => {
      const tx = buildTransaction(validOptions, mockCredentials);
      expect(tx.proposal_key).toBeDefined();
      expect(tx.proposal_key?.address).toBe(mockCredentials.accountAddress);
      expect(tx.proposal_key?.key_index).toBe('0');
      expect(tx.proposal_key?.sequence_number).toBe('0');
    });

    it('should use custom authorizers when provided', () => {
      const authorizers = ['0xauthorizer1', '0xauthorizer2'];
      const tx = buildTransaction({ ...validOptions, authorizers }, mockCredentials);
      expect(tx.authorizers).toEqual(authorizers);
    });
  });

  describe('signTransaction', () => {
    it('should sign a transaction', () => {
      const tx = buildTransaction(validOptions, mockCredentials);
      const signedTx = signTransaction(tx, mockCredentials);
      
      expect(signedTx).toBeDefined();
      expect(signedTx.payload_signatures).toBeDefined();
      expect(signedTx.envelope_signatures).toBeDefined();
      expect(signedTx.payload_signatures.length).toBeGreaterThan(0);
      expect(signedTx.envelope_signatures.length).toBeGreaterThan(0);
    });

    it('should add valid signature format', () => {
      const tx = buildTransaction(validOptions, mockCredentials);
      const signedTx = signTransaction(tx, mockCredentials);
      
      const payloadSig = signedTx.payload_signatures[0];
      expect(payloadSig.address).toBe(mockCredentials.accountAddress);
      expect(payloadSig.key_index).toBe('0');
      expect(typeof payloadSig.signature).toBe('string');
    });
  });

  describe('buildAndSignTransaction', () => {
    it('should build and sign in one step', () => {
      const tx = buildAndSignTransaction(validOptions, mockCredentials);
      
      expect(tx).toBeDefined();
      expect(tx.script).toBeDefined();
      expect(tx.payload_signatures.length).toBeGreaterThan(0);
      expect(tx.envelope_signatures.length).toBeGreaterThan(0);
    });
  });

  describe('replaceImportAddresses', () => {
    it('should replace import addresses', () => {
      const code = `
        import FungibleToken from 0xFungibleToken
        import FlowToken from 0xFlowToken
        access(all) fun main() {}
      `;
      
      const addresses = {
        FungibleToken: '0xf233dcee88fe0abe',
        FlowToken: '0x1654653399040a61',
      };
      
      const result = replaceImportAddresses(code, addresses);
      expect(result).toContain('0xf233dcee88fe0abe');
      expect(result).toContain('0x1654653399040a61');
      expect(result).not.toContain('0xFungibleToken');
      expect(result).not.toContain('0xFlowToken');
    });

    it('should handle code without imports', () => {
      const code = 'access(all) fun main() {}';
      const result = replaceImportAddresses(code, {});
      expect(result).toBe(code);
    });
  });

  describe('parseTransactionStatus', () => {
    it('should parse known status codes', () => {
      expect(parseTransactionStatus(0)).toBe('Unknown');
      expect(parseTransactionStatus(1)).toBe('Pending');
      expect(parseTransactionStatus(2)).toBe('Finalized');
      expect(parseTransactionStatus(3)).toBe('Executed');
      expect(parseTransactionStatus(4)).toBe('Sealed');
      expect(parseTransactionStatus(5)).toBe('Expired');
    });

    it('should return Unknown for invalid codes', () => {
      expect(parseTransactionStatus(99)).toBe('Unknown');
      expect(parseTransactionStatus(-1)).toBe('Unknown');
    });
  });

  describe('TRANSACTION_TEMPLATES', () => {
    it('should have TRANSFER_FLOW template', () => {
      expect(TRANSACTION_TEMPLATES.TRANSFER_FLOW).toBeDefined();
      expect(TRANSACTION_TEMPLATES.TRANSFER_FLOW).toContain('FungibleToken');
      expect(TRANSACTION_TEMPLATES.TRANSFER_FLOW).toContain('FlowToken');
    });

    it('should have TRANSFER_NFT template', () => {
      expect(TRANSACTION_TEMPLATES.TRANSFER_NFT).toBeDefined();
      expect(TRANSACTION_TEMPLATES.TRANSFER_NFT).toContain('NonFungibleToken');
    });

    it('should have CREATE_ACCOUNT template', () => {
      expect(TRANSACTION_TEMPLATES.CREATE_ACCOUNT).toBeDefined();
      expect(TRANSACTION_TEMPLATES.CREATE_ACCOUNT).toContain('publicKey');
    });

    it('should have DEPLOY_CONTRACT template', () => {
      expect(TRANSACTION_TEMPLATES.DEPLOY_CONTRACT).toBeDefined();
      expect(TRANSACTION_TEMPLATES.DEPLOY_CONTRACT).toContain('contracts.add');
    });

    it('should have UPDATE_CONTRACT template', () => {
      expect(TRANSACTION_TEMPLATES.UPDATE_CONTRACT).toBeDefined();
      expect(TRANSACTION_TEMPLATES.UPDATE_CONTRACT).toContain('contracts.update');
    });
  });
});
