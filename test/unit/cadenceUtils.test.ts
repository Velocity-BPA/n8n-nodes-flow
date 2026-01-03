/**
 * Tests for Cadence utility functions
 */

import {
  encodeCadenceValue,
  decodeCadenceValue,
  formatAddress,
  guessType,
  encodeArguments,
  decodeBase64Cadence,
  parseEventPayload,
} from '../../nodes/Flow/utils/cadenceUtils';
import type { CadenceValue } from '../../nodes/Flow/types';

describe('Cadence Utils', () => {
  describe('encodeCadenceValue', () => {
    it('should encode string values', () => {
      const result = encodeCadenceValue('Hello', 'String');
      expect(result).toEqual({ type: 'String', value: 'Hello' });
    });

    it('should encode boolean values', () => {
      const result = encodeCadenceValue(true, 'Bool');
      expect(result).toEqual({ type: 'Bool', value: true });
    });

    it('should encode address values', () => {
      const result = encodeCadenceValue('0x1654653399040a61', 'Address');
      expect(result).toEqual({ type: 'Address', value: '0x1654653399040a61' });
    });

    it('should encode integer values', () => {
      const result = encodeCadenceValue(42, 'Int');
      expect(result).toEqual({ type: 'Int', value: '42' });
    });

    it('should encode UFix64 values', () => {
      const result = encodeCadenceValue(10.5, 'UFix64');
      expect(result).toEqual({ type: 'UFix64', value: '10.50000000' });
    });

    it('should encode optional null values', () => {
      const result = encodeCadenceValue(null, 'Optional');
      expect(result).toEqual({ type: 'Optional', value: null });
    });

    it('should encode void values', () => {
      const result = encodeCadenceValue(undefined, 'Void');
      expect(result).toEqual({ type: 'Void', value: null });
    });
  });

  describe('decodeCadenceValue', () => {
    it('should decode string values', () => {
      const cadence: CadenceValue = { type: 'String', value: 'Hello' };
      expect(decodeCadenceValue(cadence)).toBe('Hello');
    });

    it('should decode boolean values', () => {
      const cadence: CadenceValue = { type: 'Bool', value: true };
      expect(decodeCadenceValue(cadence)).toBe(true);
    });

    it('should decode integer values', () => {
      const cadence: CadenceValue = { type: 'Int', value: '42' };
      expect(decodeCadenceValue(cadence)).toBe(42);
    });

    it('should decode UFix64 values', () => {
      const cadence: CadenceValue = { type: 'UFix64', value: '10.50000000' };
      expect(decodeCadenceValue(cadence)).toBeCloseTo(10.5);
    });

    it('should decode null optional values', () => {
      const cadence: CadenceValue = { type: 'Optional', value: null };
      expect(decodeCadenceValue(cadence)).toBeNull();
    });

    it('should decode array values', () => {
      const cadence: CadenceValue = {
        type: 'Array',
        value: [
          { type: 'Int', value: '1' },
          { type: 'Int', value: '2' },
          { type: 'Int', value: '3' },
        ],
      };
      expect(decodeCadenceValue(cadence)).toEqual([1, 2, 3]);
    });

    it('should decode dictionary values', () => {
      const cadence: CadenceValue = {
        type: 'Dictionary',
        value: [
          { key: { type: 'String', value: 'name' }, value: { type: 'String', value: 'Test' } },
        ] as unknown as CadenceValue[],
      };
      expect(decodeCadenceValue(cadence)).toEqual({ name: 'Test' });
    });

    it('should decode struct values', () => {
      const cadence: CadenceValue = {
        type: 'Struct',
        value: {
          id: 'TestStruct',
          fields: [
            { name: 'name', value: { type: 'String', value: 'Test' } },
            { name: 'count', value: { type: 'Int', value: '5' } },
          ],
        },
      };
      const result = decodeCadenceValue(cadence) as Record<string, unknown>;
      expect(result._type).toBe('TestStruct');
      expect(result.name).toBe('Test');
      expect(result.count).toBe(5);
    });

    it('should decode path values', () => {
      const cadence: CadenceValue = {
        type: 'Path',
        value: { domain: 'storage', identifier: 'flowToken' },
      };
      expect(decodeCadenceValue(cadence)).toBe('/storage/flowToken');
    });
  });

  describe('formatAddress', () => {
    it('should add 0x prefix if missing', () => {
      expect(formatAddress('1654653399040a61')).toBe('0x1654653399040a61');
    });

    it('should preserve 0x prefix if present', () => {
      expect(formatAddress('0x1654653399040a61')).toBe('0x1654653399040a61');
    });

    it('should pad short addresses', () => {
      expect(formatAddress('0x1234')).toBe('0x0000000000001234');
    });

    it('should convert to lowercase', () => {
      expect(formatAddress('0x1654653399040A61')).toBe('0x1654653399040a61');
    });
  });

  describe('guessType', () => {
    it('should guess string type', () => {
      expect(guessType('hello')).toBe('String');
    });

    it('should guess boolean type', () => {
      expect(guessType(true)).toBe('Bool');
    });

    it('should guess integer type', () => {
      expect(guessType(42)).toBe('UInt64');
    });

    it('should guess negative integer type', () => {
      expect(guessType(-42)).toBe('Int64');
    });

    it('should guess float type', () => {
      expect(guessType(3.14)).toBe('UFix64');
    });

    it('should guess address type', () => {
      expect(guessType('0x1654653399040a61')).toBe('Address');
    });

    it('should guess array type', () => {
      expect(guessType([1, 2, 3])).toBe('Array');
    });

    it('should guess optional for null', () => {
      expect(guessType(null)).toBe('Optional');
    });
  });

  describe('encodeArguments', () => {
    it('should encode multiple arguments', () => {
      const args = [
        { value: '0x1654653399040a61', type: 'Address' },
        { value: 100, type: 'UInt64' },
      ];
      const result = encodeArguments(args);
      expect(result).toHaveLength(2);
      expect(typeof result[0]).toBe('string');
      expect(typeof result[1]).toBe('string');
    });
  });

  describe('decodeBase64Cadence', () => {
    it('should decode base64 encoded Cadence value', () => {
      const encoded = Buffer.from(JSON.stringify({ type: 'String', value: 'Hello' })).toString('base64');
      expect(decodeBase64Cadence(encoded)).toBe('Hello');
    });

    it('should return original string on decode failure', () => {
      expect(decodeBase64Cadence('not-valid-base64!')).toBe('not-valid-base64!');
    });
  });

  describe('parseEventPayload', () => {
    it('should parse base64 encoded event payload', () => {
      const payload = Buffer.from(JSON.stringify({ type: 'String', value: 'event-data' })).toString('base64');
      expect(parseEventPayload(payload)).toBe('event-data');
    });

    it('should return original string on parse failure', () => {
      expect(parseEventPayload('invalid')).toBe('invalid');
    });
  });
});
