import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Activity, LogOut, User, ChevronDown, ShieldCheck, HeartPulse, Stethoscope, UserCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export const Navbar = () => {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  if (!isAuthenticated) return null;

  const role = (user?.role || "doctor").toLowerCase();

  const getNavItems = () => {
    if (role === "patient") {
      return [{ to: "/portal", label: "My Health Portal" }];
    }
    if (role === "nurse") {
      return [
        { to: "/ward", label: "Ward & MAR Station" },
        { to: "/patients", label: "Patient Directory" },
        { to: "/schedule", label: "My Schedule" },
      ];
    }
    if (role === "admin") {
      return [
        { to: "/admin", label: "Admin Command Center" },
        { to: "/dashboard", label: "Doctor Dashboard" },
        { to: "/ward", label: "Ward Management" },
        { to: "/patients", label: "Patients" },
        { to: "/reports", label: "Reports" },
      ];
    }
    // Default Doctor
    return [
      { to: "/dashboard", label: "Clinical Dashboard" },
      { to: "/patients", label: "Patients & Rx" },
      { to: "/schedule", label: "Schedule & Appts" },
      { to: "/reports", label: "Medical Reports" },
    ];
  };

  const navItems = getNavItems();

  const initials =
    user?.name
      ?.split(" ")
      ?.map((n) => n[0])
      ?.join("")
      ?.toUpperCase()
      ?.slice(0, 2) || "OC";

  const getRoleBadge = () => {
    if (role === "admin") return { label: "Hospital Admin", icon: ShieldCheck, color: "bg-amber-100 text-amber-800" };
    if (role === "nurse") return { label: "Staff Nurse", icon: HeartPulse, color: "bg-indigo-100 text-indigo-800" };
    if (role === "patient") return { label: "Admitted Patient", icon: UserCheck, color: "bg-emerald-100 text-emerald-800" };
    return { label: "Physician / Doctor", icon: Stethoscope, color: "bg-sky-100 text-sky-800" };
  };

  const badge = getRoleBadge();
  const BadgeIcon = badge.icon;

  const homeRoute =
    role === "patient" ? "/portal" : role === "nurse" ? "/ward" : role === "admin" ? "/admin" : "/dashboard";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between">
        <Link to={homeRoute} className="group flex items-center gap-3 font-bold transition-all hover:opacity-90">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl shadow-md transition-transform group-hover:scale-105"
            style={{ background: "var(--gradient-brand)" }}
          >
            <Activity className="h-5 w-5 text-white" />
          </span>
          <span className="text-xl tracking-tight">
            Opti<span className="text-brand">Care</span>
          </span>
        </Link>

        {/* Navigation Items */}
        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "relative px-4 py-2 text-sm font-semibold transition-all duration-300 rounded-xl",
                  isActive
                    ? "text-brand bg-brand/10 font-bold"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Profile & Role Section */}
        <div className="flex items-center gap-3">
          <div className={cn("hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold", badge.color)}>
            <BadgeIcon className="h-3.5 w-3.5" />
            <span>{badge.label}</span>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="group flex h-auto items-center gap-2.5 rounded-full px-2 py-1.5 transition-all hover:bg-accent/50"
              >
                <Avatar className="h-8 w-8 border border-border shadow-sm">
                  <AvatarFallback className="bg-brand text-xs font-bold text-white">{initials}</AvatarFallback>
                </Avatar>

                <div className="hidden flex-col items-start gap-0.5 text-left sm:flex">
                  <span className="text-sm font-semibold leading-none tracking-tight">{user?.name}</span>
                  <span className="text-[10px] text-muted-foreground">{user?.department || "General"}</span>
                </div>

                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-56 mt-2 p-1.5 shadow-xl rounded-2xl">
              <DropdownMenuLabel className="flex flex-col px-2 py-2">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                  Signed in as
                </span>
                <span className="text-sm font-bold mt-0.5">{user?.name}</span>
                <span className="text-xs text-muted-foreground">{user?.email}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />

              <DropdownMenuItem asChild className="cursor-pointer rounded-xl px-2.5 py-2">
                <Link to="/profile" className="flex items-center w-full">
                  <User className="mr-2.5 h-4 w-4 text-brand" />
                  <span>My Profile &amp; Security</span>
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
                className="cursor-pointer rounded-xl px-2.5 py-2 text-rose-600 focus:text-rose-600"
              >
                <LogOut className="mr-2.5 h-4 w-4" />
                <span>Sign Out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
