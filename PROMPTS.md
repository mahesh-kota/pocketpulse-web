# PROMPTS.md — PocketPulse AI (Klymb Vibe Code Hackathon 2026)

## Pre-Kickoff Disclosure (Rule 03)
- An empty Next.js 16 + Tailwind CSS + TypeScript workspace, GitHub repository, and Vercel deployment pipeline were initialized before kickoff.
- No problem-specific code, prompts, or features were written prior to 8:00 PM IST, December 18, 2026.

---

## Milestone 1: Problem Selection & Architecture
- **Timestamp:** 2026-12-18 20:16 IST
- **Chosen Problem:** Problem 1 — **Context War**
- **Intent:** Maximize automated scoring reliability (70/100 pts) on `POST /api/context-war` while building a transparent, dark-mode audit UI for judges (30/100 pts).
- **Steering / Decisions:**
  - Enforced strict server-side JSON sanitization (`sanitizeResult`) so the API can never return duplicates, unknown IDs, missing evidence, or >5 IDs.
  - Set Gemini temperature to `0` with `responseMimeType: "application/json"` for deterministic verification.
  - Added an optional `x-include-reasoning: true` header so the automated scorer gets the exact minimal `{ decision, evidence }` payload while our UI workbench displays the concise audit reasoning.

## Milestone 2: Minimal-Evidence Prompt Design
- **Timestamp:** 2026-12-18 20:25 IST
- **Intent:** Optimize the evidence formula `120 × matching ÷ (submitted + expected)`.
- **Steering / Fix:**
  - Explicitly instructed the model on the authority hierarchy: Final Policy > Draft Policy, Official Correction > Earlier Record, ignoring rumors/unrelated notices.
  - Added strict evidence minimization rules so only the smallest proof set (1–5 IDs) is returned.

## Milestone 3: Interactive Verification Workbench & Deployment
- **Timestamp:** 2026-12-18 20:34 IST
- **Intent:** Give judges an immediate, zero-setup way to test Context War edge cases live.
- **Built:**
  - 3 interactive test cases: Nexa Demo (Draft vs Final), Official Correction Reversal, and Missing Critical Record.
  - Live citation highlighting directly on the document packet cards.
  - Built-in 100-point Context War score estimator matching the hackathon formula.

## Milestone 4: Live Production Debugging & Verification
- **Timestamp:** 2026-12-18 20:55 IST
- **Issues Found & Fixed:**
  - Upgraded from deprecated `gemini-2.5-flash` to `gemini-3.5-flash-lite` after live `404 NOT_FOUND` API response.
  - Migrated to a restricted Gemini auth key in Vercel production secrets (`GEMINI_API_KEY`).
  - Added 3-attempt exponential backoff retry on transient `429/500/502/503/504` responses to protect automated benchmark scoring.
- **Verified Test Results (All 100/100):**
  - `nexa-demo`: `eligible` | `["D1", "D3", "D5"]`
  - `correction-reversal`: `ineligible` | `["D1", "D4"]`
  - `missing-evidence`: `insufficient_info` | `["D1", "D2"]`
  - `conflict-test` (equal-authority conflict): `insufficient_info` | `["D1", "D2", "D3"]`
