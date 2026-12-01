import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import {
  Users,
  ShieldCheck,
  Building2,
  Bed,
  UserPlus,
  RefreshCw,
  AlertTriangle,
  Stethoscope,
  HeartPulse,
  Plus
} from "lucide-react";
import { buildApiUrl } from "@/services/config";

export const AdminDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [beds, setBeds] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // New staff dialog
  const [isStaffOpen, setIsStaffOpen] = useState(false);
  const [staffForm, setStaffForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "doctor",
    department: "Cardiology",
    phone: "",
  });
  const [isCreatingStaff, setIsCreatingStaff] = useState(false);

  // New bed dialog
  const [isBedOpen, setIsBedOpen] = useState(false);
  const [bedForm, setBedForm] = useState({ bed_number: "", ward_name: "General Ward" });
  const [isCreatingBed, setIsCreatingBed] = useState(false);

  const fetchAdminData = async () => {
    setIsLoading(true);
    const token = localStorage.getItem("vw_auth_token");
    const headers = { Authorization: `Bearer ${token}` };

    try {
      // 1. Stats
      const resStats = await fetch(buildApiUrl("/admin/stats"), { headers });
      if (resStats.ok) setStats(await resStats.json());

      // 2. Users
      const resUsers = await fetch(buildApiUrl("/admin/users"), { headers });
      if (resUsers.ok) setUsers(await resUsers.json());

      // 3. Beds
      const resBeds = await fetch(buildApiUrl("/admin/beds"), { headers });
      if (resBeds.ok) setBeds(await resBeds.json());
    } catch (err: any) {
      console.error("Admin data fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingStaff(true);
    const token = localStorage.getItem("vw_auth_token");

    try {
      const res = await fetch(buildApiUrl("/admin/users"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(staffForm),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.detail || "Failed to create user");
      }

      toast.success(`${staffForm.role.toUpperCase()} account created successfully`);
      setIsStaffOpen(false);
      setStaffForm({
        full_name: "",
        email: "",
        password: "",
        role: "doctor",
        department: "Cardiology",
        phone: "",
      });
      fetchAdminData();
    } catch (err: any) {
      toast.error(err.message || "Failed to create staff member");
    } finally {
      setIsCreatingStaff(false);
    }
  };

  const handleAddBed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bedForm.bed_number) return;
    setIsCreatingBed(true);
    const token = localStorage.getItem("vw_auth_token");

    try {
      const res = await fetch(buildApiUrl("/admin/beds"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(bedForm),
      });

      if (!res.ok) throw new Error("Failed to add bed");

      toast.success(`Bed ${bedForm.bed_number} registered`);
      setIsBedOpen(false);
      setBedForm({ bed_number: "", ward_name: "General Ward" });
      fetchAdminData();
    } catch (err: any) {
      toast.error(err.message || "Failed to add bed");
    } finally {
      setIsCreatingBed(false);
    }
  };

  const handleToggleStatus = async (userId: string, currentStatus: boolean) => {
    const token = localStorage.getItem("vw_auth_token");
    try {
      const res = await fetch(buildApiUrl(`/admin/users/${userId}/status`), {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_active: !currentStatus }),
      });

      if (!res.ok) throw new Error("Failed to update status");

      toast.success(`User status updated to ${!currentStatus ? "Active" : "Disabled"}`);
      fetchAdminData();
    } catch (err: any) {
      toast.error(err.message || "Status update failed");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-black p-4 sm:p-8 pt-20">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white dark:bg-zinc-950 border border-slate-200/60 dark:border-zinc-800 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
                Hospital Command Center
              </span>
              <span className="text-xs text-muted-foreground">Admin: <strong>{user?.name || "Administrator"}</strong></span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black mt-2 text-slate-900 dark:text-white">
              OptiCare Hospital Administration
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Enterprise management of medical officers, nursing staff, beds, and telemetry systems.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchAdminData}
              disabled={isLoading}
              className="rounded-xl flex items-center gap-1.5"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} /> Refresh Data
            </Button>

            {/* Register Staff Modal */}
            <Dialog open={isStaffOpen} onOpenChange={setIsStaffOpen}>
              <DialogTrigger asChild>
                <Button className="rounded-xl bg-brand text-white font-bold flex items-center gap-1.5 shadow-sm">
                  <UserPlus className="h-4 w-4" /> Add Medical Staff
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md rounded-3xl bg-white dark:bg-zinc-950 p-6">
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold flex items-center gap-2">
                    <UserPlus className="h-5 w-5 text-brand" /> Provision Staff Account
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateStaff} className="space-y-3.5 mt-2">
                  <div className="space-y-1">
                    <Label htmlFor="s-name">Full Name *</Label>
                    <Input
                      id="s-name"
                      required
                      placeholder="e.g. Dr. Robert Chen"
                      value={staffForm.full_name}
                      onChange={(e) => setStaffForm({ ...staffForm, full_name: e.target.value })}
                      className="rounded-xl"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="s-email">Email Address *</Label>
                    <Input
                      id="s-email"
                      type="email"
                      required
                      placeholder="doctor@hospital.com"
                      value={staffForm.email}
                      onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                      className="rounded-xl"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="s-pwd">Initial Password *</Label>
                    <Input
                      id="s-pwd"
                      type="password"
                      required
                      minLength={4}
                      value={staffForm.password}
                      onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                      className="rounded-xl"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label>Role *</Label>
                      <Select value={staffForm.role} onValueChange={(val) => setStaffForm({ ...staffForm, role: val })}>
                        <SelectTrigger className="rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="doctor">Doctor / Physician</SelectItem>
                          <SelectItem value="nurse">Nurse / Ward Staff</SelectItem>
                          <SelectItem value="admin">System Administrator</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label>Department</Label>
                      <Select value={staffForm.department} onValueChange={(val) => setStaffForm({ ...staffForm, department: val })}>
                        <SelectTrigger className="rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Cardiology">Cardiology</SelectItem>
                          <SelectItem value="Neurology">Neurology</SelectItem>
                          <SelectItem value="Orthopedics">Orthopedics</SelectItem>
                          <SelectItem value="General">General Medicine</SelectItem>
                          <SelectItem value="ICU">Intensive Care (ICU)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <Button type="submit" disabled={isCreatingStaff} className="w-full rounded-xl bg-brand text-white font-bold h-11 mt-2">
                    {isCreatingStaff ? "Provisioning..." : "Create Account"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* KPI Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-5 rounded-3xl border border-slate-200/60 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted-foreground uppercase">Medical Officers</span>
              <span className="p-2 rounded-xl bg-sky-50 text-sky-600"><Stethoscope className="h-4 w-4" /></span>
            </div>
            <div className="text-3xl font-black mt-2">{stats?.total_doctors ?? 0}</div>
            <span className="text-[11px] text-muted-foreground font-medium">Active practicing doctors</span>
          </Card>

          <Card className="p-5 rounded-3xl border border-slate-200/60 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted-foreground uppercase">Nursing Staff</span>
              <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600"><HeartPulse className="h-4 w-4" /></span>
            </div>
            <div className="text-3xl font-black mt-2">{stats?.total_nurses ?? 0}</div>
            <span className="text-[11px] text-muted-foreground font-medium">Assigned to active wards</span>
          </Card>

          <Card className="p-5 rounded-3xl border border-slate-200/60 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted-foreground uppercase">Bed Capacity</span>
              <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600"><Bed className="h-4 w-4" /></span>
            </div>
            <div className="text-3xl font-black mt-2">
              {stats?.occupied_beds ?? 0} / {stats?.total_beds ?? 0}
            </div>
            <span className="text-[11px] text-emerald-600 font-bold">
              {stats?.available_beds ?? 0} Vacant beds available
            </span>
          </Card>

          <Card className="p-5 rounded-3xl border border-slate-200/60 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted-foreground uppercase">Active Alerts</span>
              <span className="p-2 rounded-xl bg-rose-50 text-rose-600"><AlertTriangle className="h-4 w-4" /></span>
            </div>
            <div className="text-3xl font-black mt-2 text-rose-600">{stats?.active_alerts ?? 0}</div>
            <span className="text-[11px] text-rose-600 font-semibold">Triage attention required</span>
          </Card>
        </div>

        {/* Management Tabs */}
        <Tabs defaultValue="users" className="w-full">
          <TabsList className="bg-white dark:bg-zinc-900 border p-1 rounded-2xl border-slate-200 dark:border-zinc-800 mb-6">
            <TabsTrigger value="users" className="rounded-xl font-bold text-xs">
              Staff & Users Directory ({users.length})
            </TabsTrigger>
            <TabsTrigger value="beds" className="rounded-xl font-bold text-xs">
              Beds & Ward Layout ({beds.length})
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: Users Directory */}
          <TabsContent value="users" className="mt-0">
            <Card className="rounded-3xl border border-slate-200/60 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 dark:bg-zinc-900/50 text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b">
                    <tr>
                      <th className="p-4 pl-6">Name</th>
                      <th className="p-4">Email</th>
                      <th className="p-4">Role</th>
                      <th className="p-4">Department</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 pr-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-900/30">
                        <td className="p-4 pl-6 font-bold text-slate-900 dark:text-white">{u.name}</td>
                        <td className="p-4 text-slate-500 font-mono text-xs">{u.email}</td>
                        <td className="p-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                              u.role === "doctor"
                                ? "bg-sky-100 text-sky-800"
                                : u.role === "nurse"
                                ? "bg-indigo-100 text-indigo-800"
                                : u.role === "admin"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="p-4 text-slate-600 dark:text-zinc-300">{u.department}</td>
                        <td className="p-4">
                          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${u.is_active ? "text-emerald-600" : "text-rose-600"}`}>
                            <span className={`h-2 w-2 rounded-full ${u.is_active ? "bg-emerald-500" : "bg-rose-500"}`} />
                            {u.is_active ? "Active" : "Disabled"}
                          </span>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleToggleStatus(u.id, u.is_active)}
                            className="rounded-xl text-xs font-semibold"
                          >
                            {u.is_active ? "Disable" : "Enable"}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>

          {/* Tab 2: Beds & Ward Layout */}
          <TabsContent value="beds" className="mt-0 space-y-4">
            <div className="flex justify-end">
              <Dialog open={isBedOpen} onOpenChange={setIsBedOpen}>
                <DialogTrigger asChild>
                  <Button className="rounded-xl bg-brand text-white font-bold flex items-center gap-1.5 shadow-sm">
                    <Plus className="h-4 w-4" /> Add Ward Bed
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md rounded-3xl bg-white dark:bg-zinc-950 p-6">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-bold flex items-center gap-2">
                      <Bed className="h-5 w-5 text-brand" /> Register Hospital Bed
                    </DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleAddBed} className="space-y-4 mt-2">
                    <div className="space-y-1">
                      <Label htmlFor="b-no">Bed Number / Code *</Label>
                      <Input
                        id="b-no"
                        required
                        placeholder="e.g. Bed-205, ICU-Bed-02"
                        value={bedForm.bed_number}
                        onChange={(e) => setBedForm({ ...bedForm, bed_number: e.target.value })}
                        className="rounded-xl"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Ward Name</Label>
                      <Select value={bedForm.ward_name} onValueChange={(val) => setBedForm({ ...bedForm, ward_name: val })}>
                        <SelectTrigger className="rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="General Ward">General Ward</SelectItem>
                          <SelectItem value="Cardiology Ward">Cardiology Ward</SelectItem>
                          <SelectItem value="Neurology Ward">Neurology Ward</SelectItem>
                          <SelectItem value="ICU Ward">Intensive Care (ICU)</SelectItem>
                          <SelectItem value="Virtual Ward">Virtual At-Home Ward</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button type="submit" disabled={isCreatingBed} className="w-full rounded-xl bg-brand text-white font-bold h-11 mt-2">
                      {isCreatingBed ? "Adding..." : "Add Bed"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {beds.map((b) => (
                <Card key={b.id} className="p-4 rounded-2xl border border-slate-200/60 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-center">
                  <Bed className={`h-6 w-6 mx-auto mb-1 ${b.is_occupied ? "text-rose-500" : "text-emerald-500"}`} />
                  <div className="font-extrabold text-sm">{b.bed_number}</div>
                  <div className="text-[10px] text-muted-foreground">{b.ward_name}</div>
                  <span className={`inline-block mt-2 px-2 py-0.5 rounded-full text-[9px] font-bold ${b.is_occupied ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`}>
                    {b.is_occupied ? "Occupied" : "Available"}
                  </span>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;
