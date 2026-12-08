# Auth and onboarding spec

Status: proposed. Tracks issue #32 ("There is no full onboarding flow") and builds on PR #31 (the auth sign-in card).

## Purpose

The auth card gets a person signed in, but nothing happens after it. This spec defines the flow from the auth card into a usable first session, so a new person lands in Buffer with one clear view instead of an empty explorer.

## Current state

- `/auth` is a two-step card: email → Continue, then password → Sign in (or Create account / Send recovery link / Update password).
- Wallet connect on the card jumps straight to `/app?authority=…`.
- `/app` opens on the sample scenario by default; there is no first-run state, no progress, and no saved first view.
- Cloud accounts are optional; the explorer works without one.

## Proposed flow

One route, `/onboarding`, with four steps and a skip on every step except the first choice.

1. **Welcome** (signed-in people only) — one sentence about what Buffer does, the read-only promise ("Buffer never asks you to sign a transaction"), and a primary "Get started" action.
2. **What do you want to look at?** — two cards: "Try the sample" (default) and "Connect a live account".
   - Sample: pick one of the fixture scenarios and continue.
   - Live: protocol selector (Velocity / Pacifica / Jupiter), network where the protocol allows it, then either a wallet connect (Wallet Standard, same row as the auth card) or a pasted public address.
3. **Wallet (optional)** — connect a wallet to fill the address, or skip. Connecting never signs anything.
4. **Your first view** — name the scenario (prefilled, editable), preview it, and "Save and open".
5. **Done** — routes to `/app` with the saved scenario selected.

## Routes and state

| Route | Purpose |
| --- | --- |
| `/auth` | Existing sign-in card; "Continue" leads to `/onboarding` when a session exists |
| `/onboarding` | The flow; step is `?step=welcome|account|wallet|first-view` |
| `/app` | The explorer, opened with `?scenario=<id>` when onboarding saved one |

- Progress persists in `localStorage` (`buffer.onboarding`) so a reload resumes the same step.
- Signed-in people also get `profiles.onboarded_at` written at the end, so the flow is skipped on the next sign-in.
- Guests keep the local flag only.
- Every step is deep-linkable; an unknown or out-of-order step falls back to the last valid one.

## Components

- `OnboardingShell` — centred card, progress dots (4), back action, skip where allowed.
- `StepWelcome`, `StepAccount`, `StepWallet`, `StepFirstView` — each owns its form state and validates before continuing.
- Reuse `WalletLanding` (the wallet row from the auth card) and the existing protocol/account selectors from the explorer.

## Copy rules

- Read-only is stated once per screen at most, in plain words.
- No promises about returns; sample numbers stay labelled as fixtures.
- Errors go to toasts, never inline (see `AGENTS.md`).

## Acceptance criteria

- A signed-in person can go from `/auth` to a saved scenario in `/app` without touching the URL.
- A guest can complete the sample path and lands on the same scenario after a reload.
- Skipping the wallet step leaves a usable first view (sample authority).
- No step asks for a signature, seed phrase or private key.
- The flow is keyboard navigable and works at 375px and 1440px.
- `tsc --noEmit` and `eslint` pass.

## Out of scope

- Email verification inside the flow.
- Social or multi-account management.
- Changes to the explorer's calculation engine.
