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
import { decodeCadenceValue, encodeArguments } from '../../utils/cadenceUtils';
import { CONTRACT_ADDRESSES } from '../../constants/constants';
import { CadenceValue } from '../../types';

export const scriptsOperations: INodeProperties[] = [
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    displayOptions: {
      show: {
        resource: ['scripts'],
      },
    },
    options: [
      {
        name: 'Execute Script',
        value: 'executeScript',
        description: 'Run a Cadence script at the latest sealed block',
        action: 'Execute a script',
      },
      {
        name: 'Execute Script at Block',
        value: 'executeScriptAtBlock',
        description: 'Run a Cadence script at a specific block',
        action: 'Execute script at block',
      },
      {
        name: 'Get Script Result',
        value: 'getScriptResult',
        description: 'Parse and decode a script result',
        action: 'Get script result',
      },
    ],
    default: 'executeScript',
  },
];

export const scriptsFields: INodeProperties[] = [
  // Cadence Script
  {
    displayName: 'Cadence Script',
    name: 'script',
    type: 'string',
    typeOptions: {
      rows: 10,
    },
    required: true,
    default: '',
    placeholder: 'access(all) fun main(): String { return "Hello, World!" }',
    description: 'The Cadence script to execute',
    displayOptions: {
      show: {
        resource: ['scripts'],
        operation: ['executeScript', 'executeScriptAtBlock'],
      },
    },
  },
  // Block identifier for executeScriptAtBlock
  {
    displayName: 'Block Identifier',
    name: 'blockIdentifier',
    type: 'options',
    options: [
      { name: 'Block Height', value: 'height' },
      { name: 'Block ID', value: 'id' },
    ],
    default: 'height',
    description: 'How to identify the block',
    displayOptions: {
      show: {
        resource: ['scripts'],
        operation: ['executeScriptAtBlock'],
      },
    },
  },
  {
    displayName: 'Block Height',
    name: 'blockHeight',
    type: 'number',
    required: true,
    default: 0,
    description: 'The block height to execute the script at',
    displayOptions: {
      show: {
        resource: ['scripts'],
        operation: ['executeScriptAtBlock'],
        blockIdentifier: ['height'],
      },
    },
  },
  {
    displayName: 'Block ID',
    name: 'blockId',
    type: 'string',
    required: true,
    default: '',
    description: 'The block ID to execute the script at',
    displayOptions: {
      show: {
        resource: ['scripts'],
        operation: ['executeScriptAtBlock'],
        blockIdentifier: ['id'],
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
    description: 'Arguments to pass to the script',
    displayOptions: {
      show: {
        resource: ['scripts'],
        operation: ['executeScript', 'executeScriptAtBlock'],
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
              { name: 'Int64', value: 'Int64' },
              { name: 'String', value: 'String' },
              { name: 'UFix64', value: 'UFix64' },
              { name: 'UInt', value: 'UInt' },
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
  // Encoded result for getScriptResult
  {
    displayName: 'Encoded Result',
    name: 'encodedResult',
    type: 'string',
    required: true,
    default: '',
    description: 'The base64-encoded Cadence JSON result to decode',
    displayOptions: {
      show: {
        resource: ['scripts'],
        operation: ['getScriptResult'],
      },
    },
  },
  // Options
  {
    displayName: 'Options',
    name: 'options',
    type: 'collection',
    placeholder: 'Add Option',
    default: {},
    displayOptions: {
      show: {
        resource: ['scripts'],
        operation: ['executeScript', 'executeScriptAtBlock'],
      },
    },
    options: [
      {
        displayName: 'Replace Import Addresses',
        name: 'replaceImports',
        type: 'boolean',
        default: true,
        description: 'Whether to automatically replace import addresses based on network',
      },
      {
        displayName: 'Decode Result',
        name: 'decodeResult',
        type: 'boolean',
        default: true,
        description: 'Whether to decode the Cadence result to JavaScript',
      },
    ],
  },
];

export async function executeScriptsOperation(
  this: IExecuteFunctions,
  index: number,
): Promise<INodeExecutionData[]> {
  const operation = this.getNodeParameter('operation', index) as string;
  const credentials = await this.getCredentials('flowApi');
  let responseData: IDataObject = {};

  if (operation === 'executeScript' || operation === 'executeScriptAtBlock') {
    let script = this.getNodeParameter('script', index) as string;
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
    
    // Encode script to base64
    const scriptBase64 = Buffer.from(script).toString('base64');
    
    // Parse and encode arguments
    const args: string[] = [];
    if (argumentsData.argument) {
      const argList = argumentsData.argument as IDataObject[];
      const typedArgs = argList.map((arg) => ({
        type: arg.type as string,
        value: arg.value,
      }));
      args.push(...encodeArguments(typedArgs));
    }
    
    // Build endpoint based on operation
    let endpoint = '/scripts';
    if (operation === 'executeScriptAtBlock') {
      const blockIdentifier = this.getNodeParameter('blockIdentifier', index) as string;
      if (blockIdentifier === 'height') {
        const blockHeight = this.getNodeParameter('blockHeight', index) as number;
        endpoint = `/scripts?block_height=${blockHeight}`;
      } else {
        const blockId = this.getNodeParameter('blockId', index) as string;
        endpoint = `/scripts?block_id=${blockId}`;
      }
    }
    
    const result = await flowApiRequest.call(this, {
      method: 'POST',
      endpoint,
      body: {
        script: scriptBase64,
        arguments: args,
      },
    });
    
    // Decode result if enabled
    if (options.decodeResult !== false && result) {
      try {
        const rawValue = typeof result === 'string' ? result : JSON.stringify(result);
        const decoded = Buffer.from(rawValue, 'base64').toString('utf-8');
        const cadenceValue = JSON.parse(decoded) as CadenceValue;
        const decodedValue = decodeCadenceValue(cadenceValue);
        
        responseData = {
          raw: result,
          decoded: decodedValue as IDataObject,
        };
      } catch {
        responseData = {
          raw: result,
          decoded: result as IDataObject,
        };
      }
    } else {
      responseData = result as IDataObject;
    }
  }
  
  if (operation === 'getScriptResult') {
    const encodedResult = this.getNodeParameter('encodedResult', index) as string;
    
    try {
      const decoded = Buffer.from(encodedResult, 'base64').toString('utf-8');
      const cadenceValue = JSON.parse(decoded) as CadenceValue;
      const decodedValue = decodeCadenceValue(cadenceValue);
      
      responseData = {
        raw: encodedResult,
        cadence: cadenceValue as unknown as IDataObject,
        decoded: decodedValue as IDataObject,
      };
    } catch (error) {
      responseData = {
        raw: encodedResult,
        error: `Failed to decode result: ${(error as Error).message}`,
      };
    }
  }

  return [{ json: responseData }];
}
