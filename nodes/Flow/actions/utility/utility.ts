/**
 * n8n-nodes-flow: Flow Blockchain Utility Operations
 *
 * Copyright (c) 2025 Velocity BPA
 * Licensed under the Business Source License 1.1 (BSL 1.1)
 * See LICENSE file for details
 */

import type {
	IExecuteFunctions,
	INodeExecutionData,
	INodeProperties,
	IDataObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';
import { flowApiRequest } from '../../transport/flowApi';
import { encodeCadenceValue, decodeCadenceValue } from '../../utils/cadenceUtils';
import { signUserMessage, verifyUserMessage, generateKeyPair } from '../../utils/signingUtils';
import type { FlowCredentials, CadenceValue } from '../../types';

export const utilityOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['utility'],
			},
		},
		options: [
			{
				name: 'Sign Message',
				value: 'signMessage',
				description: 'Sign a message with an account key',
				action: 'Sign message',
			},
			{
				name: 'Verify Signature',
				value: 'verifySignature',
				description: 'Verify a message signature',
				action: 'Verify signature',
			},
			{
				name: 'Encode Cadence',
				value: 'encodeCadence',
				description: 'Encode a value as Cadence JSON',
				action: 'Encode cadence',
			},
			{
				name: 'Decode Cadence',
				value: 'decodeCadence',
				description: 'Decode a Cadence JSON value',
				action: 'Decode cadence',
			},
			{
				name: 'Get Network Parameters',
				value: 'getNetworkParameters',
				description: 'Get current network configuration',
				action: 'Get network parameters',
			},
			{
				name: 'Generate Key Pair',
				value: 'generateKeyPair',
				description: 'Generate a new cryptographic key pair',
				action: 'Generate key pair',
			},
		],
		default: 'getNetworkParameters',
	},
];

export const utilityFields: INodeProperties[] = [
	{
		displayName: 'Message',
		name: 'message',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['utility'],
				operation: ['signMessage', 'verifySignature'],
			},
		},
		default: '',
		placeholder: 'Hello, Flow!',
		description: 'The message to sign or verify',
	},
	{
		displayName: 'Message Encoding',
		name: 'messageEncoding',
		type: 'options',
		displayOptions: {
			show: {
				resource: ['utility'],
				operation: ['signMessage', 'verifySignature'],
			},
		},
		options: [
			{ name: 'UTF-8 String', value: 'utf8' },
			{ name: 'Hexadecimal', value: 'hex' },
			{ name: 'Base64', value: 'base64' },
		],
		default: 'utf8',
		description: 'The encoding of the message',
	},
	{
		displayName: 'Signature',
		name: 'signature',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['utility'],
				operation: ['verifySignature'],
			},
		},
		default: '',
		placeholder: '0x...',
		description: 'The signature to verify (hex encoded)',
	},
	{
		displayName: 'Public Key',
		name: 'publicKey',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['utility'],
				operation: ['verifySignature'],
			},
		},
		default: '',
		placeholder: '0x...',
		description: 'The public key to verify against (hex encoded)',
	},
	{
		displayName: 'Signature Algorithm',
		name: 'signatureAlgorithm',
		type: 'options',
		displayOptions: {
			show: {
				resource: ['utility'],
				operation: ['verifySignature', 'generateKeyPair'],
			},
		},
		options: [
			{ name: 'ECDSA P-256', value: 'ECDSA_P256' },
			{ name: 'ECDSA secp256k1', value: 'ECDSA_secp256k1' },
		],
		default: 'ECDSA_P256',
		description: 'The signature algorithm used',
	},
	{
		displayName: 'Hash Algorithm',
		name: 'hashAlgorithm',
		type: 'options',
		displayOptions: {
			show: {
				resource: ['utility'],
				operation: ['verifySignature'],
			},
		},
		options: [
			{ name: 'SHA3-256', value: 'SHA3_256' },
			{ name: 'SHA2-256', value: 'SHA2_256' },
		],
		default: 'SHA3_256',
		description: 'The hash algorithm used for signing',
	},
	{
		displayName: 'Cadence Type',
		name: 'cadenceType',
		type: 'options',
		required: true,
		displayOptions: {
			show: {
				resource: ['utility'],
				operation: ['encodeCadence'],
			},
		},
		options: [
			{ name: 'Address', value: 'Address' },
			{ name: 'Bool', value: 'Bool' },
			{ name: 'String', value: 'String' },
			{ name: 'Int', value: 'Int' },
			{ name: 'Int8', value: 'Int8' },
			{ name: 'Int16', value: 'Int16' },
			{ name: 'Int32', value: 'Int32' },
			{ name: 'Int64', value: 'Int64' },
			{ name: 'Int128', value: 'Int128' },
			{ name: 'Int256', value: 'Int256' },
			{ name: 'UInt', value: 'UInt' },
			{ name: 'UInt8', value: 'UInt8' },
			{ name: 'UInt16', value: 'UInt16' },
			{ name: 'UInt32', value: 'UInt32' },
			{ name: 'UInt64', value: 'UInt64' },
			{ name: 'UInt128', value: 'UInt128' },
			{ name: 'UInt256', value: 'UInt256' },
			{ name: 'Word8', value: 'Word8' },
			{ name: 'Word16', value: 'Word16' },
			{ name: 'Word32', value: 'Word32' },
			{ name: 'Word64', value: 'Word64' },
			{ name: 'Fix64', value: 'Fix64' },
			{ name: 'UFix64', value: 'UFix64' },
			{ name: 'Array', value: 'Array' },
			{ name: 'Dictionary', value: 'Dictionary' },
			{ name: 'Optional', value: 'Optional' },
			{ name: 'Path', value: 'Path' },
		],
		default: 'String',
		description: 'The Cadence type to encode',
	},
	{
		displayName: 'Value',
		name: 'value',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['utility'],
				operation: ['encodeCadence'],
			},
		},
		default: '',
		placeholder: 'value to encode',
		description: 'The value to encode (for complex types, use JSON format)',
	},
	{
		displayName: 'Cadence JSON',
		name: 'cadenceJson',
		type: 'string',
		typeOptions: {
			rows: 4,
		},
		required: true,
		displayOptions: {
			show: {
				resource: ['utility'],
				operation: ['decodeCadence'],
			},
		},
		default: '',
		placeholder: '{"type": "String", "value": "Hello"}',
		description: 'The Cadence JSON to decode',
	},
	{
		displayName: 'Input Format',
		name: 'inputFormat',
		type: 'options',
		displayOptions: {
			show: {
				resource: ['utility'],
				operation: ['decodeCadence'],
			},
		},
		options: [
			{ name: 'JSON Object', value: 'json' },
			{ name: 'Base64 Encoded', value: 'base64' },
		],
		default: 'json',
		description: 'The format of the input',
	},
];

export async function executeUtilityOperation(
	this: IExecuteFunctions,
	index: number,
): Promise<INodeExecutionData[]> {
	const operation = this.getNodeParameter('operation', index) as string;
	const credentials = await this.getCredentials('flowApi') as unknown as IDataObject;

	let result: INodeExecutionData[] = [];

	try {
		switch (operation) {
			case 'signMessage': {
				const message = this.getNodeParameter('message', index) as string;
				const messageEncoding = this.getNodeParameter('messageEncoding', index) as string;
				
				const privateKey = credentials.privateKey as string;
				const accountAddress = credentials.accountAddress as string;
				const keyIndex = (credentials.keyIndex as number) || 0;
				const hashAlgorithm = (credentials.hashAlgorithm as string) || 'SHA3_256';
				const signatureAlgorithm = (credentials.signatureAlgorithm as string) || 'ECDSA_P256';
				const network = (credentials.network as string) || 'mainnet';
				
				let messageToSign: string;
				switch (messageEncoding) {
					case 'hex':
						messageToSign = Buffer.from(message.replace('0x', ''), 'hex').toString('utf-8');
						break;
					case 'base64':
						messageToSign = Buffer.from(message, 'base64').toString('utf-8');
						break;
					default:
						messageToSign = message;
				}
				
				const flowCredentials: FlowCredentials = {
					network: network as 'mainnet' | 'testnet' | 'custom',
					accountAddress,
					privateKey,
					keyIndex,
					hashAlgorithm: hashAlgorithm as 'SHA3_256' | 'SHA2_256',
					signatureAlgorithm: signatureAlgorithm as 'ECDSA_P256' | 'ECDSA_secp256k1',
				};
				
				const signature = signUserMessage(messageToSign, flowCredentials);
				
				result = [{
					json: {
						message,
						messageHex: Buffer.from(messageToSign, 'utf-8').toString('hex'),
						signature,
						hashAlgorithm,
						signatureAlgorithm,
					},
				}];
				break;
			}

			case 'verifySignature': {
				const message = this.getNodeParameter('message', index) as string;
				const messageEncoding = this.getNodeParameter('messageEncoding', index) as string;
				const signature = this.getNodeParameter('signature', index) as string;
				const publicKey = this.getNodeParameter('publicKey', index) as string;
				const signatureAlgorithm = this.getNodeParameter('signatureAlgorithm', index) as string;
				const hashAlgorithm = this.getNodeParameter('hashAlgorithm', index) as string;
				
				let messageToVerify: string;
				switch (messageEncoding) {
					case 'hex':
						messageToVerify = Buffer.from(message.replace('0x', ''), 'hex').toString('utf-8');
						break;
					case 'base64':
						messageToVerify = Buffer.from(message, 'base64').toString('utf-8');
						break;
					default:
						messageToVerify = message;
				}
				
				const isValid = verifyUserMessage(
					messageToVerify,
					signature,
					publicKey,
					hashAlgorithm,
					signatureAlgorithm,
				);
				
				result = [{
					json: {
						message,
						signature,
						publicKey,
						isValid,
						hashAlgorithm,
						signatureAlgorithm,
					},
				}];
				break;
			}

			case 'encodeCadence': {
				const cadenceType = this.getNodeParameter('cadenceType', index) as string;
				const value = this.getNodeParameter('value', index) as string;
				
				let parsedValue: unknown = value;
				if (['Array', 'Dictionary', 'Optional'].includes(cadenceType)) {
					try {
						parsedValue = JSON.parse(value);
					} catch {
						// Keep as string if not valid JSON
					}
				}
				
				if (cadenceType === 'Bool') {
					parsedValue = value.toLowerCase() === 'true';
				}
				
				const encoded = encodeCadenceValue(cadenceType, parsedValue as string);
				const base64Encoded = Buffer.from(JSON.stringify(encoded)).toString('base64');
				
				result = [{
					json: {
						type: cadenceType,
						inputValue: value,
						cadenceJson: encoded as unknown as IDataObject,
						base64: base64Encoded,
					},
				}];
				break;
			}

			case 'decodeCadence': {
				const cadenceJson = this.getNodeParameter('cadenceJson', index) as string;
				const inputFormat = this.getNodeParameter('inputFormat', index) as string;
				
				let jsonObject: CadenceValue;
				
				if (inputFormat === 'base64') {
					try {
						const decoded = Buffer.from(cadenceJson, 'base64').toString('utf-8');
						jsonObject = JSON.parse(decoded) as CadenceValue;
					} catch {
						throw new NodeApiError(this.getNode(), {
							message: 'Invalid base64 or JSON format',
						});
					}
				} else {
					try {
						jsonObject = JSON.parse(cadenceJson) as CadenceValue;
					} catch {
						throw new NodeApiError(this.getNode(), {
							message: 'Invalid JSON format',
						});
					}
				}
				
				const decoded = decodeCadenceValue(jsonObject);
				
				result = [{
					json: {
						inputFormat,
						cadenceJson: jsonObject as unknown as IDataObject,
						decodedValue: decoded as IDataObject,
					},
				}];
				break;
			}

			case 'getNetworkParameters': {
				const blockResponse = await flowApiRequest.call(this, 'GET', '/blocks', { height: 'sealed' }) as IDataObject | IDataObject[];
				const latestBlock = (Array.isArray(blockResponse) ? blockResponse[0] : blockResponse) as IDataObject;
				
				let networkParams: IDataObject = {};
				
				try {
					const paramsResponse = await flowApiRequest.call(this, 'GET', '/network/parameters') as IDataObject;
					networkParams = paramsResponse;
				} catch {
					// Network parameters endpoint may not be available
				}
				
				const network = credentials.network as string;
				const accessNode = credentials.accessNode as string;
				const blockHeader = latestBlock?.header as IDataObject | undefined;
				
				result = [{
					json: {
						network,
						accessNode,
						latestBlockHeight: blockHeader?.height,
						latestBlockId: blockHeader?.id,
						latestBlockTimestamp: blockHeader?.timestamp,
						networkParameters: networkParams,
					},
				}];
				break;
			}

			case 'generateKeyPair': {
				const signatureAlgorithm = this.getNodeParameter('signatureAlgorithm', index) as string;
				
				const keyPair = generateKeyPair(signatureAlgorithm);
				
				result = [{
					json: {
						privateKey: keyPair.privateKey,
						publicKey: keyPair.publicKey,
						signatureAlgorithm,
						warning: 'Store your private key securely. It will not be shown again.',
					},
				}];
				break;
			}

			default:
				throw new NodeApiError(this.getNode(), {
					message: `Unknown operation: ${operation}`,
				});
		}
	} catch (error) {
		if (error instanceof NodeApiError) throw error;
		throw new NodeApiError(this.getNode(), { message: (error as Error).message });
	}

	return result;
}
