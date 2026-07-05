/**
 * Creates a GitHub repository for Blueprint and outputs the clone URL.
 * Uses @replit/connectors-sdk to proxy authenticated GitHub API calls.
 */
import { ReplitConnectors } from "@replit/connectors-sdk";

const connectors = new ReplitConnectors();

async function ghApi(path, options = {}) {
  const res = await connectors.proxy("github", path, options);
  const body = await res.json();
  if (!res.ok) {
    throw new Error(`GitHub API ${path} → ${res.status}: ${JSON.stringify(body)}`);
  }
  return body;
}

// 1. Get authenticated user
const user = await ghApi("/user");
console.log(`Authenticated as: ${user.login}`);

// 2. Create the repository (idempotent — skip if already exists)
let repo;
try {
  repo = await ghApi("/user/repos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "blueprint",
      description: "Blueprint — Personal CEO operating system for Rafael's",
      private: false,
      auto_init: false,
    }),
  });
  console.log(`Repository created: ${repo.html_url}`);
} catch (err) {
  if (err.message.includes("already exists") || err.message.includes("422")) {
    repo = await ghApi(`/repos/${user.login}/blueprint`);
    console.log(`Repository already exists: ${repo.html_url}`);
  } else {
    throw err;
  }
}

console.log(`CLONE_URL=${repo.clone_url}`);
console.log(`SSH_URL=${repo.ssh_url}`);
console.log(`HTML_URL=${repo.html_url}`);
console.log(`OWNER=${user.login}`);
