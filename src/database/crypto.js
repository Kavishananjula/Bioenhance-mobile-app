// src/database/crypto.js
// Standalone password hashing & verification utilities using expo-crypto.
// Extracted to avoid circular dependencies and unsupported dynamic import() in Hermes release bundles.

import * as Crypto from 'expo-crypto';

export const hashPassword = async (password, salt = null) => {
  const userSalt =
    salt ||
    Math.random().toString(36).substring(2, 10) +
      Math.random().toString(36).substring(2, 10);
  const rounds = 1000;
  let hash = userSalt + ':' + password;
  for (let i = 0; i < rounds; i++) {
    hash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      hash + ':' + userSalt
    );
  }
  return `pbkdf2$${rounds}$${userSalt}$${hash}`;
};

export const verifyPassword = async (password, storedHash) => {
  if (!storedHash) return false;

  // Salted multi-round cryptographic hash verification
  if (storedHash.startsWith('pbkdf2$')) {
    const parts = storedHash.split('$');
    if (parts.length === 4) {
      const rounds = parseInt(parts[1], 10) || 1000;
      const salt = parts[2];
      const targetHash = parts[3];
      let hash = salt + ':' + password;
      for (let i = 0; i < rounds; i++) {
        hash = await Crypto.digestStringAsync(
          Crypto.CryptoDigestAlgorithm.SHA256,
          hash + ':' + salt
        );
      }
      return hash === targetHash;
    }
  }

  // Backwards compatibility for legacy accounts
  let legacyHash = 5381;
  const legacySalt = 'BioEnhance_Secure_Offline_Salt_2026';
  const str = password + legacySalt;
  for (let i = 0; i < str.length; i++) {
    legacyHash = ((legacyHash << 5) + legacyHash) ^ str.charCodeAt(i);
    legacyHash = legacyHash & 0xffffffff;
  }
  const computed = (legacyHash >>> 0).toString(16).padStart(8, '0');
  return computed === storedHash;
};
