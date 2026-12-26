import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function encryptionKey() {
  const key = process.env.CREDENTIAL_ENCRYPTION_KEY;
  if (!key || !/^[a-fA-F0-9]{64}$/.test(key)) {
    throw new Error("CREDENTIAL_ENCRYPTION_KEY must be a 64-character hexadecimal value.");
  }
  return Buffer.from(key, "hex");
}

type CredentialIdentity = { id: string; userId: string; type: string };

function associatedData({ id, userId, type }: CredentialIdentity) {
  return Buffer.from(JSON.stringify([id, userId, type]));
}

export function encryptCredential(value: string, identity: CredentialIdentity) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), nonce);
  cipher.setAAD(associatedData(identity));
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return ["v1", nonce.toString("base64url"), cipher.getAuthTag().toString("base64url"), ciphertext.toString("base64url")].join(".");
}

export function decryptCredential(value: string, identity: CredentialIdentity) {
  const [version, nonce, tag, ciphertext, ...extra] = value.split(".");
  if (version !== "v1" || !nonce || !tag || !ciphertext || extra.length) {
    throw new Error("Invalid stored credential format.");
  }
  const nonceBytes = Buffer.from(nonce, "base64url");
  const tagBytes = Buffer.from(tag, "base64url");
  if (nonceBytes.length !== 12 || tagBytes.length !== 16) {
    throw new Error("Invalid stored credential parameters.");
  }
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), nonceBytes, { authTagLength: 16 });
  decipher.setAAD(associatedData(identity));
  decipher.setAuthTag(tagBytes);
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, "base64url")), decipher.final()]).toString("utf8");
}
