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
  Bed as BedIcon,
  Pill,
  HeartPulse,
  CheckCircle,
  XCircle,
  AlertOctagon,
  Clock,
  RefreshCw,
  User,
  Plus
} from "lucide-react";
import { buildApiUrl } from "@/services/config";

export const NurseWard = () => {
  const { user } = useAuth();
  const [beds, setBeds] = useState<any[]>([]);
  const [medications, setMedications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Vitals charting modal
  const [selectedPatientForVitals, setSelectedPatientForVitals] = useState<any>(null);
  const [vitalForm, setVitalForm] = useState({ bpm: "76", temp: "98.4", spo2: "99" });
  const [isSubmittingVitals, setIsSubmittingVitals] = useState(false);

  const fetchNurseData = async () => {
    setIsLoading(true);
    const token = localStorage.getItem("vw_auth_token");
    const headers = { Authorization: `Bearer ${token}` };

    try {
      // 1. Bed status
      const resBeds = await fetch(buildApiUrl("/nurse/wards"), { headers });
      if (resBeds.ok) {
        const dataBeds = await resBeds.json();
        setBeds(dataBeds.beds || []);
      }

      // 2. Medication administration list
      const resMeds = await fetch(buildApiUrl("/nurse/medications"), { headers });
      if (resMeds.ok) {
        const dataMeds = await resMeds.json();
        setMedications(dataMeds.medications || []);
      }
    } catch (err: any) {
      console.error("Nurse data fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNurseData();
  }, []);

  const handleAdministerMed = async (prescriptionId: string, status: "given" | "skipped" | "refused") => {
    const token = localStorage.getItem("vw_auth_token");
    try {
      const res = await fetch(buildApiUrl(`/nurse/medications/${prescriptionId}/administer`), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status, notes: `Logged by ${user?.name || "Staff Nurse"}` }),
      });

      if (!res.ok) throw new Error("Administration logging failed");

      toast.success(`Dose recorded as "${status.toUpperCase()}"`);
      fetchNurseData();
    } catch (err: any) {
      toast.error(err.message || "Failed to log medication");
    }
  };

  const handleRecordRoundVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientForVitals) return;

    setIsSubmittingVitals(true);
    const token = localStorage.getItem("vw_auth_token");

    try {
      const res = await fetch(buildApiUrl(`/nurse/patients/${selectedPatientForVitals.patient_id}/vitals`), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(vitalForm),
      });

      if (!res.ok) throw new Error("Vitals logging failed");

      toast.success(`Vitals charted for ${selectedPatientForVitals.name}`);
      setSelectedPatientForVitals(null);
      fetchNurseData();
    } catch (err: any) {
      toast.error(err.message || "Failed to record vitals");
    } finally {
      setIsSubmittingVitals(false);
    }
  };

  const occupiedCount = beds.filter((b) => b.is_occupied).length;
  const vacantCount = beds.length - occupiedCount;

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-black p-4 sm:p-8 pt-20">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white dark:bg-zinc-950 border border-slate-200/60 dark:border-zinc-800 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-400">
                In-Patient & Virtual Ward Station
              </span>
              <span className="text-xs text-muted-foreground">Nurse on Duty: <strong>{user?.name || "Staff Nurse"}</strong></span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black mt-2 text-slate-900 dark:text-white">
              Ward Floor & Medication Station
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Occupancy: <strong>{occupiedCount} Beds Occupied</strong> • <strong>{vacantCount} Available</strong>
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchNurseData}
            disabled={isLoading}
            className="rounded-xl flex items-center gap-1.5 self-start sm:self-auto"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} /> Refresh Ward
          </Button>
        </div>

        {/* Tabs: Ward Beds vs MAR */}
        <Tabs defaultValue="beds" className="w-full">
          <TabsList className="bg-white dark:bg-zinc-900 border p-1 rounded-2xl border-slate-200 dark:border-zinc-800 mb-6">
            <TabsTrigger value="beds" className="rounded-xl font-bold text-xs">
              Bed Status Grid ({beds.length})
            </TabsTrigger>
            <TabsTrigger value="mar" className="rounded-xl font-bold text-xs">
              Medication Administration Record - MAR ({medications.length})
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: Ward Beds Grid */}
          <TabsContent value="beds" className="space-y-4 mt-0">
            {beds.length === 0 ? (
              <Card className="p-12 text-center rounded-3xl bg-white dark:bg-zinc-950 border border-slate-200/60 dark:border-zinc-800">
                <BedIcon className="h-10 w-10 text-slate-300 dark:text-zinc-700 mx-auto mb-3" />
                <h3 className="text-lg font-bold">No Beds Registered</h3>
                <p className="text-sm text-muted-foreground mt-1">Admin will register ward beds.</p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {beds.map((b) => (
                  <Card
                    key={b.bed_id}
                    className={`p-5 rounded-3xl border transition-all ${
                      b.is_occupied
                        ? b.patient?.clinical_status === "Critical"
                          ? "border-rose-400 bg-rose-50/40 dark:bg-rose-950/20 shadow-sm"
                          : "border-slate-200/80 bg-white dark:bg-zinc-950 shadow-sm"
                        : "border-dashed border-slate-300 bg-slate-50/50 dark:bg-zinc-900/50 opacity-80"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`p-2 rounded-xl ${b.is_occupied ? "bg-brand/10 text-brand" : "bg-slate-200 text-slate-500"}`}>
                          <BedIcon className="h-4 w-4" />
                        </span>
                        <div>
                          <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                            {b.bed_number}
                          </h4>
                          <span className="text-[11px] font-semibold text-muted-foreground">
                            {b.ward_name}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          b.is_occupied
                            ? b.patient?.clinical_status === "Critical"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-emerald-100 text-emerald-700"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {b.is_occupied ? (b.patient?.clinical_status || "Occupied") : "Vacant"}
                      </span>
                    </div>

                    {b.is_occupied && b.patient ? (
                      <div className="mt-4 pt-3 border-t border-border/40 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-zinc-200">
                          <User className="h-3.5 w-3.5 text-slate-400" /> {b.patient.name}
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                          <span>Admitted: {b.patient.admission_date ? new Date(b.patient.admission_date).toLocaleDateString() : "Active"}</span>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedPatientForVitals(b.patient)}
                          className="w-full mt-2 rounded-xl text-xs font-semibold h-8 flex items-center justify-center gap-1"
                        >
                          <HeartPulse className="h-3.5 w-3.5 text-rose-500" /> Chart Round Vitals
                        </Button>
                      </div>
                    ) : (
                      <div className="mt-6 text-center text-xs text-muted-foreground italic">
                        Ready for patient admission
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Tab 2: Medication Administration Record (MAR) */}
          <TabsContent value="mar" className="space-y-4 mt-0">
            {medications.length === 0 ? (
              <Card className="p-12 text-center rounded-3xl bg-white dark:bg-zinc-950 border border-slate-200/60 dark:border-zinc-800">
                <Pill className="h-10 w-10 text-slate-300 dark:text-zinc-700 mx-auto mb-3" />
                <h3 className="text-lg font-bold">All Doses Up-to-Date</h3>
                <p className="text-sm text-muted-foreground mt-1">No pending medication rounds at this moment.</p>
              </Card>
            ) : (
              <div className="space-y-3">
                {medications.map((med) => (
                  <Card key={med.prescription_id} className="p-5 rounded-3xl border border-slate-200/60 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="p-1.5 rounded-lg bg-brand/10 text-brand">
                          <Pill className="h-4 w-4" />
                        </span>
                        <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                          {med.medicine_name} ({med.dosage})
                        </h4>
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400">
                          {med.ward} • {med.bed}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-zinc-300">
                        Patient: <strong>{med.patient_name}</strong> • Instructions: {med.instructions}
                      </p>
                      <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Last Record:{" "}
                        <span className="font-semibold text-slate-700 dark:text-zinc-300">
                          {med.last_administered?.status || "Pending"}
                        </span>
                        {med.last_administered?.time && ` at ${new Date(med.last_administered.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}
                        {med.last_administered?.nurse && ` by ${med.last_administered.nurse}`}
                      </div>
                    </div>

                    {/* Action Buttons for Nurse */}
                    <div className="flex items-center gap-2 self-end md:self-auto">
                      <Button
                        size="sm"
                        onClick={() => handleAdministerMed(med.prescription_id, "given")}
                        className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-9 text-xs flex items-center gap-1 shadow-sm"
                      >
                        <CheckCircle className="h-3.5 w-3.5" /> Given
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAdministerMed(med.prescription_id, "skipped")}
                        className="rounded-xl h-9 text-xs flex items-center gap-1"
                      >
                        <Clock className="h-3.5 w-3.5" /> Skip
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleAdministerMed(med.prescription_id, "refused")}
                        className="rounded-xl h-9 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Refused
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Round Vitals Dialog */}
        <Dialog open={!!selectedPatientForVitals} onOpenChange={(open) => !open && setSelectedPatientForVitals(null)}>
          <DialogContent className="sm:max-w-md rounded-3xl bg-white dark:bg-zinc-950 p-6">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold flex items-center gap-2">
                <HeartPulse className="h-5 w-5 text-rose-500" /> Chart Round Vitals - {selectedPatientForVitals?.name}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleRecordRoundVitals} className="space-y-4 mt-2">
              <div className="space-y-1.5">
                <Label htmlFor="n-bpm">Heart Rate (BPM)</Label>
                <Input
                  id="n-bpm"
                  required
                  value={vitalForm.bpm}
                  onChange={(e) => setVitalForm({ ...vitalForm, bpm: e.target.value })}
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="n-temp">Temperature (°F)</Label>
                <Input
                  id="n-temp"
                  required
                  value={vitalForm.temp}
                  onChange={(e) => setVitalForm({ ...vitalForm, temp: e.target.value })}
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="n-spo2">Oxygen Saturation - SpO2 (%)</Label>
                <Input
                  id="n-spo2"
                  required
                  value={vitalForm.spo2}
                  onChange={(e) => setVitalForm({ ...vitalForm, spo2: e.target.value })}
                  className="rounded-xl"
                />
              </div>
              <Button type="submit" disabled={isSubmittingVitals} className="w-full rounded-xl bg-brand text-white font-bold h-11">
                {isSubmittingVitals ? "Charting..." : "Save to Patient Record"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default NurseWard;
