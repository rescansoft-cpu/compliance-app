"use client";

import { useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";

type ScanResult = {
  analytics?: boolean;
  cookieBanner?: boolean;
  hasPrivacyPage?: boolean;
  forms?: number;
  sensitiveForms?: boolean;
  isSecure?: boolean;
  hasSecurityMeta?: boolean;
  privacyScore?: number;
  risk?: "LOW" | "MEDIUM" | "HIGH";
  scripts?: string[];
  scannedUrl?: string;
  error?: string;
};

type HistoryItem = {
  url: string;
  scannedAt: string;
  result: ScanResult;
};

export default function Home() {
  const [url, setUrl] = useState("");
  const [data, setData] = useState<ScanResult | null>(null);
  const [policyText, setPolicyText] = useState("");
  const [isPro, setIsPro] = useState(false);
  const togglePro = () => setIsPro(!isPro);
  const [fixPlan, setFixPlan] = useState("");
  const [bgMode, setBgMode] = useState<"gradient" | "solid">("gradient");
  const [bgColor, setBgColor] = useState("#0F172A");
  const [loading, setLoading] = useState(false);
  const [policyLoading, setPolicyLoading] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("compliance_checker_history");
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch {
        setHistory([]);
      }
    }
  }, []);

  function saveHistory(next: HistoryItem[]) {
    setHistory(next);
    localStorage.setItem("compliance_checker_history", JSON.stringify(next));
  }

  const backgroundStyle =
    bgMode === "gradient"
      ? {
          background:
            "radial-gradient(circle at top left, rgba(56,189,248,0.35), transparent 25%), radial-gradient(circle at top right, rgba(168,85,247,0.28), transparent 25%), linear-gradient(135deg, #0F172A 0%, #111827 45%, #1E293B 100%)",
        }
      : { background: bgColor };

  const shellStyle: React.CSSProperties = {
    minHeight: "100vh",
    color: "#F8FAFC",
    fontFamily:
      'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    ...backgroundStyle,
  };

  const maxWidthStyle: React.CSSProperties = {
    maxWidth: 1120,
    margin: "0 auto",
    padding: "40px 20px 80px",
  };

  const buttonBase: React.CSSProperties = {
    padding: "14px 18px",
    borderRadius: 14,
    border: "1px solid rgba(255,255,255,0.12)",
    fontWeight: 700,
    fontSize: 15,
    cursor: "pointer",
    transition: "all 0.2s ease",
    boxShadow: "0 10px 25px rgba(0,0,0,0.18)",
    backdropFilter: "blur(10px)",
  };

  const primaryButton: React.CSSProperties = {
    ...buttonBase,
    background: "linear-gradient(135deg, #F59E0B, #F97316)",
    color: "#111827",
  };

  const secondaryButton: React.CSSProperties = {
    ...buttonBase,
    background: "linear-gradient(135deg, #8B5CF6, #D946EF)",
    color: "#FFFFFF",
  };

  const infoButton: React.CSSProperties = {
    ...buttonBase,
    background: "linear-gradient(135deg, #06B6D4, #3B82F6)",
    color: "#FFFFFF",
  };

  const successButton: React.CSSProperties = {
    ...buttonBase,
    background: "linear-gradient(135deg, #22C55E, #16A34A)",
    color: "#FFFFFF",
  };

  const dangerButton: React.CSSProperties = {
    ...buttonBase,
    background: "linear-gradient(135deg, #EC4899, #E11D48)",
    color: "#FFFFFF",
  };

  const darkButton: React.CSSProperties = {
    ...buttonBase,
    background: "rgba(15, 23, 42, 0.85)",
    color: "#FFFFFF",
  };

  const panelStyle: React.CSSProperties = {
    background: "rgba(255,255,255,0.08)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 24,
    padding: 24,
    boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
    backdropFilter: "blur(14px)",
  };

  const softPanelStyle: React.CSSProperties = {
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 18,
    padding: 18,
  };

  const labelStyle: React.CSSProperties = {
    fontSize: 13,
    color: "rgba(255,255,255,0.72)",
    marginBottom: 8,
    fontWeight: 700,
    letterSpacing: 0.2,
    textTransform: "uppercase",
  };

  function normalizeUrl(input: string) {
    if (!input.trim()) return "";
    if (!input.startsWith("http://") && !input.startsWith("https://")) {
      return `https://${input.trim()}`;
    }
    return input.trim();
  }

  async function scan() {
    const normalized = normalizeUrl(url);
    if (!normalized) return alert("Enter a URL");

    setLoading(true);
    setStatusMessage("Scanning website...");
    setPolicyText("");
    setFixPlan("");

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url: normalized }),
      });

      const result = await res.json();
      setData(result);
      setUrl(normalized);

      const item: HistoryItem = {
        url: normalized,
        scannedAt: new Date().toLocaleString(),
        result,
      };

      const nextHistory = [item, ...history].slice(0, 10);
      saveHistory(nextHistory);

      setStatusMessage("Scan complete.");
    } catch {
      setStatusMessage("Scan failed.");
      alert("Scan failed");
    } finally {
      setLoading(false);
    }
  }

  async function generatePolicy() {
    if (!isPro) return alert("Policy generation is a Pro feature.");
    const normalized = normalizeUrl(url);
    if (!normalized) return alert("Enter a URL");

    setPolicyLoading(true);
    setStatusMessage("Generating policy...");

    try {
      const res = await fetch("/api/policy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url: normalized, isPro }),
      });

      const result = await res.json();

      if (!res.ok) {
        alert(result.error || "Failed to generate policy");
        return;
      }

      setPolicyText(result.policy);
      setStatusMessage("Policy generated.");
    } catch {
      setStatusMessage("Policy generation failed.");
      alert("Policy generation failed");
    } finally {
      setPolicyLoading(false);
    }
  }

  function getFixSuggestions() {
    if (!data) return [];

    const fixes: string[] = [];

    if (!data.cookieBanner) {
      fixes.push("Add a cookie consent banner with clear Accept / Reject options.");
    }

    if (!data.hasPrivacyPage) {
      fixes.push("Create and link a visible Privacy Policy page in the footer or main navigation.");
    }

    if (!data.isSecure) {
      fixes.push("Enable HTTPS with a valid SSL certificate to protect data in transit.");
    }

    if (data.sensitiveForms) {
      fixes.push("Add consent language near personal-data forms and explain how submitted data is handled.");
      fixes.push("Review all forms that collect email, phone, name, or password fields.");
    }

    if (!data.hasSecurityMeta) {
      fixes.push("Add a Content-Security-Policy (CSP) to improve browser-side protection.");
    }

    if (!data.analytics) {
      fixes.push("If you use analytics, disclose them clearly in your privacy policy and consent flow.");
    }

    if (fixes.length === 0) {
      fixes.push("No major issues were found in this automated scan. Perform a manual legal review before relying on the result.");
    }

    return fixes;
  }

  function buildFixPlan() {
    if (!data) return alert("Run a scan first");

    const fixes = getFixSuggestions();

    const plan = `
FIX PLAN FOR ${url}

Priority Actions
${fixes.map((f) => `- ${f}`).join("\n")}

Summary
- Privacy Score: ${data.privacyScore ?? 0}/100
- Risk Level: ${data.risk ?? "UNKNOWN"}

Note
This plan is based on an automated technical scan. Review all suggested changes before publishing them.
    `.trim();

    setFixPlan(plan);
  }

  const cleanedScripts = useMemo(() => {
    if (!Array.isArray(data?.scripts)) return [];

    return data.scripts
      .filter((s: string) => typeof s === "string" && s.trim().length > 0)
      .slice(0, 5)
      .map((script: string) => {
        try {
          const parsed = new URL(script);
          const shortPath =
            parsed.pathname.length > 36
              ? `${parsed.pathname.slice(0, 36)}...`
              : parsed.pathname;

          return `${parsed.hostname}${shortPath}`;
        } catch {
          return script.length > 50 ? `${script.slice(0, 50)}...` : script;
        }
      });
  }, [data]);

  function buildReadableReport() {
    if (!data) return "";

    const fixes = getFixSuggestions();

    const topScripts =
      cleanedScripts.length > 0
        ? cleanedScripts.map((s) => `- ${s}`).join("\n")
        : "- None detected";

    const executiveSummary =
      (data.privacyScore ?? 0) >= 80
        ? "This site shows strong compliance signals from the automated scan."
        : (data.privacyScore ?? 0) >= 50
        ? "This site has a decent baseline but still shows important privacy or security gaps."
        : "This site appears to have significant compliance gaps that should be reviewed quickly.";

    return `
Compliance Report for ${url}

==============================
EXECUTIVE SUMMARY
==============================
${executiveSummary}

==============================
SCORE
==============================
Privacy Score: ${data.privacyScore ?? 0}/100
Risk Level: ${data.risk ?? "UNKNOWN"}

==============================
FINDINGS
==============================
Analytics Detected: ${data.analytics ? "Yes" : "No"}
Cookie Banner Detected: ${data.cookieBanner ? "Yes" : "No"}
Privacy Page Detected: ${data.hasPrivacyPage ? "Yes" : "No"}
HTTPS Enabled: ${data.isSecure ? "Yes" : "No"}
Forms Found: ${data.forms ?? 0}
Sensitive Forms Detected: ${data.sensitiveForms ? "Yes" : "No"}
Security Meta / CSP Detected: ${data.hasSecurityMeta ? "Yes" : "No"}

==============================
RISK EXPLANATION
==============================
${
  data.risk === "HIGH"
    ? "This site appears to be missing multiple important privacy or security protections and may be non-compliant."
    : data.risk === "MEDIUM"
    ? "This site has partial privacy/security protections but still has meaningful compliance gaps."
    : "This site shows good automated compliance signals, though manual review is still recommended."
}

==============================
RECOMMENDED FIXES
==============================
${
  fixes.length
    ? fixes.map((f) => `- ${f}`).join("\n")
    : "- No major fixes suggested by the automated scan."
}

==============================
TOP DETECTED SCRIPTS
==============================
${topScripts}

==============================
DISCLAIMER
==============================
This report is generated automatically from technical scan signals.
It is not legal advice. A qualified legal review is recommended before relying on it for compliance decisions.
    `.trim();
  }

  function downloadPDF() {
    if (!data) return alert("Run a scan first");

    const doc = new jsPDF();
    const reportText = buildReadableReport();
    const lines = doc.splitTextToSize(reportText, 180);

    let y = 14;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);

    lines.forEach((line: string) => {
      if (y > 280) {
        doc.addPage();
        y = 14;
      }
      doc.text(line, 10, y);
      y += 6;
    });

    doc.save("compliance-report.pdf");
  }

  async function emailReport() {
    if (!isPro) return alert("Email report is a Pro feature.");
    if (!data) return alert("Run a scan first");

    const email = prompt("Enter email");
    if (!email) return;

    const reportText = buildReadableReport();

    const res = await fetch("/api/emailReport", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, reportText }),
    });

    const result = await res.json();

    if (!res.ok) {
      alert(result.error || "Email failed");
      return;
    }

    alert("Email sent");
  }

  async function sendBatchEmails() {
    if (!isPro) return alert("Pro feature");
    if (!data) return alert("Run a scan first");

    const input = prompt("Enter emails separated by commas");
    if (!input) return;

    const emails = input
      .split(",")
      .map((e) => e.trim())
      .filter(Boolean);

    const res = await fetch("/api/emailBatch", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        emails,
        reportText: buildReadableReport(),
      }),
    });

    const result = await res.json();

    if (!res.ok) {
      alert(result.error || "Failed");
      return;
    }

    alert(`Sent to ${result.sent.length} people`);
  }

  function getScoreColor(score: number) {
    if (score >= 80) return "#22C55E";
    if (score >= 50) return "#F59E0B";
    return "#EF4444";
  }

  function getRiskPillStyle(risk?: string): React.CSSProperties {
    if (risk === "LOW") {
      return {
        background: "rgba(34,197,94,0.18)",
        color: "#BBF7D0",
        border: "1px solid rgba(34,197,94,0.3)",
      };
    }
    if (risk === "MEDIUM") {
      return {
        background: "rgba(245,158,11,0.18)",
        color: "#FDE68A",
        border: "1px solid rgba(245,158,11,0.3)",
      };
    }
    return {
      background: "rgba(239,68,68,0.18)",
      color: "#FECACA",
      border: "1px solid rgba(239,68,68,0.3)",
    };
  }

  return (
    <div style={shellStyle}>
      <div style={maxWidthStyle}>
        <div
          style={{
            ...panelStyle,
            padding: 32,
            marginBottom: 24,
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: -60,
              right: -60,
              width: 180,
              height: 180,
              background: "radial-gradient(circle, rgba(255,255,255,0.22), transparent 70%)",
              pointerEvents: "none",
            }}
          />

          <div style={{ display: "flex", justifyContent: "space-between", gap: 20, flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 500px" }}>
              <div
                style={{
                  display: "inline-flex",
                  padding: "8px 12px",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  fontSize: 13,
                  marginBottom: 16,
                }}
              >
                Restructure, Reset, Rescan
              </div>

              <h1 style={{ fontSize: 52, lineHeight: 1.04, margin: "0 0 14px 0" }}>
                Audit-ready in minutes.
                <br />
                Not months.
              </h1>

              <p
                style={{
                  fontSize: 18,
                  lineHeight: 1.7,
                  color: "rgba(255,255,255,0.82)",
                  maxWidth: 700,
                  margin: 0,
                }}
              >
                Scan websites, generate professional reports, create draft privacy policies,
                export polished PDFs, email stakeholders, and get actionable remediation plans.
              </p>

              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 22 }}>
                <button
                  onClick={togglePro}
                  style={{
                    ...darkButton,
                    background: isPro
                      ? "linear-gradient(135deg, #FDE68A, #F59E0B)"
                      : "rgba(15,23,42,0.85)",
                    color: isPro ? "#111827" : "#FFFFFF",
                  }}
                >
                  {isPro ? "⭐ Pro Mode Enabled" : "Switch to Pro"}
                </button>

                <div
                  style={{
                    ...softPanelStyle,
                    padding: "12px 16px",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <span style={{ color: "rgba(255,255,255,0.7)", fontSize: 14 }}>
                    Background
                  </span>

                  <select
                    value={bgMode}
                    onChange={(e) => setBgMode(e.target.value as "gradient" | "solid")}
                    style={{
                      padding: "8px 12px",
                      borderRadius: 10,
                      border: "1px solid rgba(255,255,255,0.12)",
                      background: "rgba(255,255,255,0.08)",
                      color: "#fff",
                    }}
                  >
                    <option value="gradient" style={{ color: "#111827" }}>
                      Gradient
                    </option>
                    <option value="solid" style={{ color: "#111827" }}>
                      Solid Color
                    </option>
                  </select>

                  {bgMode === "solid" && (
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      style={{
                        width: 44,
                        height: 36,
                        border: "none",
                        borderRadius: 8,
                        background: "transparent",
                        cursor: "pointer",
                      }}
                    />
                  )}
                </div>
              </div>
            </div>

            <div
              style={{
                flex: "1 1 280px",
                minWidth: 260,
                ...softPanelStyle,
                alignSelf: "stretch",
              }}
            >
              <div style={labelStyle}>Quick Value</div>
              <div style={{ fontSize: 16, lineHeight: 1.8, color: "rgba(255,255,255,0.9)" }}>
                <div>• Automated privacy scoring</div>
                <div>• Professional PDF exports</div>
                <div>• Site-specific policy drafts</div>
                <div>• Fix plans for stakeholders</div>
                <div>• Single and batch email reports</div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ ...panelStyle, padding: 28 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 18 }}>
            <div>
              <div style={labelStyle}>Website URL</div>
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                style={{
                  width: "100%",
                  padding: 16,
                  borderRadius: 16,
                  border: "1px solid rgba(255,255,255,0.12)",
                  background: "rgba(255,255,255,0.08)",
                  color: "#fff",
                  fontSize: 16,
                  boxSizing: "border-box",
                  outline: "none",
                }}
              />
            </div>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <button onClick={scan} style={primaryButton}>
                {loading ? "Scanning..." : "🔍 Scan Website"}
              </button>

              <button onClick={generatePolicy} style={secondaryButton}>
                {policyLoading ? "Generating..." : "📄 Generate Policy"}
              </button>

              <button onClick={buildFixPlan} style={infoButton}>
                🛠 Fix My Site
              </button>

              <button onClick={downloadPDF} style={successButton}>
                ⬇ Export PDF
              </button>

              <button onClick={emailReport} style={dangerButton}>
                ✉ Email Report
              </button>

              <button onClick={sendBatchEmails} style={darkButton}>
                📤 Multi Email
              </button>
            </div>

            {statusMessage && (
              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: 12,
                  background: "rgba(255,255,255,0.06)",
                  color: "rgba(255,255,255,0.86)",
                  fontSize: 14,
                }}
              >
                {statusMessage}
              </div>
            )}
          </div>
        </div>

        {!isPro && (
          <div style={{ ...panelStyle, marginTop: 20, padding: 22 }}>
            <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>
              Unlock Pro Features
            </div>
            <div style={{ color: "rgba(255,255,255,0.82)", lineHeight: 1.7 }}>
              Generate policies, send email reports, send to multiple recipients, and create deeper remediation plans.
            </div>
          </div>
        )}

        {data && (
          <>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 16,
                marginTop: 20,
              }}
            >
              <div style={panelStyle}>
                <div style={labelStyle}>Privacy Score</div>
                <div style={{ fontSize: 36, fontWeight: 900 }}>
                  {data.privacyScore ?? 0}
                  <span style={{ fontSize: 18, opacity: 0.7 }}>/100</span>
                </div>
                <div
                  style={{
                    height: 12,
                    background: "rgba(255,255,255,0.12)",
                    borderRadius: 999,
                    overflow: "hidden",
                    marginTop: 14,
                  }}
                >
                  <div
                    style={{
                      width: `${data.privacyScore ?? 0}%`,
                      height: "100%",
                      background: getScoreColor(data.privacyScore ?? 0),
                    }}
                  />
                </div>
              </div>

              <div style={panelStyle}>
                <div style={labelStyle}>Risk Level</div>
                <div
                  style={{
                    display: "inline-flex",
                    padding: "10px 14px",
                    borderRadius: 999,
                    fontWeight: 800,
                    fontSize: 14,
                    ...getRiskPillStyle(data.risk),
                  }}
                >
                  {data.risk ?? "UNKNOWN"}
                </div>
                <div style={{ marginTop: 14, color: "rgba(255,255,255,0.82)", lineHeight: 1.6 }}>
                  {(data.privacyScore ?? 0) >= 80
                    ? "Strong automated compliance signals detected."
                    : (data.privacyScore ?? 0) >= 50
                    ? "Mixed compliance signals detected."
                    : "Major compliance gaps detected."}
                </div>
              </div>

              <div style={panelStyle}>
                <div style={labelStyle}>Executive Summary</div>
                <div style={{ lineHeight: 1.7, color: "rgba(255,255,255,0.86)" }}>
                  {(data.privacyScore ?? 0) >= 80
                    ? "This website shows a strong baseline of privacy and security signals."
                    : (data.privacyScore ?? 0) >= 50
                    ? "This website has a usable baseline, but there are still notable risks to address."
                    : "This website appears to be missing several important compliance elements and should be reviewed carefully."}
                </div>
              </div>
            </div>

            <div style={{ ...panelStyle, marginTop: 20 }}>
              <h2 style={{ marginTop: 0, marginBottom: 18 }}>Scan Results</h2>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: 14,
                }}
              >
                {[
                  ["Analytics", data.analytics ? "Yes" : "No"],
                  ["Cookie Banner", data.cookieBanner ? "Yes" : "No"],
                  ["Privacy Page", data.hasPrivacyPage ? "Yes" : "No"],
                  ["HTTPS", data.isSecure ? "Yes" : "No"],
                  ["Forms Found", String(data.forms ?? 0)],
                  ["Sensitive Forms", data.sensitiveForms ? "Yes" : "No"],
                  ["Security Meta / CSP", data.hasSecurityMeta ? "Yes" : "No"],
                ].map(([label, value]) => (
                  <div key={label} style={softPanelStyle}>
                    <div style={labelStyle}>{label}</div>
                    <div style={{ fontSize: 22, fontWeight: 800 }}>{value}</div>
                  </div>
                ))}
              </div>

              {data.error && (
                <div style={{ ...softPanelStyle, marginTop: 16 }}>
                  <div style={labelStyle}>Scan Error</div>
                  <div>{data.error}</div>
                </div>
              )}

              <div style={{ marginTop: 22 }}>
                <h3 style={{ marginTop: 0 }}>Recommended Fixes</h3>
                {getFixSuggestions().map((fix, i) => (
                  <div
                    key={i}
                    style={{
                      ...softPanelStyle,
                      marginTop: 10,
                      display: "flex",
                      gap: 12,
                      alignItems: "flex-start",
                    }}
                  >
                    <div style={{ fontWeight: 900 }}>•</div>
                    <div style={{ lineHeight: 1.7 }}>{fix}</div>
                  </div>
                ))}
              </div>

              {cleanedScripts.length > 0 && (
                <div style={{ marginTop: 22 }}>
                  <h3 style={{ marginTop: 0 }}>Top Detected Scripts</h3>
                  <div style={{ display: "grid", gap: 10 }}>
                    {cleanedScripts.map((script, i) => (
                      <div key={i} style={softPanelStyle}>
                        {script}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {fixPlan && (
          <div style={panelStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <h2 style={{ marginTop: 0 }}>Fix Plan</h2>
              <button
                onClick={() => navigator.clipboard.writeText(fixPlan)}
                style={darkButton}
              >
                Copy Fix Plan
              </button>
            </div>

            <pre
              style={{
                whiteSpace: "pre-wrap",
                margin: 0,
                lineHeight: 1.75,
                fontFamily: "inherit",
                color: "rgba(255,255,255,0.92)",
              }}
            >
              {fixPlan}
            </pre>
          </div>
        )}

        {policyText && (
          <div style={panelStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <h2 style={{ marginTop: 0 }}>Generated Privacy Policy</h2>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  onClick={() => navigator.clipboard.writeText(policyText)}
                  style={darkButton}
                >
                  Copy Policy
                </button>
                <button
                  onClick={() => window.print()}
                  style={secondaryButton}
                >
                  Surprise Feature: Print Policy
                </button>
              </div>
            </div>

            <pre
              style={{
                whiteSpace: "pre-wrap",
                margin: 0,
                lineHeight: 1.8,
                fontFamily: "inherit",
                color: "rgba(255,255,255,0.92)",
              }}
            >
              {policyText}
            </pre>
          </div>
        )}

        <div style={{ ...panelStyle, marginTop: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <h2 style={{ marginTop: 0 }}>Recent Scan History</h2>
            <button
              onClick={() => saveHistory([])}
              style={darkButton}
            >
              Clear History
            </button>
          </div>

          {history.length === 0 ? (
            <div style={{ color: "rgba(255,255,255,0.76)" }}>No scans yet.</div>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {history.map((item, i) => (
                <div key={i} style={softPanelStyle}>
                  <div style={{ fontWeight: 800, marginBottom: 6 }}>{item.url}</div>
                  <div style={{ color: "rgba(255,255,255,0.72)", fontSize: 14 }}>
                    {item.scannedAt}
                  </div>
                  <div style={{ marginTop: 8 }}>
                    Score: {item.result.privacyScore ?? 0}/100 • Risk: {item.result.risk ?? "UNKNOWN"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}