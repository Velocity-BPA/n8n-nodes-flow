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
import { parseEventPayload } from '../../utils/cadenceUtils';
import { FLOW_EVENT_TYPES_FLAT as FLOW_EVENT_TYPES } from '../../constants/constants';

export const eventsOperations: INodeProperties[] = [
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    displayOptions: {
      show: {
        resource: ['events'],
      },
    },
    options: [
      {
        name: 'Get Events by Type',
        value: 'getEventsByType',
        description: 'Query events by their type within a block range',
        action: 'Get events by type',
      },
      {
        name: 'Get Events for Block',
        value: 'getEventsForBlock',
        description: 'Get all events in a specific block',
        action: 'Get events for block',
      },
      {
        name: 'Get Events by Range',
        value: 'getEventsByRange',
        description: 'Get events in a height range',
        action: 'Get events by range',
      },
      {
        name: 'Get Transaction Events',
        value: 'getTransactionEvents',
        description: 'Get events from a specific transaction',
        action: 'Get transaction events',
      },
    ],
    default: 'getEventsByType',
  },
];

export const eventsFields: INodeProperties[] = [
  // Event Type
  {
    displayName: 'Event Type',
    name: 'eventType',
    type: 'string',
    required: true,
    default: '',
    placeholder: 'A.1654653399040a61.FlowToken.TokensDeposited',
    description: 'The fully qualified event type (e.g., A.{address}.{contract}.{event})',
    displayOptions: {
      show: {
        resource: ['events'],
        operation: ['getEventsByType', 'getEventsByRange'],
      },
    },
  },
  // Common Event Type presets
  {
    displayName: 'Use Preset Event Type',
    name: 'usePresetEventType',
    type: 'boolean',
    default: false,
    description: 'Whether to use a preset event type instead of entering manually',
    displayOptions: {
      show: {
        resource: ['events'],
        operation: ['getEventsByType', 'getEventsByRange'],
      },
    },
  },
  {
    displayName: 'Preset Event Type',
    name: 'presetEventType',
    type: 'options',
    options: [
      { name: 'Account Created', value: FLOW_EVENT_TYPES.ACCOUNT_CREATED },
      { name: 'Account Key Added', value: FLOW_EVENT_TYPES.ACCOUNT_KEY_ADDED },
      { name: 'Contract Added', value: FLOW_EVENT_TYPES.ACCOUNT_CONTRACT_ADDED },
      { name: 'Contract Updated', value: FLOW_EVENT_TYPES.ACCOUNT_CONTRACT_UPDATED },
      { name: 'FLOW Tokens Deposited', value: FLOW_EVENT_TYPES.FLOW_TOKEN_DEPOSITED },
      { name: 'FLOW Tokens Withdrawn', value: FLOW_EVENT_TYPES.FLOW_TOKEN_WITHDRAWN },
      { name: 'Top Shot Moment Minted', value: FLOW_EVENT_TYPES.MOMENT_MINTED },
      { name: 'Top Shot Deposit', value: FLOW_EVENT_TYPES.MOMENT_DEPOSITED },
    ],
    default: FLOW_EVENT_TYPES.FLOW_TOKEN_DEPOSITED,
    description: 'Select a common event type',
    displayOptions: {
      show: {
        resource: ['events'],
        operation: ['getEventsByType', 'getEventsByRange'],
        usePresetEventType: [true],
      },
    },
  },
  // Block ID for getEventsForBlock
  {
    displayName: 'Block ID',
    name: 'blockId',
    type: 'string',
    required: true,
    default: '',
    description: 'The block ID to get events from',
    displayOptions: {
      show: {
        resource: ['events'],
        operation: ['getEventsForBlock'],
      },
    },
  },
  // Transaction ID
  {
    displayName: 'Transaction ID',
    name: 'transactionId',
    type: 'string',
    required: true,
    default: '',
    description: 'The transaction ID to get events from',
    displayOptions: {
      show: {
        resource: ['events'],
        operation: ['getTransactionEvents'],
      },
    },
  },
  // Block Range
  {
    displayName: 'Start Height',
    name: 'startHeight',
    type: 'number',
    required: true,
    default: 0,
    description: 'The starting block height (inclusive)',
    displayOptions: {
      show: {
        resource: ['events'],
        operation: ['getEventsByType', 'getEventsByRange'],
      },
    },
  },
  {
    displayName: 'End Height',
    name: 'endHeight',
    type: 'number',
    required: true,
    default: 0,
    description: 'The ending block height (inclusive). Maximum range is 250 blocks.',
    displayOptions: {
      show: {
        resource: ['events'],
        operation: ['getEventsByType', 'getEventsByRange'],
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
        resource: ['events'],
      },
    },
    options: [
      {
        displayName: 'Decode Payloads',
        name: 'decodePayloads',
        type: 'boolean',
        default: true,
        description: 'Whether to decode event payloads from Cadence JSON',
      },
    ],
  },
];

export async function executeEventsOperation(
  this: IExecuteFunctions,
  index: number,
): Promise<INodeExecutionData[]> {
  const operation = this.getNodeParameter('operation', index) as string;
  const options = this.getNodeParameter('options', index, {}) as IDataObject;
  let responseData: IDataObject = {};

  if (operation === 'getEventsByType' || operation === 'getEventsByRange') {
    const usePreset = this.getNodeParameter('usePresetEventType', index, false) as boolean;
    const eventType = usePreset
      ? this.getNodeParameter('presetEventType', index) as string
      : this.getNodeParameter('eventType', index) as string;
    const startHeight = this.getNodeParameter('startHeight', index) as number;
    const endHeight = this.getNodeParameter('endHeight', index) as number;
    
    const result = await flowApiRequest.call(this, {
      endpoint: '/events',
      qs: {
        type: eventType,
        start_height: startHeight,
        end_height: endHeight,
      },
    });
    
    // Process events
    const eventResults = result as unknown as IDataObject[];
    const processedResults: IDataObject[] = [];
    
    if (Array.isArray(eventResults)) {
      for (const blockEvents of eventResults) {
        const events = blockEvents.events as IDataObject[];
        if (events && options.decodePayloads !== false) {
          for (const event of events) {
            if (event.payload) {
              event.decodedPayload = parseEventPayload(event.payload as string) as IDataObject;
            }
          }
        }
        processedResults.push(blockEvents);
      }
    }
    
    responseData = {
      eventType,
      startHeight,
      endHeight,
      results: processedResults,
    };
  }
  
  if (operation === 'getEventsForBlock') {
    const blockId = this.getNodeParameter('blockId', index) as string;
    
    // Get block with execution result
    const block = await flowApiRequest.call(this, {
      endpoint: `/blocks/${blockId}`,
      qs: { expand: 'execution_result' },
    });
    
    const executionResult = block.execution_result as IDataObject;
    const events = executionResult?.events as IDataObject[] || [];
    
    if (options.decodePayloads !== false) {
      for (const event of events) {
        if (event.payload) {
          event.decodedPayload = parseEventPayload(event.payload as string) as IDataObject;
        }
      }
    }
    
    responseData = {
      blockId,
      events,
      eventCount: events.length,
    };
  }
  
  if (operation === 'getTransactionEvents') {
    const transactionId = this.getNodeParameter('transactionId', index) as string;
    
    const result = await flowApiRequest.call(this, {
      endpoint: `/transaction_results/${transactionId}`,
    });
    
    const events = result.events as IDataObject[] || [];
    
    if (options.decodePayloads !== false) {
      for (const event of events) {
        if (event.payload) {
          event.decodedPayload = parseEventPayload(event.payload as string) as IDataObject;
        }
      }
    }
    
    responseData = {
      transactionId,
      events,
      eventCount: events.length,
      status: result.status,
    };
  }

  return [{ json: responseData }];
}
