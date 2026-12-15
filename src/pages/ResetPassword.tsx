import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle } from "lucide-react";
import { useSeo } from "../hooks/use-seo";

export default function ResetPassword() {
  useSeo({
    title: "Reset Password | El Paso's Best Lawyers",
    description: "Reset the password for your El Paso's Best Lawyers account.",
    path: "/reset-password",
    robots: "noindex, nofollow",
  });

  const navigate = useNavigate();
  const { resetPassword, updatePassword, isConfigured } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);

  useEffect(() => {
    if (!isConfigured) return;
    let mounted = true;

    const checkRecoverySession = async () => {
      const { data } = await supabase.auth.getSession();
      if (mounted && data.session && (new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery" || new URLSearchParams(window.location.search).get("type") === "recovery")) setRecoveryMode(true);
    };

    void checkRecoverySession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecoveryMode(true);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [isConfigured]);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isConfigured) {
      toast({
        title: "Demo Mode",
        description: "Password reset is not available in demo mode. Please contact the administrator.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    const { error } = await resetPassword(email);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      setSent(true);
      toast({ title: "Success", description: "Password reset email sent!" });
    }

    setLoading(false);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password.length < 8) {
      toast({
        title: "Password too short",
        description: "Use at least 8 characters.",
        variant: "destructive",
      });
      return;
    }

    if (password !== confirmPassword) {
      toast({
        title: "Passwords do not match",
        description: "Enter the same password in both fields.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    const { error } = await updatePassword(password);

    if (error) {
      toast({
        title: "Unable to update password",
        description: error.message,
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    toast({
      title: "Password updated",
      description: "Your new password has been saved.",
    });

    setLoading(false);
    navigate("/dashboard", { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#09162C] via-[#10294D] to-[#0F2A43] px-4 py-12">
      <Card className="w-full max-w-md rounded-3xl border border-[#D4A62A]/30 bg-white shadow-2xl">
        <CardHeader className="space-y-1 text-center">

          <Link
            to="/"
            className="mb-4 flex flex-col items-center gap-3"
          >
            <img
              src="/logo.png"
              alt="El Paso's Best Lawyers emblem"
              width={76}
              height={76}
              className="h-[76px] w-[76px] rounded-full object-contain"
            />
            <span className="font-serif text-xl font-bold text-[#0F2A43]">
              El Paso&apos;s Best Lawyers
            </span>
            <span className="text-xs font-medium leading-5 text-[#0F766E]">
              Connecting People. Strengthening Community.
            </span>
          </Link>
          <CardTitle className="text-2xl font-extrabold text-[#0F2A43]">
            {recoveryMode ? "Create New Password" : "Reset Password"}
          </CardTitle>
          <CardDescription>
            {recoveryMode
              ? "Enter a new password for your account."
              : "Enter your email to receive a reset link."}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {!isConfigured && (
            <Alert variant="destructive" className="mb-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Demo mode: Password reset is currently unavailable.
              </AlertDescription>
            </Alert>
          )}

          {recoveryMode ? (
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">New Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm New Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </div>

              <Button
                type="submit"
                className="h-12 w-full rounded-xl bg-[#D4A62A] font-bold text-[#09162C] hover:bg-[#E3B53A]"
                disabled={loading || !isConfigured}
              >
                {loading ? "Updating..." : "Update Password"}
              </Button>
            </form>
          ) : !sent ? (
            <form onSubmit={handleRequestReset} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <Button
                type="submit"
                className="h-12 w-full rounded-xl bg-[#D4A62A] font-bold text-[#09162C] hover:bg-[#E3B53A]"
                disabled={loading || !isConfigured}
              >
                {loading ? "Sending..." : "Send Reset Link"}
              </Button>
            </form>
          ) : (
            <div className="text-center space-y-4">
              <p className="text-green-600">Check your email for the reset link.</p>
              <Button asChild className="h-12 w-full rounded-xl bg-[#D4A62A] font-bold text-[#09162C] hover:bg-[#E3B53A]">
                <Link to="/login">Back to Login</Link>
              </Button>
            </div>
          )}

          {!recoveryMode && (
            <p className="mt-4 text-center text-sm text-gray-600">
              <Link to="/login" className="font-semibold text-[#0F766E] hover:underline">
                Back to login
              </Link>
            </p>
          )}

          <div className="mt-6 border-t border-slate-200 pt-5 text-center text-xs leading-6 text-slate-600">
            <p>Need assistance with your account?</p>
            <a
              href="tel:+19152659680"
              className="block font-semibold text-[#0F766E] hover:underline"
            >
              (915) 265-9680
            </a>
            <a
              href="mailto:support@elpasosbestlawyers.com"
              className="block break-all font-semibold text-[#0F766E] hover:underline"
            >
              support@elpasosbestlawyers.com
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
