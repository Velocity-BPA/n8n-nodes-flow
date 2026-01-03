/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

import {
  IExecuteFunctions,
  IDataObject,
  INodeExecutionData,
  INodeProperties,
} from 'n8n-workflow';
import { flowApiRequest } from '../../transport/flowApi';
import { formatAddress } from '../../utils/cadenceUtils';

export const accountsOperations: INodeProperties[] = [
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    displayOptions: {
      show: {
        resource: ['accounts'],
      },
    },
    options: [
      {
        name: 'Get Account',
        value: 'getAccount',
        description: 'Get account details including balance, keys, and contracts',
        action: 'Get account details',
      },
      {
        name: 'Get Account Balance',
        value: 'getAccountBalance',
        description: 'Get the FLOW token balance for an account',
        action: 'Get account balance',
      },
      {
        name: 'Get Account Keys',
        value: 'getAccountKeys',
        description: 'Get all public keys associated with an account',
        action: 'Get account keys',
      },
      {
        name: 'Get Account Contracts',
        value: 'getAccountContracts',
        description: 'Get all contracts deployed to an account',
        action: 'Get account contracts',
      },
      {
        name: 'Create Account',
        value: 'createAccount',
        description: 'Create a new Flow account',
        action: 'Create a new account',
      },
      {
        name: 'Get Storage Info',
        value: 'getStorageInfo',
        description: 'Get storage usage information for an account',
        action: 'Get storage info',
      },
    ],
    default: 'getAccount',
  },
];

export const accountsFields: INodeProperties[] = [
  // Common address field
  {
    displayName: 'Account Address',
    name: 'address',
    type: 'string',
    required: true,
    default: '',
    placeholder: '0x1234567890abcdef',
    description: 'The Flow account address',
    displayOptions: {
      show: {
        resource: ['accounts'],
        operation: [
          'getAccount',
          'getAccountBalance',
          'getAccountKeys',
          'getAccountContracts',
          'getStorageInfo',
        ],
      },
    },
  },
  // Block height option
  {
    displayName: 'Block Height',
    name: 'blockHeight',
    type: 'string',
    default: '',
    placeholder: 'sealed',
    description: 'Block height to query at (leave empty for latest sealed block)',
    displayOptions: {
      show: {
        resource: ['accounts'],
        operation: [
          'getAccount',
          'getAccountBalance',
          'getAccountKeys',
          'getAccountContracts',
        ],
      },
    },
  },
  // Create account fields
  {
    displayName: 'Public Key',
    name: 'publicKey',
    type: 'string',
    required: true,
    default: '',
    description: 'The public key to add to the new account (hex format)',
    displayOptions: {
      show: {
        resource: ['accounts'],
        operation: ['createAccount'],
      },
    },
  },
  {
    displayName: 'Signature Algorithm',
    name: 'signatureAlgorithm',
    type: 'options',
    options: [
      { name: 'ECDSA_P256', value: 'ECDSA_P256' },
      { name: 'ECDSA_secp256k1', value: 'ECDSA_secp256k1' },
    ],
    default: 'ECDSA_P256',
    description: 'The signature algorithm for the key',
    displayOptions: {
      show: {
        resource: ['accounts'],
        operation: ['createAccount'],
      },
    },
  },
  {
    displayName: 'Hash Algorithm',
    name: 'hashAlgorithm',
    type: 'options',
    options: [
      { name: 'SHA3_256', value: 'SHA3_256' },
      { name: 'SHA2_256', value: 'SHA2_256' },
    ],
    default: 'SHA3_256',
    description: 'The hash algorithm for the key',
    displayOptions: {
      show: {
        resource: ['accounts'],
        operation: ['createAccount'],
      },
    },
  },
  {
    displayName: 'Key Weight',
    name: 'keyWeight',
    type: 'number',
    default: 1000,
    description: 'The weight of the key (1000 = full signing power)',
    displayOptions: {
      show: {
        resource: ['accounts'],
        operation: ['createAccount'],
      },
    },
  },
  // Expand options
  {
    displayName: 'Options',
    name: 'options',
    type: 'collection',
    placeholder: 'Add Option',
    default: {},
    displayOptions: {
      show: {
        resource: ['accounts'],
        operation: ['getAccount'],
      },
    },
    options: [
      {
        displayName: 'Expand Keys',
        name: 'expandKeys',
        type: 'boolean',
        default: true,
        description: 'Whether to include account keys in the response',
      },
      {
        displayName: 'Expand Contracts',
        name: 'expandContracts',
        type: 'boolean',
        default: true,
        description: 'Whether to include contract source code in the response',
      },
    ],
  },
];

export async function executeAccountsOperation(
  this: IExecuteFunctions,
  index: number,
): Promise<INodeExecutionData[]> {
  const operation = this.getNodeParameter('operation', index) as string;
  let responseData: IDataObject = {};

  if (operation === 'getAccount') {
    const address = formatAddress(this.getNodeParameter('address', index) as string);
    const blockHeight = this.getNodeParameter('blockHeight', index, '') as string;
    const options = this.getNodeParameter('options', index, {}) as IDataObject;
    
    const expand: string[] = [];
    if (options.expandKeys !== false) expand.push('keys');
    if (options.expandContracts !== false) expand.push('contracts');
    
    const qs: IDataObject = {};
    if (blockHeight) qs.block_height = blockHeight;
    if (expand.length > 0) qs.expand = expand.join(',');
    
    responseData = await flowApiRequest.call(this, {
      endpoint: `/accounts/${address}`,
      qs,
    });
  }
  
  if (operation === 'getAccountBalance') {
    const address = formatAddress(this.getNodeParameter('address', index) as string);
    const blockHeight = this.getNodeParameter('blockHeight', index, '') as string;
    
    const qs: IDataObject = {};
    if (blockHeight) qs.block_height = blockHeight;
    
    const account = await flowApiRequest.call(this, {
      endpoint: `/accounts/${address}`,
      qs,
    });
    
    responseData = {
      address,
      balance: account.balance,
      balanceFormatted: parseFloat(account.balance as string) / 100000000,
    };
  }
  
  if (operation === 'getAccountKeys') {
    const address = formatAddress(this.getNodeParameter('address', index) as string);
    const blockHeight = this.getNodeParameter('blockHeight', index, '') as string;
    
    const qs: IDataObject = { expand: 'keys' };
    if (blockHeight) qs.block_height = blockHeight;
    
    const account = await flowApiRequest.call(this, {
      endpoint: `/accounts/${address}`,
      qs,
    });
    
    responseData = {
      address,
      keys: account.keys,
    };
  }
  
  if (operation === 'getAccountContracts') {
    const address = formatAddress(this.getNodeParameter('address', index) as string);
    const blockHeight = this.getNodeParameter('blockHeight', index, '') as string;
    
    const qs: IDataObject = { expand: 'contracts' };
    if (blockHeight) qs.block_height = blockHeight;
    
    const account = await flowApiRequest.call(this, {
      endpoint: `/accounts/${address}`,
      qs,
    });
    
    // Decode contract source code from base64
    const contracts: IDataObject = {};
    if (account.contracts && typeof account.contracts === 'object') {
      for (const [name, code] of Object.entries(account.contracts as Record<string, string>)) {
        contracts[name] = Buffer.from(code, 'base64').toString('utf-8');
      }
    }
    
    responseData = {
      address,
      contracts,
    };
  }
  
  if (operation === 'createAccount') {
    const credentials = await this.getCredentials('flowApi');
    const publicKey = this.getNodeParameter('publicKey', index) as string;
    const signatureAlgorithm = this.getNodeParameter('signatureAlgorithm', index) as string;
    const hashAlgorithm = this.getNodeParameter('hashAlgorithm', index) as string;
    const keyWeight = this.getNodeParameter('keyWeight', index) as number;
    
    // Get latest block for reference
    const latestBlock = await flowApiRequest.call(this, {
      endpoint: '/blocks?height=sealed',
    });
    
    const blocks = latestBlock as unknown as IDataObject[];
    const referenceBlockId = (blocks[0] as IDataObject).header 
      ? ((blocks[0] as IDataObject).header as IDataObject).id as string
      : '';
    
    // Build create account transaction
    const createAccountTx = `
      transaction(publicKey: String, sigAlgo: UInt8, hashAlgo: UInt8, weight: UFix64) {
        prepare(signer: auth(BorrowValue, AddKey) &Account) {
          let key = PublicKey(
            publicKey: publicKey.decodeHex(),
            signatureAlgorithm: SignatureAlgorithm(rawValue: sigAlgo)!
          )
          let account = Account(payer: signer)
          account.keys.add(
            publicKey: key,
            hashAlgorithm: HashAlgorithm(rawValue: hashAlgo)!,
            weight: weight
          )
        }
      }
    `;
    
    const sigAlgoValue = signatureAlgorithm === 'ECDSA_secp256k1' ? 3 : 2;
    const hashAlgoValue = hashAlgorithm === 'SHA2_256' ? 2 : 1;
    
    responseData = {
      message: 'Account creation transaction prepared',
      script: createAccountTx,
      arguments: [
        { type: 'String', value: publicKey },
        { type: 'UInt8', value: sigAlgoValue },
        { type: 'UInt8', value: hashAlgoValue },
        { type: 'UFix64', value: (keyWeight / 1000).toFixed(8) },
      ],
      referenceBlockId,
      note: 'Submit this transaction using the Transactions > Send Transaction operation',
    };
  }
  
  if (operation === 'getStorageInfo') {
    const address = formatAddress(this.getNodeParameter('address', index) as string);
    
    // Execute a script to get storage info
    const script = `
      access(all) fun main(address: Address): {String: UInt64} {
        let account = getAccount(address)
        return {
          "used": account.storage.used,
          "capacity": account.storage.capacity
        }
      }
    `;
    
    const scriptBase64 = Buffer.from(script).toString('base64');
    const args = [Buffer.from(JSON.stringify({ type: 'Address', value: address })).toString('base64')];
    
    const result = await flowApiRequest.call(this, {
      method: 'POST',
      endpoint: '/scripts',
      body: {
        script: scriptBase64,
        arguments: args,
      },
    });
    
    responseData = {
      address,
      ...result,
    };
  }

  return [{ json: responseData }];
}
