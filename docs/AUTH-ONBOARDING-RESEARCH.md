# Onboarding research: what winning Solana apps do

Companion to issue #32 and `docs/AUTH-ONBOARDING-SPEC.md`. Sources are the public surfaces of the projects Parallel search returned; internal code was not inspected, so each claim is marked as observed or inferred.

## What the judges reward

From Colosseum's own winner announcements and a judge's write-up:

- Execution speed, insight, founder-market fit, prioritization and overall talent (Colosseum, Frontier 2026).
- "Complex underneath, ridiculously simple mental model on top" was the shared pattern across 50+ judged projects (darlingtonnnam.com/writings/colosseum).
- A working demo and polished UI/UX carry weight (rvaclassic's read, consistent with the above).

## The winners and their public onboarding surfaces

| Project | What the public surface shows | Read |
| --- | --- | --- |
| **Bench** (opportunity markets) | Top bar is "Sign in with X"; trading is behind the wallet connection. bench.markets | Identity first (social), wallet only at the point of action. Browser-and-browse before auth. |
| **DepositScope** (wallet intelligence) | app.depositscope.com/login: email + password or magic link, Terms acceptance before the free trial; the wallet address is the product input, not the login. | Email identity, no wallet needed to start. |
| **Fourcast** (autonomous prediction-market agent) | Docs require a Solana wallet for the on-chain subscribe step; the agent settles decisions on Solana. | Wallet is required only for the transaction step, after the project runs. |
| **Perpal** (mobile perps) | "register here → perpal.xyz"; mobile app. | Registration endpoint, then connect in-app. |
| **CrowdBrain** (Frontier grand champion) | crowdbrain.ai: "Start a pilot" / "Join the operator waitlist" for operators and customers. | Two-sided product: a form-based intake, no crypto wallet at all. |

Where evidence is thin (Perpal's exact auth method, Bench's post-sign-in steps), the flow is inferred from the public page, not asserted.

## The pattern that wins

1. **No auth wall to see the product.** Everyone can look before signing in; the demo or sample is the landing state.
2. **Progressive identity.** Social or email first (Bench: X; DepositScope: email). The wallet appears only when a transaction or account address is needed, never as step zero.
3. **One ask per screen.** Each step collects exactly one thing: identity, then the account to watch, then (optionally) a wallet.
4. **Read-only promises before the wallet.** Say what connecting does and does not authorise before the connect button.
5. **The wallet is a convenience, not a gate.** Pasting a public address must work everywhere connecting works.
6. **A first result, not an empty state.** The flow ends by opening a populated view (sample or the person's own account), not a blank dashboard.

## Criteria for Buffer's onboarding

- Sample path completes in one step and needs no account or wallet.
- A wallet connect is always skippable and never signs anything.
- One primary action per step; the next step is visible before it is enabled.
- Progress survives reloads; signed-in people skip the flow after the first completion.
- Copy says read-only once per screen, and fixture numbers stay labelled.

## From the actual code: Fourcast

Repo: `github.com/thisyearnofear/fourcast` (public, MIT), read through the GitHub API.

- **`app/components/WalletConnect.js`** is the single source of truth for wallet connections. EVM via `wagmi` + ConnectKit, Solana via `@solana/connector/react`, Canton via its own context. One EVM wallet covers both Arc (USDC settlement) and Polygon (Polymarket/Kalshi orders).
- **`hooks/useWalletAuth.js` + `services/walletAuth.js`** implement sign-once wallet auth for user-scoped API calls:
  - The client signs one canonical message: `Fourcast: authenticate <address> at <issuedAt>`.
  - `{address, issuedAt, signature}` is cached in `localStorage` per address and sent as `x-fourcast-address`, `x-fourcast-issued-at`, `x-fourcast-signature`.
  - The server verifies statelessly with viem `verifyMessage`; there is no session store.
  - Tokens last 7 days and refresh a day early, allow 5 minutes of clock skew, and are EOA-only (no ERC-1271).
- **`KalshiLoginModal` + `app/api/kalshi/login`** handle exchange login separately from wallet auth.
- The landing page is search-first (`SearchLanding`), so nothing is gated behind auth; docs require a wallet only for the on-chain subscribe step.

What to copy for Buffer: one shared wallet component, a canonical human-readable signature message cached client-side and verified statelessly server-side, and no auth before the first useful screen.

## The other projects

Bench, Perpal, DepositScope and CrowdBrain returned no public application repository through the GitHub search API (only landing-page clones or unrelated repos with the same name), so their onboarding could not be verified from source. The public-surface notes above stand, marked as observed.

## Sources

- https://blog.colosseum.com/announcing-the-winners-of-the-solana-frontier-hackathon/
- https://www.darlingtonnnam.com/writings/colosseum
- https://bench.markets/ and https://bench.markets/terms
- https://app.depositscope.com/login and https://depositscope.com/
- https://github.com/thisyearnofear/fourcast/blob/main/docs/SETUP.md
- https://x.com/PerpalApp and https://www.crunchbase.com/organization/perpal
- https://crowdbrain.ai/
