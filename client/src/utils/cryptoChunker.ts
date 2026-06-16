// client/src/utils/cryptoChunker.ts

export const CHUNK_SIZE = 64 * 1024; // 64KB

export interface ChunkMetadata {
  fileId: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  totalChunks: number;
  chunkIndex: number;
  hash: string;
  iv: string;
  salt: string;
}

/**
 * Computes SHA-256 checksum of an ArrayBuffer.
 */
export async function computeHash(data: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Derives a CryptoKey object from a plaintext string using PBKDF2.
 *
 * FIX (Bug 7): The salt parameter is now required. Callers must supply a
 * randomly generated, base64-encoded salt per file/session so that the key
 * derivation is not vulnerable to precomputed dictionary attacks. The salt
 * is transmitted alongside each chunk's metadata so the receiver can derive
 * the identical key.
 */
export async function deriveKey(secretStr: string, saltStr: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secretStr),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: encoder.encode(saltStr),
      iterations: 100000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypts a chunk using AES-256-GCM with a unique 96-bit IV.
 */
export async function encryptChunk(
  chunk: ArrayBuffer,
  key: CryptoKey
): Promise<{ encryptedData: ArrayBuffer; iv: Uint8Array }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encryptedData = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    chunk
  );
  return { encryptedData, iv };
}

/**
 * Decrypts a chunk using AES-256-GCM.
 */
export async function decryptChunk(
  encryptedData: ArrayBuffer,
  key: CryptoKey,
  iv: Uint8Array
): Promise<ArrayBuffer> {
  return crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    encryptedData
  );
}
