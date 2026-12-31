"use client"

import React, { useEffect, useState } from "react"
import { Download, Share, X } from "lucide-react"

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

export default function InstallAppButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showIOSHint, setShowIOSHint] = useState(false)
  const [installed, setInstalled] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return
    const ua = navigator.userAgent
    const mobile = /Android|iPhone|iPad|iPod/i.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua))
    setIsMobile(mobile)

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true
    if (standalone) {
      setInstalled(true)
      return
    }

    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener("beforeinstallprompt", handler)

    const installedHandler = () => setInstalled(true)
    window.addEventListener("appinstalled", installedHandler)

    return () => {
      window.removeEventListener("beforeinstallprompt", handler)
      window.removeEventListener("appinstalled", installedHandler)
    }
  }, [])

  if (!isMobile || installed) return null

  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent)

  const handleClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      if (outcome === "accepted") setInstalled(true)
      setDeferredPrompt(null)
      return
    }
    if (isIOS) {
      setShowIOSHint(true)
    }
  }

  return (
    <>
      <button
        title="Install App"
        onClick={handleClick}
        style={{
          width: 44,
          height: 44,
          borderRadius: 12,
          border: "none",
          background: "#0E3561",
          color: "#fff",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 4px 12px rgba(0,0,0,0.25)",
        }}
      >
        <Download size={22} />
      </button>

      {showIOSHint && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.55)",
            zIndex: 10001,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
          onClick={() => setShowIOSHint(false)}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 16,
              maxWidth: 360,
              width: "100%",
              padding: 24,
              boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ fontWeight: 700, fontSize: 17, color: "#0E3561" }}>Install App</div>
              <button
                onClick={() => setShowIOSHint(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b", display: "flex" }}
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ fontSize: 14, color: "#334155", lineHeight: 1.7 }}>
              <p style={{ marginBottom: 12 }}>To install this app on your iPhone/iPad:</p>
              <ol style={{ paddingLeft: 20, margin: 0 }}>
                <li>Tap the <Share size={14} style={{ display: "inline", verticalAlign: "middle" }} /> <strong>Share</strong> button in Safari</li>
                <li>Scroll down and tap <strong>&quot;Add to Home Screen&quot;</strong></li>
                <li>Tap <strong>Add</strong> in the top right corner</li>
              </ol>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
