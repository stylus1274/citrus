import assert from "node:assert/strict";
import { scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";
import test from "node:test";
import { verifyTrafficPassword } from "../lib/traffic/password.ts";

const scrypt = promisify(scryptCallback);

test("accepts the configured password and rejects another password", async () => {
  const salt = Buffer.alloc(16, 11);
  const hash = await scrypt("correct horse battery staple", salt, 64);
  const configured = `scrypt-v1:${salt.toString("base64url")}:${hash.toString("base64url")}`;

  assert.equal(await verifyTrafficPassword("correct horse battery staple", configured), true);
  assert.equal(await verifyTrafficPassword("incorrect", configured), false);
  await assert.rejects(() => verifyTrafficPassword("anything", "invalid"), /not configured correctly/);
});
