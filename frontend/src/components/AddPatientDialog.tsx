import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { patientsService } from "@/services/patientsService";
import { apiFetch } from "@/services/api";
import { toast } from "sonner";
import { PlusCircle, UserPlus, HeartPulse } from "lucide-react";

interface AvailableBed {
  id: string;
  bed_number: string;
  ward_name: string;
}

interface AddPatientDialogProps {
  onSuccess: () => void;
}

const AddPatientDialog: React.FC<AddPatientDialogProps> = ({ onSuccess }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [availableBeds, setAvailableBeds] = useState<AvailableBed[]>([]);

  useEffect(() => {
    if (isOpen) {
      apiFetch<AvailableBed[]>("/patients/beds/available")
        .then(setAvailableBeds)
        .catch(() => setAvailableBeds([]));
    }
  }, [isOpen]);

  const [formData, setFormData] = useState({
    name: "",
    age: "",
    department: "Cardiology",
    clinicalStatus: "Stable",
    bed: "",
    bpm: "",
    temp: "",
    spo2: "",
    medicalHistory: "",
    subscriptionExpiry: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.age) {
      toast.error("Please enter patient name and age");
      return;
    }

    setLoading(true);
    try {
      await patientsService.addPatient({
        ...formData,
        age: parseInt(formData.age, 10),
      });
      toast.success("Patient registered successfully");
      setIsOpen(false);
      resetForm();
      onSuccess();
    } catch (error: any) {
      toast.error(error.message || "Failed to add patient");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      age: "",
      department: "Cardiology",
      clinicalStatus: "Stable",
      bed: "",
      bpm: "",
      temp: "",
      spo2: "",
      medicalHistory: "",
      subscriptionExpiry: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="shadow-elegant flex items-center gap-2">
          <PlusCircle className="h-4 w-4" /> Add New Patient
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto rounded-3xl border-none shadow-2xl backdrop-blur-xl bg-white/95 dark:bg-black/95">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" /> Register Patient (Virtual Ward)
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name *</Label>
              <Input
                id="name"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. John Doe"
                className="rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="age">Age *</Label>
              <Input
                id="age"
                type="number"
                required
                value={formData.age}
                onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                placeholder="e.g. 45"
                className="rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="department">Department</Label>
              <Select
                value={formData.department}
                onValueChange={(val) => setFormData({ ...formData, department: val })}
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Select dept" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cardiology">Cardiology</SelectItem>
                  <SelectItem value="Neurology">Neurology</SelectItem>
                  <SelectItem value="Orthopedics">Orthopedics</SelectItem>
                  <SelectItem value="General">General Medicine</SelectItem>
                  <SelectItem value="Pediatrics">Pediatrics</SelectItem>
                  <SelectItem value="ICU">Intensive Care Unit (ICU)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Clinical Status</Label>
              <Select
                value={formData.clinicalStatus}
                onValueChange={(val) => setFormData({ ...formData, clinicalStatus: val })}
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Stable">Stable</SelectItem>
                  <SelectItem value="Observation">Observation</SelectItem>
                  <SelectItem value="Critical">Critical</SelectItem>
                  <SelectItem value="Discharged">Discharged</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="bed">Assigned Bed / Room</Label>
            <Select
              value={formData.bed || "Unassigned"}
              onValueChange={(val) => setFormData({ ...formData, bed: val })}
            >
              <SelectTrigger id="bed" className="rounded-xl">
                <SelectValue placeholder="Select an available bed" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Unassigned">Virtual Ward / Unassigned</SelectItem>
                {availableBeds.map((b) => (
                  <SelectItem key={b.id} value={b.bed_number}>
                    {b.bed_number} — {b.ward_name} (Available)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Initial Vitals Section */}
          <div className="p-3 rounded-2xl bg-muted/40 border border-border/50 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase tracking-wider">
              <HeartPulse className="h-4 w-4 text-rose-500" /> Initial Vitals
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="bpm" className="text-xs">Heart Rate (BPM)</Label>
                <Input
                  id="bpm"
                  value={formData.bpm}
                  onChange={(e) => setFormData({ ...formData, bpm: e.target.value })}
                  placeholder="e.g. 78"
                  className="rounded-xl h-9 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="temp" className="text-xs">Temp (°F)</Label>
                <Input
                  id="temp"
                  value={formData.temp}
                  onChange={(e) => setFormData({ ...formData, temp: e.target.value })}
                  placeholder="e.g. 98.6"
                  className="rounded-xl h-9 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="spo2" className="text-xs">SpO2 (%)</Label>
                <Input
                  id="spo2"
                  value={formData.spo2}
                  onChange={(e) => setFormData({ ...formData, spo2: e.target.value })}
                  placeholder="e.g. 98"
                  className="rounded-xl h-9 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="medicalHistory">Medical History / Clinical Notes</Label>
            <Textarea
              id="medicalHistory"
              value={formData.medicalHistory}
              onChange={(e) => setFormData({ ...formData, medicalHistory: e.target.value })}
              placeholder="Past illnesses, allergies, chronic conditions, admission reasons..."
              className="rounded-xl min-h-[70px]"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="expiry">Virtual Ward Admission Expiry</Label>
            <Input
              id="expiry"
              type="date"
              required
              value={formData.subscriptionExpiry}
              onChange={(e) => setFormData({ ...formData, subscriptionExpiry: e.target.value })}
              className="rounded-xl"
            />
          </div>

          <Button type="submit" className="w-full h-11 text-base font-bold rounded-xl mt-3" disabled={loading}>
            {loading ? "Registering Patient..." : "Register Patient"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddPatientDialog;
