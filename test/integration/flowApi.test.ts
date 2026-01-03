/**
 * n8n-nodes-flow: Integration Tests
 *
 * Copyright (c) 2025 Velocity BPA
 * Licensed under the Business Source License 1.1 (BSL 1.1)
 * See LICENSE file for details
 *
 * Note: These tests require network access to Flow testnet.
 * They are marked with .skip by default and can be enabled for manual testing.
 */

import { FLOW_API_ENDPOINTS, FLOW_CONTRACTS } from '../../nodes/Flow/constants/constants';

// Test configuration
const TESTNET_ENDPOINT = FLOW_API_ENDPOINTS.testnet;
const TEST_ACCOUNT = '0x8624b52f9ddcd04a'; // Known testnet account

// Helper function to make API requests
async function makeRequest(endpoint: string, options: RequestInit = {}): Promise<unknown> {
	const response = await fetch(`${TESTNET_ENDPOINT}${endpoint}`, {
		headers: {
			'Content-Type': 'application/json',
			...options.headers,
		},
		...options,
	});
	
	if (!response.ok) {
		throw new Error(`HTTP error! status: ${response.status}`);
	}
	
	return response.json();
}

describe('Flow API Integration Tests', () => {
	// Skip integration tests by default
	describe.skip('Blocks API', () => {
		it('should fetch latest sealed block', async () => {
			const response = await makeRequest('/blocks?height=sealed') as { header: { height: string } }[];
			
			expect(Array.isArray(response)).toBe(true);
			expect(response.length).toBeGreaterThan(0);
			expect(response[0]).toHaveProperty('header');
			expect(response[0].header).toHaveProperty('height');
		});

		it('should fetch block by height', async () => {
			const sealedResponse = await makeRequest('/blocks?height=sealed') as { header: { height: string } }[];
			const latestHeight = parseInt(sealedResponse[0].header.height, 10);
			
			const blockResponse = await makeRequest(`/blocks?height=${latestHeight - 10}`) as { header: { height: string } }[];
			
			expect(Array.isArray(blockResponse)).toBe(true);
			expect(blockResponse.length).toBeGreaterThan(0);
		});
	});

	describe.skip('Accounts API', () => {
		it('should fetch account details', async () => {
			const response = await makeRequest(`/accounts/${TEST_ACCOUNT}`) as { address: string };
			
			expect(response).toHaveProperty('address');
			expect(response.address.toLowerCase()).toBe(TEST_ACCOUNT.toLowerCase());
		});

		it('should fetch account with keys expanded', async () => {
			const response = await makeRequest(`/accounts/${TEST_ACCOUNT}?expand=keys`) as { address: string; keys: unknown[] };
			
			expect(response).toHaveProperty('keys');
			expect(Array.isArray(response.keys)).toBe(true);
		});

		it('should fetch account with contracts expanded', async () => {
			const response = await makeRequest(`/accounts/${TEST_ACCOUNT}?expand=contracts`) as { contracts: Record<string, unknown> };
			
			expect(response).toHaveProperty('contracts');
			expect(typeof response.contracts).toBe('object');
		});
	});

	describe.skip('Scripts API', () => {
		it('should execute a simple script', async () => {
			const script = Buffer.from(`
				access(all) fun main(): Int {
					return 42
				}
			`).toString('base64');

			const response = await makeRequest('/scripts', {
				method: 'POST',
				body: JSON.stringify({
					script,
					arguments: [],
				}),
			});

			expect(response).toBeDefined();
		});

		it('should execute script with arguments', async () => {
			const script = Buffer.from(`
				access(all) fun main(a: Int, b: Int): Int {
					return a + b
				}
			`).toString('base64');

			const args = [
				Buffer.from(JSON.stringify({ type: 'Int', value: '10' })).toString('base64'),
				Buffer.from(JSON.stringify({ type: 'Int', value: '5' })).toString('base64'),
			];

			const response = await makeRequest('/scripts', {
				method: 'POST',
				body: JSON.stringify({
					script,
					arguments: args,
				}),
			});

			expect(response).toBeDefined();
		});
	});

	describe.skip('Events API', () => {
		it('should fetch events by type in range', async () => {
			// Get latest block height
			const blocksResponse = await makeRequest('/blocks?height=sealed') as { header: { height: string } }[];
			const latestHeight = parseInt(blocksResponse[0].header.height, 10);

			// Query for flow token events
			const contracts = FLOW_CONTRACTS.testnet;
			const eventType = `A.${contracts.FlowToken.replace('0x', '')}.FlowToken.TokensDeposited`;

			const startHeight = latestHeight - 10;
			const endHeight = latestHeight;

			const response = await makeRequest(
				`/events?type=${encodeURIComponent(eventType)}&start_height=${startHeight}&end_height=${endHeight}`
			) as unknown[];

			expect(Array.isArray(response)).toBe(true);
		});
	});

	describe.skip('Transactions API', () => {
		const knownTxId = ''; // Would need a known transaction ID for testing

		it('should fetch transaction by ID', async () => {
			if (!knownTxId) {
				console.log('Skipping: No known transaction ID provided');
				return;
			}

			const response = await makeRequest(`/transactions/${knownTxId}`) as { id: string };

			expect(response).toHaveProperty('id');
			expect(response.id).toBe(knownTxId);
		});

		it('should fetch transaction result', async () => {
			if (!knownTxId) {
				console.log('Skipping: No known transaction ID provided');
				return;
			}

			const response = await makeRequest(`/transaction_results/${knownTxId}`) as { status: string };

			expect(response).toHaveProperty('status');
		});
	});

	describe.skip('Network API', () => {
		it('should verify network connectivity', async () => {
			const response = await makeRequest('/blocks?height=sealed') as unknown[];

			expect(response).toBeDefined();
			expect(Array.isArray(response)).toBe(true);
		});
	});
});

// Contract address verification tests
describe('Contract Addresses', () => {
	it('should have valid mainnet contract addresses', () => {
		const mainnetContracts = FLOW_CONTRACTS.mainnet;

		expect(mainnetContracts.FungibleToken).toMatch(/^0x[a-fA-F0-9]{16}$/);
		expect(mainnetContracts.FlowToken).toMatch(/^0x[a-fA-F0-9]{16}$/);
		expect(mainnetContracts.NonFungibleToken).toMatch(/^0x[a-fA-F0-9]{16}$/);
	});

	it('should have valid testnet contract addresses', () => {
		const testnetContracts = FLOW_CONTRACTS.testnet;

		expect(testnetContracts.FungibleToken).toMatch(/^0x[a-fA-F0-9]{16}$/);
		expect(testnetContracts.FlowToken).toMatch(/^0x[a-fA-F0-9]{16}$/);
		expect(testnetContracts.NonFungibleToken).toMatch(/^0x[a-fA-F0-9]{16}$/);
	});

	it('should have different addresses for mainnet and testnet', () => {
		expect(FLOW_CONTRACTS.mainnet.FlowToken).not.toBe(FLOW_CONTRACTS.testnet.FlowToken);
	});
});

// API endpoint verification
describe('API Endpoints', () => {
	it('should have valid mainnet endpoint', () => {
		expect(FLOW_API_ENDPOINTS.mainnet).toMatch(/^https:\/\//);
		expect(FLOW_API_ENDPOINTS.mainnet).toContain('mainnet');
	});

	it('should have valid testnet endpoint', () => {
		expect(FLOW_API_ENDPOINTS.testnet).toMatch(/^https:\/\//);
		expect(FLOW_API_ENDPOINTS.testnet).toContain('testnet');
	});
});
