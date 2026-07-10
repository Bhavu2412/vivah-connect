// const crypto = require('crypto');
// const fs = require('fs');
import crypto from "crypto"
import fs from "fs";
// Run once, then save these somewhere safe (e.g. env vars, secrets manager)
const publicKey = fs.readFileSync("./public.pem", "utf-8");
const privateKey = fs.readFileSync("./private.pem", "utf-8")
export function encryptWithRSA(plaintext) {
  const buffer = Buffer.from(plaintext, 'utf8');
  const encrypted = crypto.publicEncrypt(
    {
      key: publicKey,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256',
    },
    buffer,
  );
  return encrypted.toString('base64');
}

export function decryptWithRSA(encryptedBase64) {
  const buffer = Buffer.from(encryptedBase64, 'base64');
  const decrypted = crypto.privateDecrypt(
    {
      key: privateKey,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256',
    },
    buffer,
  );
  return decrypted.toString('utf8');
}