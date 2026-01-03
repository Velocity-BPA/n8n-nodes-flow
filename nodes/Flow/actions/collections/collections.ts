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

export const collectionsOperations: INodeProperties[] = [
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    displayOptions: {
      show: {
        resource: ['collections'],
      },
    },
    options: [
      {
        name: 'Get Collection',
        value: 'getCollection',
        description: 'Get collection details by ID',
        action: 'Get collection details',
      },
      {
        name: 'Get Collection Transactions',
        value: 'getCollectionTransactions',
        description: 'Get all transactions in a collection',
        action: 'Get collection transactions',
      },
    ],
    default: 'getCollection',
  },
];

export const collectionsFields: INodeProperties[] = [
  // Collection ID
  {
    displayName: 'Collection ID',
    name: 'collectionId',
    type: 'string',
    required: true,
    default: '',
    placeholder: '0x...',
    description: 'The unique identifier of the collection',
    displayOptions: {
      show: {
        resource: ['collections'],
        operation: ['getCollection', 'getCollectionTransactions'],
      },
    },
  },
  // Expand transactions option
  {
    displayName: 'Expand Transactions',
    name: 'expandTransactions',
    type: 'boolean',
    default: true,
    description: 'Whether to include full transaction details',
    displayOptions: {
      show: {
        resource: ['collections'],
        operation: ['getCollection'],
      },
    },
  },
];

export async function executeCollectionsOperation(
  this: IExecuteFunctions,
  index: number,
): Promise<INodeExecutionData[]> {
  const operation = this.getNodeParameter('operation', index) as string;
  let responseData: IDataObject = {};

  if (operation === 'getCollection') {
    const collectionId = this.getNodeParameter('collectionId', index) as string;
    const expandTransactions = this.getNodeParameter('expandTransactions', index, true) as boolean;
    
    const qs: IDataObject = {};
    if (expandTransactions) qs.expand = 'transactions';
    
    responseData = await flowApiRequest.call(this, {
      endpoint: `/collections/${collectionId}`,
      qs,
    });
    
    // Add convenience fields
    if (responseData.transactions) {
      responseData.transactionCount = (responseData.transactions as IDataObject[]).length;
    }
  }
  
  if (operation === 'getCollectionTransactions') {
    const collectionId = this.getNodeParameter('collectionId', index) as string;
    
    const collection = await flowApiRequest.call(this, {
      endpoint: `/collections/${collectionId}`,
      qs: { expand: 'transactions' },
    });
    
    const transactions = collection.transactions as IDataObject[] || [];
    
    responseData = {
      collectionId,
      transactions,
      transactionCount: transactions.length,
    };
  }

  return [{ json: responseData }];
}
