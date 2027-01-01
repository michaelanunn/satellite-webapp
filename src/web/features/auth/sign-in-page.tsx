import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BrandMark } from "@/components/shared/brand";
import { ForgotPasswordForm } from "@/features/auth/forgot-password-form";
import { LoginForm } from "@/features/auth/login-form";
import { supabase } from "@/integrations/supabase/client";

export function AuthPage() {
  const navigate = useNavigate();
  const [forgot, setForgot] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/home", replace: true });
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) navigate({ to: "/home", replace: true });
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex justify-center gap-2 md:justify-start">
          <Link to="/" aria-label="Satellite" className="flex items-center">
            <BrandMark className="h-8 w-auto" />
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-xs">
            {forgot ? (
              <ForgotPasswordForm onBack={() => setForgot(false)} />
            ) : (
              <LoginForm onForgot={() => setForgot(true)} />
            )}
          </div>
        </div>
      </div>
      <div className="relative hidden bg-black lg:block">
        <div className="absolute inset-0 flex items-center justify-center p-12">
          <img src="/logo.svg" alt="" className="w-full max-w-md" />
        </div>
      </div>
    </div>
  );
}
