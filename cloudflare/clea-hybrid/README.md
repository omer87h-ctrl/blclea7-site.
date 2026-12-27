# CLEA Synthesis Hybrid — keyless Workers AI pilot

Scope: separate Worker on clea7.brzoilokalno.com/api/clea-hybrid/*, not the main website, STORE or TECH. Models: GPT-OSS 120B, GLM 4.7 Flash, Gemma 4 26B. No Gemini API key and no automatic purchases or plan upgrade.

Deployment (owner only): confirm Workers Free plan and zone in Cloudflare dashboard; connect the existing GitHub repository via Cloudflare Git integration or authenticate Wrangler once via `npx wrangler login`. Use this directory as the Worker project root; deploy with `npx wrangler deploy`. AI and SQLite durable quota bindings come from wrangler.toml. No model API key. Do not create paid plan or change unrelated routes. Check the actual health endpoint and perform real inference with owner consent before enabling the website changes. If existing site deployment is not Cloudflare-proxied, the route will not work until the owner configures it.

The estimated daily budget is split into 5000 units for cloud chat and 4500 for the isolated pilot, leaving a 500-unit estimated buffer. Cloud chat retains 60 calls per day and 4/minute. The fixed-prompt pilot has no fixed daily attempt count; it reserves 500 estimated units per run, allows one start per minute and one active job. Legacy reservations remain counted. Every inference attempt reserves first, including failures. The reservation is deliberately conservative, not actual measured billing. Account-wide Free plan quotas include other Workers; leave Free plan enabled for the provider hard stop. A public endpoint is not authentication; a malicious user could exhaust the budget. Do not expose arbitrary model inputs or unlimited traffic. Add verified anti-abuse controls before wider release.

Browser uses one conversation history, opt-in cloud reasoning for plain chat and original HP gateway for web, facts, tools and creation. On cloud failure, same context is passed to HP. Existing creation/execution is unchanged in this pilot. Cloud Studio candidate integration requires a separately authenticated Worker-to-HP trust design, or verified browser-mediated plan validation. Do not claim cloud vision, voice, FLUX, Gemini, or semantic parity with local models yet. No cloud inference is attempted by CI: tests use mocked bindings. Actual model quality and runtime availability require real testing.

Disable immediately by setting CLEA_HYBRID_ENABLED=0 or removing this Worker route. Existing HP and browser assistance are unchanged.

## Git-connected deployment check

Production branch for this isolated Worker is `work/clea-cloudflare-hybrid-20261214`. Root directory is `cloudflare/clea-hybrid`, with no build command and deploy command `npx wrangler deploy`. A successful build must report the selected branch, the AI and QUOTA bindings, and the intended route. The health endpoint is `https://clea7.brzoilokalno.com/api/clea-hybrid/health`. A placeholder Worker version is not evidence that real model inference works. If the target zone is missing from the Cloudflare account, stop and resolve the zone ownership/routing without changing STORE or the main site's DNS.

## Live deployment verification

On the isolated workers.dev host, read `/api/clea-hybrid/test/status` without consuming AI quota. The current code must report `revision: budget-only-v3` and `maxAttempts: null`. Only after that is visible, use `/api/clea-hybrid/test` to start the fixed three-model test. HTTP 202 means queued, not completed. The Durable Object alarm persists the model results independently of the browser; read `/api/clea-hybrid/test/result` to verify actual inference. A GitHub verify job alone does not prove a successful Cloudflare build. If Workers Builds fails, inspect its authenticated build logs and retry the deployment without changing the existing production website or other Workers.

## Direct public transport (no DNS migration)
No account, access key or password is required from the user. The existing runtime secret stays on Cloudflare only, used to HMAC a daily network bucket; no raw IP is stored in the quota object. The exact CLEA origin is allowed by CORS, but origin is not authentication. Each network has 12 inference reservations per UTC day and two per minute; the existing shared chat budget and provider Free plan remain. Multiple networks can still exhaust shared quota; fallback is required. Cloud processing requires consent. The exact pilot remains isolated. If the runtime secret is absent or invalid, the direct public endpoint fails closed. No STORE or DNS changes. Deploy the site only after regression checks. Live public inference is not implied by mocked tests.

Optional chat alternatives (disabled by default)
-----------------------------------------------
Only on a confirmed Workers Free account set CLEA_FREE_ALTERNATIVES=1 on
this Worker. Llama 3.1 8B FP8 Fast and Mistral Small 3.1 are alternative
second attempts. All models share one provider allowance. They cannot
bypass account exhaustion. The first attempt, private-data filters,
per-attempt reservations, two-call ceiling, and pilot are unchanged.
Remove the variable to revert. Check rates and model availability before
enabling at https://developers.cloudflare.com/workers-ai/platform/pricing/
and review the model terms. No model weight redistribution or teacher
training is authorized by this switch.

Optional independent second provider
------------------------------------
The Worker advertises externalFree only if CLEA_OPENROUTER_FREE=1 and
OPENROUTER_API_KEY is set as a Worker secret. Use a dedicated zero-spend
free account without paid credit or top-ups. Confirm provider terms before
activation. Do not put keys in the site, repository or conversations.
After a Cloudflare failure a text-only request can consume the second
reservation only with both user consents. OpenRouter is restricted to
google/gemma-4-31b-it:free, no paid fallback, zero-price limits and providers
denying data collection. If unavailable it returns to the existing local path.
Shared local abuse caps still apply. No training from external conversations.
