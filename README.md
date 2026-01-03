# n8n-nodes-flow

> **[Velocity BPA Licensing Notice]**
>
> This n8n node is licensed under the Business Source License 1.1 (BSL 1.1).
>
> Use of this node by for-profit organizations in production environments requires a commercial license from Velocity BPA.
>
> For licensing information, visit https://velobpa.com/licensing or contact licensing@velobpa.com.

A comprehensive n8n community node for Flow blockchain integration, providing 12 resource categories and 60+ operations for interacting with accounts, transactions, NFTs, staking, smart contracts, and more. Built for the high-performance blockchain designed by Dapper Labs for NFTs, gaming, and consumer applications.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![n8n](https://img.shields.io/badge/n8n-community%20node-orange)
![License](https://img.shields.io/badge/license-BSL--1.1-blue)
![Flow](https://img.shields.io/badge/Flow-blockchain-green)

## Features

- **Account Management**: Query account details, balances, keys, contracts, and storage info
- **Transaction Building**: Build, sign, and submit transactions with multi-role support
- **Script Execution**: Execute Cadence scripts on the blockchain
- **NFT Operations**: Query NFT metadata, collections, transfer NFTs, and monitor events
- **FLOW Token**: Check balances, transfer tokens, query staking info
- **Smart Contracts**: Deploy, update, and query smart contract code
- **Event Monitoring**: Query blockchain events with filtering options
- **Block Queries**: Access block data, headers, and execution results
- **Staking Information**: Query staking nodes, rewards, and epoch data
- **NBA Top Shot**: Query moments, sets, and user collections
- **Trigger Node**: Poll-based triggers for new blocks, events, transfers, and alerts
- **Cryptographic Utilities**: Sign messages, verify signatures, generate key pairs

## Installation

### Community Nodes (Recommended)

1. Go to **Settings > Community Nodes** in n8n
2. Select **Install**
3. Enter `n8n-nodes-flow` and confirm

### Manual Installation

```bash
npm install n8n-nodes-flow
```

### Development Installation

```bash
# Clone the repository
git clone https://github.com/Velocity-BPA/n8n-nodes-flow.git
cd n8n-nodes-flow

# Install dependencies
npm install

# Build the project
npm run build

# Create symlink to n8n custom nodes directory
mkdir -p ~/.n8n/custom
ln -s $(pwd) ~/.n8n/custom/n8n-nodes-flow

# Restart n8n
n8n start
```

## Credentials Setup

The Flow node requires credentials to connect to the Flow blockchain:

| Field | Description | Default |
|-------|-------------|---------|
| Network | Target network (mainnet/testnet/custom) | mainnet |
| Access Node | Flow access node endpoint | Auto-configured |
| Account Address | Your Flow account address | - |
| Private Key | Account private key (for signing) | - |
| Key Index | Key index for signing | 0 |
| Hash Algorithm | SHA3-256 or SHA2-256 | SHA3-256 |
| Signature Algorithm | ECDSA P-256 or secp256k1 | ECDSA P-256 |

**Network Endpoints:**
- Mainnet: `https://rest-mainnet.onflow.org/v1`
- Testnet: `https://rest-testnet.onflow.org/v1`

## Resources & Operations

### Account
| Operation | Description |
|-----------|-------------|
| Get Account | Retrieve full account details |
| Get Account Balance | Get FLOW token balance |
| Get Account Keys | List public keys |
| Get Account Contracts | List deployed contracts |
| Create Account | Build account creation transaction |
| Get Storage Info | Query storage usage |

### Transaction
| Operation | Description |
|-----------|-------------|
| Get Transaction | Fetch transaction details |
| Get Transaction Result | Get execution result |
| Send Transaction | Submit signed transaction |
| Build Transaction | Construct unsigned transaction |
| Get Transaction Status | Query current status |

### Script
| Operation | Description |
|-----------|-------------|
| Execute Script | Run Cadence script |
| Execute Script At Block | Run at specific block |
| Get Script Result | Parse script output |

### Block
| Operation | Description |
|-----------|-------------|
| Get Block By ID | Fetch by block ID |
| Get Block By Height | Fetch by block height |
| Get Latest Block | Get sealed or final block |
| Get Block Header | Header-only retrieval |

### Event
| Operation | Description |
|-----------|-------------|
| Get Events By Type | Query by event type |
| Get Events For Block | All events in block |
| Get Events By Range | Events in height range |
| Get Transaction Events | Events from transaction |

### Collection
| Operation | Description |
|-----------|-------------|
| Get Collection | Collection details |
| Get Collection Transactions | Transactions in collection |

### NFT
| Operation | Description |
|-----------|-------------|
| Get NFT Metadata | Token metadata via MetadataViews |
| Get NFTs By Account | List owned NFT IDs |
| Get NFT Events | Transfer events |
| Get Collections By Account | Discover NFT collections |
| Transfer NFT | Build NFT transfer transaction |

### FLOW Token
| Operation | Description |
|-----------|-------------|
| Get FLOW Balance | Token balance |
| Transfer FLOW | Build transfer transaction |
| Get Staking Info | Delegator staking details |

### Staking
| Operation | Description |
|-----------|-------------|
| Get Staking Info | Delegator information |
| Get Nodes | List staking nodes |
| Get Node Info | Specific node details |
| Get Epoch Info | Current epoch data |
| Get Rewards | Staking rewards |

### Contract
| Operation | Description |
|-----------|-------------|
| Get Contract | Retrieve contract code |
| Deploy Contract | Deploy new contract |
| Update Contract | Update existing contract |
| Get Contract Events | Contract-specific events |

### NBA Top Shot
| Operation | Description |
|-----------|-------------|
| Get Moment | Moment metadata |
| Get User Moments | User's collection |
| Get Set Info | Set details |

### Utility
| Operation | Description |
|-----------|-------------|
| Sign Message | Create message signature |
| Verify Signature | Verify signature |
| Encode Cadence | Encode to Cadence JSON |
| Decode Cadence | Decode from Cadence JSON |
| Get Network Parameters | Network configuration |
| Generate Key Pair | Create new key pair |

## Trigger Node

The Flow Trigger node provides poll-based event monitoring:

| Trigger Type | Description |
|--------------|-------------|
| New Block | Trigger on new block production |
| Contract Event | Specific event emitted |
| Account Transaction | Transaction involving account |
| NFT Transfer | NFT transfer events |
| Large Transfer Alert | FLOW transfer above threshold |

## Usage Examples

### Get Account Balance

```javascript
// Configure Flow node with:
// Resource: FLOW Token
// Operation: Get FLOW Balance
// Account Address: 0x1654653399040a61
```

### Execute Cadence Script

```javascript
// Resource: Script
// Operation: Execute Script
// Script:
access(all) fun main(address: Address): UFix64 {
    let account = getAccount(address)
    return account.balance
}
// Arguments: [{"type": "Address", "value": "0x1654653399040a61"}]
```

### Query NFT Collection

```javascript
// Resource: NFT
// Operation: Get NFTs By Account
// Owner Address: 0x1654653399040a61
// Collection Path: /public/NFTCollection
```

### Monitor Large Transfers

```javascript
// Use Flow Trigger node:
// Trigger Type: Large Transfer Alert
// Threshold: 10000
// Block Range: 50
```

## Flow Blockchain Concepts

| Concept | Description |
|---------|-------------|
| **FLOW** | Native token for gas and staking |
| **Cadence** | Resource-oriented smart contract language |
| **Collection** | Batch of transactions |
| **Epoch** | Staking reward period (~week) |
| **Access Node** | API gateway for blockchain queries |
| **Resource** | Cadence asset type (owned, not copied) |
| **Capability** | Access control mechanism |
| **Storage** | Account data storage (paid with FLOW) |
| **Key Weight** | Signing authority (1000 = full power) |
| **Sequence Number** | Transaction replay protection |

## Networks

| Network | Endpoint | Use Case |
|---------|----------|----------|
| Mainnet | rest-mainnet.onflow.org | Production |
| Testnet | rest-testnet.onflow.org | Development/Testing |
| Custom | User-defined | Private networks |

## Error Handling

The node provides detailed error messages for common issues:

- **Invalid Address**: Check address format (0x + 16 hex chars)
- **Insufficient Balance**: Ensure account has enough FLOW
- **Script Error**: Check Cadence syntax and imports
- **Network Error**: Verify endpoint connectivity
- **Signing Error**: Validate private key and algorithms

## Security Best Practices

1. **Never expose private keys** in logs or error messages
2. **Use testnet** for development and testing
3. **Validate all inputs** before transaction signing
4. **Monitor gas costs** to prevent unexpected charges
5. **Implement rate limiting** for API calls
6. **Store credentials securely** using n8n's credential system

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Lint
npm run lint

# Fix lint issues
npm run lint:fix
```

## Author

**Velocity BPA**
- Website: [velobpa.com](https://velobpa.com)
- GitHub: [Velocity-BPA](https://github.com/Velocity-BPA)

## Licensing

This n8n community node is licensed under the **Business Source License 1.1**.

### Free Use
Permitted for personal, educational, research, and internal business use.

### Commercial Use
Use of this node within any SaaS, PaaS, hosted platform, managed service,
or paid automation offering requires a commercial license.

For licensing inquiries:
**licensing@velobpa.com**

See [LICENSE](LICENSE), [COMMERCIAL_LICENSE.md](COMMERCIAL_LICENSE.md), and [LICENSING_FAQ.md](LICENSING_FAQ.md) for details.

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

Please ensure:
- All tests pass
- Code follows ESLint rules
- Commit messages are descriptive
- Documentation is updated

## Support

- **Documentation**: [Flow Developer Docs](https://developers.flow.com)
- **Issues**: [GitHub Issues](https://github.com/Velocity-BPA/n8n-nodes-flow/issues)
- **Discord**: [Flow Community](https://discord.gg/flow)
- **n8n Community**: [n8n.io Community](https://community.n8n.io)

## Acknowledgments

- [Flow Blockchain](https://flow.com) - High-performance blockchain platform
- [Dapper Labs](https://www.dapperlabs.com) - Creators of Flow
- [n8n](https://n8n.io) - Workflow automation platform
- [Cadence](https://cadence-lang.org) - Resource-oriented programming language
