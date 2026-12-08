import { formText } from "@/lib/cms/forms";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LockKeyhole, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { AdminDashboard } from "@/components/site/admin-dashboard";
import { pageHead } from "@/lib/cms/seo";
export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    ...pageHead(
      "Administrator",
      "Secure administrator access to the Shree Patidar Seva Samaj content management dashboard.",
    ),
    meta: [
      ...pageHead(
        "Administrator",
        "Secure administrator access to the Shree Patidar Seva Samaj content management dashboard.",
      ).meta,
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: Admin,
});
function Admin() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  useEffect(() => {
    supabase.auth
      .getUser()
      .then(({ data }) => {
        setEmail(data.user?.email ?? "");
        setLoading(false);
      })
      .catch(() => setLoading(false));
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") setEmail(session?.user.email ?? "");
    });
    return () => listener.subscription.unsubscribe();
  }, []);
  if (loading) return <div className="auth-screen">Loading…</div>;
  if (email) return <AdminDashboard email={email} onLogout={() => setEmail("")} />;
  return (
    <div className="auth-screen">
      <form
        className="auth-panel"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setStatus("");
          const f = new FormData(e.currentTarget);
          try {
            const { error } = await supabase.auth.signInWithPassword({
              email: formText(f, "email"),
              password: formText(f, "password"),
            });
            if (error) setStatus(error.message);
          } catch {
            setStatus("Unable to sign in. Please try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <LockKeyhole className="text-primary" size={28} />
        <h1>Samaj administration</h1>
        <p>Sign in to manage your Samaj website.</p>
        <label className="field">
          Email address
          <input type="email" name="email" required autoComplete="username" />
        </label>
        <label className="field">
          Password
          <input type="password" name="password" required autoComplete="current-password" />
        </label>
        <Button className="w-full" type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in securely"}
        </Button>
        {status && (
          <p role="alert" className="notice mt-4">
            {status}
          </p>
        )}
        <Button
          variant="link"
          className="mt-3 p-0"
          type="button"
          onClick={async () => {
            const el = document.querySelector('input[name="email"]');
            if (!(el instanceof HTMLInputElement) || !el.validity.valid || !el.value) {
              setStatus("Enter your email address first.");
              return;
            }
            const { error } = await supabase.auth.resetPasswordForEmail(el.value, {
              redirectTo: `${window.location.origin}/reset-password`,
            });
            setStatus(error ? error.message : "Check your email for a secure password reset link.");
          }}
        >
          Forgot password?
        </Button>
        <a className="welcome-link" href="/">
          <ArrowLeft size={14} />
          Back to the website
        </a>
      </form>
    </div>
  );
}
