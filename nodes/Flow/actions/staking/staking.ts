/**
 * n8n-nodes-flow: Flow Blockchain Staking Operations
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
import { flowApiRequest, executeScript } from '../../transport/flowApi';
import { FLOW_CONTRACTS } from '../../constants/constants';
import { decodeCadenceValue } from '../../utils/cadenceUtils';
import type { CadenceValue } from '../../types';

export const stakingOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['staking'],
			},
		},
		options: [
			{
				name: 'Get Staking Info',
				value: 'getStakingInfo',
				description: 'Get staking information for a delegator',
				action: 'Get staking info',
			},
			{
				name: 'Get Nodes',
				value: 'getNodes',
				description: 'Get list of staking nodes',
				action: 'Get nodes',
			},
			{
				name: 'Get Node Info',
				value: 'getNodeInfo',
				description: 'Get information about a specific node',
				action: 'Get node info',
			},
			{
				name: 'Get Epoch Info',
				value: 'getEpochInfo',
				description: 'Get current epoch information',
				action: 'Get epoch info',
			},
			{
				name: 'Get Rewards',
				value: 'getRewards',
				description: 'Get staking rewards for an account',
				action: 'Get rewards',
			},
		],
		default: 'getStakingInfo',
	},
];

export const stakingFields: INodeProperties[] = [
	{
		displayName: 'Account Address',
		name: 'accountAddress',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['staking'],
				operation: ['getStakingInfo', 'getRewards'],
			},
		},
		default: '',
		placeholder: '0x1654653399040a61',
		description: 'The Flow account address to get staking info for',
	},
	{
		displayName: 'Node ID',
		name: 'nodeId',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['staking'],
				operation: ['getNodeInfo'],
			},
		},
		default: '',
		placeholder: 'node-id-string',
		description: 'The ID of the staking node',
	},
	{
		displayName: 'Node Role',
		name: 'nodeRole',
		type: 'options',
		displayOptions: {
			show: {
				resource: ['staking'],
				operation: ['getNodes'],
			},
		},
		options: [
			{ name: 'All', value: 'all' },
			{ name: 'Collection', value: '1' },
			{ name: 'Consensus', value: '2' },
			{ name: 'Execution', value: '3' },
			{ name: 'Verification', value: '4' },
			{ name: 'Access', value: '5' },
		],
		default: 'all',
		description: 'Filter nodes by role',
	},
];

const STAKING_SCRIPTS = {
	getStakingInfo: `
import FlowIDTableStaking from STAKING_ADDRESS

access(all) fun main(address: Address): {String: AnyStruct}? {
    let account = getAccount(address)
    let delegatorCap = account.capabilities.get<&FlowIDTableStaking.NodeDelegator>(/public/flowStakingDelegator)
    if delegatorCap == nil { return nil }
    let delegatorRef = delegatorCap!.borrow()
    if delegatorRef == nil { return nil }
    let info: {String: AnyStruct} = {}
    info["id"] = delegatorRef!.id
    info["nodeID"] = delegatorRef!.nodeID
    return info
}
`,
	getNodes: `
import FlowIDTableStaking from STAKING_ADDRESS

access(all) fun main(): [FlowIDTableStaking.NodeInfo] {
    return FlowIDTableStaking.getStakedNodeIDs()
        .map(fun(nodeID: String): FlowIDTableStaking.NodeInfo {
            return FlowIDTableStaking.NodeInfo(nodeID: nodeID)
        })
}
`,
	getNodeInfo: `
import FlowIDTableStaking from STAKING_ADDRESS

access(all) fun main(nodeID: String): FlowIDTableStaking.NodeInfo {
    return FlowIDTableStaking.NodeInfo(nodeID: nodeID)
}
`,
	getEpochInfo: `
import FlowEpoch from EPOCH_ADDRESS

access(all) fun main(): {String: AnyStruct} {
    let info: {String: AnyStruct} = {}
    info["currentEpochCounter"] = FlowEpoch.currentEpochCounter
    info["currentEpochPhase"] = FlowEpoch.currentEpochPhase.rawValue
    info["epochMetadata"] = FlowEpoch.getEpochMetadata(FlowEpoch.currentEpochCounter)
    return info
}
`,
	getRewards: `
import FlowIDTableStaking from STAKING_ADDRESS

access(all) fun main(address: Address): UFix64 {
    let account = getAccount(address)
    let delegatorCap = account.capabilities.get<&FlowIDTableStaking.NodeDelegator>(/public/flowStakingDelegator)
    if delegatorCap == nil { return 0.0 }
    let delegatorRef = delegatorCap!.borrow()
    if delegatorRef == nil { return 0.0 }
    return delegatorRef!.delegatorRewards()
}
`,
};

export async function executeStakingOperation(
	this: IExecuteFunctions,
	index: number,
): Promise<INodeExecutionData[]> {
	const operation = this.getNodeParameter('operation', index) as string;
	const credentials = await this.getCredentials('flowApi') as unknown as IDataObject;
	const network = credentials.network as string;

	const contracts = FLOW_CONTRACTS[network] || FLOW_CONTRACTS.mainnet;
	const stakingAddress = contracts.FlowIDTableStaking;
	const epochAddress = contracts.FlowEpoch;

	let result: INodeExecutionData[] = [];

	try {
		switch (operation) {
			case 'getStakingInfo': {
				const accountAddress = this.getNodeParameter('accountAddress', index) as string;
				
				const script = STAKING_SCRIPTS.getStakingInfo
					.replace('STAKING_ADDRESS', stakingAddress);
				
				const args = [{ type: 'Address', value: accountAddress }] as IDataObject[];
				const response = await executeScript.call(this, script, args);
				
				let stakingInfo = null;
				if (response.decodedValue) {
					stakingInfo = decodeCadenceValue(response.decodedValue as CadenceValue);
				}
				
				result = [{
					json: {
						address: accountAddress,
						stakingInfo: stakingInfo as IDataObject | null,
						hasStakingInfo: stakingInfo !== null,
					},
				}];
				break;
			}

			case 'getNodes': {
				const nodeRole = this.getNodeParameter('nodeRole', index) as string;
				
				const endpoint = '/network/snapshot/latest';
				
				try {
					const response = await flowApiRequest.call(this, 'GET', endpoint) as IDataObject;
					
					let nodes = (response.nodes || []) as IDataObject[];
					
					if (nodeRole !== 'all') {
						nodes = nodes.filter((node) => node.role === nodeRole);
					}
					
					result = [{
						json: {
							totalNodes: nodes.length,
							nodes,
							filterRole: nodeRole,
						},
					}];
				} catch {
					const script = STAKING_SCRIPTS.getNodes
						.replace('STAKING_ADDRESS', stakingAddress);
					
					const response = await executeScript.call(this, script, []);
					
					let nodesList = null;
					if (response.decodedValue) {
						nodesList = decodeCadenceValue(response.decodedValue as CadenceValue);
					}
					
					result = [{
						json: {
							nodes: (nodesList || []) as IDataObject[],
						},
					}];
				}
				break;
			}

			case 'getNodeInfo': {
				const nodeId = this.getNodeParameter('nodeId', index) as string;
				
				const script = STAKING_SCRIPTS.getNodeInfo
					.replace('STAKING_ADDRESS', stakingAddress);
				
				const args = [{ type: 'String', value: nodeId }] as IDataObject[];
				const response = await executeScript.call(this, script, args);
				
				let nodeInfo = null;
				if (response.decodedValue) {
					nodeInfo = decodeCadenceValue(response.decodedValue as CadenceValue);
				}
				
				result = [{
					json: {
						nodeId,
						nodeInfo: nodeInfo as IDataObject | null,
					},
				}];
				break;
			}

			case 'getEpochInfo': {
				const script = STAKING_SCRIPTS.getEpochInfo
					.replace('EPOCH_ADDRESS', epochAddress);
				
				try {
					const response = await executeScript.call(this, script, []);
					
					let epochInfo = null;
					if (response.decodedValue) {
						epochInfo = decodeCadenceValue(response.decodedValue as CadenceValue);
					}
					
					result = [{
						json: {
							epochInfo: epochInfo as IDataObject | null,
						},
					}];
				} catch {
					const blockResponse = await flowApiRequest.call(this, 'GET', '/blocks', { height: 'sealed' }) as IDataObject | IDataObject[];
					const block = (Array.isArray(blockResponse) ? blockResponse[0] : blockResponse) as IDataObject;
					const header = block?.header as IDataObject | undefined;
					
					result = [{
						json: {
							currentBlockHeight: header?.height,
							timestamp: header?.timestamp,
							note: 'Full epoch info requires FlowEpoch contract access',
						},
					}];
				}
				break;
			}

			case 'getRewards': {
				const accountAddress = this.getNodeParameter('accountAddress', index) as string;
				
				const script = STAKING_SCRIPTS.getRewards
					.replace('STAKING_ADDRESS', stakingAddress);
				
				const args = [{ type: 'Address', value: accountAddress }] as IDataObject[];
				
				try {
					const response = await executeScript.call(this, script, args);
					
					let rewards = '0.0';
					if (response.decodedValue) {
						const decoded = decodeCadenceValue(response.decodedValue as CadenceValue);
						rewards = String(decoded) || '0.0';
					}
					
					result = [{
						json: {
							address: accountAddress,
							rewards,
							rewardsFormatted: `${rewards} FLOW`,
						},
					}];
				} catch {
					result = [{
						json: {
							address: accountAddress,
							rewards: '0.0',
							rewardsFormatted: '0.0 FLOW',
							note: 'No staking rewards found or account has no delegator',
						},
					}];
				}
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
