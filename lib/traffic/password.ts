import { scrypt, timingSafeEqual } from "node:crypto";

const HASH_FORMAT = /^scrypt-v1:([A-Za-z0-9_-]{22}):([A-Za-z0-9_-]{86})$/;

export async function verifyTrafficPassword(password: string, storedHash: string) {
  const match = HASH_FORMAT.exec(storedHash);
  if (!match) throw new Error("Traffic password hash is not configured correctly.");

  const salt = Buffer.from(match[1], "base64url");
  const expected = Buffer.from(match[2], "base64url");
  const actual = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, expected.length, (error, derived) => {
      if (error) reject(error);
      else resolve(derived);
    });
  });
  return timingSafeEqual(expected, actual);
}
