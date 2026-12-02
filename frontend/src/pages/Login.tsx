import { FormEvent, useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

const Login = () => {
  const { login, register, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);

  if (isAuthenticated && user) {
    const role = (user.role || "doctor").toLowerCase();
    if (role === "patient") return <Navigate to="/portal" replace />;
    if (role === "nurse") return <Navigate to="/ward" replace />;
    if (role === "admin") return <Navigate to="/admin" replace />;
    return <Navigate to="/dashboard" replace />;
  }

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Please enter email and password");
      return;
    }

    setLoading(true);
    try {
      const loggedUser = await login(email, password);
      toast.success(`Welcome back, ${loggedUser.name}`);

      const role = (loggedUser.role || "doctor").toLowerCase();
      if (role === "patient") navigate("/portal", { replace: true });
      else if (role === "nurse") navigate("/ward", { replace: true });
      else if (role === "admin") navigate("/admin", { replace: true });
      else navigate("/dashboard", { replace: true });
    } catch (err: any) {
      toast.error(err.message || "Login failed. Please check credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !password) {
      toast.error("Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      await register({
        full_name: fullName,
        email,
        password,
        role: "patient",
        department: "General",
      });
      toast.success("Patient account created successfully");
      navigate("/portal", { replace: true });
    } catch (err: any) {
      toast.error(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50/80 dark:bg-black p-4 sm:p-6">
      <Card className="relative z-10 w-full max-w-md overflow-hidden border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 sm:p-8 shadow-2xl rounded-3xl">
        {/* Logo & Header */}
        <div className="mb-6 text-center">
          <div
            className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl shadow-lg"
            style={{ background: "var(--gradient-brand)" }}
          >
            <Activity className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            OptiCare Platform
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Clinical &amp; Virtual Ward Hospital Management
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as any)} className="w-full">
          <TabsList className="grid grid-cols-2 mb-5 rounded-2xl">
            <TabsTrigger value="login" className="rounded-xl font-bold text-xs">
              Sign In
            </TabsTrigger>
            <TabsTrigger value="register" className="rounded-xl font-bold text-xs">
              Patient Sign Up
            </TabsTrigger>
          </TabsList>

          {/* Login Tab */}
          <TabsContent value="login">
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="login-email" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Email Address
                </Label>
                <Input
                  id="login-email"
                  type="email"
                  required
                  placeholder="name@hospital.com"
                  className="rounded-xl h-11"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="login-pwd" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Password
                </Label>
                <Input
                  id="login-pwd"
                  type="password"
                  required
                  placeholder="••••••••"
                  className="rounded-xl h-11"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <Button
                type="submit"
                className="h-11 w-full text-sm font-bold bg-brand text-white hover:bg-brand-hover rounded-xl shadow-md transition-all mt-2"
                disabled={loading}
              >
                {loading ? "Authenticating..." : "Sign In to Portal"}
              </Button>
            </form>
          </TabsContent>

          {/* Register Tab */}
          <TabsContent value="register">
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <Label htmlFor="reg-name" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Full Name
                </Label>
                <Input
                  id="reg-name"
                  required
                  placeholder="e.g. John Doe / Dr. Smith"
                  className="rounded-xl h-10"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="reg-email" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Email Address
                </Label>
                <Input
                  id="reg-email"
                  type="email"
                  required
                  placeholder="user@hospital.com"
                  className="rounded-xl h-10"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="reg-pwd" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Password
                </Label>
                <Input
                  id="reg-pwd"
                  type="password"
                  required
                  minLength={4}
                  placeholder="••••••••"
                  className="rounded-xl h-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800 text-[11px] text-muted-foreground">
                Public registration creates a <strong>Patient Portal</strong> account. Doctor &amp; Nurse accounts are provisioned by the Hospital Admin.
              </div>

              <Button
                type="submit"
                className="h-11 w-full text-sm font-bold bg-brand text-white hover:bg-brand-hover rounded-xl shadow-md transition-all mt-2"
                disabled={loading}
              >
                {loading ? "Registering..." : "Create Patient Account"}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
};

export default Login;
