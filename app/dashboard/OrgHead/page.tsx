"use client";

import { DashboardLayout } from "@/app/components/dashboard-layout";
import { AuthGuard } from "@/app/components/auth-guard";
import { useRouter } from "next/navigation";
import { Shield, MessageSquare, CheckCircle, FileText, AlertTriangle } from "lucide-react";
import { useOptimizedFetch } from "@/app/hooks/use-optimized-fetch";
import { API_ORIGIN } from "@/app/lib/api";

export default function OrgHeadDashboardPage() {
  const router = useRouter();

  // Prefetch routes on hover for faster navigation
  const prefetchRoute = (path: string) => {
    router.prefetch(path);
  };

  function getToken() {
    try {
      return (
        localStorage.getItem("accessToken") ||
        localStorage.getItem("jwt") ||
        localStorage.getItem("token")
      );
    } catch (error) {
      return null;
    }
  }

  const API_BASE = (process.env.NEXT_PUBLIC_API_URL || API_ORIGIN).replace(/\/$/, "");

  // Fetch approved complaints count
  const { data: approvedComplaintsCount = 0, isDelayedLoading: loadingComplaints } = useOptimizedFetch(
    ["approvedComplaintsCount"],
    async () => {
      const token = getToken();
      if (!token) return 0;
      
      const headers: HeadersInit = { Authorization: `Bearer ${token}` };
      const complaintsRes = await fetch(`${API_BASE}/api/feedback/complaints`, { credentials: "include", headers });
      if (!complaintsRes.ok) return 0;
      
      const complaintsData = await complaintsRes.json();
      const complaintsArray = Array.isArray(complaintsData) ? complaintsData : (complaintsData?.items || []);
      const approvedComplaints = complaintsArray.filter((c: any) => 
        c.status === 'Closed' || c.status === 'Accepted'
      );
      
      // Fetch petitions to filter out complaints with petitions
      const petitionsRes = await fetch(`${API_BASE}/api/feedback/petitions/all`, { credentials: "include", headers });
      if (!petitionsRes.ok) return approvedComplaints.length;
      
      const petitionsData = await petitionsRes.json();
      const petitionsArray = Array.isArray(petitionsData) ? petitionsData : [];
      
      const complaintIdsWithPetitions = new Set(
        petitionsArray
          .filter((p: any) => p.complaintId)
          .map((p: any) => p.complaintId)
      );
      
      const complaintsWithoutPetitions = approvedComplaints.filter((c: any) => 
        !complaintIdsWithPetitions.has(c.id)
      );
      
      return complaintsWithoutPetitions.length;
    },
    { minLoadingTime: 2000 }
  );

  // Fetch petitions count
  const { data: approvedPetitionsCount = 0, isDelayedLoading: loadingPetitions } = useOptimizedFetch(
    ["approvedPetitionsCount"],
    async () => {
      const token = getToken();
      if (!token) return 0;
      
      const headers: HeadersInit = { Authorization: `Bearer ${token}` };
      const petitionsRes = await fetch(`${API_BASE}/api/feedback/petitions/all`, { credentials: "include", headers });
      if (!petitionsRes.ok) return 0;
      
      const petitionsData = await petitionsRes.json();
      const petitionsArray = Array.isArray(petitionsData) ? petitionsData : [];
      
      const pendingReviewPetitions = petitionsArray.filter((p: any) => 
        p.status === 'Under Final Decision Review'
      );
      
      return pendingReviewPetitions.length;
    },
    { minLoadingTime: 2000 }
  );

  // Fetch closed reports count
  const { data: closedReportsCount = 0, isDelayedLoading: loadingReports } = useOptimizedFetch(
    ["closedReportsCount"],
    async () => {
      const token = getToken();
      if (!token) return 0;
      
      const headers: HeadersInit = { Authorization: `Bearer ${token}` };
      const reportsRes = await fetch(`${API_BASE}/api/ethics/anticorruption/reports`, { credentials: "include", headers });
      if (!reportsRes.ok) return 0;
      
      const reportsData = await reportsRes.json();
      const reportsArray = Array.isArray(reportsData) ? reportsData : (reportsData.reports || []);
      
      const closedReports = reportsArray.filter((r: any) => 
        r.status === 'Resolved' || r.status === 'Closed'
      );
      
      return closedReports.length;
    },
    { minLoadingTime: 2000 }
  );

  // Fetch administrative complaints count
  const { data: administrativeComplaintsCount = 0, isDelayedLoading: loadingAdmin } = useOptimizedFetch(
    ["administrativeComplaintsCount"],
    async () => {
      const token = getToken();
      if (!token) return 0;
      
      const headers: HeadersInit = { Authorization: `Bearer ${token}` };
      const adminComplaintsRes = await fetch(`${API_BASE}/api/feedback/complaints`, { credentials: "include", headers });
      if (!adminComplaintsRes.ok) return 0;
      
      const adminComplaintsData = await adminComplaintsRes.json();
      const adminComplaintsArray = Array.isArray(adminComplaintsData) ? adminComplaintsData : (adminComplaintsData?.items || []);
      
      const pendingAdminComplaints = adminComplaintsArray.filter((c: any) => 
        (c.category === 'Administrative Complaints' || 
         c.category === 'አስተዳደራዊ ጥቆማ' || 
         c.category === 'አስተዳደራዊ ቅሬታ') &&
        (c.status === 'Investigation_Completed' || c.status === 'Decision_Approved')
      );
      
      return pendingAdminComplaints.length;
    },
    { minLoadingTime: 2000 }
  );

  // Fetch overdue items (not seen within 5 days by manager/officer)
  const { data: overdueCount = 0, isDelayedLoading: loadingOverdue } = useOptimizedFetch(
    ["overdueCount"],
    async () => {
      const token = getToken();
      if (!token) return 0;
      
      const headers: HeadersInit = { Authorization: `Bearer ${token}` };
      const fiveDaysAgo = new Date();
      fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);
      
      let overdueTotal = 0;
      
      // Check complaints
      try {
        const complaintsRes = await fetch(`${API_BASE}/api/feedback/complaints`, { credentials: "include", headers });
        if (complaintsRes.ok) {
          const complaintsData = await complaintsRes.json();
          const complaintsArray = Array.isArray(complaintsData) ? complaintsData : (complaintsData?.items || []);
          
          const overdueComplaints = complaintsArray.filter((c: any) => {
            const createdAt = new Date(c.createdAt);
            const isOlderThan5Days = createdAt < fiveDaysAgo;
            // Check if not yet reviewed by manager/officer (status indicates not processed)
            const isNotProcessed = c.status === 'Pending' || c.status === 'Submitted' || c.status === 'Under Review';
            return isOlderThan5Days && isNotProcessed;
          });
          
          overdueTotal += overdueComplaints.length;
        }
      } catch (e) {
        console.error("Error fetching overdue complaints:", e);
      }
      
      // Check petitions
      try {
        const petitionsRes = await fetch(`${API_BASE}/api/feedback/petitions/all`, { credentials: "include", headers });
        if (petitionsRes.ok) {
          const petitionsData = await petitionsRes.json();
          const petitionsArray = Array.isArray(petitionsData) ? petitionsData : [];
          
          const overduePetitions = petitionsArray.filter((p: any) => {
            const createdAt = new Date(p.createdAt || p.submittedAt);
            const isOlderThan5Days = createdAt < fiveDaysAgo;
            // Check if not yet reviewed by manager/officer
            const isNotProcessed = p.status === 'Pending' || p.status === 'Submitted' || p.status === 'Under Review';
            return isOlderThan5Days && isNotProcessed;
          });
          
          overdueTotal += overduePetitions.length;
        }
      } catch (e) {
        console.error("Error fetching overdue petitions:", e);
      }
      
      return overdueTotal;
    },
    { minLoadingTime: 2000 }
  );

  const loading = loadingComplaints || loadingPetitions || loadingReports || loadingAdmin || loadingOverdue;
  const totalApprovedItems = approvedComplaintsCount + approvedPetitionsCount;

  const cards = [
    {
      title: "Overdue Items",
      subtitle: "Not seen in 5+ days",
      count: overdueCount,
      loading: loadingOverdue,
      icon: AlertTriangle,
      gradient: "linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)",
      softBg: "#FEF2F2",
      softColor: "#DC2626",
      route: "/feedback/complaints/investigations?tab=overdue",
    },
    {
      title: "Administrative Complaints",
      subtitle: "Pending Review",
      count: administrativeComplaintsCount,
      loading: loadingAdmin,
      icon: FileText,
      gradient: "linear-gradient(135deg, #D97706 0%, #B45309 100%)",
      softBg: "#FFFBEB",
      softColor: "#D97706",
      route: "/orghead/feedback/administrative-complaints",
    },
    {
      title: "Petitions",
      subtitle: "Pending Review",
      count: approvedPetitionsCount,
      loading: loadingPetitions,
      icon: CheckCircle,
      gradient: "linear-gradient(135deg, #57534E 0%, #44403C 100%)",
      softBg: "#F5F5F4",
      softColor: "#57534E",
      route: "/orghead/feedback/petition",
    },
    {
      title: "Complaints",
      subtitle: "Approved / Closed",
      count: approvedComplaintsCount,
      loading: loadingComplaints,
      icon: MessageSquare,
      gradient: "linear-gradient(135deg, #CA8A04 0%, #A16207 100%)",
      softBg: "#FEFCE8",
      softColor: "#CA8A04",
      route: "/orghead/feedback/complaints/approved",
    },
    {
      title: "Ethics & Anti-Corruption",
      subtitle: "Closed Reports",
      count: closedReportsCount,
      loading: loadingReports,
      icon: Shield,
      gradient: "linear-gradient(135deg, #EA580C 0%, #C2410C 100%)",
      softBg: "#FFF7ED",
      softColor: "#EA580C",
      route: "/orghead/ethics/anticorruption",
    },
  ];

  return (
    <AuthGuard>
      <DashboardLayout>
        <div style={{ padding: "24px", maxWidth: 1400, margin: "0 auto" }}>
          {/* Header */}
          <div style={{ marginBottom: 24 }}>
            <h1 style={{ fontSize: 26, fontWeight: 800, color: "#0F172A", margin: 0 }}>
              Organization Head Dashboard
            </h1>
            <p style={{ fontSize: 14, color: "#64748B", marginTop: 6 }}>
              Overview of complaints, petitions, and ethics reports requiring your attention
            </p>
          </div>

          {/* Summary bar */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 16,
              marginBottom: 24,
            }}
          >
            <div
              style={{
                flex: "1 1 200px",
                background: "linear-gradient(135deg, #0E3561 0%, #1E4E8C 100%)",
                borderRadius: 14,
                padding: "18px 22px",
                color: "#fff",
                boxShadow: "0 4px 14px rgba(14,53,97,0.25)",
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 600, opacity: 0.85, textTransform: "uppercase", letterSpacing: 0.5 }}>
                Total Approved Items
              </div>
              <div style={{ fontSize: 30, fontWeight: 800, marginTop: 6 }}>
                {loading ? "..." : totalApprovedItems}
              </div>
              <div style={{ fontSize: 12, opacity: 0.8, marginTop: 4 }}>Complaints + Petitions</div>
            </div>
            <div
              style={{
                flex: "1 1 200px",
                background: "#fff",
                border: "1px solid #E2E8F0",
                borderRadius: 14,
                padding: "18px 22px",
                boxShadow: "0 2px 8px rgba(15,23,42,0.06)",
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 600, color: "#64748B", textTransform: "uppercase", letterSpacing: 0.5 }}>
                Pending Review
              </div>
              <div style={{ fontSize: 30, fontWeight: 800, color: "#0F172A", marginTop: 6 }}>
                {loading ? "..." : administrativeComplaintsCount + approvedPetitionsCount}
              </div>
              <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 4 }}>Admin complaints + petitions</div>
            </div>
            <div
              style={{
                flex: "1 1 200px",
                background: overdueCount > 0 ? "#FEF2F2" : "#fff",
                border: `1px solid ${overdueCount > 0 ? "#FECACA" : "#E2E8F0"}`,
                borderRadius: 14,
                padding: "18px 22px",
                boxShadow: "0 2px 8px rgba(15,23,42,0.06)",
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 600, color: overdueCount > 0 ? "#DC2626" : "#64748B", textTransform: "uppercase", letterSpacing: 0.5 }}>
                Overdue Alert
              </div>
              <div style={{ fontSize: 30, fontWeight: 800, color: overdueCount > 0 ? "#DC2626" : "#0F172A", marginTop: 6 }}>
                {loading ? "..." : overdueCount}
              </div>
              <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 4 }}>Items not seen in 5+ days</div>
            </div>
          </div>

          {/* Cards grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
              gap: 16,
            }}
          >
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  onClick={() => router.push(card.route)}
                  onMouseEnter={() => prefetchRoute(card.route)}
                  style={{
                    background: "#fff",
                    border: "1px solid #E2E8F0",
                    borderRadius: 14,
                    padding: "20px",
                    cursor: "pointer",
                    transition: "all 0.2s ease",
                    boxShadow: "0 2px 8px rgba(15,23,42,0.06)",
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.transform = "translateY(-3px)";
                    e.currentTarget.style.boxShadow = "0 10px 24px rgba(15,23,42,0.12)";
                    e.currentTarget.style.borderColor = card.softColor;
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "0 2px 8px rgba(15,23,42,0.06)";
                    e.currentTarget.style.borderColor = "#E2E8F0";
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14 }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        background: card.softBg,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon size={22} color={card.softColor} />
                    </div>
                    <div
                      style={{
                        width: 34,
                        height: 4,
                        borderRadius: 2,
                        background: card.gradient,
                        marginTop: 8,
                      }}
                    />
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#64748B", marginBottom: 4 }}>
                    {card.title}
                  </div>
                  <div style={{ fontSize: 30, fontWeight: 800, color: "#0F172A", lineHeight: 1.1 }}>
                    {card.loading ? "..." : card.count}
                  </div>
                  <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 6 }}>{card.subtitle}</div>
                </div>
              );
            })}
          </div>
        </div>
      </DashboardLayout>
    </AuthGuard>
  );
}
