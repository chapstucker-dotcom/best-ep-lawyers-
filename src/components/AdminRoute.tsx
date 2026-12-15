import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";

function AdminAccessLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div role="status" className="text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-teal-100 border-t-[#1FA8A1]" />
        <p className="mt-4 text-sm text-slate-600">
          Verifying administrative access...
        </p>
      </div>
    </div>
  );
}

function AdminAccessCheck({
  userId,
  children,
}: {
  userId: string;
  children: React.ReactNode;
}) {
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;

    const verify = async () => {
      try {
        const { data, error } = await supabase
          .from("admin_users")
          .select("role")
          .eq("user_id", userId)
          .maybeSingle();

        if (!active) return;

        if (error) {
          setAllowed(false);
          return;
        }

        setAllowed(data?.role === "super_admin");
      } catch {
        if (active) setAllowed(false);
      }
    };

    void verify();

    return () => {
      active = false;
    };
  }, [userId]);

  if (allowed === null) {
    return <AdminAccessLoading />;
  }

  if (!allowed) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

export const AdminRoute = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { user, loading, isConfigured } = useAuth();

  if (loading) {
    return <AdminAccessLoading />;
  }

  if (!user || !isConfigured || !supabase) {
    return <Navigate to="/login" replace />;
  }

  return (
    <AdminAccessCheck key={user.id} userId={user.id}>
      {children}
    </AdminAccessCheck>
  );
};
