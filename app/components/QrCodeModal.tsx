"use client"

import React, { useEffect, useRef, useState } from "react"
import { Html5Qrcode } from "html5-qrcode"
import QRCode from "qrcode"
import { QrCode, Printer, Download, Camera, X, ExternalLink, RefreshCw } from "lucide-react"

const QR_TARGETS = [
  { label: "Login Page", path: "/login" },
  { label: "File a Complaint", path: "/guest-complaint" },
  { label: "Anti-Corruption Report", path: "/guest-anticorruption" },
  { label: "Guest Feedback", path: "/guest-feedback" },
]

export default function QrCodeModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<"generate" | "scan">("generate")
  const [target, setTarget] = useState(QR_TARGETS[0].path)
  const [customUrl, setCustomUrl] = useState("")
  const [qrDataUrl, setQrDataUrl] = useState<string>("")
  const [scanResult, setScanResult] = useState<string>("")
  const [scanError, setScanError] = useState<string>("")
  const [scanning, setScanning] = useState(false)
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const scanRegionId = "qr-scan-region"

  const origin = typeof window !== "undefined" ? window.location.origin : ""
  const isLocalOrigin = origin.includes("localhost") || origin.includes("127.0.0.1")
  const qrOrigin =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (isLocalOrigin ? "https://frontend-production-eb1ad00e.up.railway.app" : origin)
  const effectiveUrl = target === "__custom__" ? customUrl : `${qrOrigin}${target}`

  useEffect(() => {
    if (!open) {
      stopScanner()
      setScanResult("")
      setScanError("")
      setScanning(false)
    }
  }, [open])

  useEffect(() => {
    if (!open || tab !== "generate" || !effectiveUrl) {
      setQrDataUrl("")
      return
    }
    let cancelled = false
    QRCode.toDataURL(effectiveUrl, { width: 320, margin: 2, color: { dark: "#0E3561", light: "#ffffff" } })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url)
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("")
      })
    return () => {
      cancelled = true
    }
  }, [open, tab, effectiveUrl])

  const stopScanner = async () => {
    try {
      if (scannerRef.current) {
        const state = scannerRef.current.getState()
        if (state === 2 || state === 3) {
          await scannerRef.current.stop()
        }
        scannerRef.current.clear()
      }
    } catch {
      // ignore
    }
    scannerRef.current = null
    setScanning(false)
  }

  const startScanner = async () => {
    setScanError("")
    setScanResult("")
    try {
      const scanner = new Html5Qrcode(scanRegionId)
      scannerRef.current = scanner
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          setScanResult(decodedText)
          stopScanner()
        },
        () => {},
      )
      setScanning(true)
    } catch (err: any) {
      setScanError(err?.message || "Could not access camera. Check browser permissions.")
      setScanning(false)
    }
  }

  const handleTabChange = (next: "generate" | "scan") => {
    if (next === tab) return
    stopScanner()
    setTab(next)
  }

  const handlePrint = () => {
    if (!qrDataUrl) return
    const title = QR_TARGETS.find((t) => t.path === target)?.label || "ACCMS"
    const win = window.open("", "_blank", "width=480,height=640")
    if (!win) return
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Print QR Code</title>
      <style>
        body { font-family: Arial, sans-serif; text-align: center; padding: 40px; }
        h1 { color: #0E3561; font-size: 22px; }
        p { color: #444; font-size: 14px; word-break: break-all; }
        img { margin: 24px 0; }
        .footer { margin-top: 32px; font-size: 12px; color: #888; }
      </style></head><body>
      <h1>Federal Civil Service Commission</h1>
      <h2 style="color:#0E3561">${title}</h2>
      <img src="${qrDataUrl}" alt="QR Code" width="280" height="280" />
      <p>Scan with your smartphone camera to open:<br/><strong>${effectiveUrl}</strong></p>
      <div class="footer">Anti-Corruption and Complaints Management System</div>
      <script>window.onload = function(){ window.print(); }</script>
      </body></html>`)
    win.document.close()
  }

  const handleDownload = () => {
    if (!qrDataUrl) return
    const a = document.createElement("a")
    a.href = qrDataUrl
    a.download = "accms-qr-code.png"
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  if (!open) return null

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.55)",
        zIndex: 10000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "#fff",
          borderRadius: 16,
          width: "100%",
          maxWidth: 440,
          maxHeight: "90vh",
          overflowY: "auto",
          boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "16px 20px",
            background: "#0E3561",
            color: "#fff",
            borderRadius: "16px 16px 0 0",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <QrCode size={22} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>QR Code</div>
              <div style={{ fontSize: 12, opacity: 0.8 }}>Generate, print & scan</div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ background: "rgba(255,255,255,0.15)", border: "none", borderRadius: 8, padding: 6, cursor: "pointer", color: "#fff", display: "flex" }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 8, padding: "12px 20px 0" }}>
          {(["generate", "scan"] as const).map((t) => (
            <button
              key={t}
              onClick={() => handleTabChange(t)}
              style={{
                flex: 1,
                padding: "10px 0",
                borderRadius: 10,
                border: "none",
                cursor: "pointer",
                fontWeight: 600,
                fontSize: 14,
                background: tab === t ? "#0E3561" : "#eef2f7",
                color: tab === t ? "#fff" : "#334155",
              }}
            >
              {t === "generate" ? "Generate & Print" : "Scan QR"}
            </button>
          ))}
        </div>

        <div style={{ padding: 20 }}>
          {tab === "generate" ? (
            <div>
              <label style={{ fontSize: 13, fontWeight: 600, color: "#334155", display: "block", marginBottom: 6 }}>
                QR code opens
              </label>
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "1px solid #cbd5e1",
                  fontSize: 14,
                  marginBottom: 10,
                  background: "#fff",
                }}
              >
                {QR_TARGETS.map((t) => (
                  <option key={t.path} value={t.path}>
                    {t.label}
                  </option>
                ))}
                <option value="__custom__">Custom link / text…</option>
              </select>

              {target === "__custom__" && (
                <input
                  type="text"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="https://… or any text"
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: "1px solid #cbd5e1",
                    fontSize: 14,
                    marginBottom: 10,
                    boxSizing: "border-box",
                  }}
                />
              )}

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  padding: "16px 0 8px",
                  border: "1px dashed #cbd5e1",
                  borderRadius: 12,
                  background: "#f8fafc",
                  marginBottom: 12,
                }}
              >
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="QR Code" style={{ width: 220, height: 220 }} />
                ) : (
                  <div style={{ width: 220, height: 220, display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: 13 }}>
                    Enter a link to generate
                  </div>
                )}
                {effectiveUrl && (
                  <div style={{ fontSize: 11, color: "#64748b", marginTop: 8, wordBreak: "break-all", textAlign: "center", padding: "0 12px" }}>
                    {effectiveUrl}
                  </div>
                )}
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                <button
                  onClick={handlePrint}
                  disabled={!qrDataUrl}
                  style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    padding: "11px 0",
                    borderRadius: 10,
                    border: "none",
                    background: qrDataUrl ? "#0E3561" : "#cbd5e1",
                    color: "#fff",
                    fontWeight: 600,
                    fontSize: 14,
                    cursor: qrDataUrl ? "pointer" : "not-allowed",
                  }}
                >
                  <Printer size={16} /> Print
                </button>
                <button
                  onClick={handleDownload}
                  disabled={!qrDataUrl}
                  style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    padding: "11px 0",
                    borderRadius: 10,
                    border: "1px solid #0E3561",
                    background: "#fff",
                    color: "#0E3561",
                    fontWeight: 600,
                    fontSize: 14,
                    cursor: qrDataUrl ? "pointer" : "not-allowed",
                  }}
                >
                  <Download size={16} /> PNG
                </button>
              </div>
              <p style={{ fontSize: 12, color: "#64748b", marginTop: 10, textAlign: "center" }}>
                Citizens scan this code with their phone camera to open the reporting page.
              </p>
            </div>
          ) : (
            <div>
              <div
                id={scanRegionId}
                style={{
                  width: "100%",
                  minHeight: 260,
                  borderRadius: 12,
                  overflow: "hidden",
                  background: "#0f172a",
                  display: scanning ? "block" : "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              />
              {!scanning && (
                <div style={{ textAlign: "center", padding: "24px 0", color: "#64748b", fontSize: 13 }}>
                  <Camera size={32} style={{ margin: "0 auto 8px", opacity: 0.5 }} />
                  Point your camera at a QR code to scan it
                </div>
              )}
              {scanError && (
                <div style={{ marginTop: 10, padding: "10px 12px", borderRadius: 10, background: "#fef2f2", color: "#b91c1c", fontSize: 13 }}>
                  {scanError}
                </div>
              )}
              {scanResult && (
                <div style={{ marginTop: 12, padding: "12px", borderRadius: 10, background: "#ecfdf5", border: "1px solid #a7f3d0" }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#065f46", marginBottom: 4 }}>Scanned successfully</div>
                  <div style={{ fontSize: 12, color: "#334155", wordBreak: "break-all", marginBottom: 8 }}>{scanResult}</div>
                  {scanResult.startsWith("http") && (
                    <a
                      href={scanResult}
                      target="_blank"
                      rel="noreferrer"
                      style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#0E3561" }}
                    >
                      <ExternalLink size={14} /> ቅሬታና ጥቆማዎን ያቅርቡ
                    </a>
                  )}
                </div>
              )}
              <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
                {!scanning ? (
                  <button
                    onClick={startScanner}
                    style={{
                      flex: 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      padding: "11px 0",
                      borderRadius: 10,
                      border: "none",
                      background: "#0E3561",
                      color: "#fff",
                      fontWeight: 600,
                      fontSize: 14,
                      cursor: "pointer",
                    }}
                  >
                    <Camera size={16} /> Start camera
                  </button>
                ) : (
                  <button
                    onClick={stopScanner}
                    style={{
                      flex: 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      padding: "11px 0",
                      borderRadius: 10,
                      border: "1px solid #0E3561",
                      background: "#fff",
                      color: "#0E3561",
                      fontWeight: 600,
                      fontSize: 14,
                      cursor: "pointer",
                    }}
                  >
                    <X size={16} /> Stop
                  </button>
                )}
                {scanResult && (
                  <button
                    onClick={() => {
                      setScanResult("")
                      startScanner()
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      padding: "11px 14px",
                      borderRadius: 10,
                      border: "1px solid #cbd5e1",
                      background: "#fff",
                      color: "#334155",
                      fontWeight: 600,
                      fontSize: 14,
                      cursor: "pointer",
                    }}
                  >
                    <RefreshCw size={15} /> Scan again
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
