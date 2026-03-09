"use client";

import { useMemo, useRef, useState } from "react";
import { Loader2, Paperclip, Send, FileDown, Sparkles } from "lucide-react";
import { ChatMessage, PortfolioAnalysis, SessionState, UploadedFileState } from "@/lib/types";
import { PortfolioCharts } from "@/components/portfolio-charts";

const STARTER_PROMPTS = [
  "Analyze my concentration risk across these screenshots.",
  "Do I look overexposed to one sector or geography?",
  "What is missing before making stronger recommendations?",
];

function uid() {
  if (typeof window !== "undefined" && window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2);
}

function getOrCreateSessionId() {
  if (typeof window === "undefined") return "";
  const existing = window.localStorage.getItem("asset-manager-session");
  if (existing) return existing;
  const next = uid();
  window.localStorage.setItem("asset-manager-session", next);
  return next;
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const mine = message.role === "user";
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm ${
          mine ? "bg-blue-600 text-white" : "border border-slate-200 bg-white text-slate-800"
        }`}
      >
        <p className="whitespace-pre-wrap">{message.content}</p>
      </div>
    </div>
  );
}

function UploadChip({ file }: { file: UploadedFileState }) {
  const statusTone =
    file.status === "processed"
      ? "bg-emerald-50 text-emerald-700"
      : file.status === "failed"
        ? "bg-rose-50 text-rose-700"
        : "bg-amber-50 text-amber-700";

  return (
    <div className={`rounded-xl px-3 py-2 text-xs ${statusTone}`}>
      <p className="font-medium">{file.name}</p>
      <p className="mt-1 opacity-80">{file.status}</p>
    </div>
  );
}

export function ChatApp() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [session, setSession] = useState<SessionState | null>(null);
  const [message, setMessage] = useState("");
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const messages = session?.messages ?? [];
  const analysis = session?.analysis as PortfolioAnalysis | undefined;
  const appBasePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

  const hasData = useMemo(
    () => Boolean(session?.normalizedPortfolio?.holdings?.length && analysis),
    [session?.normalizedPortfolio?.holdings, analysis],
  );

  function pushFiles(files: FileList | null) {
    if (!files?.length) return;
    setPendingFiles((current) => [...current, ...Array.from(files)]);
  }

  async function sendChat() {
    if (!message.trim() && pendingFiles.length === 0) return;
    setIsWorking(true);
    setError(null);

    const sessionId = session?.sessionId ?? getOrCreateSessionId();
    const formData = new FormData();
    formData.set("sessionId", sessionId);
    formData.set("message", message.trim());
    pendingFiles.forEach((file) => formData.append("files", file));

    try {
      const response = await fetch(`${appBasePath}/api/chat`, { method: "POST", body: formData });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(payload.error ?? "Unable to complete analysis.");
      }

      const payload = (await response.json()) as { session: SessionState };
      setSession(payload.session);
      setMessage("");
      setPendingFiles([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setIsWorking(false);
    }
  }

  async function loadDemo() {
    const sessionId = session?.sessionId ?? getOrCreateSessionId();
    setIsWorking(true);
    setError(null);

    try {
      const response = await fetch(`${appBasePath}/api/demo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const payload = (await response.json()) as { session: SessionState };
      setSession(payload.session);
    } catch {
      setError("Could not load demo portfolio.");
    } finally {
      setIsWorking(false);
    }
  }

  function downloadPdf() {
    if (!session?.sessionId) return;
    const link = document.createElement("a");
    link.href = `${appBasePath}/api/report?sessionId=${encodeURIComponent(session.sessionId)}`;
    link.download = "asset-manager-report.pdf";
    link.click();
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#eff6ff_0%,#f8fafc_38%,#f1f5f9_100%)] px-4 py-8 text-slate-900 lg:px-8">
      <main className="mx-auto grid w-full max-w-7xl gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-[0_20px_80px_-32px_rgba(15,23,42,0.45)]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">Asset Manager</h1>
              <p className="text-sm text-slate-600">Conversational portfolio intelligence from your uploaded holdings</p>
            </div>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              onClick={loadDemo}
              disabled={isWorking}
            >
              <Sparkles size={16} />
              Load Demo Portfolio
            </button>
          </div>

          <div className="mb-4 h-[52vh] overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 text-center text-slate-500">
                <p className="max-w-md text-sm">
                  Upload screenshots from your investing apps to begin. I’ll extract holdings, consolidate overlaps, flag uncertainties, and generate a manager-style portfolio analysis.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs hover:bg-slate-100"
                      onClick={() => setMessage(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {messages.map((item) => (
                  <MessageBubble key={item.id} message={item} />
                ))}
              </div>
            )}
          </div>

          <div
            className={`mb-3 rounded-2xl border-2 border-dashed p-4 transition ${
              dragOver ? "border-blue-500 bg-blue-50" : "border-slate-300 bg-slate-50"
            }`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragOver(false);
              pushFiles(event.dataTransfer.files);
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-600">Drag and drop multiple screenshots here, or select files manually.</p>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm hover:bg-slate-100"
              >
                <Paperclip size={15} />
                Upload Images
              </button>
              <input
                ref={inputRef}
                type="file"
                multiple
                accept="image/*"
                hidden
                onChange={(event) => pushFiles(event.target.files)}
              />
            </div>

            {pendingFiles.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {pendingFiles.map((file) => (
                  <span key={`${file.name}-${file.size}`} className="rounded-xl bg-blue-100 px-3 py-1 text-xs text-blue-700">
                    {file.name}
                  </span>
                ))}
              </div>
            ) : null}

            {session?.files?.length ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {session.files.slice(-8).map((file) => (
                  <UploadChip file={file} key={file.id} />
                ))}
              </div>
            ) : null}
          </div>

          <div className="flex items-end gap-3">
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Ask for portfolio analysis, risk framing, or clarifications..."
              rows={3}
              className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm shadow-sm outline-none ring-blue-200 transition focus:ring"
            />
            <button
              type="button"
              onClick={sendChat}
              disabled={isWorking}
              className="inline-flex h-12 items-center gap-2 rounded-2xl bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isWorking ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              Analyze
            </button>
          </div>

          {error ? <p className="mt-3 text-sm text-rose-600">{error}</p> : null}
          <p className="mt-3 text-xs text-slate-500">
            Privacy: screenshots are processed server-side for analysis and are not stored beyond in-memory session scope.
          </p>
        </section>

        <aside className="space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Analysis & Report</h2>
              <button
                type="button"
                onClick={downloadPdf}
                disabled={!hasData}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FileDown size={14} />
                Generate PDF
              </button>
            </div>

            {analysis ? (
              <div className="mt-3 space-y-3 text-sm text-slate-700">
                <p className="rounded-xl bg-slate-100 p-3">{analysis.summary}</p>
                <p>
                  <span className="font-medium">Visible value:</span> {analysis.total_visible_value.toLocaleString()}
                </p>
                <p className="text-xs text-slate-500">{analysis.educational_disclaimer}</p>
                <div className="space-y-1 text-xs text-slate-600">
                  {analysis.next_questions.slice(0, 3).map((question) => (
                    <p key={question}>• {question}</p>
                  ))}
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                Analysis will appear after screenshots are uploaded or demo mode is loaded.
              </p>
            )}
          </div>

          {analysis ? <PortfolioCharts analysis={analysis} /> : null}
        </aside>
      </main>
    </div>
  );
}
