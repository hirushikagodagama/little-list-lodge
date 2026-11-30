import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowRight, Loader2, MailCheck, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NestMark } from "@/components/nest-mark";
import { getSupabase } from "@/lib/supabase";

export const Route = createFileRoute("/login")({
  ssr: false,
  beforeLoad: async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    const { data } = await supabase.auth.getUser();
    if (data.user) throw redirect({ to: "/" });
  },
  head: () => ({
    meta: [
      { title: "Sign in · TaskNest" },
      { name: "description", content: "Sign in to TaskNest for a simpler, calmer task list." },
      { property: "og:title", content: "Sign in · TaskNest" },
      { property: "og:description", content: "A little order for your everyday tasks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const configured = Boolean(getSupabase());

  async function submit(event: FormEvent) {
    event.preventDefault();
    const supabase = getSupabase();
    if (!supabase || busy) return;
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.session) await navigate({ to: "/" });
        else setConfirmation(true);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        await navigate({ to: "/" });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Sign-in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-shell">
      <header className="app-header">
        <div className="brand">
          <NestMark />
          TaskNest
        </div>
        <span className="header-note">
          <LockKeyhole size={13} /> Your own little space
        </span>
      </header>
      <main className="auth-main">
        <NestMark className="auth-logo" />
        <h1 className="auth-title">TaskNest</h1>
        <p className="auth-subtitle">
          A little order. A lighter day.
          <br />
          Make space for what matters.
        </p>
        {confirmation ? (
          <section className="confirmation" aria-live="polite">
            <MailCheck size={32} />
            <h2>Check your inbox</h2>
            <p>
              We sent a confirmation link to <strong>{email}</strong>. Confirm your email to finish
              creating your account.
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setConfirmation(false);
                setMode("signin");
                setPassword("");
              }}
            >
              Back to sign in
            </Button>
          </section>
        ) : (
          <>
            <Tabs
              value={mode}
              onValueChange={(value) => {
                setMode(value);
                setPassword("");
              }}
            >
              <TabsList className="auth-tabs" aria-label="Account access">
                <TabsTrigger value="signin" className="auth-tab" disabled={busy}>
                  Sign in
                </TabsTrigger>
                <TabsTrigger value="signup" className="auth-tab" disabled={busy}>
                  Sign up
                </TabsTrigger>
              </TabsList>
            </Tabs>
            {!configured && (
              <div className="config-notice" role="status">
                TaskNest isn’t connected yet. Sign-in will be available once its connection is
                configured.
              </div>
            )}
            <form onSubmit={submit}>
              <div className="form-field">
                <label className="form-label" htmlFor="email">
                  Email address
                </label>
                <Input
                  className="auth-input"
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={busy}
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="password">
                  Password
                </label>
                <Input
                  className="auth-input"
                  id="password"
                  type="password"
                  placeholder={mode === "signup" ? "At least 6 characters" : "Enter your password"}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  minLength={mode === "signup" ? 6 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={busy}
                />
              </div>
              <Button className="auth-submit" type="submit" disabled={busy || !configured}>
                {busy ? <Loader2 className="animate-spin" /> : null}
                {mode === "signin" ? "Sign in" : "Create account"}
                {!busy && <ArrowRight />}
              </Button>
            </form>
            <p className="auth-fineprint">
              {mode === "signin"
                ? "Welcome back. Your tasks are waiting."
                : "A fresh start for your everyday to-dos."}
            </p>
          </>
        )}
      </main>
      <footer className="app-footer">One thing at a time.</footer>
    </div>
  );
}
