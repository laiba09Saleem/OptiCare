import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { toast } from "sonner";
import { Pill, Printer, PlusCircle, CheckCircle2 } from "lucide-react";
import { patientsService } from "@/services/patientsService";
import { useAuth } from "@/context/AuthContext";

interface PrescriptionDialogProps {
  patient: any;
  onSuccess?: () => void;
}

export const PrescriptionDialog: React.FC<PrescriptionDialogProps> = ({ patient, onSuccess }) => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    medicine_name: "",
    dosage: "500mg",
    frequency: "1-0-1 (Twice Daily)",
    duration: "5 Days",
    instructions: "Take orally with water after meals.",
    diagnosis: "Bacterial Infection / Post-Op Recovery",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.medicine_name.trim()) {
      toast.error("Please enter medicine name");
      return;
    }

    setLoading(true);
    try {
      const fullInstructions = `${form.frequency}. ${form.instructions} [Diagnosis: ${form.diagnosis}]`;
      await patientsService.addPrescription(patient.id, {
        medicine_name: form.medicine_name,
        dosage: form.dosage,
        duration: form.duration,
        instructions: fullInstructions,
      });

      toast.success("E-Prescription generated & dispatched to pharmacy");
      setIsOpen(false);
      setForm({
        medicine_name: "",
        dosage: "500mg",
        frequency: "1-0-1 (Twice Daily)",
        duration: "5 Days",
        instructions: "Take orally with water after meals.",
        diagnosis: "General recovery",
      });
      onSuccess?.();
    } catch (err: any) {
      toast.error(err.message || "Failed to issue prescription");
    } finally {
      setLoading(false);
    }
  };

  const printPrescription = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Rx Prescription - ${patient?.name || "Patient"}</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #1e293b; }
          .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0284c7; padding-bottom: 20px; }
          .hosp-name { font-size: 26px; font-weight: 900; color: #0284c7; }
          .hosp-sub { font-size: 13px; color: #64748b; margin-top: 4px; }
          .doc-info { text-align: right; font-size: 14px; }
          .patient-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; margin: 25px 0; display: grid; grid-template-columns: 2fr 1fr 1fr; }
          .rx-symbol { font-size: 42px; font-weight: 900; font-family: serif; color: #0284c7; margin-bottom: 10px; }
          .rx-item { border-left: 4px solid #0284c7; padding: 12px 18px; background: #fff; border-radius: 6px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); margin-bottom: 15px; }
          .med-name { font-size: 18px; font-weight: 800; color: #0f172a; }
          .med-meta { font-size: 13px; color: #475569; margin-top: 4px; }
          .signature-box { margin-top: 80px; display: flex; justify-content: flex-end; }
          .sig-line { border-top: 1px solid #94a3b8; width: 220px; text-align: center; font-size: 12px; padding-top: 6px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="hosp-name">OPTICARE VIRTUAL WARD</div>
            <div class="hosp-sub">Smart In-Patient & Remote Telemedicine Care System</div>
          </div>
          <div class="doc-info">
            <strong>${user?.name || "Dr. Attending Physician"}</strong><br>
            Department: ${user?.department || "General Medicine"}<br>
            Date: ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
          </div>
        </div>

        <div class="patient-box">
          <div><strong>Patient:</strong> ${patient?.name || "N/A"}</div>
          <div><strong>Age/Gender:</strong> ${patient?.age || "N/A"} Yrs</div>
          <div><strong>Ward/Bed:</strong> ${patient?.bed || "Virtual Ward"}</div>
        </div>

        <div class="rx-symbol">℞</div>

        <div class="rx-item">
          <div class="med-name">${form.medicine_name || "Prescribed Medication"} (${form.dosage})</div>
          <div class="med-meta"><strong>Frequency:</strong> ${form.frequency} | <strong>Duration:</strong> ${form.duration}</div>
          <div class="med-meta"><strong>Directions:</strong> ${form.instructions}</div>
          <div class="med-meta"><strong>Diagnosis / Indication:</strong> ${form.diagnosis}</div>
        </div>

        <div class="signature-box">
          <div class="sig-line">
            Authorized Medical Officer Signature<br>
            <em>${user?.name || "Medical Practitioner"}</em>
          </div>
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 300);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="bg-brand text-white hover:bg-brand-hover rounded-xl flex items-center gap-1.5 shadow-sm font-semibold">
          <PlusCircle className="h-4 w-4" /> Issue E-Prescription
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[550px] rounded-3xl border-none shadow-2xl bg-white/95 dark:bg-black/95">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2 text-slate-900 dark:text-white">
            <Pill className="h-5 w-5 text-brand" /> New E-Prescription (Rx)
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="p-3 bg-muted/40 rounded-2xl border border-border/50 text-xs flex justify-between items-center">
            <div>
              <span className="font-bold text-slate-800 dark:text-zinc-200">Patient:</span> {patient?.name}
            </div>
            <div>
              <span className="font-bold text-slate-800 dark:text-zinc-200">Ward/Bed:</span> {patient?.bed || "Virtual"}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="med-name" className="text-xs font-bold uppercase tracking-wider">Medicine Name *</Label>
              <Input
                id="med-name"
                required
                placeholder="e.g. Amoxicillin, Ciprofloxacin"
                value={form.medicine_name}
                onChange={(e) => setForm({ ...form, medicine_name: e.target.value })}
                className="rounded-xl h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dosage" className="text-xs font-bold uppercase tracking-wider">Dosage</Label>
              <Input
                id="dosage"
                placeholder="e.g. 500mg, 10ml, 1 Tab"
                value={form.dosage}
                onChange={(e) => setForm({ ...form, dosage: e.target.value })}
                className="rounded-xl h-10"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider">Frequency</Label>
              <Select value={form.frequency} onValueChange={(val) => setForm({ ...form, frequency: val })}>
                <SelectTrigger className="rounded-xl h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1-0-0 (Morning Once)">1-0-0 (Morning Once)</SelectItem>
                  <SelectItem value="1-0-1 (Twice Daily)">1-0-1 (Twice Daily - 12h)</SelectItem>
                  <SelectItem value="1-1-1 (Thrice Daily)">1-1-1 (Thrice Daily - 8h)</SelectItem>
                  <SelectItem value="0-0-1 (Night Only)">0-0-1 (Night Only / Bedtime)</SelectItem>
                  <SelectItem value="SOS / As Needed">SOS / When Needed (PRN)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="duration" className="text-xs font-bold uppercase tracking-wider">Duration</Label>
              <Input
                id="duration"
                placeholder="e.g. 5 Days, 2 Weeks, Ongoing"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                className="rounded-xl h-10"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="diagnosis" className="text-xs font-bold uppercase tracking-wider">Clinical Indication / Diagnosis</Label>
            <Input
              id="diagnosis"
              placeholder="e.g. Hypertension management, Post-surgical prophylaxis"
              value={form.diagnosis}
              onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
              className="rounded-xl h-10"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="instructions" className="text-xs font-bold uppercase tracking-wider">Specific Administration Instructions</Label>
            <Textarea
              id="instructions"
              placeholder="e.g. Take immediately after meals. Avoid dairy products within 2 hours."
              value={form.instructions}
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              className="rounded-xl min-h-[60px]"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={printPrescription}
              className="rounded-xl flex-1 h-11 border-border font-semibold flex items-center justify-center gap-1.5"
            >
              <Printer className="h-4 w-4" /> Print / Export Rx
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="rounded-xl flex-1 h-11 bg-brand text-white font-bold hover:bg-brand-hover shadow-md flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="h-4 w-4" /> {loading ? "Dispatched..." : "Submit Prescription"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default PrescriptionDialog;
