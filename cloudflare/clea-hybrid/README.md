# CLEA Synthesis Hybrid — keyless Workers AI pilot

Scope: separate Worker on clea7.brzoilokalno.com/api/clea-hybrid/*, not the main website, STORE or TECH. Models: GPT-OSS 120B, GLM 4.7 Flash, Gemma 4 26B. No Gemini API key and no automatic purchases or plan upgrade.

Deployment (owner only): confirm Workers Free plan and zone in Cloudflare dashboard; connect the existing GitHub repository via Cloudflare Git integration or authenticate Wrangler once via `npx wrangler login`. Use this directory as the Worker project root; deploy with `npx wrangler deploy`. AI and SQLite durable quota bindings come from wrangler.toml. No model API key. Do not create paid plan or change unrelated routes. Check the actual health endpoint and perform real inference with owner consent before enabling the website changes. If existing site deployment is not Cloudflare-proxied, the route will not work until the owner configures it.

The budget is global, 7500 estimated daily Neurons, maximum 60 attempted calls daily and 4/minute; every model attempt reserves first, including failures. The reservation is deliberately conservative, not actual measured billing. Account-wide Free plan quotas include other Workers; leave Free plan enabled for the provider hard stop. A public endpoint is not authentication; a malicious user could exhaust the budget. Do not expose arbitrary model inputs or unlimited traffic. Add verified anti-abuse controls before wider release.

Browser uses one conversation history, opt-in cloud reasoning for plain chat and original HP gateway for web, facts, tools and creation. On cloud failure, same context is passed to HP. Existing creation/execution is unchanged in this pilot. Cloud Studio candidate integration requires a separately authenticated Worker-to-HP trust design, or verified browser-mediated plan validation. Do not claim cloud vision, voice, FLUX, Gemini, or semantic parity with local models yet. No cloud inference is attempted by CI: tests use mocked bindings. Actual model quality and runtime availability require real testing.

Disable immediately by setting CLEA_HYBRID_ENABLED=0 or removing this Worker route. Existing HP and browser assistance are unchanged.

## Git-connected deployment check

Production branch for this isolated Worker is `work/clea-cloudflare-hybrid-20261214`. Root directory is `cloudflare/clea-hybrid`, with no build command and deploy command `npx wrangler deploy`. A successful build must report the selected branch, the AI and QUOTA bindings, and the intended route. The health endpoint is `https://clea7.brzoilokalno.com/api/clea-hybrid/health`. A placeholder Worker version is not evidence that real model inference works. If the target zone is missing from the Cloudflare account, stop and resolve the zone ownership/routing without changing STORE or the main site's DNS.
