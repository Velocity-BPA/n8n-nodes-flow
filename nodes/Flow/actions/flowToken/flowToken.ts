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

export const flowTokenOperations: INodeProperties[] = [
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    displayOptions: {
      show: {
        resource: ['flowToken'],
      },
    },
    options: [
      {
        name: 'Get FLOW Balance',
        value: 'getFLOWBalance',
        description: 'Get FLOW token balance for an account',
        action: 'Get FLOW balance',
      },
      {
        name: 'Transfer FLOW',
        value: 'transferFLOW',
        description: 'Send FLOW tokens to another address',
        action: 'Transfer FLOW',
      },
      {
        name: 'Get Staking Info',
        value: 'getStakingInfo',
        description: 'Get staking information for an account',
        action: 'Get staking info',
      },
    ],
    default: 'getFLOWBalance',
  },
];

export const flowTokenFields: INodeProperties[] = [
  // Address for balance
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
        resource: ['flowToken'],
        operation: ['getFLOWBalance', 'getStakingInfo'],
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
    description: 'The address to send FLOW to',
    displayOptions: {
      show: {
        resource: ['flowToken'],
        operation: ['transferFLOW'],
      },
    },
  },
  {
    displayName: 'Amount',
    name: 'amount',
    type: 'number',
    required: true,
    default: 0,
    description: 'Amount of FLOW to transfer',
    displayOptions: {
      show: {
        resource: ['flowToken'],
        operation: ['transferFLOW'],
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
        resource: ['flowToken'],
        operation: ['transferFLOW'],
      },
    },
    options: [
      {
        displayName: 'Build Only',
        name: 'buildOnly',
        type: 'boolean',
        default: false,
        description: 'Whether to only build the transaction without sending',
      },
    ],
  },
];

export async function executeFlowTokenOperation(
  this: IExecuteFunctions,
  index: number,
): Promise<INodeExecutionData[]> {
  const operation = this.getNodeParameter('operation', index) as string;
  const credentials = await this.getCredentials('flowApi');
  const network = credentials.network === 'testnet' ? 'testnet' : 'mainnet';
  let responseData: IDataObject = {};

  if (operation === 'getFLOWBalance') {
    const address = formatAddress(this.getNodeParameter('address', index) as string);
    
    // Use account endpoint for balance
    const account = await flowApiRequest.call(this, {
      endpoint: `/accounts/${address}`,
    });
    
    const balanceRaw = account.balance as string;
    const balance = parseFloat(balanceRaw) / 100000000; // Convert from smallest unit
    
    responseData = {
      address,
      balanceRaw,
      balance,
      unit: 'FLOW',
    };
  }
  
  if (operation === 'transferFLOW') {
    const recipientAddress = formatAddress(this.getNodeParameter('recipientAddress', index) as string);
    const amount = this.getNodeParameter('amount', index) as number;
    const options = this.getNodeParameter('options', index, {}) as IDataObject;
    
    // Build transfer transaction
    const transaction = `
      import FungibleToken from ${CONTRACT_ADDRESSES[network].FungibleToken}
      import FlowToken from ${CONTRACT_ADDRESSES[network].FlowToken}
      
      transaction(amount: UFix64, to: Address) {
        let sentVault: @{FungibleToken.Vault}
        
        prepare(signer: auth(BorrowValue) &Account) {
          let vaultRef = signer.storage.borrow<auth(FungibleToken.Withdraw) &FlowToken.Vault>(
            from: /storage/flowTokenVault
          ) ?? panic("Could not borrow reference to the vault")
          
          self.sentVault <- vaultRef.withdraw(amount: amount)
        }
        
        execute {
          let recipient = getAccount(to)
          let receiverRef = recipient.capabilities.borrow<&{FungibleToken.Receiver}>(/public/flowTokenReceiver)
            ?? panic("Could not borrow receiver reference")
          
          receiverRef.deposit(from: <-self.sentVault)
        }
      }
    `;
    
    if (options.buildOnly) {
      responseData = {
        message: 'FLOW transfer transaction prepared',
        transaction,
        arguments: [
          { type: 'UFix64', value: amount.toFixed(8) },
          { type: 'Address', value: recipientAddress },
        ],
        note: 'Submit this transaction using the Transactions > Send Transaction operation',
      };
    } else {
      // Get latest block and account info for signing
      const latestBlock = await flowApiRequest.call(this, {
        endpoint: '/blocks?height=sealed',
      });
      
      const blocks = latestBlock as unknown as IDataObject[];
      const blockHeader = (blocks[0] as IDataObject).header as IDataObject;
      
      responseData = {
        message: 'FLOW transfer transaction prepared',
        transaction,
        arguments: [
          { type: 'UFix64', value: amount.toFixed(8) },
          { type: 'Address', value: recipientAddress },
        ],
        referenceBlockId: blockHeader.id,
        recipient: recipientAddress,
        amount,
        note: 'Submit this transaction using the Transactions > Send Transaction operation',
      };
    }
  }
  
  if (operation === 'getStakingInfo') {
    const address = formatAddress(this.getNodeParameter('address', index) as string);
    
    // Script to get staking info
    const script = `
      import FlowIDTableStaking from ${CONTRACT_ADDRESSES[network].FlowIDTableStaking}
      
      access(all) fun main(address: Address): {String: AnyStruct}? {
        let account = getAccount(address)
        
        // Try to get delegator info
        let delegatorRef = account.capabilities.borrow<&FlowIDTableStaking.NodeDelegator>(
          /public/flowStakingDelegator
        )
        
        if delegatorRef == nil {
          return nil
        }
        
        return {
          "tokensCommitted": delegatorRef!.tokensCommitted,
          "tokensStaked": delegatorRef!.tokensStaked,
          "tokensUnstaking": delegatorRef!.tokensUnstaking,
          "tokensUnstaked": delegatorRef!.tokensUnstaked,
          "tokensRewarded": delegatorRef!.tokensRewarded
        }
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
    
    try {
      const decoded = Buffer.from(result as unknown as string, 'base64').toString('utf-8');
      const cadenceValue = JSON.parse(decoded) as CadenceValue;
      const stakingInfo = decodeCadenceValue(cadenceValue);
      
      responseData = {
        address,
        stakingInfo: stakingInfo || 'No staking info found',
        isStaking: stakingInfo !== null,
      };
    } catch {
      responseData = {
        address,
        stakingInfo: null,
        isStaking: false,
        raw: result,
      };
    }
  }

  return [{ json: responseData }];
}
