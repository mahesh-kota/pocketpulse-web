"use client";

import { useState } from "react";
import {
  ShieldCheck,
  Play,
  FileText,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Loader2,
  Code2,
  Home,
  Database,
  Scale,
  AlertCircle,
  ArrowUpRight,
} from "lucide-react";

type Decision = "eligible" | "ineligible" | "insufficient_info";

interface DocRecord {
  id: string;
  title?: string;
  type?: string;
  date?: string;
  text?: string;
  content?: string;
}

interface TestCase {
  id: string;
  shortTitle: string;
  label: string;
  question: string;
  expectedDecision: Decision;
  expectedEvidence: string[];
  documents: DocRecord[];
}

const SAMPLE_CASES: TestCase[] = [
  {
    id: "nexa-demo",
    shortTitle: "Nexa Demo",
    label: "1. Nexa Demo",
    question: "Does Asha qualify for the Nexa campus placement drive?",
    expectedDecision: "eligible",
    expectedEvidence: ["D1", "D3", "D5"],
    documents: [
      { id: "D1", type: "Final Policy", date: "2026-12-10", text: "Nexa final drive policy: Requires CGPA of at least 7.0 and zero active backlogs." },
      { id: "D2", type: "Draft Policy", date: "2026-12-01", text: "DRAFT: Nexa requires CGPA of at least 7.5 and no history of backlogs. Subject to change." },
      { id: "D3", type: "Official Record", date: "2026-12-05", text: "Academic Registrar: Asha holds a verified cumulative GPA (CGPA) of 7.2." },
      { id: "D4", type: "WhatsApp Rumor", date: "2026-12-11", text: "Friend message: I heard Nexa only takes CSE students above 8.0 CGPA this year." },
      { id: "D5", type: "Official Record", date: "2026-12-06", text: "Examination Cell: Asha has zero active backlogs as of the current semester." },
      { id: "D6", type: "Unrelated", date: "2026-11-28", text: "Library notice: Return borrowed books before December 20 to avoid late fees." },
    ],
  },
  {
    id: "correction-reversal",
    shortTitle: "Correction",
    label: "2. Correction",
    question: "Is Rohan eligible for the Vertex Cloud Systems drive?",
    expectedDecision: "ineligible",
    expectedEvidence: ["D1", "D4"],
    documents: [
      { id: "D1", type: "Final Policy", date: "2026-12-09", text: "Vertex Cloud Systems final policy: Minimum 7.5 CGPA and zero active backlogs required." },
      { id: "D2", type: "Earlier Record", date: "2026-12-02", text: "Preliminary sheet: Rohan listed with 7.8 CGPA and 0 active backlogs." },
      { id: "D3", type: "Informal Mail", date: "2026-12-04", text: "Student club email: Vertex might relax backlog rules for hackathon winners." },
      { id: "D4", type: "Official Correction", date: "2026-12-12", text: "Registrar Official Correction: Rohan's re-evaluation result updates his status to 1 active backlog in DBMS." },
      { id: "D5", type: "Unrelated", date: "2026-12-08", text: "Hostel circular: Mess timings shifted 30 minutes earlier during exam week." },
    ],
  },
  {
    id: "missing-evidence",
    shortTitle: "Missing Record",
    label: "3. Missing Record",
    question: "Does Meera qualify for the Orion FinTech placement drive?",
    expectedDecision: "insufficient_info",
    expectedEvidence: ["D1", "D2"],
    documents: [
      { id: "D1", type: "Final Policy", date: "2026-12-11", text: "Orion FinTech final policy: Requires CGPA >= 6.8, zero active backlogs, and a valid Python certification." },
      { id: "D2", type: "Official Record", date: "2026-12-07", text: "Academic Registrar: Meera has a CGPA of 8.1 and zero active backlogs. No certification record uploaded yet." },
      { id: "D3", type: "Draft Policy", date: "2026-12-01", text: "DRAFT: Orion FinTech may require CGPA >= 7.0." },
      { id: "D4", type: "Unrelated", date: "2026-12-03", text: "Sports committee: Cricket trials begin Monday at 4:00 PM." },
    ],
  },
  {
    id: "stress-30-records",
    shortTitle: "30-Record Stress",
    label: "4. 30-Record Stress",
    question: "Does Vikram qualify for the Zenith AI campus placement drive?",
    expectedDecision: "ineligible",
    expectedEvidence: ["D14", "D27"],
    documents: [
      { id: "D1", type: "Unrelated", date: "2026-11-20", text: "Library circular: Silent study hours extended until 10 PM during finals." },
      { id: "D2", type: "Draft Policy", date: "2026-11-22", text: "DRAFT: Zenith AI may require CGPA >= 7.0 and zero backlogs." },
      { id: "D3", type: "WhatsApp Rumor", date: "2026-11-24", text: "Student group: Heard Zenith AI only hires from CSE and ECE this year." },
      { id: "D4", type: "Unrelated", date: "2026-11-25", text: "Canteen notice: South Indian breakfast menu updated for December." },
      { id: "D5", type: "Informal Mail", date: "2026-11-26", text: "Senior email: Usually companies waive 1 backlog if your GitHub is strong." },
      { id: "D6", type: "Earlier Record", date: "2026-11-27", text: "Provisional sheet: Vikram listed with CGPA 8.1 and 0 active backlogs." },
      { id: "D7", type: "Unrelated", date: "2026-11-28", text: "Sports club: Badminton tournament registrations close Friday." },
      { id: "D8", type: "WhatsApp Rumor", date: "2026-11-29", text: "Friend text: My cousin said Zenith AI cancelled the CGPA cutoff." },
      { id: "D9", type: "Draft Policy", date: "2026-11-30", text: "DRAFT v2: Zenith AI considering CGPA >= 7.2 for data science roles." },
      { id: "D10", type: "Unrelated", date: "2026-12-01", text: "Bus transport: Route 4 departs 10 minutes earlier due to roadwork." },
      { id: "D11", type: "Unrelated", date: "2026-12-02", text: "Hostel notice: Water tank cleaning scheduled for Saturday morning." },
      { id: "D12", type: "Informal Mail", date: "2026-12-03", text: "Club lead: Try applying even if re-evaluation results are pending." },
      { id: "D13", type: "WhatsApp Rumor", date: "2026-12-03", text: "Forwarded message: Zenith AI salary package increased to 18 LPA." },
      { id: "D14", type: "Final Policy", date: "2026-12-04", text: "Zenith AI final placement policy: Requires CGPA of at least 7.5 and strictly zero active backlogs." },
      { id: "D15", type: "Unrelated", date: "2026-12-05", text: "Cultural fest: Volunteer sign-ups open at the student center." },
      { id: "D16", type: "Draft Policy", date: "2026-12-05", text: "Old draft memo: Zenith AI might allow 1 active backlog for toppers." },
      { id: "D17", type: "Unrelated", date: "2026-12-06", text: "IT Helpdesk: Campus Wi-Fi maintenance tonight from 1 AM to 3 AM." },
      { id: "D18", type: "WhatsApp Rumor", date: "2026-12-06", text: "Peer chat: Vikram definitely cleared all subjects this semester." },
      { id: "D19", type: "Unrelated", date: "2026-12-07", text: "Workshop invite: Intro to Docker happening in Auditorium B." },
      { id: "D20", type: "Informal Mail", date: "2026-12-08", text: "Unofficial FAQ: Placement cell rarely enforces backlog checks before interviews." },
      { id: "D21", type: "Unrelated", date: "2026-12-08", text: "Parking notice: Two-wheelers must display valid semester stickers." },
      { id: "D22", type: "Earlier Record", date: "2026-12-09", text: "Semester 6 snapshot: Vikram held a 7.9 CGPA before re-evaluation." },
      { id: "D23", type: "Unrelated", date: "2026-12-09", text: "Exam cell: Hall tickets available for pickup from Room 204." },
      { id: "D24", type: "WhatsApp Rumor", date: "2026-12-10", text: "Group poll: Most students expect the Zenith AI test next Tuesday." },
      { id: "D25", type: "Unrelated", date: "2026-12-10", text: "Alumni cell: Guest lecture on entrepreneurship moved to next month." },
      { id: "D26", type: "Unrelated", date: "2026-12-11", text: "Gym notice: Evening slot extended until 8:30 PM." },
      { id: "D27", type: "Official Correction", date: "2026-12-12", text: "Controller of Examinations Official Correction: Vikram's final re-evaluation confirms 1 active backlog in Operating Systems." },
      { id: "D28", type: "Unrelated", date: "2026-12-12", text: "Placement cell: Dress code reminder — formal attire required for drives." },
      { id: "D29", type: "Informal Mail", date: "2026-12-12", text: "Friend mail: Congratulations in advance on getting shortlisted for Zenith AI." },
      { id: "D30", type: "Unrelated", date: "2026-12-13", text: "Library reminder: New data science journals available in digital section." },
    ],
  },
];

const DEFAULT_CUSTOM_JSON = JSON.stringify(
  {
    case_id: "custom-judge-test",
    question: "Does Kabir qualify for the Atlas Data drive?",
    documents: [
      { id: "D1", type: "Final Policy", text: "Atlas Data final policy: Requires CGPA >= 7.5 and zero active backlogs." },
      { id: "D2", type: "Official Record", date: "2026-12-12", text: "Registrar Portal: Kabir has CGPA 7.8 and zero active backlogs." },
      { id: "D3", type: "Official Record", date: "2026-12-12", text: "Controller of Exams Sheet: Kabir has 1 active backlog in Networks." },
      { id: "D4", type: "Unrelated", text: "Cafeteria notice: Closed for maintenance on Sunday." },
    ],
  },
  null,
  2
);

function getAuthorityBadge(type?: string) {
  if (!type) return "text-[#8A8A8E] bg-white/[0.03] border-white/10";
  const t = type.toLowerCase();
  if (t.includes("final policy") || t.includes("official correction")) {
    return "text-[#E8DCC8] bg-[#1F1B15] border-[#C8B89E]/45";
  }
  if (t.includes("official record")) {
    return "text-[#77C896] bg-[#141F19] border-[#2C4E3C]";
  }
  return "text-[#71717A] bg-[#1A1A1A] border-[#262626]";
}

function computeScore(
  decision: Decision,
  submitted: string[],
  expectedDecision: Decision,
  expectedEvidence: string[]
) {
  const decisionPts = decision === expectedDecision ? 40 : 0;
  const subSet = new Set(submitted);
  const expSet = new Set(expectedEvidence);
  let matching = 0;
  for (const id of subSet) {
    if (expSet.has(id)) matching++;
  }
  const denom = submitted.length + expectedEvidence.length;
  const evidencePts = denom > 0 ? Math.round((120 * matching) / denom) : 0;
  return { decisionPts, evidencePts, total: decisionPts + evidencePts, matching };
}

export default function ContextWarWorkbench() {
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const isCustom = selectedIdx === -1;
  const activeCase = isCustom ? null : SAMPLE_CASES[selectedIdx];

  const [customJson, setCustomJson] = useState(DEFAULT_CUSTOM_JSON);
  const [parsedCustomDocs, setParsedCustomDocs] = useState<DocRecord[]>([]);
  const [parsedCustomQuestion, setParsedCustomQuestion] = useState<string>("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    decision: Decision;
    evidence: string[];
    reasoning?: string;
    latencyMs: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  async function runEvaluation() {
    setLoading(true);
    setError(null);
    const start = performance.now();

    let payload: { case_id?: string; question: string; documents: DocRecord[] };

    if (isCustom) {
      try {
        const parsed = JSON.parse(customJson);
        if (!parsed.question || !Array.isArray(parsed.documents) || parsed.documents.length === 0) {
          setError("Custom JSON must include 'question' and a non-empty 'documents' array.");
          setLoading(false);
          return;
        }
        payload = {
          case_id: parsed.case_id ?? parsed.caseId ?? "custom-case",
          question: String(parsed.question),
          documents: parsed.documents,
        };
        setParsedCustomDocs(parsed.documents);
        setParsedCustomQuestion(String(parsed.question));
      } catch {
        setError("Invalid JSON syntax. Please check commas, quotes, and brackets.");
        setLoading(false);
        return;
      }
    } else if (activeCase) {
      payload = {
        case_id: activeCase.id,
        question: activeCase.question,
        documents: activeCase.documents,
      };
    } else {
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/context-war", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-include-reasoning": "true",
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "API returned an error.");
        setResult(null);
      } else {
        setResult({
          decision: data.decision,
          evidence: data.evidence || [],
          reasoning: data.reasoning || "",
          latencyMs: Math.round(performance.now() - start),
        });
      }
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }

  function copyCurl() {
    const sample = activeCase
      ? { case_id: activeCase.id, question: activeCase.question, documents: activeCase.documents }
      : JSON.parse(customJson || "{}");
    const cmd = `curl -X POST https://pocketpulse-web-flax.vercel.app/api/context-war -H "Content-Type: application/json" -d '${JSON.stringify(sample).replace(/'/g, "'\\''")}'`;
    navigator.clipboard.writeText(cmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function copyJson() {
    if (!result) return;
    navigator.clipboard.writeText(
      JSON.stringify({ decision: result.decision, evidence: result.evidence }, null, 2)
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const displayedDocs = isCustom ? parsedCustomDocs : activeCase?.documents ?? [];
  const score =
    result && activeCase
      ? computeScore(
          result.decision,
          result.evidence,
          activeCase.expectedDecision,
          activeCase.expectedEvidence
        )
      : null;

  const decisionBadge: Record<Decision, { pill: string; dot: string }> = {
    eligible: {
      pill: "bg-[#16261E] text-[#77C896] border-[#264234]",
      dot: "bg-[#77C896]",
    },
    ineligible: {
      pill: "bg-[#2A1718] text-[#E88D8D] border-[#4A2527]",
      dot: "bg-[#E88D8D]",
    },
    insufficient_info: {
      pill: "bg-[#262116] text-[#DFC493] border-[#463B24]",
      dot: "bg-[#DFC493]",
    },
  };

  return (
    <div className="min-h-screen bg-[#080808] text-[#F4F4F5] font-sans flex">
      {/* Minimal Obsidian Icon Rail (matches reference) */}
      <aside className="hidden md:flex w-[72px] shrink-0 border-r border-[#1C1C1C] bg-[#0B0B0B] flex-col items-center py-6 justify-between sticky top-0 h-screen">
        <div className="flex flex-col items-center gap-6">
          <div className="h-10 w-10 rounded-full bg-[#191714] border border-[#C8B89E]/40 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-[#C8B89E]" />
          </div>

          <nav className="flex flex-col items-center gap-3 mt-4">
            <button
              title="Case 1: Nexa Demo"
              onClick={() => { setSelectedIdx(0); setResult(null); setError(null); }}
              className={`h-10 w-10 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                selectedIdx === 0
                  ? "border-[#C8B89E]/60 bg-[#1B1814] text-[#E2D4BC]"
                  : "border-[#242424] bg-[#121212] text-[#71717A] hover:text-[#F4F4F5] hover:border-[#3A3A3A]"
              }`}
            >
              <Home className="w-4 h-4" />
            </button>
            <button
              title="Case 2: Official Correction Reversal"
              onClick={() => { setSelectedIdx(1); setResult(null); setError(null); }}
              className={`h-10 w-10 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                selectedIdx === 1
                  ? "border-[#C8B89E]/60 bg-[#1B1814] text-[#E2D4BC]"
                  : "border-[#242424] bg-[#121212] text-[#71717A] hover:text-[#F4F4F5] hover:border-[#3A3A3A]"
              }`}
            >
              <Scale className="w-4 h-4" />
            </button>
            <button
              title="Case 3: Missing Critical Record"
              onClick={() => { setSelectedIdx(2); setResult(null); setError(null); }}
              className={`h-10 w-10 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                selectedIdx === 2
                  ? "border-[#C8B89E]/60 bg-[#1B1814] text-[#E2D4BC]"
                  : "border-[#242424] bg-[#121212] text-[#71717A] hover:text-[#F4F4F5] hover:border-[#3A3A3A]"
              }`}
            >
              <Database className="w-4 h-4" />
            </button>
            <button
              title="Custom JSON Packet"
              onClick={() => { setSelectedIdx(-1); setResult(null); setError(null); }}
              className={`h-10 w-10 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                isCustom
                  ? "border-[#C8B89E]/60 bg-[#1B1814] text-[#E2D4BC]"
                  : "border-[#242424] bg-[#121212] text-[#71717A] hover:text-[#F4F4F5] hover:border-[#3A3A3A]"
              }`}
            >
              <Code2 className="w-4 h-4" />
            </button>
          </nav>
        </div>

        <div
          title="API Live"
          className="h-9 w-9 rounded-full border border-[#264234] bg-[#131F18] flex items-center justify-center"
        >
          <span className="w-2 h-2 rounded-full bg-[#77C896] status-pulse" />
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 max-w-7xl mx-auto px-6 py-7 space-y-6">
        {/* Top Greeting Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#8A8A8E] tracking-wide">
              Klymb Vibe Code Hackathon 2026 · <span className="text-[#C8B89E]">POST /api/context-war</span>
            </p>
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-white mt-0.5">
              Welcome in, PocketPulse AI
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-[#77C896] bg-[#131F18] border border-[#264234] px-3.5 py-2 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-[#77C896] status-pulse" />
              ONLINE
            </div>
            <button
              onClick={runEvaluation}
              disabled={loading}
              className="btn-sheen inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#E8DCC8] hover:bg-[#F3E9D8] text-[#111111] text-sm font-semibold transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Run Verification
                </>
              )}
            </button>
          </div>
        </header>

        {/* Case Switcher Pills */}
        <div className="flex flex-wrap md:flex-nowrap gap-2 overflow-x-auto pb-1">
          {SAMPLE_CASES.map((tc, idx) => (
            <button
              key={tc.id}
              onClick={() => { setSelectedIdx(idx); setResult(null); setError(null); }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                idx === selectedIdx
                  ? "bg-[#1C1A17] text-[#E8DCC8] border-[#C8B89E]/50"
                  : "bg-[#121212] text-[#8A8A8E] border-[#242424] hover:text-white hover:border-[#3A3A3A]"
              }`}
            >
              {tc.label}
            </button>
          ))}
          <button
            onClick={() => { setSelectedIdx(-1); setResult(null); setError(null); }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              isCustom
                ? "bg-[#1C1A17] text-[#E8DCC8] border-[#C8B89E]/50"
                : "bg-[#121212] text-[#8A8A8E] border-[#242424] hover:text-white hover:border-[#3A3A3A]"
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            Custom JSON
          </button>
        </div>

        {/* Bento Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Status Card + KPI Pair + Question */}
          <div className="lg:col-span-4 space-y-5">
            {/* Hero Verdict Card */}
            <div className="obsidian-card rounded-3xl p-6 flex flex-col justify-between min-h-[210px]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-widest text-[#8A8A8E]">
                  Verification Verdict
                </span>
                <span className="text-[11px] text-[#6A6A6E] font-mono">
                  {result ? `${result.latencyMs} ms` : "gemini-3.5-flash-lite"}
                </span>
              </div>

              <div className="my-5">
                {loading ? (
                  <div className="flex items-center gap-3 text-[#C8B89E]">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="text-sm">Auditing policy & records...</span>
                  </div>
                ) : result ? (
                  <div className="space-y-3 verdict-reveal">
                    <span
                      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold uppercase tracking-wider border ${decisionBadge[result.decision].pill}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${decisionBadge[result.decision].dot}`} />
                      {result.decision}
                    </span>
                    <p className="text-sm text-[#D4D4D8] leading-relaxed">
                      {result.reasoning || "Decision derived from minimum authoritative proof."}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-[#71717A] leading-relaxed">
                    Select a case packet and click <span className="text-[#E8DCC8]">Run Verification</span> to execute live minimal-evidence reasoning.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#1F1F1F]">
                <span className="text-xs text-[#8A8A8E]">
                  {isCustom ? "Custom JSON Mode" : activeCase?.id}
                </span>
                <ArrowUpRight className="w-4 h-4 text-[#C8B89E]" />
              </div>
            </div>

            {/* Big KPI Numbers (matches reference "456 / 11" block) */}
            <div className="grid grid-cols-2 gap-4">
              <div className="obsidian-card rounded-3xl p-5">
                <p className="text-4xl font-semibold tracking-tight text-white">
                  {score ? score.total : "—"}
                </p>
                <p className="text-xs text-[#8A8A8E] mt-2">
                  {score ? "Benchmark score" : "Score estimate"}
                </p>
              </div>
              <div className="obsidian-card rounded-3xl p-5">
                <p className="text-4xl font-semibold tracking-tight text-[#C8B89E]">
                  {result ? result.evidence.length : displayedDocs.length}
                </p>
                <p className="text-xs text-[#8A8A8E] mt-2">
                  {result ? "Minimal IDs cited" : "Packet records"}
                </p>
              </div>
            </div>

            {/* Question Card */}
            <div className="obsidian-card rounded-3xl p-5 space-y-2">
              <p className="text-[11px] font-medium uppercase tracking-widest text-[#C8B89E]">
                Active Question
              </p>
              <p className="text-sm text-white leading-relaxed">
                {isCustom
                  ? parsedCustomQuestion || "Paste a custom Context War JSON packet on the right."
                  : activeCase?.question}
              </p>
            </div>

            {/* Exact JSON Output Card */}
            {result && (
              <div className="obsidian-card rounded-3xl overflow-hidden">
                <div className="flex items-center justify-between px-5 py-3 border-b border-[#1F1F1F]">
                  <span className="text-[11px] uppercase tracking-widest text-[#8A8A8E]">
                    Exact JSON Output
                  </span>
                  <button
                    onClick={copyJson}
                    className="text-xs text-[#C8B89E] hover:text-white inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                  <button
                    onClick={copyCurl}
                    className="ml-3 text-xs text-[#8A8A8E] hover:text-[#E8DCC8] inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    cURL
                  </button>
                </div>
                <pre className="p-5 text-xs font-mono text-[#77C896] overflow-x-auto bg-[#0D0D0D]">
                  {JSON.stringify(
                    { decision: result.decision, evidence: result.evidence },
                    null,
                    2
                  )}
                </pre>
              </div>
            )}

            {error && (
              <div className="rounded-3xl border border-[#4A2527] bg-[#211314] p-5 flex items-start gap-3 text-sm text-[#E88D8D]">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">Request Failed</p>
                  <p className="text-xs opacity-80 mt-1">{error}</p>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Document Packet List (matches reference "Progress" rows) */}
          <div className="lg:col-span-8 space-y-5">
            {isCustom && (
              <div className="obsidian-card rounded-3xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-medium text-white flex items-center gap-2">
                    <Code2 className="w-4 h-4 text-[#C8B89E]" />
                    Custom Context War JSON Payload
                  </h2>
                  <span className="text-xs text-[#6A6A6E]">Supports 30+ document packets</span>
                </div>
                <textarea
                  value={customJson}
                  onChange={(e) => setCustomJson(e.target.value)}
                  rows={10}
                  spellCheck={false}
                  className="w-full rounded-2xl bg-[#0A0A0A] border border-[#242424] focus:border-[#C8B89E]/50 focus:outline-none p-4 font-mono text-xs text-[#E4E4E7] leading-relaxed"
                />
              </div>
            )}

            <div className="obsidian-card rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-medium text-white">Document Packet</h2>
                <span className="text-xs text-[#8A8A8E]">
                  {displayedDocs.length} records · Max 5 citations
                </span>
              </div>

              {displayedDocs.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#6A6A6E]">
                  Click <span className="text-[#C8B89E]">Run Verification</span> to parse and inspect your custom packet records.
                </div>
              ) : (
                <div className="space-y-3 verdict-reveal">
                  {displayedDocs.map((doc) => {
                    const isCited = result?.evidence.includes(String(doc.id));
                    return (
                      <div
                        key={doc.id}
                        className={`rounded-2xl p-4 border transition-all duration-300 flex items-start gap-4 ${
                          isCited
                            ? "bg-[#141F19] border-[#2C4E3C] cited-glow verdict-reveal"
                            : `bg-[#171717] border-[#242424] hover:border-[#3A342B] ${loading ? "scan-sweep" : ""}`
                        }`}
                      >
                        <div
                          className={`h-10 w-10 rounded-full shrink-0 flex items-center justify-center font-mono text-xs font-semibold border ${
                            isCited
                              ? "bg-[#1D3025] text-[#77C896] border-[#356149]"
                              : "bg-[#222222] text-[#E4E4E7] border-[#303030]"
                          }`}
                        >
                          {doc.id}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <div className="flex items-center gap-2">
                              {doc.type && (
                                <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${getAuthorityBadge(doc.type)}`}>
                                  {doc.type}
                                </span>
                              )}
                              {doc.date && (
                                <span className="text-[11px] font-mono text-[#71717A]">
                                  {doc.date}
                                </span>
                              )}
                            </div>

                            {isCited ? (
                              <span className="text-[11px] font-mono text-[#77C896] inline-flex items-center gap-1 shrink-0">
                                <CheckCircle2 className="w-3.5 h-3.5" /> CITED
                              </span>
                            ) : result ? (
                              <span className="text-[11px] font-mono text-[#52525B] inline-flex items-center gap-1 shrink-0">
                                <XCircle className="w-3 h-3" /> IGNORED
                              </span>
                            ) : (
                              <FileText className="w-3.5 h-3.5 text-[#52525B] shrink-0" />
                            )}
                          </div>
                          <p className="text-sm text-[#A1A1AA] leading-relaxed">
                            {doc.text ?? doc.content ?? JSON.stringify(doc)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}






