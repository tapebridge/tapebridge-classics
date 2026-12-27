#!/usr/bin/env node
// GO-LIVE ONLY — do not run until DW approves deployment.
// Generates a fresh owner token, prints the private link to send DW and the
// SQL that stores only the token's SHA-256 hash. The raw token is printed
// once, here, and must never be committed to git or written to a file.
//
// Usage: node scripts/make-owner-token.mjs [label]
// Rotate: run again, insert the new hash, then revoke the old row:
//   update public.classics_owner_tokens set revoked_at = now() where id = '<old-id>';
import { randomBytes, createHash } from "node:crypto";

const label = process.argv[2] || "owner";
const token = randomBytes(32).toString("base64url");
const hash = createHash("sha256").update(token).digest("hex");

console.log("Private owner link (send to DW only, do not commit):");
console.log(`https://tapebridgeclassics.com/owner.html?t=${token}`);
console.log("\nRun this in the Supabase SQL editor:");
console.log(
  `insert into public.classics_owner_tokens (label, token_hash) values ('${label.replace(/'/g, "''")}', '${hash}');`,
);
