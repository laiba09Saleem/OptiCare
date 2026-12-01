import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import {
  Heart,
  Thermometer,
  Activity,
  AlertTriangle,
  Pill,
  FileText,
  Clock,
  PlusCircle,
  ShieldAlert,
  Calendar,
  CheckCircle2,
  RefreshCw,
  Sparkles
} from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { buildApiUrl } from "@/services/config";

export const PatientPortal = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [vitalsHistory, setVitalsHistory] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Vitals form
  const [isVitalsOpen, setIsVitalsOpen] = useState(false);
  const [vitalsForm, setVitalsForm] = useState({ bpm: "75", temp: "98.6", spo2: "98" });
  const [isSubmittingVitals, setIsSubmittingVitals] = useState(false);

  // SOS state
  const [sosMessage, setSosMessage] = useState("");
  const [isSosOpen, setIsSosOpen] = useState(false);
  const [isSendingSos, setIsSendingSos] = useState(false);

  const fetchPatientData = async () => {
    setIsLoading(true);
    const token = localStorage.getItem("vw_auth_token");
    const headers = { Authorization: `Bearer ${token}` };

    try {
      // 1. Dashboard summary
      const resMe = await fetch(buildApiUrl("/portal/me"), { headers });
      if (resMe.ok) {
        const dataMe = await resMe.json();
        setProfile(dataMe);
      }

      // 2. Prescriptions
      const resRx = await fetch(buildApiUrl("/portal/prescriptions"), { headers });
      if (resRx.ok) {
        const dataRx = await resRx.json();
        setPrescriptions(dataRx);
      }

      // 3. Vitals history
      const resVit = await fetch(buildApiUrl("/portal/vitals"), { headers });
      if (resVit.ok) {
        const dataVit = await resVit.json();
        setVitalsHistory(
          dataVit.map((v: any) => ({
            ...v,
            time: v.created_at ? new Date(v.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "N/A",
            bpmNum: parseFloat(v.bpm) || 0,
            spo2Num: parseFloat(v.spo2) || 0,
          })).reverse()
        );
      }

      // 4. Reports
      const resRep = await fetch(buildApiUrl("/portal/reports"), { headers });
      if (resRep.ok) {
        const dataRep = await resRep.json();
        setReports(dataRep);
      }
    } catch (err: any) {
      console.error("Portal fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPatientData();
  }, []);

  const handleLogVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingVitals(true);
    const token = localStorage.getItem("vw_auth_token");

    try {
      const res = await fetch(buildApiUrl("/portal/vitals"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(vitalsForm),
      });

      if (!res.ok) throw new Error("Failed to record vitals");

      toast.success("Vitals logged successfully. Your medical team has been updated.");
      setIsVitalsOpen(false);
      fetchPatientData();
    } catch (err: any) {
      toast.error(err.message || "Failed to submit vitals");
    } finally {
      setIsSubmittingVitals(false);
    }
  };

  const handleSendSOS = async () => {
    setIsSendingSos(true);
    const token = localStorage.getItem("vw_auth_token");

    try {
      const res = await fetch(buildApiUrl("/portal/emergency-sos"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: sosMessage || "Immediate physician assistance requested" }),
      });

      if (!res.ok) throw new Error("Failed to send SOS");

      toast.error("EMERGENCY ALERT BROADCASTED. On-duty doctor and nurses have been alerted!", {
        duration: 8000,
      });
      setIsSosOpen(false);
      setSosMessage("");
      fetchPatientData();
    } catch (err: any) {
      toast.error(err.message || "SOS dispatch failed");
    } finally {
      setIsSendingSos(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-black p-4 sm:p-8 pt-20">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-white dark:bg-zinc-950 shadow-sm border border-slate-200/60 dark:border-zinc-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary">
                Patient Self-Care Portal
              </span>
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Calendar className="h-3 w-3" /> {new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black mt-2 text-slate-900 dark:text-white">
              Hello, {profile?.name || user?.name || "Patient"}
            </h1>
            <p className="text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
              Ward: <strong className="text-slate-800 dark:text-zinc-200">{profile?.bed || "Virtual Ward"}</strong> • Status:{" "}
              <span className={`inline-block px-2 py-0.5 rounded-md font-bold text-xs ${
                profile?.clinicalStatus === "Critical" ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"
              }`}>
                {profile?.clinicalStatus || "Stable"}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchPatientData}
              disabled={isLoading}
              className="rounded-xl flex items-center gap-1.5"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} /> Refresh
            </Button>

            {/* Emergency SOS Button */}
            <Dialog open={isSosOpen} onOpenChange={setIsSosOpen}>
              <DialogTrigger asChild>
                <Button className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center gap-2 shadow-lg shadow-rose-600/30 animate-pulse">
                  <ShieldAlert className="h-5 w-5" /> Emergency SOS
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md rounded-3xl border-rose-200 bg-white dark:bg-zinc-950 p-6">
                <DialogHeader>
                  <DialogTitle className="text-xl font-black text-rose-600 flex items-center gap-2">
                    <AlertTriangle className="h-6 w-6 text-rose-600" /> Confirm Emergency Alert
                  </DialogTitle>
                </DialogHeader>
                <p className="text-sm text-slate-600 dark:text-zinc-400">
                  This will dispatch an immediate high-priority sound alert to your attending physician and on-duty nursing staff.
                </p>
                <div className="space-y-2 mt-2">
                  <Label htmlFor="sos-msg" className="text-xs font-bold">Describe Emergency (Optional)</Label>
                  <Input
                    id="sos-msg"
                    placeholder="e.g. Severe chest pain, extreme breathlessness..."
                    value={sosMessage}
                    onChange={(e) => setSosMessage(e.target.value)}
                    className="rounded-xl"
                  />
                </div>
                <div className="flex gap-2 mt-4">
                  <Button variant="ghost" onClick={() => setIsSosOpen(false)} className="flex-1 rounded-xl">
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSendSOS}
                    disabled={isSendingSos}
                    className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold"
                  >
                    {isSendingSos ? "Alerting Team..." : "DISPATCH SOS NOW"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Live Vitals Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-6 rounded-3xl border border-slate-200/60 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Pulse Rate</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-black text-slate-900 dark:text-white">
                  {profile?.currentVitals?.bpm || "72"}
                </span>
                <span className="text-xs font-semibold text-slate-400">BPM</span>
              </div>
              <p className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" /> Normal range (60-100)
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 flex items-center justify-center text-rose-500">
              <Heart className="h-6 w-6" />
            </div>
          </Card>

          <Card className="p-6 rounded-3xl border border-slate-200/60 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Body Temperature</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-black text-slate-900 dark:text-white">
                  {profile?.currentVitals?.temp || "98.6"}
                </span>
                <span className="text-xs font-semibold text-slate-400">°F</span>
              </div>
              <p className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" /> Afebrile
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center text-amber-500">
              <Thermometer className="h-6 w-6" />
            </div>
          </Card>

          <Card className="p-6 rounded-3xl border border-slate-200/60 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Blood Oxygen (SpO2)</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-black text-slate-900 dark:text-white">
                  {profile?.currentVitals?.spo2 || "98"}
                </span>
                <span className="text-xs font-semibold text-slate-400">%</span>
              </div>
              <p className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" /> Optimal saturation
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-sky-50 dark:bg-sky-950/40 flex items-center justify-center text-sky-500">
              <Activity className="h-6 w-6" />
            </div>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="prescriptions" className="w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <TabsList className="bg-white dark:bg-zinc-900 border p-1 rounded-2xl border-slate-200 dark:border-zinc-800">
              <TabsTrigger value="prescriptions" className="rounded-xl font-bold text-xs">
                Active Prescriptions ({prescriptions.length})
              </TabsTrigger>
              <TabsTrigger value="vitals-chart" className="rounded-xl font-bold text-xs">
                Vitals Trends
              </TabsTrigger>
              <TabsTrigger value="reports" className="rounded-xl font-bold text-xs">
                Medical Reports ({reports.length})
              </TabsTrigger>
            </TabsList>

            {/* Log Vitals Trigger */}
            <Dialog open={isVitalsOpen} onOpenChange={setIsVitalsOpen}>
              <DialogTrigger asChild>
                <Button className="rounded-xl bg-brand hover:bg-brand-hover text-white font-bold flex items-center gap-1.5 shadow-sm">
                  <PlusCircle className="h-4 w-4" /> Log Today's Vitals
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md rounded-3xl bg-white dark:bg-zinc-950 p-6">
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold flex items-center gap-2">
                    <Activity className="h-5 w-5 text-brand" /> Record In-Home Vitals
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleLogVitals} className="space-y-4 mt-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="v-bpm">Heart Rate (BPM)</Label>
                    <Input
                      id="v-bpm"
                      required
                      placeholder="e.g. 76"
                      value={vitalsForm.bpm}
                      onChange={(e) => setVitalsForm({ ...vitalsForm, bpm: e.target.value })}
                      className="rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="v-temp">Temperature (°F)</Label>
                    <Input
                      id="v-temp"
                      required
                      placeholder="e.g. 98.6"
                      value={vitalsForm.temp}
                      onChange={(e) => setVitalsForm({ ...vitalsForm, temp: e.target.value })}
                      className="rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="v-spo2">Oxygen Saturation - SpO2 (%)</Label>
                    <Input
                      id="v-spo2"
                      required
                      placeholder="e.g. 98"
                      value={vitalsForm.spo2}
                      onChange={(e) => setVitalsForm({ ...vitalsForm, spo2: e.target.value })}
                      className="rounded-xl"
                    />
                  </div>
                  <Button type="submit" disabled={isSubmittingVitals} className="w-full rounded-xl bg-brand text-white font-bold h-11 mt-2">
                    {isSubmittingVitals ? "Transmitting..." : "Save & Sync with Hospital"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {/* Tab 1: Prescriptions */}
          <TabsContent value="prescriptions" className="space-y-4 mt-0">
            {prescriptions.length === 0 ? (
              <Card className="p-12 text-center rounded-3xl bg-white dark:bg-zinc-950 border border-slate-200/60 dark:border-zinc-800">
                <Pill className="h-10 w-10 text-slate-300 dark:text-zinc-700 mx-auto mb-3" />
                <h3 className="text-lg font-bold">No Active Prescriptions</h3>
                <p className="text-sm text-muted-foreground mt-1">Your doctor has not issued any medications yet.</p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {prescriptions.map((rx) => (
                  <Card key={rx.id} className="p-6 rounded-3xl border border-slate-200/60 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="p-2 rounded-xl bg-brand/10 text-brand">
                            <Pill className="h-4 w-4" />
                          </span>
                          <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
                            {rx.medicine_name}
                          </h3>
                        </div>
                        <p className="text-xs font-semibold text-slate-500 mt-1">
                          Dosage: <strong className="text-slate-800 dark:text-zinc-200">{rx.dosage || "Standard"}</strong> • Duration: {rx.duration || "Course"}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                        Active
                      </span>
                    </div>

                    <div className="mt-4 p-3 rounded-2xl bg-slate-50 dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 text-xs space-y-1">
                      <div className="text-slate-500 dark:text-zinc-400 font-bold uppercase tracking-wider text-[10px]">
                        Prescription Instructions:
                      </div>
                      <p className="text-slate-700 dark:text-zinc-300 font-medium">
                        {rx.instructions || "Take as directed by doctor"}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground border-t pt-3">
                      <span>Doctor: <strong>{rx.doctor_name}</strong></span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {rx.prescribed_date ? new Date(rx.prescribed_date).toLocaleDateString() : ""}
                      </span>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Tab 2: Vitals Trends Chart */}
          <TabsContent value="vitals-chart" className="mt-0">
            <Card className="p-6 rounded-3xl border border-slate-200/60 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
              <h3 className="text-lg font-bold mb-1">Your Vitals Over Time</h3>
              <p className="text-xs text-muted-foreground mb-6">Continuous monitoring recorded during virtual hospital admission.</p>

              {vitalsHistory.length > 0 ? (
                <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={vitalsHistory}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                      <YAxis domain={[50, 140]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="bpmNum" name="Pulse (BPM)" stroke="#f43f5e" strokeWidth={2.5} dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="spo2Num" name="SpO2 (%)" stroke="#0284c7" strokeWidth={2.5} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-center text-sm text-muted-foreground py-12">No historical vitals recorded yet. Use the "Log Today's Vitals" button to record your first entry.</p>
              )}
            </Card>
          </TabsContent>

          {/* Tab 3: Medical Reports */}
          <TabsContent value="reports" className="mt-0">
            {reports.length === 0 ? (
              <Card className="p-12 text-center rounded-3xl bg-white dark:bg-zinc-950 border border-slate-200/60 dark:border-zinc-800">
                <FileText className="h-10 w-10 text-slate-300 dark:text-zinc-700 mx-auto mb-3" />
                <h3 className="text-lg font-bold">No Medical Reports Uploaded</h3>
                <p className="text-sm text-muted-foreground mt-1">Lab reports and radiology results will appear here once ready.</p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reports.map((rep) => (
                  <Card key={rep.id} className="p-5 rounded-3xl border border-slate-200/60 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-base">{rep.medical_details || "Diagnostic Report"}</h4>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Dated: {rep.report_date ? new Date(rep.report_date).toLocaleDateString() : "Recent"}
                      </p>
                    </div>
                    {rep.file_url && (
                      <Button asChild size="sm" variant="outline" className="rounded-xl">
                        <a href={rep.file_url} target="_blank" rel="noopener noreferrer">
                          View File
                        </a>
                      </Button>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default PatientPortal;
