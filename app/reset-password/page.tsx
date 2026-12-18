"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, ShieldCheck, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [ready, setReady] = useState(false);
  const [validLink, setValidLink] = useState(false);
  const [pendingTokenHash, setPendingTokenHash] = useState<string | null>(null);
  const [verifyingLink, setVerifyingLink] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({ password: false, confirm: false });
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    let active = true;

    const verifyRecoveryLink = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        const linkError = params.get("error_description") || params.get("error");
        if (linkError) {
          if (active) {
            setFeedback({ type: "error", text: "This password reset link is invalid or has expired. Request a new one." });
            setReady(true);
          }
          return;
        }

        const code = params.get("code");
        const tokenHash = params.get("token_hash");
        const type = params.get("type") || hash.get("type");
        const accessToken = hash.get("access_token");
        const refreshToken = hash.get("refresh_token");

        if (tokenHash && type === "recovery") {
          window.history.replaceState(null, "", window.location.pathname);
          if (active) {
            setFeedback(null);
            setPendingTokenHash(tokenHash);
            setReady(true);
          }
          return;
        }

        const isRecoveryCallback = Boolean(code) ||
          (type === "recovery" && Boolean(accessToken && refreshToken));
        if (!isRecoveryCallback) {
          if (active) {
            setFeedback({ type: "error", text: "Open the password reset link from your latest email." });
            setReady(true);
          }
          return;
        }

        const supabase = createClient();
        const { error: initializationError } = await supabase.auth.initialize();
        const { data, error } = await supabase.auth.getSession();
        if (initializationError || error || !data.session?.user) {
          if (active) {
            setFeedback({ type: "error", text: "This password reset link is invalid or has expired. Request a new one." });
            setReady(true);
          }
          return;
        }

        window.history.replaceState(null, "", window.location.pathname);
        if (active) {
          setValidLink(true);
          setReady(true);
        }
      } catch {
        if (active) {
          setFeedback({ type: "error", text: "We couldn't verify this reset link. Request a new one and try again." });
          setReady(true);
        }
      }
    };

    void verifyRecoveryLink();
    return () => {
      active = false;
    };
  }, []);

  const handleVerifyLink = async () => {
    if (!pendingTokenHash || verifyingLink) return;

    setVerifyingLink(true);
    setFeedback(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.verifyOtp({
        token_hash: pendingTokenHash,
        type: "recovery",
      });
      if (error) {
        setPendingTokenHash(null);
        setFeedback({ type: "error", text: "This password reset link is invalid or has expired. Request a new one." });
        return;
      }

      const { data, error: userError } = await supabase.auth.getUser();
      if (userError || !data.user) {
        setPendingTokenHash(null);
        setFeedback({ type: "error", text: "This password reset link is invalid or has expired. Request a new one." });
        return;
      }

      setPendingTokenHash(null);
      setValidLink(true);
    } catch (error) {
      setPendingTokenHash(null);
      setFeedback({
        type: "error",
        text: error instanceof Error ? error.message : "We couldn't verify this reset link. Request a new one and try again.",
      });
    } finally {
      setVerifyingLink(false);
    }
  };

  useEffect(() => {
    if (!feedback) return;
    const timeout = window.setTimeout(() => setFeedback(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  const passwordChecks = [
    { label: "At least 8 characters", shortLabel: "8+ chars", valid: password.length >= 8 },
    { label: "One uppercase letter", shortLabel: "Uppercase", valid: /[A-Z]/.test(password) },
    { label: "One lowercase letter", shortLabel: "Lowercase", valid: /[a-z]/.test(password) },
    { label: "One number", shortLabel: "Number", valid: /\d/.test(password) },
    { label: "One special character (e.g. ! @ # $)", shortLabel: "Symbol", valid: /[^A-Za-z0-9]/.test(password) },
  ];
  const passwordScore = passwordChecks.filter((check) => check.valid).length;
  const passwordStrength = passwordScore <= 2 ? "Weak" : passwordScore <= 4 ? "Medium" : "Strong";
  const passwordColor = passwordScore <= 2 ? "bg-red-500" : passwordScore <= 4 ? "bg-amber-500" : "bg-emerald-500";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors = {
      password: password.length < 8,
      confirm: !confirmPassword || password !== confirmPassword,
    };
    if (errors.password || errors.confirm) {
      setPasswordErrors(errors);
      setFeedback({
        type: "error",
        text: !password
          ? "Please enter a new password."
          : errors.password
            ? "Your password must be at least 8 characters."
            : !confirmPassword
              ? "Please confirm your new password."
              : "The passwords do not match.",
      });
      return;
    }

    setPasswordErrors({ password: false, confirm: false });
    setFeedback(null);
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setPasswordErrors({ password: true, confirm: false });
        setFeedback({ type: "error", text: error.message });
        return;
      }
      setPassword("");
      setConfirmPassword("");
      setCompleted(true);
      setFeedback({ type: "success", text: "Your password has been reset successfully." });
    } catch (error) {
      setFeedback({
        type: "error",
        text: error instanceof Error ? error.message : "We couldn't update your password. Request a new reset link.",
      });
    } finally {
      setSaving(false);
    }
  };

  const passwordInput = (
    field: "password" | "confirm",
    label: string,
    value: string,
    visible: boolean,
    setVisible: (next: boolean) => void,
    setValue: (next: string) => void,
    autoComplete: "new-password",
  ) => (
    <label className="block text-sm font-semibold text-[#14092A]">
      {label}
      <span className="relative mt-2 block">
        <input
          type={visible ? "text" : "password"}
          value={value}
          autoComplete={autoComplete}
          required
          minLength={field === "password" ? 8 : undefined}
          aria-invalid={passwordErrors[field]}
          onChange={(event) => {
            setValue(event.target.value);
            setPasswordErrors({ password: false, confirm: false });
            setFeedback(null);
          }}
          className={`w-full rounded-xl border bg-white px-3.5 py-3 pr-11 text-sm text-[#14092A] outline-none focus:ring-2 ${
            passwordErrors[field]
              ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
              : "border-[#E2E8F0] focus:border-[#6D28D9] focus:ring-purple-500/20"
          }`}
        />
        <button type="button" onClick={() => setVisible(!visible)} aria-label={`${visible ? "Hide" : "Show"} ${label}`} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#6D28D9]">
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </span>
    </label>
  );

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#13082A] px-4 py-6 text-[#14092A] sm:px-6 sm:py-8 lg:px-10">
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-32 h-[32rem] w-[32rem] rounded-full bg-[#6D28D9]/35 blur-[110px]" />
      <div aria-hidden="true" className="pointer-events-none absolute bottom-[-18rem] right-[-12rem] h-[38rem] w-[38rem] rounded-full bg-[#A855F7]/20 blur-[120px]" />

      <div className="relative mx-auto flex min-h-[calc(100vh-3rem)] max-w-[1080px] flex-col sm:min-h-[calc(100vh-4rem)]">
        <header className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-sm font-black">A</span>
            <span className="text-lg font-extrabold tracking-tight">
              AI<span className="bg-gradient-to-r from-[#C4B5FD] to-[#E9D5FF] bg-clip-text text-transparent">Mail</span>
            </span>
          </Link>
          <Link href="/login" className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.07] px-4 py-2 text-sm font-semibold text-purple-100 transition hover:border-white/20 hover:bg-white/10">
            <ArrowLeft className="h-4 w-4" />
            Back to sign in
          </Link>
        </header>

        <div className="flex flex-1 items-center py-8 sm:py-10">
          <section className="grid w-full overflow-hidden rounded-[2rem] border border-white/10 bg-white shadow-[0_35px_100px_rgba(5,2,20,0.45)] lg:grid-cols-[0.92fr_1.08fr]">
            <aside className="relative hidden overflow-hidden bg-[linear-gradient(145deg,#20104A_0%,#35117A_58%,#6D28D9_100%)] p-10 text-white lg:flex lg:flex-col lg:justify-between">
              <div aria-hidden="true" className="absolute -right-16 top-12 h-64 w-64 rounded-full border border-white/10" />
              <div aria-hidden="true" className="absolute -right-4 top-24 h-44 w-44 rounded-full border border-white/10" />
              <div aria-hidden="true" className="absolute bottom-[-7rem] left-[-7rem] h-72 w-72 rounded-full bg-fuchsia-400/20 blur-3xl" />

              <div className="relative">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-lg shadow-purple-950/20">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <p className="mt-6 text-xs font-bold uppercase tracking-[0.24em] text-purple-200">Secure password reset</p>
                <h2 className="mt-3 max-w-sm text-4xl font-bold leading-[1.08] tracking-tight">
                  A fresh start<br />for your account.
                </h2>
                <p className="mt-5 max-w-sm text-sm leading-7 text-purple-100/75">
                  Choose a new password to get back to your AIMail workspace. Your account security comes first.
                </p>
              </div>

              <div className="relative space-y-3">
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.07] px-4 py-3 backdrop-blur-sm">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10"><KeyRound className="h-4 w-4" /></span>
                  <div>
                    <p className="text-xs text-purple-200">Password tip</p>
                    <p className="mt-0.5 text-sm font-semibold">Use at least 8 characters</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 px-1 text-xs text-purple-200/75">
                  <Sparkles className="h-3.5 w-3.5" />
                  Your new password is kept private
                </div>
              </div>
            </aside>

            <div className="min-h-[520px] p-6 sm:p-10 lg:p-12">
              <div className="flex h-full flex-col">
                {!ready ? (
                  <div className="my-auto">
                    <span className="inline-flex items-center rounded-full border border-purple-100 bg-purple-50 px-3 py-1 text-xs font-bold text-[#6D28D9]">
                      Checking reset link
                    </span>
                    <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#14092A] sm:text-[2rem]">Verifying your link</h1>
                    <p className="mt-3 text-sm leading-6 text-[#64748B]">Please wait while we securely verify your password reset link.</p>
                    <div className="mt-7 h-1.5 w-full overflow-hidden rounded-full bg-purple-100">
                      <div className="h-full w-1/3 animate-pulse rounded-full bg-[#7C3AED]" />
                    </div>
                  </div>
                ) : pendingTokenHash ? (
                  <div className="my-auto">
                    <span className="inline-flex items-center rounded-full border border-purple-100 bg-purple-50 px-3 py-1 text-xs font-bold text-[#6D28D9]">
                      Link ready to verify
                    </span>
                    <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#14092A] sm:text-[2rem]">Confirm it&apos;s you</h1>
                    <p className="mt-3 text-sm leading-6 text-[#64748B]">
                      Your reset link is ready. Continue to verify it and choose a new password.
                    </p>
                    <div className="mt-6 rounded-2xl border border-[#EAE5F1] bg-[#FCFBFF] p-4">
                      <p className="text-sm font-bold text-[#14092A]">One more step</p>
                      <p className="mt-1.5 text-sm leading-6 text-[#64748B]">We wait for your confirmation before using the one-time link.</p>
                    </div>
                    <button type="button" onClick={() => void handleVerifyLink()} disabled={verifyingLink} className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#6D28D9] px-5 py-4 text-sm font-bold text-white shadow-[0_12px_30px_rgba(109,40,217,0.28)] transition hover:-translate-y-0.5 hover:bg-[#5B21B6] disabled:cursor-wait disabled:opacity-60 disabled:hover:translate-y-0">
                      {verifyingLink ? "Verifying link..." : "Verify link and continue"}
                      {!verifyingLink && <ArrowRight className="h-4 w-4" />}
                    </button>
                  </div>
                ) : !validLink ? (
                  <>
                    <div>
                      <span className="inline-flex items-center rounded-full border border-red-100 bg-red-50 px-3 py-1 text-xs font-bold text-red-700">
                        Reset link unavailable
                      </span>
                      <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#14092A] sm:text-[2rem]">This link can&apos;t be used</h1>
                      <p className="mt-3 text-sm leading-6 text-[#64748B]">
                        Password reset links can expire or be used only once. Request a fresh link and open the newest email.
                      </p>
                    </div>

                    {feedback && (
                      <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-medium leading-6 text-red-700">
                        {feedback.text}
                      </div>
                    )}

                    <div className="mt-7 rounded-2xl border border-[#EAE5F1] bg-[#FCFBFF] p-4">
                      <p className="text-sm font-bold text-[#14092A]">What to do next</p>
                      <p className="mt-1.5 text-sm leading-6 text-[#64748B]">Request another reset email. If you have requested multiple links, use the most recent one.</p>
                    </div>
                    <Link href="/forgot-password" className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#6D28D9] px-5 py-4 text-sm font-bold text-white shadow-[0_12px_30px_rgba(109,40,217,0.28)] transition hover:-translate-y-0.5 hover:bg-[#5B21B6] hover:shadow-[0_16px_34px_rgba(109,40,217,0.32)]">
                      Request a new reset link
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </>
                ) : completed ? (
                  <div className="my-auto">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
                      <CheckCircle2 className="h-7 w-7" />
                    </div>
                    <span className="mt-6 inline-flex items-center rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                      Password updated
                    </span>
                    <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#14092A] sm:text-[2rem]">You&apos;re all set.</h1>
                    <p className="mt-3 text-sm leading-6 text-[#64748B]">Your new password is ready. Sign in to continue to your AIMail workspace.</p>
                    {feedback && <p role="status" className="mt-4 text-sm font-medium text-emerald-700">{feedback.text}</p>}
                    <Link href="/login" className="mt-7 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#6D28D9] px-5 py-4 text-sm font-bold text-white shadow-[0_12px_30px_rgba(109,40,217,0.28)] transition hover:-translate-y-0.5 hover:bg-[#5B21B6]">
                      Go to sign in
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                ) : (
                  <>
                    <div>
                      <span className="inline-flex items-center rounded-full border border-purple-100 bg-purple-50 px-3 py-1 text-xs font-bold text-[#6D28D9]">
                        Password recovery
                      </span>
                      <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#14092A] sm:text-[2rem]">Set a new password</h1>
                      <p className="mt-3 text-sm leading-6 text-[#64748B]">Choose a strong password you haven&apos;t used before.</p>
                    </div>

                    <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
                      {passwordInput("password", "New Password", password, showPassword, setShowPassword, setPassword, "new-password")}
                      {password.length > 0 && (
                        <div className="-mt-2 rounded-xl border border-purple-100 bg-[#FAF8FF] px-3 py-2.5">
                          <div className="flex items-center justify-between text-[11px] font-semibold">
                            <span className="text-[#475569]">Password strength</span>
                            <span className={passwordScore <= 2 ? "text-red-600" : passwordScore <= 4 ? "text-amber-600" : "text-emerald-600"}>
                              {passwordStrength}
                            </span>
                          </div>
                          <div className="mt-1.5 flex gap-1">
                            {[0, 1, 2, 3, 4].map((index) => (
                              <span key={index} className={`h-1 flex-1 rounded-full ${index < passwordScore ? passwordColor : "bg-purple-100"}`} />
                            ))}
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {passwordChecks.map((check) => (
                              <span
                                key={check.label}
                                aria-label={check.label}
                                title={check.label}
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-medium leading-4 ${
                                  check.valid
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                    : "border-purple-100 bg-white text-[#64748B]"
                                }`}
                              >
                                {check.valid ? "✓" : "○"} {check.shortLabel}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {passwordInput("confirm", "Confirm New Password", confirmPassword, showConfirmPassword, setShowConfirmPassword, setConfirmPassword, "new-password")}
                      {feedback && (
                        <div role={feedback.type === "error" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-sm font-medium ${feedback.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
                          {feedback.text}
                        </div>
                      )}
                      <button type="submit" disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#6D28D9] px-5 py-4 text-sm font-bold text-white shadow-[0_12px_30px_rgba(109,40,217,0.28)] transition hover:-translate-y-0.5 hover:bg-[#5B21B6] disabled:cursor-wait disabled:opacity-60 disabled:hover:translate-y-0">
                        {saving ? "Updating password..." : "Update password"}
                        {!saving && <ArrowRight className="h-4 w-4" />}
                      </button>
                    </form>
                  </>
                )}

                <div className="mt-auto pt-8">
                  <p className="text-xs leading-5 text-[#94A3B8]">
                    Need to sign in instead?{" "}
                    <Link href="/login" className="font-bold text-[#6D28D9] hover:text-[#4C1D95]">Back to sign in</Link>
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
