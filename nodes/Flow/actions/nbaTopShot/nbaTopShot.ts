/**
 * n8n-nodes-flow: Flow Blockchain NBA Top Shot Operations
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
import { executeScript } from '../../transport/flowApi';
import { FLOW_CONTRACTS } from '../../constants/constants';
import { decodeCadenceValue } from '../../utils/cadenceUtils';
import type { CadenceValue } from '../../types';

export const nbaTopShotOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['nbaTopShot'],
			},
		},
		options: [
			{
				name: 'Get Moment',
				value: 'getMoment',
				description: 'Get metadata for a specific Top Shot moment',
				action: 'Get moment',
			},
			{
				name: 'Get User Moments',
				value: 'getUserMoments',
				description: "Get all moments in a user's collection",
				action: 'Get user moments',
			},
			{
				name: 'Get Set Info',
				value: 'getSetInfo',
				description: 'Get information about a Top Shot set',
				action: 'Get set info',
			},
		],
		default: 'getMoment',
	},
];

export const nbaTopShotFields: INodeProperties[] = [
	{
		displayName: 'Owner Address',
		name: 'ownerAddress',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['nbaTopShot'],
				operation: ['getMoment'],
			},
		},
		default: '',
		placeholder: '0x1654653399040a61',
		description: 'The Flow address of the moment owner',
	},
	{
		displayName: 'Moment ID',
		name: 'momentId',
		type: 'number',
		required: true,
		displayOptions: {
			show: {
				resource: ['nbaTopShot'],
				operation: ['getMoment'],
			},
		},
		default: 0,
		description: 'The ID of the moment NFT',
	},
	{
		displayName: 'User Address',
		name: 'userAddress',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['nbaTopShot'],
				operation: ['getUserMoments'],
			},
		},
		default: '',
		placeholder: '0x1654653399040a61',
		description: "The Flow address of the user to get moments for",
	},
	{
		displayName: 'Set ID',
		name: 'setId',
		type: 'number',
		required: true,
		displayOptions: {
			show: {
				resource: ['nbaTopShot'],
				operation: ['getSetInfo'],
			},
		},
		default: 0,
		description: 'The ID of the Top Shot set',
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: {
			show: {
				resource: ['nbaTopShot'],
				operation: ['getUserMoments'],
			},
		},
		options: [
			{
				displayName: 'Include Metadata',
				name: 'includeMetadata',
				type: 'boolean',
				default: false,
				description: 'Whether to include full metadata for each moment (slower)',
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				default: 100,
				description: 'Maximum number of moments to return',
			},
		],
	},
];

const TOP_SHOT_SCRIPTS = {
	getMoment: `
import TopShot from TOP_SHOT_ADDRESS

access(all) fun main(address: Address, momentID: UInt64): {String: AnyStruct}? {
    let account = getAccount(address)
    let collectionCap = account.capabilities.get<&{TopShot.MomentCollectionPublic}>(/public/MomentCollection)
    if collectionCap == nil { return nil }
    let collectionRef = collectionCap!.borrow()
    if collectionRef == nil { return nil }
    let moment = collectionRef!.borrowMoment(id: momentID)
    if moment == nil { return nil }
    let data = moment!.data
    let metadata: {String: AnyStruct} = {}
    metadata["id"] = momentID
    metadata["playID"] = data.playID
    metadata["setID"] = data.setID
    metadata["serialNumber"] = data.serialNumber
    let playMeta = TopShot.getPlayMetaData(playID: data.playID)
    if playMeta != nil { metadata["playMetadata"] = playMeta }
    let setName = TopShot.getSetName(setID: data.setID)
    if setName != nil { metadata["setName"] = setName }
    let numMoments = TopShot.getNumMomentsInEdition(setID: data.setID, playID: data.playID)
    if numMoments != nil { metadata["editionSize"] = numMoments }
    return metadata
}
`,
	getUserMoments: `
import TopShot from TOP_SHOT_ADDRESS

access(all) fun main(address: Address): [UInt64] {
    let account = getAccount(address)
    let collectionCap = account.capabilities.get<&{TopShot.MomentCollectionPublic}>(/public/MomentCollection)
    if collectionCap == nil { return [] }
    let collectionRef = collectionCap!.borrow()
    if collectionRef == nil { return [] }
    return collectionRef!.getIDs()
}
`,
	getUserMomentsWithMetadata: `
import TopShot from TOP_SHOT_ADDRESS

access(all) fun main(address: Address, limit: Int): [{String: AnyStruct}] {
    let account = getAccount(address)
    let collectionCap = account.capabilities.get<&{TopShot.MomentCollectionPublic}>(/public/MomentCollection)
    if collectionCap == nil { return [] }
    let collectionRef = collectionCap!.borrow()
    if collectionRef == nil { return [] }
    let ids = collectionRef!.getIDs()
    let results: [{String: AnyStruct}] = []
    var count = 0
    for id in ids {
        if count >= limit { break }
        let moment = collectionRef!.borrowMoment(id: id)
        if moment != nil {
            let data = moment!.data
            let metadata: {String: AnyStruct} = {}
            metadata["id"] = id
            metadata["playID"] = data.playID
            metadata["setID"] = data.setID
            metadata["serialNumber"] = data.serialNumber
            let playMeta = TopShot.getPlayMetaData(playID: data.playID)
            if playMeta != nil { metadata["playMetadata"] = playMeta }
            results.append(metadata)
        }
        count = count + 1
    }
    return results
}
`,
	getSetInfo: `
import TopShot from TOP_SHOT_ADDRESS

access(all) fun main(setID: UInt32): {String: AnyStruct}? {
    let setName = TopShot.getSetName(setID: setID)
    if setName == nil { return nil }
    let metadata: {String: AnyStruct} = {}
    metadata["id"] = setID
    metadata["name"] = setName
    let series = TopShot.getSetSeries(setID: setID)
    if series != nil { metadata["series"] = series }
    let locked = TopShot.isSetLocked(setID: setID)
    metadata["locked"] = locked
    let plays = TopShot.getPlaysInSet(setID: setID)
    if plays != nil {
        metadata["plays"] = plays
        metadata["playCount"] = plays!.length
    }
    return metadata
}
`,
};

export async function executeNbaTopShotOperation(
	this: IExecuteFunctions,
	index: number,
): Promise<INodeExecutionData[]> {
	const operation = this.getNodeParameter('operation', index) as string;
	const credentials = await this.getCredentials('flowApi') as unknown as IDataObject;
	const network = credentials.network as string;

	const contracts = FLOW_CONTRACTS[network] || FLOW_CONTRACTS.mainnet;
	const topShotAddress = contracts.TopShot;

	let result: INodeExecutionData[] = [];

	try {
		switch (operation) {
			case 'getMoment': {
				const ownerAddress = this.getNodeParameter('ownerAddress', index) as string;
				const momentId = this.getNodeParameter('momentId', index) as number;
				
				const script = TOP_SHOT_SCRIPTS.getMoment
					.replace('TOP_SHOT_ADDRESS', topShotAddress);
				
				const args = [
					{ type: 'Address', value: ownerAddress },
					{ type: 'UInt64', value: String(momentId) },
				] as IDataObject[];
				
				const response = await executeScript.call(this, script, args);
				
				let momentData = null;
				if (response.decodedValue) {
					momentData = decodeCadenceValue(response.decodedValue as CadenceValue);
				}
				
				if (!momentData) {
					throw new NodeApiError(this.getNode(), {
						message: `Moment ${momentId} not found for owner ${ownerAddress}`,
					});
				}
				
				result = [{
					json: {
						owner: ownerAddress,
						moment: momentData as IDataObject,
					},
				}];
				break;
			}

			case 'getUserMoments': {
				const userAddress = this.getNodeParameter('userAddress', index) as string;
				const options = this.getNodeParameter('options', index, {}) as { 
					includeMetadata?: boolean;
					limit?: number;
				};
				const includeMetadata = options.includeMetadata || false;
				const limit = options.limit || 100;
				
				let script: string;
				let args: IDataObject[];
				
				if (includeMetadata) {
					script = TOP_SHOT_SCRIPTS.getUserMomentsWithMetadata
						.replace('TOP_SHOT_ADDRESS', topShotAddress);
					args = [
						{ type: 'Address', value: userAddress },
						{ type: 'Int', value: String(limit) },
					];
				} else {
					script = TOP_SHOT_SCRIPTS.getUserMoments
						.replace('TOP_SHOT_ADDRESS', topShotAddress);
					args = [{ type: 'Address', value: userAddress }];
				}
				
				const response = await executeScript.call(this, script, args);
				
				let moments: unknown[] = [];
				if (response.decodedValue) {
					const decoded = decodeCadenceValue(response.decodedValue as CadenceValue);
					moments = Array.isArray(decoded) ? decoded : [];
				}
				
				result = [{
					json: {
						address: userAddress,
						totalMoments: moments.length,
						moments: moments as IDataObject[],
						includesMetadata: includeMetadata,
					},
				}];
				break;
			}

			case 'getSetInfo': {
				const setId = this.getNodeParameter('setId', index) as number;
				
				const script = TOP_SHOT_SCRIPTS.getSetInfo
					.replace('TOP_SHOT_ADDRESS', topShotAddress);
				
				const args = [{ type: 'UInt32', value: String(setId) }] as IDataObject[];
				
				const response = await executeScript.call(this, script, args);
				
				let setInfo = null;
				if (response.decodedValue) {
					setInfo = decodeCadenceValue(response.decodedValue as CadenceValue);
				}
				
				if (!setInfo) {
					throw new NodeApiError(this.getNode(), {
						message: `Set ${setId} not found`,
					});
				}
				
				result = [{
					json: {
						set: setInfo as IDataObject,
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
