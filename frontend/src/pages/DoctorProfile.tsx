import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/services/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    User, Mail, Phone, Briefcase, Calendar,
    Edit3, Save, X, CheckCircle, Building2, Stethoscope,
    Sun, Moon, Sunset, PhoneCall, Clock, Video,
    FileText, AlertCircle, CheckCircle2, CalendarCheck,
    CalendarDays, ChevronLeft, ChevronRight, Bell,
    Plus, Trash2, MapPin, Award, ShieldCheck
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import ChangePasswordCard from "@/components/ChangePasswordCard";

/* ─── Sub-components (Hoisted) ─── */
function Skeleton() {
    return <div className="h-14 rounded-2xl bg-muted/60 animate-pulse" />;
}

function EmptyDay({ icon: Icon, text }: { icon: React.ElementType; text: string }) {
    return (
        <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 rounded-2xl border border-dashed border-border/60 bg-muted/10 text-muted-foreground/60 transition-colors hover:bg-muted/20">
            <Icon className="h-8 w-8 stroke-[1.5]" />
            <span className="text-sm font-medium tracking-tight">{text}</span>
        </div>
    );
}

/* ─── Types ─── */
interface DoctorProfile {
    id: string;
    full_name: string;
    email: string;
    role: string;
    phone: string;
    age: number;
    department: string;
    avatar_url: string;
    hospital_id: string;
    is_active: boolean;
    created_at: string;
}
interface Shift {
    id: string;
    shift_date: string;
    start_time: string;
    end_time: string;
    shift_type: "morning" | "evening" | "night" | "on-call";
}
interface Appointment {
    id: string;
    appointment_time: string;
    status: "scheduled" | "completed" | "cancelled" | "emergency";
    meeting_link: string | null;
    notes: string | null;
    patient_name: string;
    patient_age: number;
}

/* ─── Config ─── */
const AVATAR_GRADIENTS = [
    "from-indigo-600 to-violet-700",
    "from-blue-600 to-cyan-700",
    "from-emerald-600 to-teal-700",
    "from-rose-600 to-pink-700",
    "from-amber-600 to-orange-700",
];

const SHIFT_CFG: Record<string, { icon: React.ElementType; label: string; gradient: string; badge: string }> = {
    morning: { icon: Sun, label: "Morning", gradient: "from-amber-400 to-orange-500", badge: "text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-900/30 border-amber-200/50" },
    evening: { icon: Sunset, label: "Evening", gradient: "from-orange-400 to-rose-500", badge: "text-orange-700 bg-orange-50 dark:text-orange-300 dark:bg-orange-900/30 border-orange-200/50" },
    night: { icon: Moon, label: "Night", gradient: "from-indigo-500 to-violet-600", badge: "text-indigo-700 bg-indigo-50 dark:text-indigo-300 dark:bg-indigo-900/30 border-indigo-200/50" },
    "on-call": { icon: PhoneCall, label: "On-Call", gradient: "from-rose-500 to-pink-600", badge: "text-rose-700 bg-rose-50 dark:text-rose-300 dark:bg-rose-900/30 border-rose-200/50" },
};

const APPT_CFG: Record<string, { label: string; cls: string; icon: React.ElementType }> = {
    scheduled: { label: "Scheduled", cls: "text-sky-700 bg-sky-50 dark:text-sky-300 dark:bg-sky-900/30 border-sky-200/50", icon: CalendarCheck },
    completed: { label: "Completed", cls: "text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-900/30 border-emerald-200/50", icon: CheckCircle2 },
    cancelled: { label: "Cancelled", cls: "text-zinc-500 bg-zinc-50 dark:text-zinc-400 dark:bg-zinc-800 border-zinc-200/50", icon: AlertCircle },
    emergency: { label: "Emergency", cls: "text-red-700 bg-red-50 dark:text-red-300 dark:bg-red-900/30 border-red-200/50", icon: Bell },
};
// Fallback for missing status
const GET_CFG = (status?: string) => APPT_CFG[String(status).toLowerCase()] || APPT_CFG.scheduled;

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const toYMD = (d: Date) => d.toISOString().slice(0, 10);

/* ─── Helpers ─── */
const fmtDate = (iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) => {
    try {
        const d = new Date(iso);
        if (isNaN(d.getTime())) return "—";
        return d.toLocaleDateString("en-PK", opts);
    } catch { return "—"; }
};
const fmtTime = (iso: string) => {
    try {
        const d = new Date(iso);
        if (isNaN(d.getTime())) return "—";
        return d.toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit" });
    } catch { return "—"; }
};

/* ═══════════════════════ ERROR BOUNDARY ═══════════════════════ */
class ProfileErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; message: string }> {
    constructor(props: any) {
        super(props);
        this.state = { hasError: false, message: "" };
    }
    static getDerivedStateFromError(error: any) {
        return { hasError: true, message: String(error?.message || error) };
    }
    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-background p-6 text-center">
                    <div className="max-w-md space-y-4">
                        <div className="mx-auto h-16 w-16 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-500">
                            <AlertCircle className="h-8 w-8" />
                        </div>
                        <h2 className="text-2xl font-bold tracking-tight">Something went wrong</h2>
                        <p className="text-muted-foreground text-sm">{this.state.message}</p>
                        <Button onClick={() => window.location.reload()} className="bg-brand">
                            Refresh Page
                        </Button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}

/* ═══════════════════════ MAIN PAGE ═══════════════════════ */
const DoctorProfile = () => {
    const { user } = useAuth();
    const { toast } = useToast();

    /* Profile state */
    const [profile, setProfile] = useState<DoctorProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({ full_name: "", phone: "", age: "", department: "" });

    /* Schedule state */
    const [shifts, setShifts] = useState<Shift[]>([]);
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loadingS, setLoadingS] = useState(true);
    const [loadingA, setLoadingA] = useState(true);

    /* Add Shift form state */
    const [showAddShift, setShowAddShift] = useState(false);
    const [addingShift, setAddingShift] = useState(false);
    const [shiftForm, setShiftForm] = useState({
        shift_date: toYMD(new Date()),
        start_time: "08:00",
        end_time: "16:00",
        shift_type: "morning" as "morning" | "evening" | "night" | "on-call",
    });

    /* Calendar state */
    const today = new Date();
    const [calDate, setCalDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
    const [selectedDay, setSelectedDay] = useState(toYMD(today));

    /* Fetch everything */
    useEffect(() => {
        apiFetch<DoctorProfile>("/profile")
            .then(d => {
                const data = Array.isArray(d) ? d[0] : d;
                if (!data) return;
                setProfile(data);
                setForm({
                    full_name: data.full_name || "",
                    phone: data.phone || "",
                    age: data.age?.toString() || "",
                    department: data.department || ""
                });
            })
            .catch(() => toast({ title: "Error", description: "Could not load profile.", variant: "destructive" }))
            .finally(() => setLoading(false));

        apiFetch<Shift[]>("/schedule/shifts")
            .then(d => setShifts(Array.isArray(d) ? d : []))
            .catch(() => setShifts([]))
            .finally(() => setLoadingS(false));

        apiFetch<Appointment[]>("/schedule/appointments")
            .then(d => setAppointments(Array.isArray(d) ? d : []))
            .catch(() => setAppointments([]))
            .finally(() => setLoadingA(false));
    }, []);

    const handleSave = async () => {
        setSaving(true);
        try {
            await apiFetch("/profile", {
                method: "PATCH",
                body: JSON.stringify({ full_name: form.full_name, phone: form.phone || null, age: form.age ? parseInt(form.age) : null, department: form.department || null }),
            });
            toast({ title: "✅ Saved", description: "Your profile has been updated." });
            setEditing(false);
            apiFetch<DoctorProfile>("/profile").then(setProfile);
        } catch { toast({ title: "Error", description: "Update failed.", variant: "destructive" }); }
        finally { setSaving(false); }
    };

    const handleAddShift = async () => {
        if (!shiftForm.shift_date || !shiftForm.start_time || !shiftForm.end_time) {
            toast({ title: "Missing fields", description: "Please fill in date and times.", variant: "destructive" });
            return;
        }
        setAddingShift(true);
        try {
            await apiFetch("/schedule/shifts", {
                method: "POST",
                body: JSON.stringify(shiftForm),
            });
            toast({ title: "✅ Shift Added", description: `Shift saved for ${shiftForm.shift_date}` });
            setShowAddShift(false);
            // Re-fetch shifts
            const updated = await apiFetch<Shift[]>("/schedule/shifts");
            setShifts(updated);
        } catch {
            toast({ title: "Error", description: "Could not add shift. Try again.", variant: "destructive" });
        } finally { setAddingShift(false); }
    };

    const handleDeleteShift = async (shiftId: string) => {
        try {
            await apiFetch(`/schedule/shifts/${shiftId}`, { method: "DELETE" });
            setShifts(prev => prev.filter(s => s.id !== shiftId));
            toast({ title: "Shift removed" });
        } catch {
            toast({ title: "Error", description: "Could not delete shift.", variant: "destructive" });
        }
    };

    /* Calendar computed */
    const shiftDates = new Set((shifts || []).map(s => String(s.shift_date || "").slice(0, 10)));
    const apptDates = new Set((appointments || []).map(a => String(a.appointment_time || "").slice(0, 10)));
    const year = calDate.getFullYear() || today.getFullYear(), month = calDate.getMonth() || today.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const calCells = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth || 30 }, (_, i) => i + 1)];
    const dayShifts = (shifts || []).filter(s => String(s.shift_date || "").slice(0, 10) === selectedDay);
    const dayAppts = (appointments || []).filter(a => String(a.appointment_time || "").slice(0, 10) === selectedDay);
    const upcoming = (appointments || []).filter(a => {
        const s = String(a.status || "").toLowerCase();
        return s === "scheduled" || s === "emergency";
    });

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-background">
            <div className="flex flex-col items-center gap-4">
                <div className="h-12 w-12 rounded-full border-4 border-brand border-t-transparent animate-spin" />
                <p className="text-sm font-medium text-muted-foreground animate-pulse">Initializing Dashboard...</p>
            </div>
        </div>
    );

    if (!profile) return (
        <div className="min-h-screen flex items-center justify-center bg-background p-6 text-center">
            <div className="max-w-md space-y-4">
                <div className="mx-auto h-16 w-16 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-500">
                    <AlertCircle className="h-8 w-8" />
                </div>
                <h2 className="text-2xl font-bold tracking-tight">Oops! Profile not found</h2>
                <p className="text-muted-foreground">We couldn't retrieve your profile data. This might be a temporary connection issue.</p>
                <Button onClick={() => window.location.reload()} className="bg-brand">
                    Try Refreshing Page
                </Button>
            </div>
        </div>
    );

    const name = profile?.full_name || "Doctor";
    const initials = String(name).split(" ").map(n => n[0] || "").join("").toUpperCase().slice(0, 2) || "DR";
    const avatarGrad = AVATAR_GRADIENTS[(String(name).charCodeAt(0) || 0) % AVATAR_GRADIENTS.length];
    const joinDate = profile?.created_at ? fmtDate(profile.created_at, { year: "numeric", month: "long", day: "numeric" }) : "N/A";

    return (
        <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 py-10 px-4 sm:px-6 transition-colors duration-500">
            <div className="max-w-7xl mx-auto space-y-10">

                {/* ══ HEADER / HERO SECTION ══ */}
                <div className="relative overflow-hidden rounded-[2.5rem] bg-white dark:bg-slate-900 shadow-[0_20px_50px_rgba(0,0,0,0.04)] border border-slate-200/60 dark:border-slate-800/60">
                    {/* Brand Pattern Background */}
                    <div className="absolute top-0 left-0 w-full h-48 bg-gradient-to-br from-brand via-brand/90 to-brand-glow">
                        <div className="absolute inset-0 opacity-[0.08]" style={{
                            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2v-4h4v-2h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2v-4h4v-2H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                        }} />
                        <div className="absolute inset-0 bg-gradient-to-t from-white/10 to-transparent" />
                    </div>

                    <div className="relative pt-24 px-8 pb-10">
                        <div className="flex flex-col md:flex-row gap-8 items-end md:items-center">
                            {/* Profile Image with Ring */}
                            <div className="relative group -mt-12 md:-mt-0">
                                <div className="absolute -inset-1 rounded-[2.25rem] bg-gradient-to-br from-brand/20 to-brand-glow/20 blur-xl group-hover:blur-2xl transition-all opacity-0 group-hover:opacity-100" />
                                <Avatar className="h-40 w-40 rounded-[2rem] border-[6px] border-white dark:border-slate-900 shadow-2xl transition-all duration-500 group-hover:scale-[1.03] group-hover:rotate-1 relative z-10">
                                    <AvatarImage src={profile.avatar_url} className="object-cover" />
                                    <AvatarFallback className={cn("bg-gradient-to-br text-5xl font-black text-white", avatarGrad)}>
                                        {initials}
                                    </AvatarFallback>
                                </Avatar>
                                {profile.is_active && (
                                    <div className="absolute bottom-2 right-2 z-20 bg-emerald-500 text-white p-2 rounded-2xl border-4 border-white dark:border-slate-900 shadow-xl flex items-center gap-1.5 animate-in zoom-in duration-700">
                                        <div className="h-2 w-2 rounded-full bg-white animate-pulse" />
                                    </div>
                                )}
                            </div>

                            <div className="flex-1 space-y-4 pt-4">
                                <div className="flex flex-wrap items-center gap-4">
                                    <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">{profile.full_name}</h1>
                                    <Badge variant="secondary" className="bg-brand/10 text-brand border-brand/20 py-1.5 px-4 rounded-full font-bold text-xs tracking-wide">
                                        ID: {profile.id ? String(profile.id).slice(-8).toUpperCase() : "N/A"}
                                    </Badge>
                                </div>

                                <div className="flex flex-wrap gap-y-3 gap-x-8 text-slate-500 dark:text-slate-400">
                                    <div className="flex items-center gap-2.5 group transition-colors hover:text-brand">
                                        <div className="p-2 rounded-xl bg-brand/5 group-hover:bg-brand/10 transition-colors">
                                            <Stethoscope className="h-4.5 w-4.5 text-brand" />
                                        </div>
                                        <span className="text-sm font-semibold tracking-tight">{profile.department || "Medical Professional"}</span>
                                    </div>
                                    <div className="flex items-center gap-2.5 group transition-colors hover:text-brand">
                                        <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 group-hover:bg-brand/10 transition-colors">
                                            <MapPin className="h-4.5 w-4.5" />
                                        </div>
                                        <span className="text-sm font-semibold tracking-tight">Virtual Ward Unit A</span>
                                    </div>
                                    <div className="flex items-center gap-2.5 group">
                                        <div className="p-2 rounded-xl bg-emerald-500/10">
                                            <ShieldCheck className="h-4.5 w-4.5 text-emerald-500" />
                                        </div>
                                        <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">Verified Practitioner</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-4 pt-4 md:pt-0">
                                <Button
                                    onClick={() => setEditing(!editing)}
                                    variant={editing ? "outline" : "default"}
                                    className={cn(
                                        "h-12 px-6 rounded-2xl gap-2 font-bold transition-all shadow-lg active:scale-95",
                                        !editing ? "bg-brand hover:bg-brand/90 hover:shadow-brand/20" : "hover:bg-slate-100 dark:hover:bg-slate-800"
                                    )}
                                >
                                    {editing ? <><X className="h-5 w-5" /> Cancel</> : <><Edit3 className="h-5 w-5" /> Edit Profile</>}
                                </Button>
                            </div>
                        </div>

                        <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4">
                            {[
                                { icon: Mail, label: "Email Address", value: profile.email, color: "text-blue-500", bg: "bg-blue-50/50 dark:bg-blue-900/10" },
                                { icon: Phone, label: "Contact Phone", value: profile.phone || "+92 — — —", color: "text-emerald-500", bg: "bg-emerald-50/50 dark:bg-emerald-900/10" },
                                { icon: Calendar, label: "Active Since", value: joinDate, color: "text-orange-500", bg: "bg-orange-50/50 dark:bg-orange-900/10" },
                                { icon: Award, label: "Specialization", value: profile.role || "Senior Doctor", color: "text-violet-500", bg: "bg-violet-50/50 dark:bg-violet-900/10" },
                            ].map(({ icon: Icon, label, value, color, bg }) => (
                                <div key={label} className={cn("p-5 rounded-[1.75rem] border border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-800/30 group hover:border-brand/40 hover:bg-white dark:hover:bg-slate-800 transition-all duration-300")}>
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className={cn("p-2 rounded-xl", bg)}>
                                            <Icon className={cn("h-4 w-4 transition-transform group-hover:scale-110", color)} />
                                        </div>
                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">{label}</span>
                                    </div>
                                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate pl-1">{value}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* ══ EDIT FORM (conditional) ══ */}
                {editing && (
                    <Card className="shadow-[0_20px_50px_rgba(0,0,0,0.06)] border border-brand/20 dark:bg-slate-900/50 backdrop-blur-xl animate-in slide-in-from-top-4 duration-500 rounded-[2rem] overflow-hidden">
                        <CardHeader className="pb-4 bg-brand/[0.03] border-b border-brand/10">
                            <CardTitle className="text-lg font-bold flex items-center gap-2.5">
                                <div className="p-2 rounded-xl bg-brand text-white shadow-brand/20 shadow-lg">
                                    <Edit3 className="h-5 w-5" />
                                </div>
                                <span className="tracking-tight">Personal Information Details</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-8 space-y-6">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold uppercase tracking-wider text-slate-400 pl-1">Full Professional Name</Label>
                                    <Input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} className="h-12 rounded-xl border-slate-200 dark:border-slate-800 bg-white/50 focus:ring-brand" />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold uppercase tracking-wider text-slate-400 pl-1">Contact Phone Number</Label>
                                    <Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="h-12 rounded-xl border-slate-200 dark:border-slate-800 bg-white/50 focus:ring-brand" />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold uppercase tracking-wider text-slate-400 pl-1">Current Age</Label>
                                    <Input type="number" value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} className="h-12 rounded-xl border-slate-200 dark:border-slate-800 bg-white/50 focus:ring-brand" />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold uppercase tracking-wider text-slate-400 pl-1">Medical Specialization</Label>
                                    <Input value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} className="h-12 rounded-xl border-slate-200 dark:border-slate-800 bg-white/50 focus:ring-brand" />
                                </div>
                            </div>
                            <div className="flex justify-end gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                                <Button variant="ghost" onClick={() => setEditing(false)} className="h-12 px-6 rounded-xl font-bold">Cancel</Button>
                                <Button onClick={handleSave} disabled={saving} className="h-12 px-8 rounded-xl bg-brand hover:bg-brand/90 gap-2 font-bold shadow-lg shadow-brand/20">
                                    {saving ? <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="h-5 w-5" />}
                                    Commit Changes
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* ══ TABBED CONTENT ══ */}
                <Tabs defaultValue="overview" className="w-full">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mb-8">
                        <TabsList className="bg-slate-100 dark:bg-slate-900 p-1.5 rounded-2xl h-14 w-full sm:w-auto shadow-inner">
                            <TabsTrigger value="overview" className="rounded-xl data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:shadow-lg data-[state=active]:text-brand px-8 h-11 text-sm font-bold transition-all">
                                <User className="h-4 w-4 mr-2" /> Overview
                            </TabsTrigger>
                            <TabsTrigger value="schedule" className="rounded-xl data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:shadow-lg data-[state=active]:text-brand px-8 h-11 text-sm font-bold transition-all">
                                <CalendarDays className="h-4 w-4 mr-2" /> Duty Schedule
                            </TabsTrigger>
                        </TabsList>

                        <div className="flex items-center gap-3">
                            <div className="h-10 px-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-2">
                                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest leading-none pt-0.5">Live Dashboard</span>
                            </div>
                        </div>
                    </div>

                    {/* ── OVERVIEW TAB ── */}
                    <TabsContent value="overview" className="mt-0 outline-none animate-in fade-in zoom-in-95 duration-500">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            <Card className="lg:col-span-2 shadow-[0_8px_30px_rgb(0,0,0,0.02)] border-slate-200/60 dark:border-slate-800/60 rounded-[2rem] overflow-hidden bg-white dark:bg-slate-900">
                                <CardHeader className="bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800 px-8 py-6">
                                    <CardTitle className="text-xl font-bold flex items-center gap-3">
                                        <div className="p-2 rounded-xl bg-brand/10 text-brand">
                                            <Award className="h-5 w-5" />
                                        </div>
                                        Professional Credentials
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {[
                                            { label: "Current Designation", value: profile.role, icon: Briefcase, cap: true },
                                            { label: "Assigned Department", value: profile.department || "General Medicine", icon: Stethoscope },
                                            { label: "Primary Unit", value: "Virtual Ward Alpha", icon: Building2 },
                                            { label: "Medical Licensing", value: "Verified Active", icon: ShieldCheck, color: "text-emerald-500" },
                                            { label: "Duty Status", value: profile.is_active ? "On-Duty" : "Off-Duty", icon: CheckCircle, badge: profile.is_active },
                                        ].map(({ label, value, icon: Icon, cap, badge, color }) => (
                                            <div key={label} className="group flex flex-col sm:flex-row sm:items-center justify-between px-8 py-6 transition-all hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                                                <div className="flex items-center gap-4">
                                                    <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 group-hover:bg-brand/5 group-hover:text-brand transition-all">
                                                        <Icon className={cn("h-5 w-5", color || "text-slate-400 group-hover:text-brand")} />
                                                    </div>
                                                    <div className="space-y-0.5">
                                                        <span className="text-[10px] font-black uppercase tracking-[0.1em] text-slate-400">{label}</span>
                                                        <p className={cn("text-base font-bold text-slate-700 dark:text-slate-200", cap && "capitalize")}>{value}</p>
                                                    </div>
                                                </div>
                                                {badge !== undefined && (
                                                    <div className={cn(
                                                        "mt-4 sm:mt-0 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border",
                                                        badge ? "bg-emerald-50/50 text-emerald-600 border-emerald-200/50" : "bg-rose-50/50 text-rose-600 border-rose-200/50"
                                                    )}>
                                                        {value}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>

                            <div className="space-y-8">
                                <Card className="shadow-[0_8px_30px_rgb(0,0,0,0.02)] border-slate-200/60 dark:border-slate-800/60 rounded-[2rem] bg-white dark:bg-slate-900 overflow-hidden">
                                    <CardHeader className="px-8 pt-8 pb-4">
                                        <CardTitle className="text-sm font-black uppercase tracking-[0.2em] text-slate-400">Secure Contact</CardTitle>
                                    </CardHeader>
                                    <CardContent className="px-8 pb-8 space-y-8">
                                        <div className="flex items-start gap-5">
                                            <div className="p-3.5 rounded-2xl bg-blue-50/50 text-blue-600 dark:bg-blue-900/20 shadow-sm border border-blue-100/50 dark:border-blue-900/30">
                                                <Mail className="h-6 w-6" />
                                            </div>
                                            <div className="space-y-1">
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Office Email</p>
                                                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 break-all">{profile.email}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-5">
                                            <div className="p-3.5 rounded-2xl bg-emerald-50/50 text-emerald-600 dark:bg-emerald-900/20 shadow-sm border border-emerald-100/50 dark:border-emerald-900/30">
                                                <Phone className="h-6 w-6" />
                                            </div>
                                            <div className="space-y-1">
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Phone Direct</p>
                                                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{profile.phone || "+92 Not Listed"}</p>
                                            </div>
                                        </div>

                                        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Quick Actions</p>
                                            <Button variant="outline" className="w-full justify-start h-12 rounded-xl text-xs font-bold gap-3 border-slate-200 hover:bg-slate-50 transition-all">
                                                <div className="p-1.5 rounded-lg bg-slate-100"><ShieldCheck className="h-3.5 w-3.5 text-slate-600" /></div>
                                                Account Security Settings
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>

                                <div className="p-8 rounded-[2rem] bg-gradient-to-br from-brand to-brand-glow text-white shadow-xl shadow-brand/20 relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform">
                                        <Award className="h-24 w-24" />
                                    </div>
                                    <h4 className="text-lg font-bold mb-1 relative z-10">SmartPath Pro</h4>
                                    <p className="text-xs text-white/80 font-medium leading-relaxed relative z-10">You are using the professional dashboard tier. All medical records are encrypted.</p>
                                </div>
                            </div>
                        </div>

                        <div className="mt-8">
                            <ChangePasswordCard />
                        </div>
                    </TabsContent>

                    {/* ── SCHEDULE TAB ── */}
                    <TabsContent value="schedule" className="mt-0 outline-none animate-in fade-in zoom-in-95 duration-500">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">

                            {/* ── Mini Calendar ── */}
                            <div className="lg:col-span-4 space-y-8">
                                <Card className="shadow-[0_8px_30px_rgb(0,0,0,0.02)] border-slate-200/60 dark:border-slate-800/60 rounded-[2rem] overflow-hidden bg-white dark:bg-slate-900">
                                    <div className="bg-slate-50/50 dark:bg-slate-800/30 px-6 py-5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
                                        <h3 className="font-bold flex items-center gap-2.5 text-slate-700 dark:text-slate-200">
                                            <div className="p-1.5 rounded-lg bg-brand/10 text-brand">
                                                <CalendarDays className="h-4 w-4" />
                                            </div>
                                            {MONTHS[month]} {year}
                                        </h3>
                                        <div className="flex gap-2">
                                            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl hover:bg-white dark:hover:bg-slate-800 shadow-sm transition-all" onClick={() => setCalDate(new Date(year, month - 1, 1))}>
                                                <ChevronLeft className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl hover:bg-white dark:hover:bg-slate-800 shadow-sm transition-all" onClick={() => setCalDate(new Date(year, month + 1, 1))}>
                                                <ChevronRight className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>

                                    <CardContent className="p-6">
                                        <div className="grid grid-cols-7 mb-4 text-center">
                                            {DAYS.map(d => <div key={d} className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{d}</div>)}
                                        </div>
                                        <div className="grid grid-cols-7 gap-1">
                                            {calCells.map((day, i) => {
                                                if (!day) return <div key={`e-${i}`} />;
                                                const ymd = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                                                const isToday = ymd === toYMD(today);
                                                const isSelected = ymd === selectedDay;
                                                const hasShift = shiftDates.has(ymd);
                                                const hasAppt = apptDates.has(ymd);
                                                return (
                                                    <button key={ymd} onClick={() => setSelectedDay(ymd)}
                                                        className={cn(
                                                            "relative flex items-center justify-center h-10 w-full rounded-xl text-xs font-bold transition-all duration-300",
                                                            isSelected ? "bg-brand text-white shadow-[0_10px_20px_rgba(59,130,246,0.3)] scale-105 z-10" :
                                                                isToday ? "text-brand bg-brand/5 border border-brand/20" :
                                                                    "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800",
                                                        )}
                                                    >
                                                        {day}
                                                        {(hasShift || hasAppt) && !isSelected && (
                                                            <div className="absolute bottom-1.5 flex gap-1">
                                                                {hasShift && <div className="h-1 w-1 rounded-full bg-amber-400 shadow-[0_0_5px_rgba(251,191,36,0.5)]" />}
                                                                {hasAppt && <div className="h-1 w-1 rounded-full bg-sky-400 shadow-[0_0_5px_rgba(56,189,248,0.5)]" />}
                                                            </div>
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                        <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-6 items-center justify-center">
                                            <div className="flex items-center gap-2 group cursor-default">
                                                <div className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.6)] group-hover:scale-125 transition-transform" />
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Pending Shifts</span>
                                            </div>
                                            <div className="flex items-center gap-2 group cursor-default">
                                                <div className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.6)] group-hover:scale-125 transition-transform" />
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Allocated Appts</span>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                <div className="grid grid-cols-2 gap-4">
                                    {[
                                        { label: "Total Assignments", value: shifts.length, bg: "bg-amber-500/10", text: "text-amber-500", icon: Clock },
                                        { label: "Patient Queue", value: upcoming.length, bg: "bg-sky-500/10", text: "text-sky-500", icon: CalendarCheck },
                                    ].map(({ label, value, bg, text, icon: Icon }) => (
                                        <div key={label} className={cn("p-6 rounded-[2rem] border border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-slate-900 shadow-sm transition-all hover:translate-y-[-4px]")}>
                                            <div className="flex items-center justify-between mb-3">
                                                <div className={cn("p-2 rounded-xl", bg)}>
                                                    <Icon className={cn("h-5 w-5", text)} />
                                                </div>
                                                <span className={cn("text-2xl font-black tracking-tighter", text)}>{String(value).padStart(2, '0')}</span>
                                            </div>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] leading-tight">{label}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* ── Day Detail Panel ── */}
                            <div className="lg:col-span-8 space-y-8">
                                <div className="flex flex-col sm:flex-row items-center justify-between bg-white dark:bg-slate-900 px-8 py-6 rounded-[2rem] border border-slate-200/50 dark:border-slate-800/50 shadow-[0_8px_30px_rgb(0,0,0,0.02)]">
                                    <div className="flex items-center gap-5">
                                        <div className="h-14 w-14 flex items-center justify-center rounded-[1.25rem] bg-brand/10 text-brand shadow-inner">
                                            <CalendarDays className="h-7 w-7" />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Timeline Focus</p>
                                            <h4 className="font-extrabold text-xl text-slate-900 dark:text-slate-100 italic">
                                                {new Date(selectedDay + "T12:00:00").toLocaleDateString("en-PK", { weekday: "long", day: "numeric", month: "long" })}
                                            </h4>
                                        </div>
                                    </div>
                                    {selectedDay === toYMD(today) && (
                                        <div className="mt-4 sm:mt-0 flex items-center gap-2 px-6 h-10 rounded-full bg-brand text-white text-[11px] font-black uppercase tracking-[0.2em] shadow-lg shadow-brand/20">
                                            <div className="h-1.5 w-1.5 rounded-full bg-white animate-ping" />
                                            Active Today
                                        </div>
                                    )}
                                </div>

                                {/* Shifts for this day */}
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between px-2">
                                        <div className="flex items-center gap-3 text-slate-400 transition-colors hover:text-brand">
                                            <Clock className="h-4 w-4" />
                                            <p className="text-[11px] uppercase tracking-[0.25em] font-black">Designated Duty Shifts</p>
                                        </div>
                                        <Button
                                            size="sm"
                                            className="h-9 px-4 rounded-xl text-xs gap-2 bg-slate-900 dark:bg-brand text-white shadow-lg transition-all active:scale-95"
                                            onClick={() => { setShowAddShift(v => !v); setShiftForm({ ...shiftForm, shift_date: selectedDay }); }}
                                        >
                                            {showAddShift ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                                            {showAddShift ? "Abort" : "Allocate Shift"}
                                        </Button>
                                    </div>

                                    {/* ─── Add Shift Inline Form ─── */}
                                    {showAddShift && (
                                        <div className="p-8 rounded-[2.5rem] border-2 border-brand/20 bg-brand/[0.02] backdrop-blur-md space-y-6 animate-in slide-in-from-top-6 duration-500 shadow-2xl shadow-brand/5">
                                            <div className="flex items-center gap-3 mb-2">
                                                <div className="h-8 w-8 rounded-full bg-brand flex items-center justify-center text-white font-bold text-xs shadow-lg">1</div>
                                                <p className="font-bold text-slate-800 dark:text-slate-100 tracking-tight text-lg">Define New Duty Window</p>
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-1">
                                                <div className="space-y-2">
                                                    <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Target Date</Label>
                                                    <Input type="date" value={shiftForm.shift_date} min={toYMD(new Date())} onChange={e => setShiftForm({ ...shiftForm, shift_date: e.target.value })} className="h-12 rounded-xl focus:ring-brand border-slate-200 dark:border-slate-800" />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Duty Category</Label>
                                                    <select value={shiftForm.shift_type} onChange={e => setShiftForm({ ...shiftForm, shift_type: e.target.value as any })} className="w-full h-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900 px-4 text-sm font-semibold focus:ring-brand outline-none transition-all">
                                                        <option value="morning">☀️ Morning Rosters (8AM – 4PM)</option>
                                                        <option value="evening">🌅 Evening Rosters (4PM – 12AM)</option>
                                                        <option value="night">🌙 Night Patrol (12AM – 8AM)</option>
                                                        <option value="on-call">📞 Immediate On-Call Duty</option>
                                                    </select>
                                                </div>
                                                <div className="space-y-2">
                                                    <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Starting Time</Label>
                                                    <Input type="time" value={shiftForm.start_time} onChange={e => setShiftForm({ ...shiftForm, start_time: e.target.value })} className="h-12 rounded-xl focus:ring-brand border-slate-200 dark:border-slate-800" />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Ending Time</Label>
                                                    <Input type="time" value={shiftForm.end_time} onChange={e => setShiftForm({ ...shiftForm, end_time: e.target.value })} className="h-12 rounded-xl focus:ring-brand border-slate-200 dark:border-slate-800" />
                                                </div>
                                            </div>
                                            <Button onClick={handleAddShift} disabled={addingShift} className="w-full py-7 rounded-2xl bg-brand hover:bg-brand/90 text-base font-black uppercase tracking-widest shadow-xl shadow-brand/20 transition-all active:scale-95 gap-3">
                                                {addingShift ? <span className="h-5 w-5 border-3 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="h-5 w-5" />}
                                                Confirm Assignment
                                            </Button>
                                        </div>
                                    )}

                                    {loadingS ? <div className="space-y-4"><Skeleton /><Skeleton /></div> :
                                        dayShifts.length === 0 ? <EmptyDay icon={Clock} text="No duty shifts allocated for this period" /> :
                                            <div className="grid gap-5">
                                                {dayShifts.map(shift => {
                                                    const cfg = SHIFT_CFG[shift.shift_type] || SHIFT_CFG.morning;
                                                    const Icon = cfg.icon;
                                                    return (
                                                        <div key={shift.id} className="group relative flex items-center gap-6 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:shadow-2xl hover:translate-y-[-4px] transition-all duration-300">
                                                            <div className={cn("h-16 w-16 flex items-center justify-center rounded-2xl bg-gradient-to-br shadow-lg group-hover:rotate-6 transition-transform", cfg.gradient)}>
                                                                <Icon className="h-8 w-8 text-white" />
                                                            </div>
                                                            <div className="flex-1 min-w-0 space-y-1.5">
                                                                <div className="flex items-center gap-3">
                                                                    <p className="font-extrabold text-[15px] text-slate-800 dark:text-slate-100 tracking-tight uppercase italic">{cfg.label} Roster</p>
                                                                    <Badge variant="outline" className={cn("text-[8px] font-black h-5 py-0 px-2 rounded-lg border uppercase tracking-widest", cfg.badge)}>{shift.shift_type}</Badge>
                                                                </div>
                                                                <p className="flex items-center gap-2 text-sm font-bold text-slate-500">
                                                                    <div className="p-1 rounded-md bg-slate-100 dark:bg-slate-800"><Clock className="h-3.5 w-3.5" /></div>
                                                                    Operational Window: <span className="text-slate-900 dark:text-slate-100">{shift.start_time?.slice(0, 5)} — {shift.end_time?.slice(0, 5)}</span>
                                                                </p>
                                                            </div>
                                                            <button
                                                                onClick={() => handleDeleteShift(shift.id)}
                                                                className="opacity-0 group-hover:opacity-100 p-3 rounded-2xl text-slate-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-all duration-300 transform translate-x-2 group-hover:translate-x-0"
                                                                title="Revoke shift"
                                                            >
                                                                <Trash2 className="h-5 w-5" />
                                                            </button>
                                                        </div>
                                                    );
                                                })}
                                            </div>}
                                </div>

                                {/* Appointments for this day */}
                                <div className="space-y-6 pt-2">
                                    <div className="flex items-center gap-3 px-2 text-slate-400 group cursor-default">
                                        <div className="h-1.5 w-1.5 rounded-full bg-sky-500 shadow-[0_0_8px_rgba(56,189,248,0.8)] group-hover:scale-150 transition-transform" />
                                        <p className="text-[11px] uppercase tracking-[0.25em] font-black">Patient Consultations</p>
                                    </div>
                                    {loadingA ? <div className="space-y-4"><Skeleton /><Skeleton /></div> :
                                        dayAppts.length === 0 ? <EmptyDay icon={CalendarDays} text="Clinic queue is currently empty" /> :
                                            <div className="grid gap-5">
                                                {dayAppts.map(appt => {
                                                    const cfg = GET_CFG(appt.status);
                                                    const SI = cfg.icon;
                                                    return (
                                                        <div key={appt.id} className="group flex gap-6 items-center p-6 rounded-3xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:shadow-2xl hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-all duration-300">
                                                            <Avatar className="h-16 w-16 rounded-2xl border-2 border-white dark:border-slate-800 shadow-xl group-hover:scale-105 transition-transform">
                                                                <AvatarFallback className="bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-slate-600 dark:text-slate-400 text-lg font-black">
                                                                    {(appt.patient_name || "Patient").split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
                                                                </AvatarFallback>
                                                            </Avatar>
                                                            <div className="flex-1 min-w-0 space-y-2">
                                                                <div className="flex items-center justify-between gap-4">
                                                                    <h5 className="font-extrabold text-lg text-slate-900 dark:text-slate-100 tracking-tight leading-none pt-1">{appt.patient_name}</h5>
                                                                    <Badge className={cn("text-[9px] font-black h-6 py-0 uppercase tracking-[0.15em] px-3 rounded-lg border", cfg.cls)}>
                                                                        <SI className="h-3 w-3 mr-1.5 transition-transform group-hover:rotate-12" />{cfg.label}
                                                                    </Badge>
                                                                </div>
                                                                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                                                                    <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                                                                        <div className="p-1 rounded-md bg-sky-500/10 text-sky-600"><Clock className="h-3.5 w-3.5" /></div>
                                                                        Scheduled: <span className="text-slate-900 dark:text-slate-100">{fmtTime(appt.appointment_time)}</span>
                                                                    </div>
                                                                    {appt.patient_age > 0 && (
                                                                        <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                                                                            <div className="p-1 rounded-md bg-slate-100 dark:bg-slate-800"><User className="h-3.5 w-3.5" /></div>
                                                                            Demographics: <span className="text-slate-900 dark:text-slate-100">{appt.patient_age}y</span>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            {appt.meeting_link && (
                                                                <Button asChild className="h-12 px-6 rounded-2xl bg-brand hover:bg-brand/90 font-black uppercase text-[10px] tracking-widest shadow-lg shadow-brand/20 active:scale-95 transition-all gap-2">
                                                                    <a href={appt.meeting_link} target="_blank" rel="noopener noreferrer">
                                                                        <Video className="h-4 w-4" /> Start Telehealth
                                                                    </a>
                                                                </Button>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>}
                                </div>

                                {/* All upcoming strip */}
                                {upcoming.length > 0 && (
                                    <div className="pt-6">
                                        <div className="flex items-center gap-3 px-2 mb-4 text-slate-400 group cursor-default">
                                            <div className="h-1.5 w-1.5 rounded-full bg-brand group-hover:scale-150 transition-transform" />
                                            <p className="text-[11px] uppercase tracking-[0.25em] font-black">Upcoming Roadmap ({upcoming.length})</p>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {upcoming.map(appt => (
                                                <div key={appt.id} className="group flex items-center gap-4 p-4 rounded-[1.5rem] border border-slate-100 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 hover:bg-white dark:hover:bg-slate-900 hover:shadow-xl transition-all duration-300">
                                                    <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-brand/10 group-hover:text-brand transition-all">
                                                        <User className="h-5 w-5" />
                                                    </div>
                                                    <div className="flex-1 min-w-0 space-y-1">
                                                        <p className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">{appt.patient_name}</p>
                                                        <p className="text-[10px] font-bold text-slate-400 flex items-center gap-1.5 uppercase tracking-wider">
                                                            <CalendarDays className="h-3 w-3 text-brand" />
                                                            {fmtDate(appt.appointment_time, { weekday: "short", day: "numeric", month: "short" })}
                                                            <span className="opacity-30">•</span>
                                                            <span className="text-slate-700 dark:text-slate-300">{fmtTime(appt.appointment_time)}</span>
                                                        </p>
                                                    </div>
                                                    {appt.meeting_link && (
                                                        <a href={appt.meeting_link} target="_blank" rel="noopener noreferrer"
                                                            className="p-2.5 rounded-xl bg-brand/10 text-brand hover:bg-brand hover:text-white transition-all shadow-sm">
                                                            <Video className="h-4 w-4" />
                                                        </a>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
};

const DoctorProfileWithBoundary = () => (
    <ProfileErrorBoundary>
        <DoctorProfile />
    </ProfileErrorBoundary>
);

export default DoctorProfileWithBoundary;
