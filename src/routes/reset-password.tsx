import { formText } from "@/lib/cms/forms";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/cms/seo";
export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () =>
    pageHead(
      "Reset administrator password",
      "Securely reset your Shree Patidar Seva Samaj administrator password.",
    ),
  component: Reset,
});
function Reset() {
  const [recovery, setRecovery] = useState(false);
  const [status, setStatus] = useState("");
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.get("type") === "recovery") setRecovery(true);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <div className="auth-screen">
      <form
        className="auth-panel"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!recovery) return;
          const f = new FormData(e.currentTarget);
          const { error } = await supabase.auth.updateUser({ password: formText(f, "password") });
          setStatus(
            error
              ? error.message
              : "Your password has been reset. You can return to administrator sign-in.",
          );
        }}
      >
        <h1>Reset your password</h1>
        {recovery ? (
          <>
            <label className="field">
              New password
              <input
                type="password"
                minLength={12}
                name="password"
                required
                autoComplete="new-password"
              />
            </label>
            <Button type="submit">Set new password</Button>
          </>
        ) : (
          <p>Open the secure password-reset link from your email to continue.</p>
        )}
        {status && (
          <p role="status" className="notice mt-4">
            {status}
          </p>
        )}
        <a href="/admin" className="welcome-link">
          Administrator sign-in
        </a>
      </form>
    </div>
  );
}
