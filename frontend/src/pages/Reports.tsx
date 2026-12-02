import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { reportService } from "@/services/reportService";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Loader2, Download } from "lucide-react";
import { toast } from "sonner";

const Reports = () => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const { data: reports, isLoading, error } = useQuery({
    queryKey: ["reports"],
    queryFn: reportService.getReports,
  });

  const simulateDownload = (title: string, type: string, author: string, id: string, summary?: string) => {
    const reportContent = `
      <html>
        <body style="font-family: 'Segoe UI', sans-serif; padding: 40px; color: #0f172a;">
          <h1 style="color: #0284c7; margin-bottom: 4px;">OptiCare Clinical Report: ${title}</h1>
          <p style="color: #64748b; font-size: 13px; margin-top: 0;">Generated from Live Hospital Telemetry &amp; Database</p>
          <hr style="border: 0; border-top: 2px solid #e2e8f0; margin: 20px 0;"/>
          <p><strong>Report ID:</strong> ${id}</p>
          <p><strong>Type:</strong> ${type}</p>
          <p><strong>Author:</strong> ${author}</p>
          <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
          <div style="margin-top: 24px; background: #f8fafc; border: 1px solid #e2e8f0; padding: 20px; border-radius: 10px;">
            <h3 style="margin-top: 0; color: #0284c7;">Live Database Summary</h3>
            <p style="font-size: 15px; line-height: 1.6;">${summary || "Audited clinical metrics from OptiCare Hospital Database."}</p>
          </div>
          <p style="margin-top: 50px; color: #64748b; font-size: 12px;">Confidential Medical Record — OptiCare Hospital Management Platform</p>
        </body>
      </html>
    `;
    const blob = new Blob([reportContent], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `OptiCare_Report_${id}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownload = (r: any) => {
    if (r.file_url) {
      window.open(r.file_url, "_blank", "noopener,noreferrer");
      return;
    }
    setDownloadingId(r.id);
    setTimeout(() => {
      simulateDownload(r.title, r.type, r.author, r.id, r.summary);
      toast.success(`${r.title} downloaded`);
      setDownloadingId(null);
    }, 300);
  };

  const handleGenerateNewReport = () => {
    setIsGenerating(true);
    const combinedSummary = (reports || [])
      .slice(0, 3)
      .map((r: any) => `• ${r.title}: ${r.summary || ""}`)
      .join("<br/>");
    setTimeout(() => {
      simulateDownload(
        "Executive Hospital Operations Summary",
        "Administrative",
        "OptiCare Analytics",
        `R-${Date.now().toString().slice(-6)}`,
        combinedSummary
      );
      toast.success("Executive Hospital Summary downloaded");
      setIsGenerating(false);
    }, 500);
  };

  if (isLoading) return <div className="container py-20 text-center text-xl">Loading reports...</div>;
  if (error) return <div className="container py-20 text-center text-xl text-destructive">Error: {(error as Error).message}</div>;

  return (
  <div className="container min-h-screen py-10 animate-in fade-in duration-700">
    <div className="mb-10 flex items-end justify-between">
      <div>
        <h1 className="text-4xl font-extrabold tracking-tight">Clinical Reports</h1>
        <p className="mt-2 text-lg text-muted-foreground">Access and generate detailed clinical and administrative reports.</p>
      </div>
      <Button 
        onClick={handleGenerateNewReport}
        disabled={isGenerating}
        className="shadow-elegant flex items-center gap-2"
      >
        {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {isGenerating ? "Generating..." : "Generate New Report"}
      </Button>
    </div>

    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {reports.map((r, i) => (
        <Card key={r.id} className="group overflow-hidden border-none bg-white/50 p-8 shadow-lg backdrop-blur-md transition-all hover:shadow-xl dark:bg-black/20" style={{ animationDelay: `${i * 100}ms` }}>
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-brand/10 transition-transform group-hover:scale-110">
            <FileText className="h-6 w-6 text-brand" />
          </div>
          <div className="mb-4">
            <span className="text-[10px] font-bold uppercase tracking-widest text-brand/60">{r.type} Report</span>
            <h3 className="mt-1 text-xl font-bold leading-tight">{r.title}</h3>
            {r.summary && (
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{r.summary}</p>
            )}
          </div>
          <div className="flex flex-col gap-1 text-sm text-muted-foreground">
            <p className="flex items-center gap-2">
              <span className="font-semibold text-foreground">{r.author}</span>
              <span>•</span>
              <span>{r.date}</span>
            </p>
            <p className="font-mono text-xs opacity-50">{r.id}</p>
          </div>
          <Button 
            onClick={() => handleDownload(r)}
            disabled={downloadingId === r.id}
            variant="link" 
            className="mt-6 h-auto p-0 font-bold text-brand hover:no-underline flex items-center gap-2"
          >
            {downloadingId === r.id ? "Downloading..." : "Download PDF →"}
          </Button>
        </Card>
      ))}
    </div>
  </div>
  );
};

export default Reports;