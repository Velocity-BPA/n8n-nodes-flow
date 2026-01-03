/**
 * n8n-nodes-flow: Flow Blockchain Integration Node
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
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';

// Import operations and fields from all resources
import { accountsOperations, accountsFields, executeAccountsOperation } from './actions/accounts/accounts';
import { transactionsOperations, transactionsFields, executeTransactionsOperation } from './actions/transactions/transactions';
import { scriptsOperations, scriptsFields, executeScriptsOperation } from './actions/scripts/scripts';
import { blocksOperations, blocksFields, executeBlocksOperation } from './actions/blocks/blocks';
import { eventsOperations, eventsFields, executeEventsOperation } from './actions/events/events';
import { collectionsOperations, collectionsFields, executeCollectionsOperation } from './actions/collections/collections';
import { nftsOperations, nftsFields, executeNftsOperation } from './actions/nfts/nfts';
import { flowTokenOperations, flowTokenFields, executeFlowTokenOperation } from './actions/flowToken/flowToken';
import { stakingOperations, stakingFields, executeStakingOperation } from './actions/staking/staking';
import { contractsOperations, contractsFields, executeContractsOperation } from './actions/contracts/contracts';
import { nbaTopShotOperations, nbaTopShotFields, executeNbaTopShotOperation } from './actions/nbaTopShot/nbaTopShot';
import { utilityOperations, utilityFields, executeUtilityOperation } from './actions/utility/utility';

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

export class Flow implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Flow',
		name: 'flow',
		icon: 'file:flow.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Interact with the Flow blockchain for NFTs, tokens, smart contracts, and more',
		defaults: {
			name: 'Flow',
		},
		inputs: ['main'],
		outputs: ['main'],
		credentials: [
			{
				name: 'flowApi',
				required: true,
			},
		],
		properties: [
			// Resource selector
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Account',
						value: 'accounts',
						description: 'Manage Flow accounts, keys, and storage',
					},
					{
						name: 'Block',
						value: 'blocks',
						description: 'Query blockchain blocks and headers',
					},
					{
						name: 'Collection',
						value: 'collections',
						description: 'Query transaction collections',
					},
					{
						name: 'Contract',
						value: 'contracts',
						description: 'Deploy, update, and query smart contracts',
					},
					{
						name: 'Event',
						value: 'events',
						description: 'Query blockchain events',
					},
					{
						name: 'FLOW Token',
						value: 'flowToken',
						description: 'Manage FLOW token balances and transfers',
					},
					{
						name: 'NBA Top Shot',
						value: 'nbaTopShot',
						description: 'Query NBA Top Shot moments and sets',
					},
					{
						name: 'NFT',
						value: 'nfts',
						description: 'Manage NFTs and collections',
					},
					{
						name: 'Script',
						value: 'scripts',
						description: 'Execute Cadence scripts',
					},
					{
						name: 'Staking',
						value: 'staking',
						description: 'Query staking information and rewards',
					},
					{
						name: 'Transaction',
						value: 'transactions',
						description: 'Build, sign, and submit transactions',
					},
					{
						name: 'Utility',
						value: 'utility',
						description: 'Signing, encoding, and network utilities',
					},
				],
				default: 'accounts',
			},
			// All operations and fields
			...accountsOperations,
			...accountsFields,
			...transactionsOperations,
			...transactionsFields,
			...scriptsOperations,
			...scriptsFields,
			...blocksOperations,
			...blocksFields,
			...eventsOperations,
			...eventsFields,
			...collectionsOperations,
			...collectionsFields,
			...nftsOperations,
			...nftsFields,
			...flowTokenOperations,
			...flowTokenFields,
			...stakingOperations,
			...stakingFields,
			...contractsOperations,
			...contractsFields,
			...nbaTopShotOperations,
			...nbaTopShotFields,
			...utilityOperations,
			...utilityFields,
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		// Show licensing notice once per node load
		showLicensingNotice();

		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		const resource = this.getNodeParameter('resource', 0) as string;

		for (let i = 0; i < items.length; i++) {
			try {
				let result: INodeExecutionData[] = [];

				switch (resource) {
					case 'accounts':
						result = await executeAccountsOperation.call(this, i);
						break;
					case 'transactions':
						result = await executeTransactionsOperation.call(this, i);
						break;
					case 'scripts':
						result = await executeScriptsOperation.call(this, i);
						break;
					case 'blocks':
						result = await executeBlocksOperation.call(this, i);
						break;
					case 'events':
						result = await executeEventsOperation.call(this, i);
						break;
					case 'collections':
						result = await executeCollectionsOperation.call(this, i);
						break;
					case 'nfts':
						result = await executeNftsOperation.call(this, i);
						break;
					case 'flowToken':
						result = await executeFlowTokenOperation.call(this, i);
						break;
					case 'staking':
						result = await executeStakingOperation.call(this, i);
						break;
					case 'contracts':
						result = await executeContractsOperation.call(this, i);
						break;
					case 'nbaTopShot':
						result = await executeNbaTopShotOperation.call(this, i);
						break;
					case 'utility':
						result = await executeUtilityOperation.call(this, i);
						break;
					default:
						throw new Error(`Unknown resource: ${resource}`);
				}

				returnData.push(...result);
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: {
							error: (error as Error).message,
						},
						pairedItem: { item: i },
					});
					continue;
				}
				throw error;
			}
		}

		return [returnData];
	}
}
