"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { isSupabaseConfigured } from "@/lib/env";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const previewMode = !isSupabaseConfigured();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (previewMode) {
      setError("Add Supabase keys in .env.local to enable sign in.");
      setLoading(false);
      return;
    }

    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    const role = data.user?.user_metadata?.role;
    if (role === "owner") router.push("/owner");
    else router.push("/tenant");
  }

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg)" }}>
      <div className="w-full max-w-sm">

        {/* Logo mark */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-14 h-14 rounded-full mb-4"
            style={{ background: "var(--green-800)" }}
          >
            {/* Tree icon placeholder — replace with your actual SVG */}
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22V12M12 12C12 12 7 9 7 5a5 5 0 0 1 10 0c0 4-5 7-5 7z"/>
              <path d="M9 17c-2 0-4 1-4 3h14c0-2-2-3-4-3"/>
            </svg>
          </div>
          <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "26px", fontWeight: 600, color: "var(--text-primary)", letterSpacing: "0.04em" }}>
            BLACKBURN REALTY
          </h1>
          <p className="label mt-1">Tenant Portal</p>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl p-7"
          style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
        >
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="label block mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{
                  width: "100%",
                  border: "1px solid var(--border)",
                  borderRadius: "10px",
                  padding: "9px 12px",
                  fontSize: "13px",
                  fontFamily: "'DM Sans', sans-serif",
                  color: "var(--text-primary)",
                  background: "var(--bg)",
                  outline: "none",
                }}
                onFocus={(e) => e.target.style.borderColor = "var(--green-800)"}
                onBlur={(e) => e.target.style.borderColor = "var(--border)"}
              />
            </div>

            <div>
              <label className="label block mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{
                  width: "100%",
                  border: "1px solid var(--border)",
                  borderRadius: "10px",
                  padding: "9px 12px",
                  fontSize: "13px",
                  fontFamily: "'DM Sans', sans-serif",
                  color: "var(--text-primary)",
                  background: "var(--bg)",
                  outline: "none",
                }}
                onFocus={(e) => e.target.style.borderColor = "var(--green-800)"}
                onBlur={(e) => e.target.style.borderColor = "var(--border)"}
              />
            </div>

            {error && (
              <p style={{ fontSize: "12px", color: "var(--late-text)" }}>{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                background: loading ? "var(--green-700)" : "var(--green-800)",
                color: "white",
                borderRadius: "10px",
                padding: "10px",
                fontSize: "13px",
                fontFamily: "'DM Sans', sans-serif",
                fontWeight: 500,
                border: "none",
                cursor: loading ? "not-allowed" : "pointer",
                letterSpacing: "0.04em",
                marginTop: "8px",
              }}
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          {previewMode && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "8px",
                marginTop: "14px",
              }}
            >
              {[
                { href: "/owner", label: "Owner Preview" },
                { href: "/tenant", label: "Tenant Preview" },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{
                    border: "1px solid var(--border)",
                    borderRadius: "10px",
                    color: "var(--green-800)",
                    fontFamily: "'DM Mono', monospace",
                    fontSize: "10px",
                    fontWeight: 500,
                    letterSpacing: "0.06em",
                    padding: "9px 8px",
                    textAlign: "center",
                    textDecoration: "none",
                    textTransform: "uppercase",
                  }}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
