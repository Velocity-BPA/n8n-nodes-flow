/**
 * n8n-nodes-flow: Flow Blockchain Contracts Operations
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
import { buildAndSignTransaction, TRANSACTION_TEMPLATES } from '../../utils/transactionUtils';
import type { FlowCredentials, FlowAccountKey } from '../../types';

export const contractsOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['contracts'],
			},
		},
		options: [
			{
				name: 'Get Contract',
				value: 'getContract',
				description: 'Get contract code from an account',
				action: 'Get contract',
			},
			{
				name: 'Deploy Contract',
				value: 'deployContract',
				description: 'Deploy a new contract to an account',
				action: 'Deploy contract',
			},
			{
				name: 'Update Contract',
				value: 'updateContract',
				description: 'Update an existing contract',
				action: 'Update contract',
			},
			{
				name: 'Get Contract Events',
				value: 'getContractEvents',
				description: 'Get events emitted by a contract',
				action: 'Get contract events',
			},
		],
		default: 'getContract',
	},
];

export const contractsFields: INodeProperties[] = [
	{
		displayName: 'Account Address',
		name: 'accountAddress',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['contracts'],
				operation: ['getContract', 'getContractEvents'],
			},
		},
		default: '',
		placeholder: '0x1654653399040a61',
		description: 'The Flow account address that owns the contract',
	},
	{
		displayName: 'Contract Name',
		name: 'contractName',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['contracts'],
				operation: ['getContract', 'updateContract', 'getContractEvents'],
			},
		},
		default: '',
		placeholder: 'MyContract',
		description: 'The name of the contract',
	},
	{
		displayName: 'New Contract Name',
		name: 'newContractName',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['contracts'],
				operation: ['deployContract'],
			},
		},
		default: '',
		placeholder: 'MyNewContract',
		description: 'The name for the new contract',
	},
	{
		displayName: 'Contract Code',
		name: 'contractCode',
		type: 'string',
		typeOptions: {
			rows: 10,
		},
		required: true,
		displayOptions: {
			show: {
				resource: ['contracts'],
				operation: ['deployContract', 'updateContract'],
			},
		},
		default: '',
		placeholder: 'access(all) contract MyContract { ... }',
		description: 'The Cadence code for the contract',
	},
	{
		displayName: 'Event Name',
		name: 'eventName',
		type: 'string',
		displayOptions: {
			show: {
				resource: ['contracts'],
				operation: ['getContractEvents'],
			},
		},
		default: '',
		placeholder: 'TokensMinted',
		description: 'Specific event name to filter (leave empty for all contract events)',
	},
	{
		displayName: 'Start Height',
		name: 'startHeight',
		type: 'number',
		required: true,
		displayOptions: {
			show: {
				resource: ['contracts'],
				operation: ['getContractEvents'],
			},
		},
		default: 0,
		description: 'Block height to start searching from',
	},
	{
		displayName: 'End Height',
		name: 'endHeight',
		type: 'number',
		required: true,
		displayOptions: {
			show: {
				resource: ['contracts'],
				operation: ['getContractEvents'],
			},
		},
		default: 0,
		description: 'Block height to end search at (max 250 blocks range)',
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: {
			show: {
				resource: ['contracts'],
				operation: ['getContract'],
			},
		},
		options: [
			{
				displayName: 'Decode Source',
				name: 'decodeSource',
				type: 'boolean',
				default: true,
				description: 'Whether to decode the contract source from base64',
			},
		],
	},
];

export async function executeContractsOperation(
	this: IExecuteFunctions,
	index: number,
): Promise<INodeExecutionData[]> {
	const operation = this.getNodeParameter('operation', index) as string;
	const credentials = await this.getCredentials('flowApi') as unknown as IDataObject;

	let result: INodeExecutionData[] = [];

	try {
		switch (operation) {
			case 'getContract': {
				const accountAddress = this.getNodeParameter('accountAddress', index) as string;
				const contractName = this.getNodeParameter('contractName', index) as string;
				const options = this.getNodeParameter('options', index, {}) as { decodeSource?: boolean };
				const decodeSource = options.decodeSource !== false;
				
				const endpoint = `/accounts/${accountAddress}`;
				const response = await flowApiRequest.call(this, 'GET', endpoint, { expand: 'contracts' }) as IDataObject;
				
				const contracts = (response.contracts || {}) as Record<string, string>;
				const contractSource = contracts[contractName];
				
				if (!contractSource) {
					throw new NodeApiError(this.getNode(), {
						message: `Contract '${contractName}' not found on account ${accountAddress}`,
					});
				}
				
				let source: string = contractSource;
				if (decodeSource && typeof contractSource === 'string') {
					try {
						source = Buffer.from(contractSource, 'base64').toString('utf-8');
					} catch {
						// Keep original if decoding fails
					}
				}
				
				result = [{
					json: {
						address: response.address,
						contractName,
						source,
						sourceBase64: contractSource,
						allContracts: Object.keys(contracts),
					},
				}];
				break;
			}

			case 'deployContract': {
				const contractName = this.getNodeParameter('newContractName', index) as string;
				const contractCode = this.getNodeParameter('contractCode', index) as string;
				
				const signerAddress = credentials.accountAddress as string;
				const privateKey = credentials.privateKey as string;
				const keyIndex = (credentials.keyIndex as number) || 0;
				const hashAlgorithm = (credentials.hashAlgorithm as string) || 'SHA3_256';
				const signatureAlgorithm = (credentials.signatureAlgorithm as string) || 'ECDSA_P256';
				const network = (credentials.network as string) || 'mainnet';
				
				const script = TRANSACTION_TEMPLATES.DEPLOY_CONTRACT
					.replace('__CONTRACT_NAME__', contractName)
					.replace('__CONTRACT_CODE__', Buffer.from(contractCode).toString('hex'));
				
				const accountResponse = await flowApiRequest.call(this, 'GET', `/accounts/${signerAddress}`, { expand: 'keys' }) as IDataObject;
				const keys = accountResponse.keys as FlowAccountKey[] | undefined;
				const keyInfo = keys?.find((k) => String(k.index) === String(keyIndex));
				const sequenceNumber = keyInfo?.sequence_number || '0';
				
				const blockResponse = await flowApiRequest.call(this, 'GET', '/blocks', { height: 'sealed' }) as IDataObject | IDataObject[];
				const latestBlock = Array.isArray(blockResponse) ? blockResponse[0] : blockResponse;
				const blockHeader = latestBlock.header as IDataObject;
				
				const flowCredentials: FlowCredentials = {
					network: network as 'mainnet' | 'testnet' | 'custom',
					accountAddress: signerAddress,
					privateKey,
					keyIndex,
					hashAlgorithm: hashAlgorithm as 'SHA3_256' | 'SHA2_256',
					signatureAlgorithm: signatureAlgorithm as 'ECDSA_P256' | 'ECDSA_secp256k1',
				};
				
				const signedTx = buildAndSignTransaction({
					script,
					referenceBlockId: blockHeader.id as string,
					gasLimit: '9999',
					proposerSequenceNumber: sequenceNumber,
					authorizers: [signerAddress],
				}, flowCredentials);
				
				const submitResponse = await flowApiRequest.call(this, 'POST', '/transactions', {}, {
					script: signedTx.script,
					arguments: signedTx.arguments,
					reference_block_id: signedTx.reference_block_id,
					gas_limit: signedTx.gas_limit,
					proposal_key: signedTx.proposal_key,
					payer: signedTx.payer,
					authorizers: signedTx.authorizers,
					payload_signatures: signedTx.payload_signatures,
					envelope_signatures: signedTx.envelope_signatures,
				}) as IDataObject;
				
				result = [{
					json: {
						transactionId: submitResponse.id,
						contractName,
						deployedTo: signerAddress,
						status: 'SUBMITTED',
						message: 'Contract deployment transaction submitted.',
					},
				}];
				break;
			}

			case 'updateContract': {
				const contractName = this.getNodeParameter('contractName', index) as string;
				const contractCode = this.getNodeParameter('contractCode', index) as string;
				
				const signerAddress = credentials.accountAddress as string;
				const privateKey = credentials.privateKey as string;
				const keyIndex = (credentials.keyIndex as number) || 0;
				const hashAlgorithm = (credentials.hashAlgorithm as string) || 'SHA3_256';
				const signatureAlgorithm = (credentials.signatureAlgorithm as string) || 'ECDSA_P256';
				const network = (credentials.network as string) || 'mainnet';
				
				const script = TRANSACTION_TEMPLATES.UPDATE_CONTRACT
					.replace('__CONTRACT_NAME__', contractName)
					.replace('__CONTRACT_CODE__', Buffer.from(contractCode).toString('hex'));
				
				const accountResponse = await flowApiRequest.call(this, 'GET', `/accounts/${signerAddress}`, { expand: 'keys' }) as IDataObject;
				const keys = accountResponse.keys as FlowAccountKey[] | undefined;
				const keyInfo = keys?.find((k) => String(k.index) === String(keyIndex));
				const sequenceNumber = keyInfo?.sequence_number || '0';
				
				const blockResponse = await flowApiRequest.call(this, 'GET', '/blocks', { height: 'sealed' }) as IDataObject | IDataObject[];
				const latestBlock = Array.isArray(blockResponse) ? blockResponse[0] : blockResponse;
				const blockHeader = latestBlock.header as IDataObject;
				
				const flowCredentials: FlowCredentials = {
					network: network as 'mainnet' | 'testnet' | 'custom',
					accountAddress: signerAddress,
					privateKey,
					keyIndex,
					hashAlgorithm: hashAlgorithm as 'SHA3_256' | 'SHA2_256',
					signatureAlgorithm: signatureAlgorithm as 'ECDSA_P256' | 'ECDSA_secp256k1',
				};
				
				const signedTx = buildAndSignTransaction({
					script,
					referenceBlockId: blockHeader.id as string,
					gasLimit: '9999',
					proposerSequenceNumber: sequenceNumber,
					authorizers: [signerAddress],
				}, flowCredentials);
				
				const submitResponse = await flowApiRequest.call(this, 'POST', '/transactions', {}, {
					script: signedTx.script,
					arguments: signedTx.arguments,
					reference_block_id: signedTx.reference_block_id,
					gas_limit: signedTx.gas_limit,
					proposal_key: signedTx.proposal_key,
					payer: signedTx.payer,
					authorizers: signedTx.authorizers,
					payload_signatures: signedTx.payload_signatures,
					envelope_signatures: signedTx.envelope_signatures,
				}) as IDataObject;
				
				result = [{
					json: {
						transactionId: submitResponse.id,
						contractName,
						updatedOn: signerAddress,
						status: 'SUBMITTED',
						message: 'Contract update transaction submitted.',
					},
				}];
				break;
			}

			case 'getContractEvents': {
				const accountAddress = this.getNodeParameter('accountAddress', index) as string;
				const contractName = this.getNodeParameter('contractName', index) as string;
				const eventName = this.getNodeParameter('eventName', index, '') as string;
				const startHeight = this.getNodeParameter('startHeight', index) as number;
				const endHeight = this.getNodeParameter('endHeight', index) as number;
				
				let eventType = `A.${accountAddress.replace('0x', '')}.${contractName}`;
				if (eventName) {
					eventType += `.${eventName}`;
				}
				
				const endpoint = `/events`;
				const response = await flowApiRequest.call(this, 'GET', endpoint, {
					type: eventType,
					start_height: startHeight,
					end_height: endHeight,
				}) as unknown as IDataObject[];
				
				const events: IDataObject[] = [];
				
				if (Array.isArray(response)) {
					for (const blockEvents of response) {
						const blockEventsList = blockEvents.events as IDataObject[] | undefined;
						if (blockEventsList) {
							for (const event of blockEventsList) {
								let payload = event.payload as string | IDataObject;
								if (typeof payload === 'string') {
									try {
										payload = JSON.parse(Buffer.from(payload, 'base64').toString('utf-8')) as IDataObject;
									} catch {
										payload = { raw: payload };
									}
								}
								
								events.push({
									blockId: blockEvents.block_id,
									blockHeight: parseInt(blockEvents.block_height as string, 10),
									blockTimestamp: blockEvents.block_timestamp,
									type: event.type,
									transactionId: event.transaction_id,
									transactionIndex: event.transaction_index,
									eventIndex: event.event_index,
									payload,
								});
							}
						}
					}
				}
				
				result = [{
					json: {
						eventType,
						startHeight,
						endHeight,
						totalEvents: events.length,
						events,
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
