import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { useSeo } from "../hooks/use-seo";

export default function AuthCallback() {
  useSeo({
    title: "Signing In | El Paso's Best Lawyers",
    description:
      "Secure authentication callback for El Paso's Best Lawyers account access.",
    path: "/auth/callback",
    robots: "noindex, nofollow",
  });

  const navigate = useNavigate();
  const { user, loading, isConfigured } = useAuth();

  useEffect(() => {
    if (isConfigured && !loading && user) {
      navigate("/dashboard", { replace: true });
    }
  }, [user, loading, navigate, isConfigured]);

  const waiting = isConfigured && (loading || Boolean(user));

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#09162C] via-[#10294D] to-[#0F2A43] p-4">
      <Card className="w-full max-w-md rounded-3xl border-[#D4A62A]/30 bg-white shadow-2xl">
        <CardHeader className="items-center text-center">
          <img
            src="/logo.png"
            alt="El Paso's Best Lawyers emblem"
            width={72}
            height={72}
            className="mb-3 h-[72px] w-[72px] rounded-full object-contain"
          />

          <CardTitle className="text-2xl font-bold text-[#0F2A43]">
            {waiting
              ? "Signing you in"
              : "Unable to complete sign-in"}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-5 text-center">
          {waiting ? (
            <div
              role="status"
              className="flex items-center justify-center gap-3 text-slate-600"
            >
              <Loader2 className="h-5 w-5 animate-spin text-teal-700" />
              <span>Checking your authentication session...</span>
            </div>
          ) : (
            <p role="alert" className="text-sm leading-6 text-slate-600">
              {!isConfigured
                ? "Authentication is currently unavailable."
                : "Your sign-in or confirmation link may have expired, or authentication may not have completed. Please try signing in again."}
            </p>
          )}

          <Link
            to="/login"
            replace
            className="flex min-h-12 items-center justify-center rounded-xl bg-[#D4A62A] px-4 font-bold text-[#09162C] hover:bg-[#E3B53A]"
          >
            Return to Sign In
          </Link>

          <p className="text-xs leading-6 text-slate-500">
            Need help?{" "}
            <a
              href="mailto:support@elpasosbestlawyers.com"
              className="break-all font-semibold text-[#0F766E] hover:underline"
            >
              Contact EPBL Support
            </a>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
