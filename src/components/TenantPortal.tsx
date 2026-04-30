"use client";

import { useState } from "react";

// stripe-js imported for types only; payment redirects via Stripe-hosted URL

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

type Payment = {
  id: string;
  amount: number;
  month: number;
  year: number;
  paid_date: string | null;
  status: string;
};

type Document = {
  id: string;
  name: string;
  storage_path: string;
  uploaded_at: string;
};

type Tenant = {
  id: string;
  name: string;
  email: string;
  rent_amount: number;
  due_day: number;
  properties: { address: string; unit: string | null } | null;
  payments: Payment[];
  documents: Document[];
};

const TAB_LABELS = { pay: "Payment", history: "History", docs: "Documents" } as const;
type Tab = keyof typeof TAB_LABELS;

export default function TenantPortal({ tenant }: { tenant: Tenant }) {
  const [tab, setTab] = useState<Tab>("pay");
  const [paying, setPaying] = useState(false);

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const currentPayment = tenant.payments.find(
    (p) => p.month === currentMonth && p.year === currentYear
  );
  const isPaidThisMonth = currentPayment?.status === "paid";

  async function handlePay() {
    setPaying(true);
    const res = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenantId: tenant.id,
        month: currentMonth,
        year: currentYear,
        amount: tenant.rent_amount,
      }),
    });
    const { url } = await res.json();
    if (url) window.location.href = url;
    else setPaying(false);
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--bg)" }}>

      {/* Header */}
      <header style={{
        background: "var(--surface)",
        borderBottom: "1px solid var(--border)",
        padding: "16px 24px",
        display: "flex",
        alignItems: "center",
        gap: "12px",
      }}>
        <div style={{
          width: "34px", height: "34px", borderRadius: "8px",
          background: "var(--green-800)",
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22V12M12 12C12 12 7 9 7 5a5 5 0 0 1 10 0c0 4-5 7-5 7z"/>
            <path d="M9 17c-2 0-4 1-4 3h14c0-2-2-3-4-3"/>
          </svg>
        </div>
        <div>
          <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "18px", fontWeight: 600, color: "var(--text-primary)", letterSpacing: "0.04em", lineHeight: 1 }}>
            BLACKBURN REALTY
          </h1>
          <p style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", letterSpacing: "0.08em", color: "var(--text-muted)", marginTop: "2px", textTransform: "uppercase" }}>
            {tenant.properties?.address ?? ""} · {tenant.name}
          </p>
        </div>
      </header>

      <div style={{ maxWidth: "600px", margin: "0 auto", padding: "24px 16px" }}>

        {/* Balance card */}
        <div style={{
          background: isPaidThisMonth ? "var(--green-50)" : "var(--surface)",
          border: `1px solid ${isPaidThisMonth ? "var(--green-100)" : "var(--border)"}`,
          borderRadius: "16px",
          padding: "22px 22px",
          marginBottom: "20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}>
          <div>
            <p className="label" style={{ marginBottom: "6px" }}>
              {MONTHS[currentMonth - 1]} {currentYear} Rent
            </p>
            <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "36px", fontWeight: 600, color: "var(--text-primary)", lineHeight: 1 }}>
              ${tenant.rent_amount.toLocaleString()}
            </p>
            <p style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: "var(--text-muted)", marginTop: "6px", letterSpacing: "0.06em" }}>
              DUE BY THE {tenant.due_day}{daySuffix(tenant.due_day).toUpperCase()}
            </p>
          </div>

          <div>
            {isPaidThisMonth ? (
              <div style={{
                background: "var(--paid-bg)",
                border: "1px solid #c3dfc9",
                borderRadius: "10px",
                padding: "10px 16px",
                textAlign: "center",
              }}>
                <p style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: "var(--paid-text)", letterSpacing: "0.1em", fontWeight: 500 }}>✓ PAID</p>
                {currentPayment?.paid_date && (
                  <p style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: "var(--text-muted)", marginTop: "2px" }}>
                    {new Date(currentPayment.paid_date + "T00:00:00").toLocaleDateString()}
                  </p>
                )}
              </div>
            ) : (
              <button
                onClick={handlePay}
                disabled={paying}
                style={{
                  background: paying ? "var(--green-700)" : "var(--green-800)",
                  color: "white",
                  border: "none",
                  borderRadius: "10px",
                  padding: "12px 22px",
                  fontFamily: "'DM Sans', sans-serif",
                  fontWeight: 500,
                  fontSize: "13px",
                  cursor: paying ? "not-allowed" : "pointer",
                  letterSpacing: "0.02em",
                }}
              >
                {paying ? "Loading..." : "Pay Now"}
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div style={{
          display: "flex",
          gap: "2px",
          background: "var(--border)",
          borderRadius: "10px",
          padding: "3px",
          marginBottom: "16px",
        }}>
          {(Object.keys(TAB_LABELS) as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                flex: 1,
                padding: "7px",
                borderRadius: "8px",
                border: "none",
                cursor: "pointer",
                fontFamily: "'DM Mono', monospace",
                fontSize: "10px",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                fontWeight: 500,
                background: tab === t ? "var(--surface)" : "transparent",
                color: tab === t ? "var(--text-primary)" : "var(--text-muted)",
                boxShadow: tab === t ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                transition: "all 0.12s",
              }}
            >
              {TAB_LABELS[t]}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {tab === "pay" && (
          <div style={{
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "14px",
            padding: "20px",
          }}>
            <p className="label" style={{ marginBottom: "14px" }}>Payment Methods Accepted</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              {[
                { method: "ACH Bank Transfer", note: "Lowest fee — 0.8%, max $5" },
                { method: "Debit Card", note: "2.9% + 30¢" },
                { method: "Credit Card", note: "2.9% + 30¢" },
                { method: "Apple Pay / Google Pay", note: "Same as card" },
              ].map(({ method, note }) => (
                <div key={method} style={{
                  background: "var(--bg)",
                  border: "1px solid var(--border)",
                  borderRadius: "10px",
                  padding: "12px 14px",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "3px" }}>
                    <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--green-800)", flexShrink: 0 }} />
                    <p style={{ fontWeight: 500, color: "var(--text-primary)", fontSize: "12px" }}>{method}</p>
                  </div>
                  <p style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: "var(--text-muted)", paddingLeft: "14px" }}>{note}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "history" && (
          <div style={{
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "14px",
            overflow: "hidden",
          }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)", background: "var(--bg)" }}>
                  {["Period", "Amount", "Paid", "Status"].map((h, i) => (
                    <th key={h} style={{
                      padding: "10px 14px",
                      fontFamily: "'DM Mono', monospace",
                      fontSize: "10px",
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                      color: "var(--text-muted)",
                      fontWeight: 500,
                      textAlign: i === 0 ? "left" : i === 3 ? "center" : "right",
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tenant.payments
                  .sort((a, b) => b.year - a.year || b.month - a.month)
                  .map((p, i) => (
                    <tr key={p.id} style={{ borderTop: i === 0 ? "none" : "1px solid var(--border)" }}>
                      <td style={{ padding: "11px 14px", color: "var(--text-primary)", fontWeight: 500 }}>
                        {MONTHS[p.month - 1]} {p.year}
                      </td>
                      <td style={{ padding: "11px 14px", textAlign: "right", fontFamily: "'DM Mono', monospace", color: "var(--text-primary)" }}>
                        ${p.amount.toLocaleString()}
                      </td>
                      <td style={{ padding: "11px 14px", textAlign: "right", fontFamily: "'DM Mono', monospace", color: "var(--text-muted)", fontSize: "11px" }}>
                        {p.paid_date ? new Date(p.paid_date + "T00:00:00").toLocaleDateString() : "—"}
                      </td>
                      <td style={{ padding: "11px 14px", textAlign: "center" }}>
                        <span style={{
                          borderRadius: "6px",
                          padding: "2px 7px",
                          fontFamily: "'DM Mono', monospace",
                          fontSize: "9px",
                          letterSpacing: "0.08em",
                          fontWeight: 500,
                          textTransform: "uppercase",
                          background: p.status === "paid" ? "var(--paid-bg)" : p.status === "failed" ? "var(--late-bg)" : "var(--due-bg)",
                          color: p.status === "paid" ? "var(--paid-text)" : p.status === "failed" ? "var(--late-text)" : "var(--due-text)",
                        }}>
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                {tenant.payments.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ padding: "28px", textAlign: "center", color: "var(--text-muted)", fontFamily: "'DM Mono', monospace", fontSize: "11px" }}>
                      No payment history yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === "docs" && (
          <div style={{
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "14px",
            overflow: "hidden",
          }}>
            {tenant.documents.map((doc, i) => (
              <div key={doc.id} style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "14px 18px",
                borderTop: i === 0 ? "none" : "1px solid var(--border)",
              }}>
                <div>
                  <p style={{ fontWeight: 500, color: "var(--text-primary)", fontSize: "13px" }}>{doc.name}</p>
                  <p style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: "var(--text-muted)", marginTop: "2px" }}>
                    {new Date(doc.uploaded_at).toLocaleDateString()}
                  </p>
                </div>
                <a
                  href={`/api/documents/${doc.id}`}
                  style={{
                    fontFamily: "'DM Mono', monospace",
                    fontSize: "10px",
                    color: "var(--green-800)",
                    textDecoration: "none",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                  }}
                >
                  Download ↓
                </a>
              </div>
            ))}
            {tenant.documents.length === 0 && (
              <p style={{ padding: "28px", textAlign: "center", color: "var(--text-muted)", fontFamily: "'DM Mono', monospace", fontSize: "11px" }}>
                No documents uploaded yet
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function daySuffix(day: number) {
  if (day >= 11 && day <= 13) return "th";
  const last = day % 10;
  return last === 1 ? "st" : last === 2 ? "nd" : last === 3 ? "rd" : "th";
}
