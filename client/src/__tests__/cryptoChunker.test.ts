// client/src/__tests__/cryptoChunker.test.ts
//
// FIX (Bug 2): Moved from __tests (single underscore suffix) to __tests__
// (double underscore) so Jest/Vitest auto-discovery picks it up correctly.

import { describe, test, expect, beforeAll } from 'vitest';
import { computeHash, deriveKey, encryptChunk, decryptChunk } from '../utils/cryptoChunker';

describe('End-to-End Cryptography Engine Verification', () => {
  let sharedKey: CryptoKey;
  const textEncoder = new TextEncoder();
  const rawPayload = textEncoder.encode('Production testing cryptographic payload string vector.');

  beforeAll(async () => {
    // FIX (Bug 7): Pass an explicit salt — deriveKey no longer has a static default.
    sharedKey = await deriveKey('strong-test-password', 'test-salt');
  });

  test('Should accurately compute SHA-256 hash match profiles', async () => {
    const hash = await computeHash(rawPayload.buffer as ArrayBuffer);
    expect(hash).toBeDefined();
    expect(hash.length).toBe(64);
  });

  test('Should verify end-to-end encryption/decryption consistency', async () => {
    const { encryptedData, iv } = await encryptChunk(rawPayload.buffer as ArrayBuffer, sharedKey);
    expect(encryptedData).not.toEqual(rawPayload.buffer);

    const decryptedData = await decryptChunk(encryptedData, sharedKey, iv);
    const textDecoder = new TextDecoder();
    expect(textDecoder.decode(decryptedData)).toBe('Production testing cryptographic payload string vector.');
  });

  test('Different salts produce different keys (no static-salt collision)', async () => {
    const key1 = await deriveKey('same-password', 'salt-A');
    const key2 = await deriveKey('same-password', 'salt-B');

    const payload = textEncoder.encode('test').buffer as ArrayBuffer;

    const { encryptedData: enc1, iv: iv1 } = await encryptChunk(payload, key1);
    // Attempting to decrypt with key2 (derived from a different salt) must throw
    await expect(decryptChunk(enc1, key2, iv1)).rejects.toThrow();
  });
});
