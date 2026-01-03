/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

import {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from 'n8n-workflow';

export class FlowApi implements ICredentialType {
  name = 'flowApi';
  displayName = 'Flow API';
  documentationUrl = 'https://developers.flow.com/http-api';
  properties: INodeProperties[] = [
    {
      displayName: 'Network',
      name: 'network',
      type: 'options',
      options: [
        {
          name: 'Mainnet',
          value: 'mainnet',
        },
        {
          name: 'Testnet',
          value: 'testnet',
        },
        {
          name: 'Custom',
          value: 'custom',
        },
      ],
      default: 'mainnet',
      description: 'The Flow network to connect to',
    },
    {
      displayName: 'Access Node Endpoint',
      name: 'accessNodeEndpoint',
      type: 'string',
      default: 'https://rest-mainnet.onflow.org/v1/',
      description: 'The Flow access node REST API endpoint',
      displayOptions: {
        show: {
          network: ['custom'],
        },
      },
    },
    {
      displayName: 'Account Address',
      name: 'accountAddress',
      type: 'string',
      default: '',
      placeholder: '0x1234567890abcdef',
      description: 'Your Flow account address (required for transactions)',
    },
    {
      displayName: 'Private Key',
      name: 'privateKey',
      type: 'string',
      typeOptions: {
        password: true,
      },
      default: '',
      description: 'Your private key for signing transactions (hex format without 0x prefix)',
    },
    {
      displayName: 'Key Index',
      name: 'keyIndex',
      type: 'number',
      default: 0,
      description: 'The index of the key on your account to use for signing',
    },
    {
      displayName: 'Hash Algorithm',
      name: 'hashAlgorithm',
      type: 'options',
      options: [
        {
          name: 'SHA3-256',
          value: 'SHA3_256',
        },
        {
          name: 'SHA2-256',
          value: 'SHA2_256',
        },
      ],
      default: 'SHA3_256',
      description: 'The hash algorithm used for signing',
    },
    {
      displayName: 'Signature Algorithm',
      name: 'signatureAlgorithm',
      type: 'options',
      options: [
        {
          name: 'ECDSA_P256',
          value: 'ECDSA_P256',
        },
        {
          name: 'ECDSA_secp256k1',
          value: 'ECDSA_secp256k1',
        },
      ],
      default: 'ECDSA_P256',
      description: 'The signature algorithm for your key',
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {},
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: '={{$credentials.network === "mainnet" ? "https://rest-mainnet.onflow.org/v1" : $credentials.network === "testnet" ? "https://rest-testnet.onflow.org/v1" : $credentials.accessNodeEndpoint.replace(/\\/$/, "")}}',
      url: '/blocks?height=sealed',
      method: 'GET',
    },
  };
}
