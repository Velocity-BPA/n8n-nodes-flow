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
import { FlowCredentials } from '../../types';
import { encodeArguments, formatAddress } from '../../utils/cadenceUtils';
import {
  buildTransaction,
  signTransaction,
  parseTransactionStatus,
} from '../../utils/transactionUtils';
import { CONTRACT_ADDRESSES } from '../../constants/constants';

export const transactionsOperations: INodeProperties[] = [
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    displayOptions: {
      show: {
        resource: ['transactions'],
      },
    },
    options: [
      {
        name: 'Get Transaction',
        value: 'getTransaction',
        description: 'Get transaction details by ID',
        action: 'Get transaction details',
      },
      {
        name: 'Get Transaction Result',
        value: 'getTransactionResult',
        description: 'Get the execution result of a transaction',
        action: 'Get transaction result',
      },
      {
        name: 'Send Transaction',
        value: 'sendTransaction',
        description: 'Submit a signed transaction to the network',
        action: 'Send a transaction',
      },
      {
        name: 'Build Transaction',
        value: 'buildTransaction',
        description: 'Build a transaction without sending',
        action: 'Build a transaction',
      },
      {
        name: 'Get Transaction Status',
        value: 'getTransactionStatus',
        description: 'Get the current status of a transaction',
        action: 'Get transaction status',
      },
    ],
    default: 'getTransaction',
  },
];

export const transactionsFields: INodeProperties[] = [
  // Transaction ID field
  {
    displayName: 'Transaction ID',
    name: 'transactionId',
    type: 'string',
    required: true,
    default: '',
    placeholder: '0x...',
    description: 'The transaction ID (hash)',
    displayOptions: {
      show: {
        resource: ['transactions'],
        operation: ['getTransaction', 'getTransactionResult', 'getTransactionStatus'],
      },
    },
  },
  // Cadence Script field
  {
    displayName: 'Cadence Script',
    name: 'script',
    type: 'string',
    typeOptions: {
      rows: 10,
    },
    required: true,
    default: '',
    description: 'The Cadence transaction script',
    displayOptions: {
      show: {
        resource: ['transactions'],
        operation: ['sendTransaction', 'buildTransaction'],
      },
    },
  },
  // Script Arguments
  {
    displayName: 'Arguments',
    name: 'arguments',
    type: 'fixedCollection',
    typeOptions: {
      multipleValues: true,
    },
    default: {},
    placeholder: 'Add Argument',
    description: 'Arguments to pass to the transaction',
    displayOptions: {
      show: {
        resource: ['transactions'],
        operation: ['sendTransaction', 'buildTransaction'],
      },
    },
    options: [
      {
        name: 'argument',
        displayName: 'Argument',
        values: [
          {
            displayName: 'Type',
            name: 'type',
            type: 'options',
            options: [
              { name: 'Address', value: 'Address' },
              { name: 'Bool', value: 'Bool' },
              { name: 'Fix64', value: 'Fix64' },
              { name: 'Int', value: 'Int' },
              { name: 'Int8', value: 'Int8' },
              { name: 'Int16', value: 'Int16' },
              { name: 'Int32', value: 'Int32' },
              { name: 'Int64', value: 'Int64' },
              { name: 'String', value: 'String' },
              { name: 'UFix64', value: 'UFix64' },
              { name: 'UInt', value: 'UInt' },
              { name: 'UInt8', value: 'UInt8' },
              { name: 'UInt16', value: 'UInt16' },
              { name: 'UInt32', value: 'UInt32' },
              { name: 'UInt64', value: 'UInt64' },
            ],
            default: 'String',
            description: 'The Cadence type of the argument',
          },
          {
            displayName: 'Value',
            name: 'value',
            type: 'string',
            default: '',
            description: 'The value of the argument',
          },
        ],
      },
    ],
  },
  // Gas Limit
  {
    displayName: 'Gas Limit',
    name: 'gasLimit',
    type: 'number',
    default: 9999,
    description: 'The maximum amount of computation for the transaction',
    displayOptions: {
      show: {
        resource: ['transactions'],
        operation: ['sendTransaction', 'buildTransaction'],
      },
    },
  },
  // Additional options
  {
    displayName: 'Options',
    name: 'options',
    type: 'collection',
    placeholder: 'Add Option',
    default: {},
    displayOptions: {
      show: {
        resource: ['transactions'],
        operation: ['sendTransaction', 'buildTransaction'],
      },
    },
    options: [
      {
        displayName: 'Authorizers',
        name: 'authorizers',
        type: 'string',
        default: '',
        placeholder: '0x1234..., 0x5678...',
        description: 'Comma-separated list of authorizer addresses',
      },
      {
        displayName: 'Payer Address',
        name: 'payer',
        type: 'string',
        default: '',
        placeholder: '0x1234567890abcdef',
        description: 'The address that pays for the transaction (defaults to your account)',
      },
      {
        displayName: 'Replace Import Addresses',
        name: 'replaceImports',
        type: 'boolean',
        default: true,
        description: 'Whether to automatically replace import addresses based on network',
      },
    ],
  },
  // Expand options for getTransaction
  {
    displayName: 'Expand Result',
    name: 'expandResult',
    type: 'boolean',
    default: true,
    description: 'Whether to include the transaction result',
    displayOptions: {
      show: {
        resource: ['transactions'],
        operation: ['getTransaction'],
      },
    },
  },
];

export async function executeTransactionsOperation(
  this: IExecuteFunctions,
  index: number,
): Promise<INodeExecutionData[]> {
  const operation = this.getNodeParameter('operation', index) as string;
  let responseData: IDataObject = {};

  if (operation === 'getTransaction') {
    const transactionId = this.getNodeParameter('transactionId', index) as string;
    const expandResult = this.getNodeParameter('expandResult', index, true) as boolean;
    
    const qs: IDataObject = {};
    if (expandResult) qs.expand = 'result';
    
    responseData = await flowApiRequest.call(this, {
      endpoint: `/transactions/${transactionId}`,
      qs,
    });
  }
  
  if (operation === 'getTransactionResult') {
    const transactionId = this.getNodeParameter('transactionId', index) as string;
    
    responseData = await flowApiRequest.call(this, {
      endpoint: `/transaction_results/${transactionId}`,
    });
    
    // Add parsed status
    if (responseData.status !== undefined) {
      responseData.statusText = parseTransactionStatus(responseData.status as number);
    }
  }
  
  if (operation === 'getTransactionStatus') {
    const transactionId = this.getNodeParameter('transactionId', index) as string;
    
    const result = await flowApiRequest.call(this, {
      endpoint: `/transaction_results/${transactionId}`,
    });
    
    responseData = {
      transactionId,
      status: result.status,
      statusText: parseTransactionStatus(result.status as number),
      sealed: result.status === 4,
      errorMessage: result.error_message || null,
    };
  }
  
  if (operation === 'sendTransaction' || operation === 'buildTransaction') {
    const credentials = await this.getCredentials('flowApi') as unknown as FlowCredentials;
    let script = this.getNodeParameter('script', index) as string;
    const gasLimit = this.getNodeParameter('gasLimit', index) as number;
    const argumentsData = this.getNodeParameter('arguments', index, {}) as IDataObject;
    const options = this.getNodeParameter('options', index, {}) as IDataObject;
    
    // Replace import addresses if enabled
    if (options.replaceImports !== false) {
      const network = credentials.network === 'testnet' ? 'testnet' : 'mainnet';
      const addresses = CONTRACT_ADDRESSES[network];
      for (const [name, address] of Object.entries(addresses)) {
        script = script.replace(new RegExp(`0x${name}`, 'g'), address);
      }
    }
    
    // Get latest block for reference
    const latestBlock = await flowApiRequest.call(this, {
      endpoint: '/blocks?height=sealed',
    });
    
    const blocks = latestBlock as unknown as IDataObject[];
    const blockHeader = (blocks[0] as IDataObject).header as IDataObject;
    const referenceBlockId = blockHeader.id as string;
    
    // Get account for sequence number
    const account = await flowApiRequest.call(this, {
      endpoint: `/accounts/${formatAddress(credentials.accountAddress)}`,
      qs: { expand: 'keys' },
    });
    
    const keys = account.keys as IDataObject[];
    const proposerKey = keys.find((k) => k.index === String(credentials.keyIndex)) || keys[0];
    const sequenceNumber = proposerKey.sequence_number as string;
    
    // Parse arguments
    const args: Array<{ value: unknown; type: string }> = [];
    if (argumentsData.argument) {
      const argList = argumentsData.argument as IDataObject[];
      for (const arg of argList) {
        args.push({
          type: arg.type as string,
          value: arg.value,
        });
      }
    }
    
    // Parse authorizers
    let authorizers: string[] = [credentials.accountAddress];
    if (options.authorizers) {
      authorizers = (options.authorizers as string)
        .split(',')
        .map((a) => formatAddress(a.trim()));
    }
    
    const payer = options.payer 
      ? formatAddress(options.payer as string)
      : credentials.accountAddress;
    
    // Build transaction
    const tx = buildTransaction(
      {
        script,
        arguments: args,
        gasLimit: String(gasLimit),
        referenceBlockId,
        proposerAddress: credentials.accountAddress,
        proposerKeyIndex: credentials.keyIndex,
        proposerSequenceNumber: sequenceNumber,
        payer,
        authorizers,
      },
      credentials,
    );
    
    if (operation === 'buildTransaction') {
      responseData = {
        transaction: tx,
        referenceBlockId,
        sequenceNumber,
        note: 'Transaction built but not signed or sent',
      };
    } else {
      // Sign and send
      const signedTx = signTransaction(tx, credentials);
      
      const result = await flowApiRequest.call(this, {
        method: 'POST',
        endpoint: '/transactions',
        body: signedTx,
      });
      
      responseData = {
        ...result,
        message: 'Transaction submitted successfully',
      };
    }
  }

  return [{ json: responseData }];
}
