"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { decodeJwt, getCurrentUserPrimaryRole } from "@/app/lib/auth";
import { saveAuthSession, getDepartmentInfo } from "@/app/lib/session";
import { API_ORIGIN } from "@/app/lib/api";
import { useIsMobile, useIsSmallMobile } from "@/app/hooks/use-mobile";
import InstallAppButton from "@/app/components/InstallAppButton";
import { Mail, Lock, Eye, EyeOff, Send, Search, Shield } from "lucide-react";

function LoginPageInner() {
  const router = useRouter();
  const isMobile = useIsMobile();
  const isSmallMobile = useIsSmallMobile();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string>("");
  const [showVerifyMessage, setShowVerifyMessage] = useState(false);
  const [showGuestOptions, setShowGuestOptions] = useState(false);

  // Complaint form state
  const [complaintData, setComplaintData] = useState({
    complainantName: "",
    complainantEmail: "",
    complainantPhone: "",
    category: "",
    subject: "",
    description: "",
    incidentDate: "",
  });
  const [complaintLoading, setComplaintLoading] = useState(false);
  const [complaintMsg, setComplaintMsg] = useState("");
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [trackingInfo, setTrackingInfo] = useState({
    trackingId: "",
    verificationSecret: "",
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const params = new URLSearchParams(window.location.search);
      setShowVerifyMessage(params.get("verify") === "1");
    } catch {}
  }, []);

  const doLogin = async (emailArg: string, passwordArg: string) => {
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch(`${API_ORIGIN}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: emailArg, password: passwordArg }),
      });

      const raw = await res.text();
      let data: any = {};
      try { data = raw ? JSON.parse(raw) : {}; } catch { data = { message: raw || undefined }; }

      if (!res.ok) {
        const errMsg = data?.message || data?.error || data?.detail || raw || "Invalid credentials";
        throw new Error(String(errMsg));
      }

      const token = data?.access_token || data?.accessToken || data?.token || data?.jwt || data?.data?.token || data?.data?.access_token || data?.data?.jwt;
      if (typeof window !== "undefined" && token) {
        const val = String(token)
        localStorage.setItem("token", val)
        localStorage.setItem("accessToken", val)
        localStorage.setItem("jwt", val)
        // Clear secret code verification flag on login
        sessionStorage.removeItem('secretCodeVerified');
        // Persist session (token + backend user and decoded payload)
        try {
          saveAuthSession(val, data?.user ?? null)
        } catch {}
        // Safe client-side logging of user data
        try {
         
          const decoded = decodeJwt(val)
  
        } catch {}
      }
      setMsg("Login successful. Redirecting...");
      console.log("Login successful, determining dashboard...");
      
      // Determine role-based dashboard
      const primary = getCurrentUserPrimaryRole();
      const { name: deptName } = getDepartmentInfo();
      console.log("Primary role:", primary, "Department:", deptName);

      let target = "/dashboard/end-user";
      if (primary === "admin") {
        target = "/dashboard/admin";
      } else if (primary === "orghead") {
        target = "/dashboard/OrgHead";
      } else if (primary === "feedback_complaint_manager") {
        target = "/dashboard/feedback-complaint-manager";
      } else if (primary === "feedback_complaint_officer") {
        target = "/dashboard/feedback-complaint-officer";
      } else if (primary === "ethics_anti_corruption") {
        target = "/dashboard/Ethics_Anti_Corruption";
      } else if (primary === "ethics_officer") {
        target = "/dashboard/ethics-officer";
      } else if (primary === "administrative_complaints_team") {
        target = "/dashboard/administrative-complaints-team";
      } else if (primary === "department_head") {
        target = "/dashboard/department-head";
      }

      // Store the intended dashboard URL for redirect after secret code
      sessionStorage.setItem("secretCodeRedirectUrl", target);

      // Check secret code status before redirecting to dashboard
      console.log("Checking secret code status...");
      try {
        const statusRes = await fetch(`${API_ORIGIN}/api/secret-code/status`, { credentials: "include",
          headers: {
            "Authorization": `Bearer ${token}`,
          },
        });
        console.log("Secret code status response:", statusRes.status);

        if (statusRes.ok) {
          const statusData = await statusRes.json();
          const status = statusData.status;
          console.log("Secret code status:", status);

          if (status === "NOT_CREATED" || status === "RESET_REQUIRED") {
            console.log("Redirecting to create secret code");
            router.push("/secret-code/create-secret-code");
            return;
          } else if (status === "VERIFICATION_REQUIRED") {
            console.log("Redirecting to verify secret code");
            router.push("/secret-code/verify");
            return;
          }
        } else {
          console.error("Secret code status check failed:", statusRes.status, statusRes.statusText);
        }
      } catch (err) {
        console.error("Error checking secret code status:", err);
      }

      // Default falls back to end-user dashboard
      console.log("Redirecting to:", target);
      router.push(target);
    } catch (err: any) {
      const safeMsg = (err && typeof err.message === 'string' && err.message) || 'Login failed'
      setMsg(safeMsg)
    } finally {
      setLoading(false)
    }
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await doLogin(email, password)
  };

  const handleComplaintSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setComplaintLoading(true);
    setComplaintMsg("");
    try {
      const res = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/reports/public`, { credentials: "include",
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...complaintData,
          isAnonymous: true,
          isInternal: false,
          reportingChannel: 'PUBLIC_PORTAL',
          priority: "Low",
          consentDeclaration: true,
          consentAccuracy: true,
        }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || "Failed to submit complaint");
      }

      const result = await res.json();
      setTrackingInfo({
        trackingId: result.trackingId || "",
        verificationSecret: result.verificationSecret || "",
      });
      setShowConfirmation(true);
      setComplaintMsg("Complaint submitted successfully!");
      setComplaintData({
        complainantName: "",
        complainantEmail: "",
        complainantPhone: "",
        category: "",
        subject: "",
        description: "",
        incidentDate: "",
      });
    } catch (err: any) {
      setComplaintMsg(err.message || "Failed to submit complaint");
    } finally {
      setComplaintLoading(false);
    }
  };

  const handleCopyTrackingId = () => {
    navigator.clipboard.writeText(trackingInfo.trackingId);
    setComplaintMsg("Tracking ID copied to clipboard!");
  };

  const handleTrackComplaint = () => {
    // Store tracking info in sessionStorage for secure access
    sessionStorage.setItem('trackingId', trackingInfo.trackingId);
    router.push("/track-complaint");
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        display: "flex",
        background: "#F1F5F9",
        overflowX: "hidden",
      }}
    >
      {/* Left branded panel - desktop only */}
      {!isMobile && (
        <div
          style={{
            width: "44%",
            minHeight: "100vh",
            position: "relative",
            overflow: "hidden",
            background: "linear-gradient(160deg, #0B2F65 0%, #0E3561 55%, #1E4E8C 100%)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "56px",
          }}
        >
          {/* Decorative circles */}
          <div style={{ position: "absolute", top: -120, right: -120, width: 320, height: 320, borderRadius: "50%", background: "rgba(255,255,255,0.06)" }} />
          <div style={{ position: "absolute", bottom: -160, left: -80, width: 380, height: 380, borderRadius: "50%", background: "rgba(255,255,255,0.05)" }} />
          <div style={{ position: "absolute", top: "30%", right: "15%", width: 140, height: 140, borderRadius: "50%", background: "rgba(255,255,255,0.04)" }} />

          {/* Logo */}
          <img
            src="/gallery/cc.png"
            alt="FCSC"
            style={{ width: 72, height: 72, objectFit: "contain", marginBottom: 32, background: "#fff", borderRadius: 16, padding: 8 }}
          />

          <div style={{ fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,0.75)", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 12 }}>
            Federal Civil Service Commission
          </div>
          <div style={{ fontSize: 30, fontWeight: 800, color: "#FFFFFF", lineHeight: 1.3, marginBottom: 16 }}>
            Anti-Corruption &amp;<br />Complaint Management System
          </div>
          <div style={{ fontSize: 15, color: "rgba(255,255,255,0.85)", lineHeight: 1.7, marginBottom: 28, maxWidth: 420 }}>
            A secure platform to submit complaints, reports, and feedback — anonymously or as a registered user.
          </div>

          <div style={{ fontSize: 17, fontWeight: 600, color: "#FFFFFF", marginBottom: 8 }}>
            እንሰማለን። ምላሽ እንሰጣለን። እንፈታለን። እናሻሽላለን።
          </div>
          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.7)" }}>
            We listen. We respond. We resolve. We improve.
          </div>

          {/* Feature bullets */}
          <div style={{ marginTop: 40, display: "flex", flexDirection: "column", gap: 12 }}>
            {["Secure & confidential reporting", "Real-time complaint tracking", "Anonymous submissions supported"].map((f) => (
              <div key={f} style={{ display: "flex", alignItems: "center", gap: 10, color: "rgba(255,255,255,0.9)", fontSize: 14 }}>
                <span style={{ width: 20, height: 20, borderRadius: "50%", background: "rgba(255,255,255,0.15)", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11, flexShrink: 0 }}>✓</span>
                {f}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Right panel - Login */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: isMobile ? "20px 16px 32px" : "48px 24px",
          position: "relative",
        }}
      >
        {/* Mobile brand header */}
        {isMobile && (
          <div style={{ textAlign: "center", marginBottom: 24 }}>
            <img src="/gallery/cc.png" alt="FCSC" style={{ width: 56, height: 56, objectFit: "contain", marginBottom: 10 }} />
            <div style={{ fontSize: 11, fontWeight: 600, color: "#64748B", textTransform: "uppercase", letterSpacing: 1 }}>FCSC ACCMS</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#0B2F65", marginTop: 4 }}>Anti-Corruption &amp; Complaint Management</div>
          </div>
        )}

        {/* Login Card */}
        <div
          style={{
            width: "100%",
            maxWidth: 420,
            background: "#FFFFFF",
            borderRadius: 16,
            boxShadow: "0 10px 40px rgba(15,23,42,0.10)",
            border: "1px solid #E2E8F0",
            padding: isSmallMobile ? 24 : 36,
          }}
        >
          <div style={{ textAlign: "center", marginBottom: 28 }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#0F172A" }}>Welcome Back</div>
            <div style={{ fontSize: 13, color: "#64748B", marginTop: 6 }}>Sign in to your account to continue</div>
          </div>

            {showVerifyMessage && (
              <div style={{
                marginBottom: 16,
                padding: "12px 16px",
                borderRadius: 8,
                background: "#ECFDF5",
                color: "#065F46",
                border: "1px solid #A7F3D0",
                fontSize: 13,
              }}>
                Your account was created. Please check your email to verify your address, then sign in.
              </div>
            )}

            <form onSubmit={onSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div>
                <label htmlFor="email" style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#334155", marginBottom: 8 }}>
                  Email Address
                </label>
                <div style={{ position: "relative" }}>
                  <Mail size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#94A3B8", pointerEvents: "none" }} />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    style={{
                      width: "100%",
                      height: 48,
                      padding: "0 16px 0 42px",
                      borderRadius: 10,
                      border: "1px solid #E2E8F0",
                      background: "#F8FAFC",
                      fontSize: 14,
                      outline: "none",
                      transition: "border-color 0.2s, background 0.2s",
                      boxSizing: "border-box",
                    }}
                    placeholder="Enter your email"
                    onFocus={(e) => { e.currentTarget.style.borderColor = "#0E3561"; e.currentTarget.style.background = "#FFFFFF"; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = "#E2E8F0"; e.currentTarget.style.background = "#F8FAFC"; }}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#334155", marginBottom: 8 }}>
                  Password
                </label>
                <div style={{ position: "relative" }}>
                  <Lock size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#94A3B8", pointerEvents: "none" }} />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    style={{
                      width: "100%",
                      height: 48,
                      padding: "0 44px 0 42px",
                      borderRadius: 10,
                      border: "1px solid #E2E8F0",
                      background: "#F8FAFC",
                      fontSize: 14,
                      outline: "none",
                      transition: "border-color 0.2s, background 0.2s",
                      boxSizing: "border-box",
                    }}
                    placeholder="Enter your password"
                    onFocus={(e) => { e.currentTarget.style.borderColor = "#0E3561"; e.currentTarget.style.background = "#FFFFFF"; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = "#E2E8F0"; e.currentTarget.style.background = "#F8FAFC"; }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#94A3B8", display: "flex", alignItems: "center", padding: 4 }}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <Link href="/forgot-password" style={{ fontSize: 13, color: "#0E3561", textDecoration: "none", fontWeight: 500 }}>
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: "100%",
                  height: 48,
                  borderRadius: 10,
                  border: "none",
                  background: loading ? "#94A3B8" : "linear-gradient(135deg, #0E3561 0%, #1E4E8C 100%)",
                  color: "#FFFFFF",
                  fontWeight: 700,
                  fontSize: 15,
                  cursor: loading ? "not-allowed" : "pointer",
                  transition: "all 0.2s",
                  boxShadow: loading ? "none" : "0 4px 14px rgba(14,53,97,0.3)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
                onMouseOver={(e) => !loading && (e.currentTarget.style.filter = "brightness(1.1)")}
                onMouseOut={(e) => !loading && (e.currentTarget.style.filter = "none")}
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>

            <div style={{ marginTop: 24, paddingTop: 20, borderTop: "1px solid #E2E8F0" }}>
              <div style={{ textAlign: "center", fontSize: 11, color: "#94A3B8", marginBottom: 12, textTransform: "uppercase", letterSpacing: 0.8 }}>
                or continue as guest
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowGuestOptions(true)}
                  style={{
                    width: "100%",
                    height: 46,
                    borderRadius: 10,
                    border: "1px solid #0E3561",
                    background: "#FFFFFF",
                    color: "#0E3561",
                    fontWeight: 600,
                    fontSize: 14,
                    cursor: "pointer",
                    transition: "all 0.2s",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.background = "#0E3561";
                    e.currentTarget.style.color = "#FFFFFF";
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = "#FFFFFF";
                    e.currentTarget.style.color = "#0E3561";
                  }}
                >
                  <Send size={16} />
                  ቅሬታና ጥቆማዎን ያቅርቡ
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/track-complaint")}
                  style={{
                    width: "100%",
                    height: 46,
                    borderRadius: 10,
                    border: "1px solid #CBD5E1",
                    background: "#F8FAFC",
                    color: "#334155",
                    fontWeight: 600,
                    fontSize: 14,
                    cursor: "pointer",
                    transition: "all 0.2s",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.background = "#E2E8F0";
                    e.currentTarget.style.borderColor = "#94A3B8";
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = "#F8FAFC";
                    e.currentTarget.style.borderColor = "#CBD5E1";
                  }}
                >
                  <Search size={16} />
                  ቅሬታዎን እና ጥቆማዎን ይከታተሉ
                </button>
              </div>
            </div>

            {showGuestOptions && (
              <div
                style={{
                  position: "fixed",
                  inset: 0,
                  background: "rgba(15, 23, 42, 0.55)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 1000,
                  padding: 16,
                }}
                onClick={() => setShowGuestOptions(false)}
              >
                <div
                  style={{
                    background: "#FFFFFF",
                    borderRadius: 16,
                    padding: "28px 24px",
                    maxWidth: 420,
                    width: "100%",
                    boxShadow: "0 20px 50px rgba(0,0,0,0.25)",
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <h2 style={{ fontSize: 20, fontWeight: 800, color: "#0F172A", marginBottom: 6 }}>
                    Choose Submission Type
                  </h2>
                  <p style={{ fontSize: 13, color: "#64748B", marginBottom: 20 }}>
                    Select the type of submission you want to make as a guest
                  </p>

                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <button
                      type="button"
                      onClick={() => router.push("/guest-feedback")}
                      style={{
                        width: "100%",
                        height: 50,
                        borderRadius: 10,
                        border: "1px solid #0E3561",
                        background: "#0E3561",
                        color: "#FFFFFF",
                        fontWeight: 600,
                        fontSize: 14,
                        cursor: "pointer",
                        transition: "all 0.2s",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.background = "#1E4E8C";
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.background = "#0E3561";
                      }}
                    >
                      <Send size={16} />
                      <span>ቅሬታና ጥቆማዎን ያቅርቡ</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => router.push("/guest-anticorruption")}
                      style={{
                        width: "100%",
                        height: 50,
                        borderRadius: 10,
                        border: "1px solid #DC2626",
                        background: "#FFFFFF",
                        color: "#DC2626",
                        fontWeight: 600,
                        fontSize: 14,
                        cursor: "pointer",
                        transition: "all 0.2s",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.background = "#DC2626";
                        e.currentTarget.style.color = "#FFFFFF";
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.background = "#FFFFFF";
                        e.currentTarget.style.color = "#DC2626";
                      }}
                    >
                      <Shield size={16} />
                      <span>Submit Ethics and Anti-Corruption as Guest</span>
                    </button>

                    <button
                      onClick={() => setShowGuestOptions(false)}
                      style={{
                        width: "100%",
                        height: 44,
                        borderRadius: 10,
                        border: "none",
                        background: "#F1F5F9",
                        color: "#64748B",
                        fontWeight: 600,
                        fontSize: 14,
                        cursor: "pointer",
                        transition: "all 0.2s",
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.background = "#E2E8F0";
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.background = "#F1F5F9";
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {msg && (
              <div style={{
                marginTop: 16,
                padding: "10px 14px",
                borderRadius: 8,
                fontSize: 13,
                textAlign: "center",
                background: msg.includes("successful") ? "#ECFDF5" : "#FEF2F2",
                color: msg.includes("successful") ? "#065F46" : "#B91C1C",
                border: `1px solid ${msg.includes("successful") ? "#A7F3D0" : "#FECACA"}`,
              }}>
                {msg}
              </div>
            )}
          </div>

          {/* Footer */}
          <div style={{ marginTop: 24, fontSize: 12, color: "#94A3B8", textAlign: "center" }}>
            Federal Civil Service Commission · Anti-Corruption &amp; Complaint Management System
          </div>
      </div>

      {/* Install App Button - floating top-right on mobile */}
      {isMobile && (
        <div style={{ position: "fixed", top: 16, right: 16, zIndex: 100 }}>
          <InstallAppButton />
        </div>
      )}
    </div>
  );
}

export default function LoginPage() {
  return <LoginPageInner />;
}