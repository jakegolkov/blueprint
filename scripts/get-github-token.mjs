/**
 * Attempts to get a raw GitHub OAuth token from the Replit connectors API
 * so it can be used as a git HTTPS credential.
 */
import { buildHeaders, resolveBaseUrl } from "@replit/connectors-sdk/identity.js";

const base = resolveBaseUrl();
const headers = await buildHeaders();
const connectionId = "conn_github_01KWRNKWWV8ZG9RRW1G3H2VMV2";

// Try known connectors API credential endpoints
const endpoints = [
  `/api/v2/connection/${connectionId}/token`,
  `/api/v2/connection/${connectionId}/credentials`,
  `/api/v2/connections/${connectionId}/token`,
  `/api/v2/credentials/github`,
  `/api/v2/proxy/github/installation/access_tokens`,
];

for (const ep of endpoints) {
  try {
    const res = await fetch(`${base}${ep}`, { headers });
    const text = await res.text();
    console.log(`${res.status} ${ep} → ${text.slice(0, 300)}`);
  } catch (e) {
    console.log(`ERR  ${ep} → ${e.message}`);
  }
}
