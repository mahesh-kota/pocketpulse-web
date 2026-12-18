# PocketPulse AI - Context War

Minimal-evidence campus placement verification engine built for the Klymb Vibe Code Hackathon 2026 (Problem 1: Context War).

## Live Deployment
- Web Workbench: https://pocketpulse-web-flax.vercel.app
- API Endpoint: POST https://pocketpulse-web-flax.vercel.app/api/context-war

## API Contract
Request: JSON with case_id, question, and documents array (each having id and text).
Response: JSON with decision (eligible, ineligible, or insufficient_info) and evidence (1 to 5 distinct valid document IDs).
Pass header x-include-reasoning: true to include a concise reasoning field for UI auditing.

## Rule 03 Disclosure
An empty Next.js + Tailwind CSS + TypeScript template and Vercel deployment pipeline were initialized prior to kickoff. All Context War API logic, prompts, UI components, and test cases were built after kickoff (Dec 18, 2026 - 8:00 PM IST).
