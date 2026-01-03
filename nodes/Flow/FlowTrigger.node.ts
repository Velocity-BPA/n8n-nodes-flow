/**
 * n8n-nodes-flow: Flow Blockchain Trigger Node
 *
 * Copyright (c) 2025 Velocity BPA
 * Licensed under the Business Source License 1.1 (BSL 1.1)
 * See LICENSE file for details
 *
 * [Velocity BPA Licensing Notice]
 * This n8n node is licensed under the Business Source License 1.1 (BSL 1.1).
 * Use of this node by for-profit organizations in production environments
 * requires a commercial license from Velocity BPA.
 * For licensing information, visit https://velobpa.com/licensing or contact licensing@velobpa.com.
 */

import type {
	IPollFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';
import { flowApiRequest } from './transport/flowApi';
import { decodeCadenceValue } from './utils/cadenceUtils';
import { FLOW_CONTRACTS, FLOW_EVENT_TYPES } from './constants/constants';

// Log licensing notice once
let licensingNoticeShown = false;
function showLicensingNotice() {
	if (!licensingNoticeShown) {
		console.warn(`
[Velocity BPA Licensing Notice]

This n8n node is licensed under the Business Source License 1.1 (BSL 1.1).

Use of this node by for-profit organizations in production environments requires a commercial license from Velocity BPA.

For licensing information, visit https://velobpa.com/licensing or contact licensing@velobpa.com.
`);
		licensingNoticeShown = true;
	}
}

export class FlowTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Flow Trigger',
		name: 'flowTrigger',
		icon: 'file:flow.svg',
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["triggerType"]}}',
		description: 'Triggers workflow on Flow blockchain events',
		defaults: {
			name: 'Flow Trigger',
		},
		inputs: [],
		outputs: ['main'],
		credentials: [
			{
				name: 'flowApi',
				required: true,
			},
		],
		polling: true,
		properties: [
			{
				displayName: 'Trigger Type',
				name: 'triggerType',
				type: 'options',
				options: [
					{
						name: 'New Block',
						value: 'newBlock',
						description: 'Trigger on new block production',
					},
					{
						name: 'Contract Event',
						value: 'contractEvent',
						description: 'Trigger on specific contract event',
					},
					{
						name: 'Account Transaction',
						value: 'accountTransaction',
						description: 'Trigger on transactions involving an account',
					},
					{
						name: 'NFT Transfer',
						value: 'nftTransfer',
						description: 'Trigger on NFT transfer events',
					},
					{
						name: 'Large Transfer Alert',
						value: 'largeTransferAlert',
						description: 'Trigger when FLOW transfer exceeds threshold',
					},
				],
				default: 'newBlock',
			},
			// Contract Event fields
			{
				displayName: 'Event Type',
				name: 'eventType',
				type: 'options',
				displayOptions: {
					show: {
						triggerType: ['contractEvent'],
					},
				},
				options: [
					{
						name: 'Custom Event',
						value: 'custom',
						description: 'Specify a custom event type',
					},
					{
						name: 'FLOW Token Deposited',
						value: 'flowDeposit',
						description: 'FLOW tokens deposited to vault',
					},
					{
						name: 'FLOW Token Withdrawn',
						value: 'flowWithdraw',
						description: 'FLOW tokens withdrawn from vault',
					},
					{
						name: 'NFT Deposited',
						value: 'nftDeposit',
						description: 'NFT deposited to collection',
					},
					{
						name: 'NFT Withdrawn',
						value: 'nftWithdraw',
						description: 'NFT withdrawn from collection',
					},
				],
				default: 'custom',
			},
			{
				displayName: 'Custom Event Type',
				name: 'customEventType',
				type: 'string',
				displayOptions: {
					show: {
						triggerType: ['contractEvent'],
						eventType: ['custom'],
					},
				},
				default: '',
				placeholder: 'A.0x1654653399040a61.FlowToken.TokensDeposited',
				description: 'The full event type identifier',
			},
			// Account Transaction fields
			{
				displayName: 'Account Address',
				name: 'accountAddress',
				type: 'string',
				displayOptions: {
					show: {
						triggerType: ['accountTransaction'],
					},
				},
				default: '',
				placeholder: '0x1654653399040a61',
				description: 'The account address to watch for transactions',
			},
			// NFT Transfer fields
			{
				displayName: 'NFT Contract Address',
				name: 'nftContractAddress',
				type: 'string',
				displayOptions: {
					show: {
						triggerType: ['nftTransfer'],
					},
				},
				default: '',
				placeholder: '0x1654653399040a61',
				description: 'The NFT contract address to watch (leave empty for all NFTs)',
			},
			{
				displayName: 'Watch Address',
				name: 'watchAddress',
				type: 'string',
				displayOptions: {
					show: {
						triggerType: ['nftTransfer'],
					},
				},
				default: '',
				placeholder: '0x1654653399040a61',
				description: 'Only trigger for transfers involving this address (leave empty for all)',
			},
			// Large Transfer Alert fields
			{
				displayName: 'Threshold (FLOW)',
				name: 'threshold',
				type: 'number',
				displayOptions: {
					show: {
						triggerType: ['largeTransferAlert'],
					},
				},
				default: 1000,
				description: 'Minimum FLOW amount to trigger alert',
			},
			// Common options
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				options: [
					{
						displayName: 'Block Range',
						name: 'blockRange',
						type: 'number',
						default: 10,
						description: 'Number of blocks to check per poll (max 250)',
					},
					{
						displayName: 'Include Block Details',
						name: 'includeBlockDetails',
						type: 'boolean',
						default: false,
						description: 'Whether to include full block details in output',
					},
				],
			},
		],
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		// Show licensing notice once
		showLicensingNotice();

		const triggerType = this.getNodeParameter('triggerType') as string;
		const options = this.getNodeParameter('options', {}) as {
			blockRange?: number;
			includeBlockDetails?: boolean;
		};
		const blockRange = Math.min(options.blockRange || 10, 250);
		const credentials = await this.getCredentials('flowApi');
		const network = credentials.network as string;

		// Get the last processed block height from workflow state
		const workflowStaticData = this.getWorkflowStaticData('node');
		let lastProcessedHeight = workflowStaticData.lastProcessedHeight as number | undefined;

		try {
			// Get latest sealed block
			const blockResponse = await flowApiRequest.call(this, 'GET', '/blocks', { height: 'sealed' });
			const latestBlock = Array.isArray(blockResponse) ? blockResponse[0] : blockResponse;
			const latestHeight = parseInt(latestBlock.header.height, 10);

			// Initialize last processed height if not set
			if (lastProcessedHeight === undefined) {
				lastProcessedHeight = latestHeight - 1;
				workflowStaticData.lastProcessedHeight = lastProcessedHeight;
				return null; // First run, just initialize
			}

			// No new blocks
			if (latestHeight <= lastProcessedHeight) {
				return null;
			}

			const startHeight = lastProcessedHeight + 1;
			const endHeight = Math.min(startHeight + blockRange - 1, latestHeight);

			let results: INodeExecutionData[] = [];

			switch (triggerType) {
				case 'newBlock': {
					// Get blocks in range
					for (let height = startHeight; height <= endHeight; height++) {
						try {
							const block = await flowApiRequest.call(this, 'GET', '/blocks', { height: String(height) });
							const blockData = Array.isArray(block) ? block[0] : block;
							
							if (options.includeBlockDetails) {
								results.push({
									json: {
										triggerType: 'newBlock',
										block: blockData,
									},
								});
							} else {
								results.push({
									json: {
										triggerType: 'newBlock',
										blockId: blockData.header.id,
										blockHeight: blockData.header.height,
										timestamp: blockData.header.timestamp,
										parentId: blockData.header.parent_id,
									},
								});
							}
						} catch {
							// Skip blocks that can't be fetched
						}
					}
					break;
				}

				case 'contractEvent': {
					const eventTypeOption = this.getNodeParameter('eventType') as string;
					let eventType: string;

					if (eventTypeOption === 'custom') {
						eventType = this.getNodeParameter('customEventType') as string;
					} else {
						// Map preset event types
						const contracts = FLOW_CONTRACTS[network as keyof typeof FLOW_CONTRACTS] || FLOW_CONTRACTS.mainnet;
						const eventTypes = FLOW_EVENT_TYPES[network as keyof typeof FLOW_EVENT_TYPES] || FLOW_EVENT_TYPES.mainnet;

						switch (eventTypeOption) {
							case 'flowDeposit':
								eventType = eventTypes.FLOW_DEPOSIT;
								break;
							case 'flowWithdraw':
								eventType = eventTypes.FLOW_WITHDRAW;
								break;
							case 'nftDeposit':
								eventType = `A.${contracts.NonFungibleToken.replace('0x', '')}.NonFungibleToken.Deposited`;
								break;
							case 'nftWithdraw':
								eventType = `A.${contracts.NonFungibleToken.replace('0x', '')}.NonFungibleToken.Withdrawn`;
								break;
							default:
								throw new NodeApiError(this.getNode(), {
									message: `Unknown event type: ${eventTypeOption}`,
								});
						}
					}

					// Query events
					const eventsResponse = await flowApiRequest.call(this, 'GET', '/events', {
						type: eventType,
						start_height: startHeight,
						end_height: endHeight,
					});

					if (Array.isArray(eventsResponse)) {
						for (const blockEvents of eventsResponse) {
							if (blockEvents.events && blockEvents.events.length > 0) {
								for (const event of blockEvents.events) {
									let payload = event.payload;
									if (typeof payload === 'string') {
										try {
											payload = JSON.parse(Buffer.from(payload, 'base64').toString('utf-8'));
											payload = decodeCadenceValue(payload);
										} catch {
											// Keep original
										}
									}

									results.push({
										json: {
											triggerType: 'contractEvent',
											eventType: event.type,
											blockId: blockEvents.block_id,
											blockHeight: blockEvents.block_height,
											blockTimestamp: blockEvents.block_timestamp,
											transactionId: event.transaction_id,
											transactionIndex: event.transaction_index,
											eventIndex: event.event_index,
											payload,
										},
									});
								}
							}
						}
					}
					break;
				}

				case 'accountTransaction': {
					const accountAddress = this.getNodeParameter('accountAddress') as string;
					const normalizedAddress = accountAddress.toLowerCase();

					// Check deposit events to this account
					const contracts = FLOW_CONTRACTS[network as keyof typeof FLOW_CONTRACTS] || FLOW_CONTRACTS.mainnet;
					const depositEventType = `A.${contracts.FlowToken.replace('0x', '')}.FlowToken.TokensDeposited`;

					const eventsResponse = await flowApiRequest.call(this, 'GET', '/events', {
						type: depositEventType,
						start_height: startHeight,
						end_height: endHeight,
					});

					if (Array.isArray(eventsResponse)) {
						for (const blockEvents of eventsResponse) {
							if (blockEvents.events && blockEvents.events.length > 0) {
								for (const event of blockEvents.events) {
									let payload = event.payload;
									if (typeof payload === 'string') {
										try {
											payload = JSON.parse(Buffer.from(payload, 'base64').toString('utf-8'));
											payload = decodeCadenceValue(payload);
										} catch {
											// Keep original
										}
									}

									// Check if event involves the watched account
									const toAddress = payload?.to?.toLowerCase?.() || '';
									if (toAddress.includes(normalizedAddress.replace('0x', ''))) {
										results.push({
											json: {
												triggerType: 'accountTransaction',
												accountAddress,
												blockId: blockEvents.block_id,
												blockHeight: blockEvents.block_height,
												transactionId: event.transaction_id,
												eventType: event.type,
												payload,
											},
										});
									}
								}
							}
						}
					}
					break;
				}

				case 'nftTransfer': {
					const nftContractAddress = this.getNodeParameter('nftContractAddress', '') as string;
					const watchAddress = this.getNodeParameter('watchAddress', '') as string;
					const contracts = FLOW_CONTRACTS[network as keyof typeof FLOW_CONTRACTS] || FLOW_CONTRACTS.mainnet;

					// Build event type for NFT deposits
					let eventType: string;
					if (nftContractAddress) {
						eventType = `A.${nftContractAddress.replace('0x', '')}.NonFungibleToken.Deposited`;
					} else {
						eventType = `A.${contracts.NonFungibleToken.replace('0x', '')}.NonFungibleToken.Deposited`;
					}

					const eventsResponse = await flowApiRequest.call(this, 'GET', '/events', {
						type: eventType,
						start_height: startHeight,
						end_height: endHeight,
					});

					if (Array.isArray(eventsResponse)) {
						for (const blockEvents of eventsResponse) {
							if (blockEvents.events && blockEvents.events.length > 0) {
								for (const event of blockEvents.events) {
									let payload = event.payload;
									if (typeof payload === 'string') {
										try {
											payload = JSON.parse(Buffer.from(payload, 'base64').toString('utf-8'));
											payload = decodeCadenceValue(payload);
										} catch {
											// Keep original
										}
									}

									// Filter by watch address if specified
									if (watchAddress) {
										const toAddress = payload?.to?.toLowerCase?.() || '';
										const fromAddress = payload?.from?.toLowerCase?.() || '';
										const normalizedWatch = watchAddress.toLowerCase().replace('0x', '');

										if (!toAddress.includes(normalizedWatch) && !fromAddress.includes(normalizedWatch)) {
											continue;
										}
									}

									results.push({
										json: {
											triggerType: 'nftTransfer',
											blockId: blockEvents.block_id,
											blockHeight: blockEvents.block_height,
											blockTimestamp: blockEvents.block_timestamp,
											transactionId: event.transaction_id,
											eventType: event.type,
											payload,
										},
									});
								}
							}
						}
					}
					break;
				}

				case 'largeTransferAlert': {
					const threshold = this.getNodeParameter('threshold') as number;
					const contracts = FLOW_CONTRACTS[network as keyof typeof FLOW_CONTRACTS] || FLOW_CONTRACTS.mainnet;
					const depositEventType = `A.${contracts.FlowToken.replace('0x', '')}.FlowToken.TokensDeposited`;

					const eventsResponse = await flowApiRequest.call(this, 'GET', '/events', {
						type: depositEventType,
						start_height: startHeight,
						end_height: endHeight,
					});

					if (Array.isArray(eventsResponse)) {
						for (const blockEvents of eventsResponse) {
							if (blockEvents.events && blockEvents.events.length > 0) {
								for (const event of blockEvents.events) {
									let payload = event.payload;
									if (typeof payload === 'string') {
										try {
											payload = JSON.parse(Buffer.from(payload, 'base64').toString('utf-8'));
											payload = decodeCadenceValue(payload);
										} catch {
											// Keep original
										}
									}

									// Check amount
									const amount = parseFloat(payload?.amount || '0');
									if (amount >= threshold) {
										results.push({
											json: {
												triggerType: 'largeTransferAlert',
												amount,
												threshold,
												blockId: blockEvents.block_id,
												blockHeight: blockEvents.block_height,
												blockTimestamp: blockEvents.block_timestamp,
												transactionId: event.transaction_id,
												to: payload?.to,
												payload,
											},
										});
									}
								}
							}
						}
					}
					break;
				}
			}

			// Update last processed height
			workflowStaticData.lastProcessedHeight = endHeight;

			if (results.length === 0) {
				return null;
			}

			return [results];
		} catch (error) {
			throw new NodeApiError(this.getNode(), { message: (error as Error).message });
		}
	}
}
