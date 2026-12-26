const assert = require("node:assert/strict");
const { afterEach, beforeEach, test } = require("node:test");
const { decryptCredential, encryptCredential } = require("../src/features/credentials/server/encryption.ts");

const envName = "CREDENTIAL_ENCRYPTION_KEY";
const previousKey = process.env[envName];
const identity = { id: "fixture-credential", userId: "fixture-owner", type: "GEMINI" };
const fixture = "v1.JbC7ogpNv7zn-rPr.4Jbng-rrDIUbxAUpN_zU5w.j6d_FOc4nKEV-dNEQp60vhiw10M";

beforeEach(() => {
  process.env[envName] = "01".repeat(32);
});

afterEach(() => {
  if (previousKey === undefined) {
    delete process.env[envName];
  } else {
    process.env[envName] = previousKey;
  }
});

test("existing version-one credentials remain readable", () => {
  assert.equal(decryptCredential(fixture, identity), "fixture-provider-key");
});

test("new API keys and webhook URLs round-trip with fresh ciphertext", () => {
  for (const secret of ["mock-api-key", "https://hooks.slack.com/services/test/example/placeholder"]) {
    const first = encryptCredential(secret, identity);
    const second = encryptCredential(secret, identity);
    assert.notEqual(first, second);
    assert.equal(first.includes(secret), false);
    assert.equal(decryptCredential(first, identity), secret);
    assert.equal(decryptCredential(second, identity), secret);
  }
});

test("the saved credential must match its ID, owner, and provider", () => {
  assert.throws(() => decryptCredential(fixture, { ...identity, id: "another-credential" }));
  assert.throws(() => decryptCredential(fixture, { ...identity, userId: "another-owner" }));
  assert.throws(() => decryptCredential(fixture, { ...identity, type: "OPENAI" }));
});

test("decryption rejects modified ciphertext and a different server key", () => {
  const [version, nonce, tag, encoded] = fixture.split(".");
  const ciphertext = Buffer.from(encoded, "base64url");
  ciphertext[0] ^= 1;
  const modified = [version, nonce, tag, ciphertext.toString("base64url")].join(".");
  assert.throws(() => decryptCredential(modified, identity));

  process.env[envName] = "02".repeat(32);
  assert.throws(() => decryptCredential(fixture, identity));
});

test("saving a credential requires a valid configured key", () => {
  delete process.env[envName];
  assert.throws(() => encryptCredential("mock-api-key", identity), /CREDENTIAL_ENCRYPTION_KEY/);
  process.env[envName] = "not-a-hex-key";
  assert.throws(() => encryptCredential("mock-api-key", identity), /CREDENTIAL_ENCRYPTION_KEY/);
});
