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

export const blocksOperations: INodeProperties[] = [
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    displayOptions: {
      show: {
        resource: ['blocks'],
      },
    },
    options: [
      {
        name: 'Get Block by ID',
        value: 'getBlockByID',
        description: 'Get a block by its unique ID',
        action: 'Get block by ID',
      },
      {
        name: 'Get Block by Height',
        value: 'getBlockByHeight',
        description: 'Get a block at a specific height',
        action: 'Get block by height',
      },
      {
        name: 'Get Latest Block',
        value: 'getLatestBlock',
        description: 'Get the most recent sealed or final block',
        action: 'Get latest block',
      },
      {
        name: 'Get Block Header',
        value: 'getBlockHeader',
        description: 'Get only the header of a block',
        action: 'Get block header',
      },
    ],
    default: 'getLatestBlock',
  },
];

export const blocksFields: INodeProperties[] = [
  // Block ID
  {
    displayName: 'Block ID',
    name: 'blockId',
    type: 'string',
    required: true,
    default: '',
    placeholder: '0x...',
    description: 'The unique identifier of the block',
    displayOptions: {
      show: {
        resource: ['blocks'],
        operation: ['getBlockByID'],
      },
    },
  },
  // Block Height
  {
    displayName: 'Block Height',
    name: 'blockHeight',
    type: 'number',
    required: true,
    default: 0,
    description: 'The height of the block',
    displayOptions: {
      show: {
        resource: ['blocks'],
        operation: ['getBlockByHeight'],
      },
    },
  },
  // Block status for getLatestBlock
  {
    displayName: 'Block Status',
    name: 'blockStatus',
    type: 'options',
    options: [
      {
        name: 'Sealed',
        value: 'sealed',
        description: 'The most recent sealed block (recommended)',
      },
      {
        name: 'Final',
        value: 'final',
        description: 'The most recent finalized block',
      },
    ],
    default: 'sealed',
    description: 'The status of the block to retrieve',
    displayOptions: {
      show: {
        resource: ['blocks'],
        operation: ['getLatestBlock'],
      },
    },
  },
  // Block identifier for header
  {
    displayName: 'Block Identifier',
    name: 'headerBlockIdentifier',
    type: 'options',
    options: [
      { name: 'Latest Sealed', value: 'sealed' },
      { name: 'Latest Final', value: 'final' },
      { name: 'By Height', value: 'height' },
      { name: 'By ID', value: 'id' },
    ],
    default: 'sealed',
    description: 'How to identify the block',
    displayOptions: {
      show: {
        resource: ['blocks'],
        operation: ['getBlockHeader'],
      },
    },
  },
  {
    displayName: 'Block Height',
    name: 'headerBlockHeight',
    type: 'number',
    required: true,
    default: 0,
    description: 'The height of the block',
    displayOptions: {
      show: {
        resource: ['blocks'],
        operation: ['getBlockHeader'],
        headerBlockIdentifier: ['height'],
      },
    },
  },
  {
    displayName: 'Block ID',
    name: 'headerBlockId',
    type: 'string',
    required: true,
    default: '',
    description: 'The ID of the block',
    displayOptions: {
      show: {
        resource: ['blocks'],
        operation: ['getBlockHeader'],
        headerBlockIdentifier: ['id'],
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
        resource: ['blocks'],
        operation: ['getBlockByID', 'getBlockByHeight', 'getLatestBlock'],
      },
    },
    options: [
      {
        displayName: 'Expand Payload',
        name: 'expandPayload',
        type: 'boolean',
        default: true,
        description: 'Whether to include the block payload (collections and seals)',
      },
      {
        displayName: 'Expand Execution Result',
        name: 'expandExecutionResult',
        type: 'boolean',
        default: false,
        description: 'Whether to include the execution result',
      },
    ],
  },
];

export async function executeBlocksOperation(
  this: IExecuteFunctions,
  index: number,
): Promise<INodeExecutionData[]> {
  const operation = this.getNodeParameter('operation', index) as string;
  let responseData: IDataObject = {};

  if (operation === 'getBlockByID') {
    const blockId = this.getNodeParameter('blockId', index) as string;
    const options = this.getNodeParameter('options', index, {}) as IDataObject;
    
    const expand: string[] = [];
    if (options.expandPayload !== false) expand.push('payload');
    if (options.expandExecutionResult) expand.push('execution_result');
    
    const qs: IDataObject = {};
    if (expand.length > 0) qs.expand = expand.join(',');
    
    responseData = await flowApiRequest.call(this, {
      endpoint: `/blocks/${blockId}`,
      qs,
    });
  }
  
  if (operation === 'getBlockByHeight') {
    const blockHeight = this.getNodeParameter('blockHeight', index) as number;
    const options = this.getNodeParameter('options', index, {}) as IDataObject;
    
    const expand: string[] = [];
    if (options.expandPayload !== false) expand.push('payload');
    if (options.expandExecutionResult) expand.push('execution_result');
    
    const qs: IDataObject = { height: blockHeight };
    if (expand.length > 0) qs.expand = expand.join(',');
    
    const result = await flowApiRequest.call(this, {
      endpoint: '/blocks',
      qs,
    });
    
    // API returns an array for height query
    const blocks = result as unknown as IDataObject[];
    responseData = Array.isArray(blocks) && blocks.length > 0 ? blocks[0] : result;
  }
  
  if (operation === 'getLatestBlock') {
    const blockStatus = this.getNodeParameter('blockStatus', index) as string;
    const options = this.getNodeParameter('options', index, {}) as IDataObject;
    
    const expand: string[] = [];
    if (options.expandPayload !== false) expand.push('payload');
    if (options.expandExecutionResult) expand.push('execution_result');
    
    const qs: IDataObject = { height: blockStatus };
    if (expand.length > 0) qs.expand = expand.join(',');
    
    const result = await flowApiRequest.call(this, {
      endpoint: '/blocks',
      qs,
    });
    
    // API returns an array
    const blocks = result as unknown as IDataObject[];
    responseData = Array.isArray(blocks) && blocks.length > 0 ? blocks[0] : result;
    
    // Add convenience fields
    if (responseData.header) {
      const header = responseData.header as IDataObject;
      responseData.blockId = header.id;
      responseData.height = header.height;
      responseData.timestamp = header.timestamp;
    }
  }
  
  if (operation === 'getBlockHeader') {
    const identifier = this.getNodeParameter('headerBlockIdentifier', index) as string;
    let endpoint = '/blocks';
    const qs: IDataObject = {};
    
    if (identifier === 'sealed' || identifier === 'final') {
      qs.height = identifier;
    } else if (identifier === 'height') {
      const height = this.getNodeParameter('headerBlockHeight', index) as number;
      qs.height = height;
    } else {
      const blockId = this.getNodeParameter('headerBlockId', index) as string;
      endpoint = `/blocks/${blockId}`;
    }
    
    // Don't expand payload for header-only request
    const result = await flowApiRequest.call(this, {
      endpoint,
      qs,
    });
    
    // Extract just the header
    const blocks = Array.isArray(result) ? result : [result];
    if (blocks.length > 0) {
      const block = blocks[0] as IDataObject;
      responseData = {
        header: block.header,
        _links: block._links,
      };
    }
  }

  return [{ json: responseData }];
}
