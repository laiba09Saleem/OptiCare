import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Lock, KeyRound, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/services/api";

export const ChangePasswordCard: React.FC = () => {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }

    setLoading(true);
    try {
      await apiFetch("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      toast.success("Password updated successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      toast.error(err.message || "Failed to update password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="rounded-3xl border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-extrabold flex items-center gap-2">
          <Lock className="h-5 w-5 text-brand" /> Account Security &amp; Password
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div className="space-y-1.5">
            <Label htmlFor="cur-pwd" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Current Password
            </Label>
            <Input
              id="cur-pwd"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="rounded-xl h-10"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-pwd" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              New Password
            </Label>
            <Input
              id="new-pwd"
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 6 characters"
              className="rounded-xl h-10"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cfm-pwd" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Confirm New Password
            </Label>
            <div className="flex gap-2">
              <Input
                id="cfm-pwd"
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="rounded-xl h-10"
              />
              <Button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-brand hover:bg-brand-hover text-white font-bold h-10 px-4 shrink-0 flex items-center gap-1.5"
              >
                <KeyRound className="h-4 w-4" />
                {loading ? "Saving..." : "Update"}
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default ChangePasswordCard;
