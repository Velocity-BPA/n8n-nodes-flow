/*
 * Copyright (c) Velocity BPA, LLC
 * Licensed under the Business Source License 1.1
 * Commercial use requires a separate commercial license.
 * See LICENSE file for details.
 */

import { CadenceValue, CadenceValueType } from '../types';
import { CADENCE_TYPES } from '../constants/constants';

/**
 * Encode a JavaScript value to Cadence JSON format
 */
export function encodeCadenceValue(value: unknown, type: string): CadenceValue {
  switch (type) {
    case CADENCE_TYPES.VOID:
      return { type: 'Void', value: null };
      
    case CADENCE_TYPES.BOOL:
      return { type: 'Bool', value: Boolean(value) };
      
    case CADENCE_TYPES.STRING:
      return { type: 'String', value: String(value) };
      
    case CADENCE_TYPES.ADDRESS:
      return { type: 'Address', value: formatAddress(String(value)) };
      
    case CADENCE_TYPES.INT:
    case CADENCE_TYPES.INT8:
    case CADENCE_TYPES.INT16:
    case CADENCE_TYPES.INT32:
    case CADENCE_TYPES.INT64:
    case CADENCE_TYPES.INT128:
    case CADENCE_TYPES.INT256:
      return { type, value: String(value) };
      
    case CADENCE_TYPES.UINT:
    case CADENCE_TYPES.UINT8:
    case CADENCE_TYPES.UINT16:
    case CADENCE_TYPES.UINT32:
    case CADENCE_TYPES.UINT64:
    case CADENCE_TYPES.UINT128:
    case CADENCE_TYPES.UINT256:
      return { type, value: String(value) };
      
    case CADENCE_TYPES.WORD8:
    case CADENCE_TYPES.WORD16:
    case CADENCE_TYPES.WORD32:
    case CADENCE_TYPES.WORD64:
      return { type, value: String(value) };
      
    case CADENCE_TYPES.FIX64:
    case CADENCE_TYPES.UFIX64:
      return { type, value: formatFixedPoint(value) };
      
    case CADENCE_TYPES.OPTIONAL:
      if (value === null || value === undefined) {
        return { type: 'Optional', value: null };
      }
      return {
        type: 'Optional',
        value: encodeCadenceValue(value, guessType(value)),
      };
      
    default:
      // For complex types, try to encode as-is
      if (Array.isArray(value)) {
        return {
          type: 'Array',
          value: value.map((v) => encodeCadenceValue(v, guessType(v))),
        };
      }
      return { type, value: value as CadenceValueType };
  }
}

/**
 * Decode a Cadence JSON value to JavaScript
 */
export function decodeCadenceValue(cadenceValue: CadenceValue): unknown {
  if (!cadenceValue || cadenceValue.value === null) {
    return null;
  }
  
  switch (cadenceValue.type) {
    case 'Void':
      return null;
      
    case 'Bool':
      return Boolean(cadenceValue.value);
      
    case 'String':
      return String(cadenceValue.value);
      
    case 'Address':
      return String(cadenceValue.value);
      
    case 'Int':
    case 'Int8':
    case 'Int16':
    case 'Int32':
    case 'Int64':
    case 'Int128':
    case 'Int256':
    case 'UInt':
    case 'UInt8':
    case 'UInt16':
    case 'UInt32':
    case 'UInt64':
    case 'UInt128':
    case 'UInt256':
    case 'Word8':
    case 'Word16':
    case 'Word32':
    case 'Word64':
      return parseInt(String(cadenceValue.value), 10);
      
    case 'Fix64':
    case 'UFix64':
      return parseFloat(String(cadenceValue.value));
      
    case 'Array':
      if (Array.isArray(cadenceValue.value)) {
        return cadenceValue.value.map((v: CadenceValue) => decodeCadenceValue(v));
      }
      return [];
      
    case 'Dictionary':
      if (Array.isArray(cadenceValue.value)) {
        const result: Record<string, unknown> = {};
        for (const entry of cadenceValue.value) {
          const dictEntry = entry as unknown as { key: CadenceValue; value: CadenceValue };
          const key = String(decodeCadenceValue(dictEntry.key));
          result[key] = decodeCadenceValue(dictEntry.value);
        }
        return result;
      }
      return {};
      
    case 'Struct':
    case 'Resource':
    case 'Event':
    case 'Contract':
    case 'Enum': {
      const composite = cadenceValue.value as { id: string; fields: Array<{ name: string; value: CadenceValue }> };
      const result: Record<string, unknown> = {
        _type: composite.id,
      };
      if (Array.isArray(composite.fields)) {
        for (const field of composite.fields) {
          result[field.name] = decodeCadenceValue(field.value);
        }
      }
      return result;
    }
      
    case 'Path': {
      const path = cadenceValue.value as { domain: string; identifier: string };
      return `/${path.domain}/${path.identifier}`;
    }
      
    case 'Type': {
      const typeValue = cadenceValue.value as { staticType: string };
      return typeValue.staticType;
    }
      
    case 'Capability': {
      const cap = cadenceValue.value as unknown as { path: string; address: string; borrowType: string };
      return {
        path: cap.path,
        address: cap.address,
        borrowType: cap.borrowType,
      };
    }
      
    case 'Optional':
      if (cadenceValue.value === null) {
        return null;
      }
      return decodeCadenceValue(cadenceValue.value as CadenceValue);
      
    default:
      return cadenceValue.value;
  }
}

/**
 * Format an address to Flow format (0x prefix, lowercase)
 */
export function formatAddress(address: string): string {
  let formatted = address.toLowerCase().trim();
  if (!formatted.startsWith('0x')) {
    formatted = '0x' + formatted;
  }
  // Pad to 16 characters after 0x if needed
  const hexPart = formatted.slice(2);
  if (hexPart.length < 16) {
    formatted = '0x' + hexPart.padStart(16, '0');
  }
  return formatted;
}

/**
 * Format a number as a fixed-point string for Fix64/UFix64
 */
export function formatFixedPoint(value: unknown): string {
  const num = typeof value === 'number' ? value : parseFloat(String(value));
  // Fix64 has 8 decimal places
  return num.toFixed(8);
}

/**
 * Guess the Cadence type from a JavaScript value
 */
export function guessType(value: unknown): string {
  if (value === null || value === undefined) {
    return CADENCE_TYPES.OPTIONAL;
  }
  if (typeof value === 'boolean') {
    return CADENCE_TYPES.BOOL;
  }
  if (typeof value === 'string') {
    if (value.startsWith('0x') && value.length === 18) {
      return CADENCE_TYPES.ADDRESS;
    }
    return CADENCE_TYPES.STRING;
  }
  if (typeof value === 'number') {
    if (Number.isInteger(value)) {
      if (value >= 0) {
        return CADENCE_TYPES.UINT64;
      }
      return CADENCE_TYPES.INT64;
    }
    return CADENCE_TYPES.UFIX64;
  }
  if (Array.isArray(value)) {
    return CADENCE_TYPES.ARRAY;
  }
  return CADENCE_TYPES.STRING;
}

/**
 * Encode arguments for a script or transaction
 */
export function encodeArguments(args: Array<{ value: unknown; type: string }>): string[] {
  return args.map((arg) => {
    const encoded = encodeCadenceValue(arg.value, arg.type);
    return Buffer.from(JSON.stringify(encoded)).toString('base64');
  });
}

/**
 * Decode a base64-encoded Cadence value
 */
export function decodeBase64Cadence(encoded: string): unknown {
  try {
    const decoded = Buffer.from(encoded, 'base64').toString('utf-8');
    const cadenceValue = JSON.parse(decoded) as CadenceValue;
    return decodeCadenceValue(cadenceValue);
  } catch {
    return encoded;
  }
}

/**
 * Parse event payload from Flow API response
 */
export function parseEventPayload(payload: string): unknown {
  try {
    const decoded = Buffer.from(payload, 'base64').toString('utf-8');
    const cadenceValue = JSON.parse(decoded) as CadenceValue;
    return decodeCadenceValue(cadenceValue);
  } catch {
    return payload;
  }
}
