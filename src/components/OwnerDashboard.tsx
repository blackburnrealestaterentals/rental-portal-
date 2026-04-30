"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

type Payment = {
  id: string;
  amount: number;
  month: number;
  year: number;
  paid_date: string | null;
  status: string;
};

type Tenant = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  rent_amount: number;
  due_day: number;
  properties: { address: string; unit: string | null } | null;
  payments: Payment[];
};

export default function OwnerDashboard({
  tenants,
  currentMonth,
  currentYear,
}: {
  tenants: Tenant[];
  currentMonth: number;
  currentYear: number;
}) {
  const [year, setYear] = useState(currentYear);
  const previewMode = !isSupabaseConfigured();

  function getPayment(tenant: Tenant, month: number) {
    return tenant.payments.find((p) => p.month === month && p.year === year);
  }

  async function togglePaid(tenant: Tenant, month: number) {
    if (previewMode) return;

    const existing = getPayment(tenant, month);
    if (existing?.status === "paid") return;
    const today = new Date().toISOString().split("T")[0];
    const supabase = createClient();
    await supabase.from("payments").upsert({
      tenant_id: tenant.id,
      amount: tenant.rent_amount,
      month,
      year,
      paid_date: today,
      status: "paid",
    }, { onConflict: "tenant_id,month,year" });
    window.location.reload();
  }

  const totalMonthly = tenants.reduce((sum, t) => sum + t.rent_amount, 0);
  const paidThisMonth = tenants.filter((t) => getPayment(t, currentMonth)?.status === "paid").length;
  const collectedThisMonth = tenants
    .filter((t) => getPayment(t, currentMonth)?.status === "paid")
    .reduce((sum, t) => sum + t.rent_amount, 0);

  return (
    <div className="min-h-screen" style={{ background: "var(--bg)" }}>

      {/* Header */}
      <header style={{
        background: "var(--surface)",
        borderBottom: "1px solid var(--border)",
        padding: "16px 28px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{
            width: "36px", height: "36px", borderRadius: "8px",
            background: "var(--green-800)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22V12M12 12C12 12 7 9 7 5a5 5 0 0 1 10 0c0 4-5 7-5 7z"/>
              <path d="M9 17c-2 0-4 1-4 3h14c0-2-2-3-4-3"/>
            </svg>
          </div>
          <div>
            <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "20px", fontWeight: 600, color: "var(--text-primary)", letterSpacing: "0.03em", lineHeight: 1 }}>
              BLACKBURN REALTY
            </h1>
            <p className="label" style={{ marginTop: "2px" }}>Owner Dashboard</p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            style={{
              border: "1px solid var(--border)",
              borderRadius: "8px",
              padding: "6px 10px",
              fontSize: "12px",
              fontFamily: "'DM Mono', monospace",
              color: "var(--text-secondary)",
              background: "var(--bg)",
              cursor: "pointer",
            }}
          >
            {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <a
            href={`/api/export?year=${year}`}
            style={{
              fontSize: "12px",
              fontFamily: "'DM Mono', monospace",
              color: "var(--green-800)",
              textDecoration: "none",
              letterSpacing: "0.05em",
            }}
          >
            Export CSV ↓
          </a>
        </div>
      </header>

      {/* Stats row */}
      <div style={{ padding: "20px 28px 8px", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", maxWidth: "900px" }}>
        {[
          { label: "Properties", value: tenants.length.toString() },
          { label: "Paid This Month", value: `${paidThisMonth} / ${tenants.length}` },
          { label: "Collected", value: `$${collectedThisMonth.toLocaleString()}` },
          { label: "Monthly Roll", value: `$${totalMonthly.toLocaleString()}` },
        ].map(({ label, value }) => (
          <div key={label} style={{
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "12px",
            padding: "14px 16px",
          }}>
            <p className="label" style={{ marginBottom: "6px" }}>{label}</p>
            <p style={{ fontSize: "22px", fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, color: "var(--text-primary)" }}>{value}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div style={{ padding: "12px 28px 40px", overflowX: "auto" }}>
        <table style={{
          width: "100%",
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "14px",
          borderCollapse: "separate",
          borderSpacing: 0,
          overflow: "hidden",
          fontSize: "12px",
        }}>
          <thead>
            <tr style={{ background: "var(--bg)", borderBottom: "1px solid var(--border)" }}>
              <th style={{ textAlign: "left", padding: "10px 16px", ...thStyle }}>Tenant</th>
              <th style={{ textAlign: "left", padding: "10px 14px", ...thStyle }}>Property</th>
              <th style={{ textAlign: "right", padding: "10px 14px", ...thStyle }}>Rent</th>
              {MONTHS.map((m) => (
                <th key={m} style={{ textAlign: "center", padding: "10px 6px", width: "52px", ...thStyle }}>{m}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tenants.map((tenant, i) => (
              <tr
                key={tenant.id}
                style={{
                  borderTop: i === 0 ? "none" : "1px solid var(--border)",
                  background: "var(--surface)",
                }}
              >
                <td style={{ padding: "11px 16px" }}>
                  <p style={{ fontWeight: 500, color: "var(--text-primary)" }}>{tenant.name}</p>
                  <p style={{ fontFamily: "'DM Mono', monospace", fontSize: "10px", color: "var(--text-muted)", marginTop: "1px" }}>{tenant.email}</p>
                </td>
                <td style={{ padding: "11px 14px", color: "var(--text-secondary)", fontFamily: "'DM Mono', monospace", fontSize: "11px" }}>
                  {tenant.properties?.address ?? "—"}
                </td>
                <td style={{ padding: "11px 14px", textAlign: "right", fontFamily: "'DM Mono', monospace", fontWeight: 500, color: "var(--text-primary)" }}>
                  ${tenant.rent_amount.toLocaleString()}
                </td>
                {MONTHS.map((_, idx) => {
                  const monthNum = idx + 1;
                  const payment = getPayment(tenant, monthNum);
                  const isPaid = payment?.status === "paid";
                  const isCurrentMonth = monthNum === currentMonth && year === currentYear;
                  const isPast = monthNum < currentMonth || year < currentYear;

                  return (
                    <td key={monthNum} style={{ padding: "11px 6px", textAlign: "center" }}>
                      {isPaid ? (
                        <span style={{
                          display: "inline-block",
                          background: "var(--paid-bg)",
                          color: "var(--paid-text)",
                          borderRadius: "6px",
                          padding: "2px 5px",
                          fontFamily: "'DM Mono', monospace",
                          fontSize: "9px",
                          letterSpacing: "0.03em",
                          fontWeight: 500,
                        }}>
                          {payment?.paid_date
                            ? new Date(payment.paid_date + "T00:00:00").toLocaleDateString("en-US", { month: "numeric", day: "numeric" })
                            : "✓"}
                        </span>
                      ) : isCurrentMonth ? (
                        <button
                          onClick={() => togglePaid(tenant, monthNum)}
                          style={{
                            background: "var(--due-bg)",
                            color: "var(--due-text)",
                            border: "none",
                            borderRadius: "6px",
                            padding: "2px 7px",
                            fontFamily: "'DM Mono', monospace",
                            fontSize: "9px",
                            cursor: "pointer",
                            fontWeight: 500,
                            letterSpacing: "0.05em",
                          }}
                        >
                          DUE
                        </button>
                      ) : isPast ? (
                        <span style={{
                          display: "inline-block",
                          background: "var(--late-bg)",
                          color: "var(--late-text)",
                          borderRadius: "6px",
                          padding: "2px 5px",
                          fontFamily: "'DM Mono', monospace",
                          fontSize: "9px",
                          fontWeight: 500,
                        }}>
                          LATE
                        </span>
                      ) : (
                        <span style={{ color: "var(--border)", fontSize: "11px" }}>—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const thStyle: React.CSSProperties = {
  fontFamily: "'DM Mono', monospace",
  fontSize: "10px",
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  color: "var(--text-muted)",
  fontWeight: 500,
};
