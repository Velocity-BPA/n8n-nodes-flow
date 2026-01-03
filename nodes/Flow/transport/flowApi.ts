/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

import {
  IExecuteFunctions,
  ILoadOptionsFunctions,
  IPollFunctions,
  IHttpRequestMethods,
  IHttpRequestOptions,
  IDataObject,
  NodeApiError,
  JsonObject,
} from 'n8n-workflow';
import { FLOW_MAINNET_API, FLOW_TESTNET_API } from '../constants/constants';

// Type for functions that can make API requests
type ApiRequestContext = IExecuteFunctions | ILoadOptionsFunctions | IPollFunctions;

export interface FlowApiRequestOptions {
  method?: IHttpRequestMethods;
  endpoint: string;
  body?: IDataObject;
  qs?: IDataObject;
  headers?: IDataObject;
}

export function getApiBaseUrl(network: string, customEndpoint?: string): string {
  if (network === 'custom' && customEndpoint) {
    return customEndpoint.replace(/\/$/, '');
  }
  return network === 'testnet' ? FLOW_TESTNET_API : FLOW_MAINNET_API;
}

// Convert Error to JsonObject for NodeApiError
function errorToJsonObject(error: Error): JsonObject {
  return {
    message: error.message,
    name: error.name,
    stack: error.stack,
  } as JsonObject;
}

// flowApiRequest - flexible API request function
// Can be called with:
//   flowApiRequest.call(this, { endpoint: '...', method: '...', body: {}, qs: {} })
//   flowApiRequest.call(this, 'GET', '/endpoint', queryParams)
//   flowApiRequest.call(this, 'POST', '/endpoint', bodyParams)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function flowApiRequest(
  this: ApiRequestContext,
  optionsOrMethod: any,
  endpoint?: string,
  bodyOrQs?: IDataObject,
  qs?: IDataObject,
  headers?: IDataObject,
): Promise<IDataObject> {
  // Normalize to options object
  let options: FlowApiRequestOptions;
  if (typeof optionsOrMethod === 'object' && optionsOrMethod !== null && 'endpoint' in optionsOrMethod) {
    // Options object passed directly
    options = optionsOrMethod as FlowApiRequestOptions;
  } else if (typeof optionsOrMethod === 'string') {
    // Legacy signature: for GET requests, treat third param as qs, for others as body
    const method = optionsOrMethod as IHttpRequestMethods;
    const isGetRequest = method === 'GET';
    options = {
      method,
      endpoint: endpoint!,
      body: isGetRequest ? undefined : bodyOrQs,
      qs: isGetRequest ? bodyOrQs : qs,
      headers,
    };
  } else {
    throw new Error('Invalid arguments to flowApiRequest');
  }

  const credentials = await this.getCredentials('flowApi');
  
  const network = credentials.network as string;
  const customEndpoint = credentials.accessNodeEndpoint as string;
  const baseUrl = getApiBaseUrl(network, customEndpoint);
  
  const requestOptions: IHttpRequestOptions = {
    method: options.method || 'GET',
    url: `${baseUrl}${options.endpoint}`,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    json: true,
  };
  
  if (options.body) {
    requestOptions.body = options.body;
  }
  
  if (options.qs) {
    requestOptions.qs = options.qs;
  }
  
  try {
    const response = await this.helpers.httpRequest(requestOptions);
    return response as IDataObject;
  } catch (error) {
    throw new NodeApiError(this.getNode(), errorToJsonObject(error as Error), {
      message: `Flow API request failed: ${(error as Error).message}`,
    });
  }
}

// Execute a Cadence script via the Flow API
export async function executeScript(
  this: IExecuteFunctions | ILoadOptionsFunctions,
  script: string,
  args: IDataObject[] = [],
  blockId?: string,
  blockHeight?: number,
): Promise<IDataObject> {
  const scriptBase64 = Buffer.from(script).toString('base64');
  
  const body: IDataObject = {
    script: scriptBase64,
    arguments: args.map(arg => Buffer.from(JSON.stringify(arg)).toString('base64')),
  };
  
  let endpoint = '/scripts';
  if (blockId) {
    endpoint = `/blocks/${blockId}/scripts`;
  } else if (blockHeight !== undefined) {
    endpoint = `/blocks/${blockHeight}/scripts`;
  }
  
  const response = await flowApiRequest.call(this, {
    method: 'POST',
    endpoint,
    body,
  });
  
  // Decode the base64 result
  if (response.value && typeof response.value === 'string') {
    try {
      const decoded = Buffer.from(response.value, 'base64').toString('utf-8');
      response.decodedValue = JSON.parse(decoded);
    } catch {
      response.decodedValue = response.value;
    }
  }
  
  return response;
}

export async function flowApiRequestAllItems(
  this: IExecuteFunctions | ILoadOptionsFunctions,
  options: FlowApiRequestOptions,
  propertyName: string,
): Promise<IDataObject[]> {
  const returnData: IDataObject[] = [];
  let responseData: IDataObject;
  
  const qs = options.qs || {};
  
  do {
    responseData = await flowApiRequest.call(this, {
      ...options,
      qs,
    });
    
    const items = responseData[propertyName] as IDataObject[];
    if (items) {
      returnData.push(...items);
    }
    
    // Flow API uses _links for pagination
    const links = responseData._links as IDataObject;
    if (links && links.next) {
      const nextUrl = links.next as string;
      const urlParams = new URL(nextUrl, 'https://placeholder.com').searchParams;
      const cursor = urlParams.get('cursor');
      if (cursor) {
        qs.cursor = cursor;
      } else {
        break;
      }
    } else {
      break;
    }
  } while (true);
  
  return returnData;
}

// Helper to expand nested resources
export async function expandResource(
  this: IExecuteFunctions | ILoadOptionsFunctions,
  response: IDataObject,
  expandFields: string[],
): Promise<IDataObject> {
  const expandable = response._expandable as IDataObject;
  if (!expandable) {
    return response;
  }
  
  for (const field of expandFields) {
    if (expandable[field]) {
      const expandUrl = expandable[field] as string;
      // Extract the endpoint from the expand URL
      const endpoint = expandUrl.replace(/^https?:\/\/[^/]+\/v1/, '');
      const expandedData = await flowApiRequest.call(this, { endpoint });
      response[field] = expandedData;
    }
  }
  
  return response;
}
