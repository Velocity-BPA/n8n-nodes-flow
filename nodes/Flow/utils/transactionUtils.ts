/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

import {
  FlowTransaction,
  FlowTransactionSignature,
  FlowCredentials,
} from '../types';
import { DEFAULT_GAS_LIMIT } from '../constants/constants';
import {
  signTransactionPayload,
  signTransactionEnvelope,
} from './signingUtils';
import { encodeArguments } from './cadenceUtils';

export interface TransactionOptions {
  script: string;
  arguments?: Array<{ value: unknown; type: string }>;
  gasLimit?: string;
  referenceBlockId: string;
  proposerAddress?: string;
  proposerKeyIndex?: number;
  proposerSequenceNumber: string;
  payer?: string;
  authorizers?: string[];
}

/**
 * Build a transaction object ready for signing
 */
export function buildTransaction(
  options: TransactionOptions,
  credentials: FlowCredentials,
): Partial<FlowTransaction> {
  const proposerAddress = options.proposerAddress || credentials.accountAddress;
  const payer = options.payer || credentials.accountAddress;
  const authorizers = options.authorizers || [credentials.accountAddress];
  
  return {
    script: Buffer.from(options.script).toString('base64'),
    arguments: options.arguments 
      ? encodeArguments(options.arguments)
      : [],
    reference_block_id: options.referenceBlockId,
    gas_limit: options.gasLimit || DEFAULT_GAS_LIMIT,
    payer,
    proposal_key: {
      address: proposerAddress,
      key_index: String(options.proposerKeyIndex ?? credentials.keyIndex),
      sequence_number: options.proposerSequenceNumber,
    },
    authorizers,
    payload_signatures: [],
    envelope_signatures: [],
  };
}

/**
 * Sign a transaction with payload and envelope signatures
 */
export function signTransaction(
  tx: Partial<FlowTransaction>,
  credentials: FlowCredentials,
  signerRoles: {
    isProposer?: boolean;
    isPayer?: boolean;
    isAuthorizer?: boolean;
  } = { isProposer: true, isPayer: true, isAuthorizer: true },
): FlowTransaction {
  const payloadSignatures: FlowTransactionSignature[] = [];
  const envelopeSignatures: FlowTransactionSignature[] = [];
  
  // Authorizers sign the payload
  if (signerRoles.isAuthorizer || signerRoles.isProposer) {
    const payloadSig = signTransactionPayload(tx, credentials);
    payloadSignatures.push(payloadSig);
  }
  
  // Payer signs the envelope
  if (signerRoles.isPayer) {
    const envelopeSig = signTransactionEnvelope(tx, payloadSignatures, credentials);
    envelopeSignatures.push(envelopeSig);
  }
  
  return {
    ...tx,
    id: '', // Will be set by the network
    payload_signatures: payloadSignatures,
    envelope_signatures: envelopeSignatures,
  } as FlowTransaction;
}

/**
 * Build and sign a complete transaction
 */
export function buildAndSignTransaction(
  options: TransactionOptions,
  credentials: FlowCredentials,
): FlowTransaction {
  const tx = buildTransaction(options, credentials);
  return signTransaction(tx, credentials);
}

/**
 * Common Cadence transaction templates
 */
export const TRANSACTION_TEMPLATES = {
  TRANSFER_FLOW: `
    import FungibleToken from 0xFungibleToken
    import FlowToken from 0xFlowToken
    
    transaction(amount: UFix64, to: Address) {
        let sentVault: @{FungibleToken.Vault}
        
        prepare(signer: auth(BorrowValue) &Account) {
            let vaultRef = signer.storage.borrow<auth(FungibleToken.Withdraw) &FlowToken.Vault>(
                from: /storage/flowTokenVault
            ) ?? panic("Could not borrow reference to the vault")
            
            self.sentVault <- vaultRef.withdraw(amount: amount)
        }
        
        execute {
            let recipient = getAccount(to)
            let receiverRef = recipient.capabilities.borrow<&{FungibleToken.Receiver}>(/public/flowTokenReceiver)
                ?? panic("Could not borrow receiver reference")
            
            receiverRef.deposit(from: <-self.sentVault)
        }
    }
  `,
  
  TRANSFER_NFT: `
    import NonFungibleToken from 0xNonFungibleToken
    
    transaction(recipient: Address, withdrawID: UInt64, collectionPath: String, publicPath: String) {
        let withdrawRef: auth(NonFungibleToken.Withdraw) &{NonFungibleToken.Collection}
        let depositRef: &{NonFungibleToken.CollectionPublic}
        
        prepare(signer: auth(BorrowValue) &Account) {
            self.withdrawRef = signer.storage.borrow<auth(NonFungibleToken.Withdraw) &{NonFungibleToken.Collection}>(
                from: StoragePath(identifier: collectionPath)!
            ) ?? panic("Could not borrow collection")
            
            let recipientAccount = getAccount(recipient)
            self.depositRef = recipientAccount.capabilities.borrow<&{NonFungibleToken.CollectionPublic}>(
                PublicPath(identifier: publicPath)!
            ) ?? panic("Could not borrow recipient collection")
        }
        
        execute {
            let nft <- self.withdrawRef.withdraw(withdrawID: withdrawID)
            self.depositRef.deposit(token: <-nft)
        }
    }
  `,
  
  CREATE_ACCOUNT: `
    transaction(publicKey: String) {
        prepare(signer: auth(BorrowValue, AddKey) &Account) {
            let key = PublicKey(
                publicKey: publicKey.decodeHex(),
                signatureAlgorithm: SignatureAlgorithm.ECDSA_P256
            )
            
            let account = Account(payer: signer)
            
            account.keys.add(
                publicKey: key,
                hashAlgorithm: HashAlgorithm.SHA3_256,
                weight: 1000.0
            )
        }
    }
  `,
  
  DEPLOY_CONTRACT: `
    transaction(name: String, code: String) {
        prepare(signer: auth(AddContract) &Account) {
            signer.contracts.add(
                name: name,
                code: code.decodeHex()
            )
        }
    }
  `,
  
  UPDATE_CONTRACT: `
    transaction(name: String, code: String) {
        prepare(signer: auth(UpdateContract) &Account) {
            signer.contracts.update(
                name: name,
                code: code.decodeHex()
            )
        }
    }
  `,
};

/**
 * Replace import addresses in Cadence code based on network
 */
export function replaceImportAddresses(
  code: string,
  addresses: Record<string, string>,
): string {
  let result = code;
  for (const [name, address] of Object.entries(addresses)) {
    const importRegex = new RegExp(`0x${name}`, 'g');
    result = result.replace(importRegex, address);
  }
  return result;
}

/**
 * Parse transaction status
 */
export function parseTransactionStatus(status: number): string {
  const statuses: Record<number, string> = {
    0: 'Unknown',
    1: 'Pending',
    2: 'Finalized',
    3: 'Executed',
    4: 'Sealed',
    5: 'Expired',
  };
  return statuses[status] || 'Unknown';
}
