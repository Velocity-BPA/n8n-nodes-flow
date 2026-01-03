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
import { formatAddress, encodeArguments, decodeCadenceValue } from '../../utils/cadenceUtils';
import { CONTRACT_ADDRESSES } from '../../constants/constants';
import { CadenceValue } from '../../types';

export const nftsOperations: INodeProperties[] = [
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    displayOptions: {
      show: {
        resource: ['nfts'],
      },
    },
    options: [
      {
        name: 'Get NFT Metadata',
        value: 'getNFTMetadata',
        description: 'Get metadata for a specific NFT',
        action: 'Get NFT metadata',
      },
      {
        name: 'Get NFTs by Account',
        value: 'getNFTsByAccount',
        description: 'Get all NFTs owned by an account',
        action: 'Get NFTs by account',
      },
      {
        name: 'Get NFT Events',
        value: 'getNFTEvents',
        description: 'Get transfer events for NFTs',
        action: 'Get NFT events',
      },
      {
        name: 'Get Collections by Account',
        value: 'getCollectionsByAccount',
        description: 'Get NFT collections for an account',
        action: 'Get collections by account',
      },
      {
        name: 'Transfer NFT',
        value: 'transferNFT',
        description: 'Send an NFT to another address',
        action: 'Transfer NFT',
      },
    ],
    default: 'getNFTsByAccount',
  },
];

export const nftsFields: INodeProperties[] = [
  // Account address
  {
    displayName: 'Account Address',
    name: 'address',
    type: 'string',
    required: true,
    default: '',
    placeholder: '0x1234567890abcdef',
    description: 'The Flow account address',
    displayOptions: {
      show: {
        resource: ['nfts'],
        operation: ['getNFTsByAccount', 'getCollectionsByAccount'],
      },
    },
  },
  // Collection path
  {
    displayName: 'Collection Path',
    name: 'collectionPath',
    type: 'string',
    required: true,
    default: '',
    placeholder: 'TopShotCollection',
    description: 'The storage path identifier for the NFT collection',
    displayOptions: {
      show: {
        resource: ['nfts'],
        operation: ['getNFTsByAccount', 'getNFTMetadata'],
      },
    },
  },
  // NFT ID
  {
    displayName: 'NFT ID',
    name: 'nftId',
    type: 'number',
    required: true,
    default: 0,
    description: 'The unique ID of the NFT within the collection',
    displayOptions: {
      show: {
        resource: ['nfts'],
        operation: ['getNFTMetadata'],
      },
    },
  },
  // Contract address for metadata
  {
    displayName: 'NFT Contract Address',
    name: 'contractAddress',
    type: 'string',
    required: true,
    default: '',
    placeholder: '0x1234567890abcdef',
    description: 'The address where the NFT contract is deployed',
    displayOptions: {
      show: {
        resource: ['nfts'],
        operation: ['getNFTMetadata'],
      },
    },
  },
  // Event type selection
  {
    displayName: 'Event Type',
    name: 'nftEventType',
    type: 'options',
    options: [
      { name: 'Deposit (Transfer In)', value: 'Deposit' },
      { name: 'Withdraw (Transfer Out)', value: 'Withdraw' },
      { name: 'Minted', value: 'Minted' },
    ],
    default: 'Deposit',
    description: 'The type of NFT event to query',
    displayOptions: {
      show: {
        resource: ['nfts'],
        operation: ['getNFTEvents'],
      },
    },
  },
  // Contract for events
  {
    displayName: 'NFT Contract',
    name: 'eventContractAddress',
    type: 'string',
    required: true,
    default: '',
    placeholder: '0x0b2a3299cc857e29',
    description: 'The NFT contract address',
    displayOptions: {
      show: {
        resource: ['nfts'],
        operation: ['getNFTEvents'],
      },
    },
  },
  {
    displayName: 'Contract Name',
    name: 'eventContractName',
    type: 'string',
    required: true,
    default: '',
    placeholder: 'TopShot',
    description: 'The name of the NFT contract',
    displayOptions: {
      show: {
        resource: ['nfts'],
        operation: ['getNFTEvents'],
      },
    },
  },
  // Block range for events
  {
    displayName: 'Start Height',
    name: 'startHeight',
    type: 'number',
    required: true,
    default: 0,
    description: 'The starting block height',
    displayOptions: {
      show: {
        resource: ['nfts'],
        operation: ['getNFTEvents'],
      },
    },
  },
  {
    displayName: 'End Height',
    name: 'endHeight',
    type: 'number',
    required: true,
    default: 0,
    description: 'The ending block height',
    displayOptions: {
      show: {
        resource: ['nfts'],
        operation: ['getNFTEvents'],
      },
    },
  },
  // Transfer fields
  {
    displayName: 'Recipient Address',
    name: 'recipientAddress',
    type: 'string',
    required: true,
    default: '',
    placeholder: '0x1234567890abcdef',
    description: 'The address to send the NFT to',
    displayOptions: {
      show: {
        resource: ['nfts'],
        operation: ['transferNFT'],
      },
    },
  },
  {
    displayName: 'NFT ID to Transfer',
    name: 'transferNftId',
    type: 'number',
    required: true,
    default: 0,
    description: 'The ID of the NFT to transfer',
    displayOptions: {
      show: {
        resource: ['nfts'],
        operation: ['transferNFT'],
      },
    },
  },
  {
    displayName: 'Storage Path',
    name: 'transferStoragePath',
    type: 'string',
    required: true,
    default: '',
    placeholder: 'TopShotCollection',
    description: 'The storage path identifier for your collection',
    displayOptions: {
      show: {
        resource: ['nfts'],
        operation: ['transferNFT'],
      },
    },
  },
  {
    displayName: 'Public Path',
    name: 'transferPublicPath',
    type: 'string',
    required: true,
    default: '',
    placeholder: 'TopShotCollectionPublic',
    description: 'The public path identifier for the recipient\'s collection',
    displayOptions: {
      show: {
        resource: ['nfts'],
        operation: ['transferNFT'],
      },
    },
  },
];

export async function executeNftsOperation(
  this: IExecuteFunctions,
  index: number,
): Promise<INodeExecutionData[]> {
  const operation = this.getNodeParameter('operation', index) as string;
  const credentials = await this.getCredentials('flowApi');
  const network = credentials.network === 'testnet' ? 'testnet' : 'mainnet';
  let responseData: IDataObject = {};

  if (operation === 'getNFTsByAccount') {
    const address = formatAddress(this.getNodeParameter('address', index) as string);
    const collectionPath = this.getNodeParameter('collectionPath', index) as string;
    
    // Script to get NFT IDs
    const script = `
      import NonFungibleToken from ${CONTRACT_ADDRESSES[network].NonFungibleToken}
      
      access(all) fun main(address: Address, collectionPath: String): [UInt64] {
        let account = getAccount(address)
        let collectionRef = account.capabilities.borrow<&{NonFungibleToken.CollectionPublic}>(
          PublicPath(identifier: collectionPath)!
        )
        if collectionRef == nil {
          return []
        }
        return collectionRef!.getIDs()
      }
    `;
    
    const args = encodeArguments([
      { value: address, type: 'Address' },
      { value: collectionPath, type: 'String' },
    ]);
    
    const result = await flowApiRequest.call(this, {
      method: 'POST',
      endpoint: '/scripts',
      body: {
        script: Buffer.from(script).toString('base64'),
        arguments: args,
      },
    });
    
    let nftIds: number[] = [];
    try {
      const decoded = Buffer.from(result as unknown as string, 'base64').toString('utf-8');
      const cadenceValue = JSON.parse(decoded) as CadenceValue;
      nftIds = decodeCadenceValue(cadenceValue) as number[];
    } catch {
      // Keep empty array
    }
    
    responseData = {
      address,
      collectionPath,
      nftIds,
      count: nftIds.length,
    };
  }
  
  if (operation === 'getNFTMetadata') {
    const contractAddress = formatAddress(this.getNodeParameter('contractAddress', index) as string);
    const collectionPath = this.getNodeParameter('collectionPath', index) as string;
    const nftId = this.getNodeParameter('nftId', index) as number;
    
    // Script to get NFT metadata using MetadataViews
    const script = `
      import NonFungibleToken from ${CONTRACT_ADDRESSES[network].NonFungibleToken}
      import MetadataViews from ${CONTRACT_ADDRESSES[network].MetadataViews}
      
      access(all) fun main(address: Address, collectionPath: String, id: UInt64): {String: AnyStruct}? {
        let account = getAccount(address)
        let collectionRef = account.capabilities.borrow<&{NonFungibleToken.CollectionPublic, MetadataViews.ResolverCollection}>(
          PublicPath(identifier: collectionPath)!
        )
        if collectionRef == nil {
          return nil
        }
        
        let nft = collectionRef!.borrowViewResolver(id: id)
        if nft == nil {
          return nil
        }
        
        let display = nft!.resolveView(Type<MetadataViews.Display>()) as? MetadataViews.Display
        
        return {
          "id": id,
          "name": display?.name ?? "",
          "description": display?.description ?? "",
          "thumbnail": display?.thumbnail?.uri() ?? ""
        }
      }
    `;
    
    const args = encodeArguments([
      { value: contractAddress, type: 'Address' },
      { value: collectionPath, type: 'String' },
      { value: nftId, type: 'UInt64' },
    ]);
    
    const result = await flowApiRequest.call(this, {
      method: 'POST',
      endpoint: '/scripts',
      body: {
        script: Buffer.from(script).toString('base64'),
        arguments: args,
      },
    });
    
    try {
      const decoded = Buffer.from(result as unknown as string, 'base64').toString('utf-8');
      const cadenceValue = JSON.parse(decoded) as CadenceValue;
      responseData = decodeCadenceValue(cadenceValue) as IDataObject || {};
    } catch {
      responseData = { raw: result };
    }
  }
  
  if (operation === 'getNFTEvents') {
    const eventType = this.getNodeParameter('nftEventType', index) as string;
    const contractAddress = this.getNodeParameter('eventContractAddress', index) as string;
    const contractName = this.getNodeParameter('eventContractName', index) as string;
    const startHeight = this.getNodeParameter('startHeight', index) as number;
    const endHeight = this.getNodeParameter('endHeight', index) as number;
    
    const fullEventType = `A.${contractAddress.replace('0x', '')}.${contractName}.${eventType}`;
    
    const result = await flowApiRequest.call(this, {
      endpoint: '/events',
      qs: {
        type: fullEventType,
        start_height: startHeight,
        end_height: endHeight,
      },
    });
    
    responseData = {
      eventType: fullEventType,
      startHeight,
      endHeight,
      results: result,
    };
  }
  
  if (operation === 'getCollectionsByAccount') {
    const address = formatAddress(this.getNodeParameter('address', index) as string);
    
    // Script to find NFT collections in an account
    const script = `
      access(all) fun main(address: Address): [String] {
        let account = getAccount(address)
        let paths: [String] = []
        
        account.storage.forEachPublic(fun (path: PublicPath, type: Type): Bool {
          if type.isSubtype(of: Type<@{NonFungibleToken.CollectionPublic}>()) {
            paths.append(path.toString())
          }
          return true
        })
        
        return paths
      }
    `;
    
    const args = encodeArguments([
      { value: address, type: 'Address' },
    ]);
    
    const result = await flowApiRequest.call(this, {
      method: 'POST',
      endpoint: '/scripts',
      body: {
        script: Buffer.from(script).toString('base64'),
        arguments: args,
      },
    });
    
    let collections: string[] = [];
    try {
      const decoded = Buffer.from(result as unknown as string, 'base64').toString('utf-8');
      const cadenceValue = JSON.parse(decoded) as CadenceValue;
      collections = decodeCadenceValue(cadenceValue) as string[];
    } catch {
      // Keep empty array
    }
    
    responseData = {
      address,
      collections,
      count: collections.length,
    };
  }
  
  if (operation === 'transferNFT') {
    const recipientAddress = formatAddress(this.getNodeParameter('recipientAddress', index) as string);
    const nftId = this.getNodeParameter('transferNftId', index) as number;
    const storagePath = this.getNodeParameter('transferStoragePath', index) as string;
    const publicPath = this.getNodeParameter('transferPublicPath', index) as string;
    
    // Build transfer transaction
    const transaction = `
      import NonFungibleToken from ${CONTRACT_ADDRESSES[network].NonFungibleToken}
      
      transaction(recipient: Address, withdrawID: UInt64, storagePath: String, publicPath: String) {
        let withdrawRef: auth(NonFungibleToken.Withdraw) &{NonFungibleToken.Collection}
        let depositRef: &{NonFungibleToken.CollectionPublic}
        
        prepare(signer: auth(BorrowValue) &Account) {
          self.withdrawRef = signer.storage.borrow<auth(NonFungibleToken.Withdraw) &{NonFungibleToken.Collection}>(
            from: StoragePath(identifier: storagePath)!
          ) ?? panic("Could not borrow collection")
          
          let recipientAccount = getAccount(recipient)
          self.depositRef = recipientAccount.capabilities.borrow<&{NonFungibleToken.CollectionPublic}>(
            PublicPath(identifier: publicPath)!
          ) ?? panic("Could not borrow recipient collection")
        }
        
        execute {
          let nft <- self.withdrawRef.withdraw(withdrawID: withdrawID)
          self.depositRef.deposit(token: <-nft)
        }
      }
    `;
    
    responseData = {
      message: 'NFT transfer transaction prepared',
      transaction,
      arguments: [
        { type: 'Address', value: recipientAddress },
        { type: 'UInt64', value: nftId },
        { type: 'String', value: storagePath },
        { type: 'String', value: publicPath },
      ],
      note: 'Submit this transaction using the Transactions > Send Transaction operation',
    };
  }

  return [{ json: responseData }];
}
