"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from "lucide-react";
import { FadeIn } from "@/components/ui/FadeIn";
import { createClient } from "@/lib/supabase/client";
import { recordAccountActivity } from "@/lib/supabase/activity";
import { isAdminSetupComplete } from "@/lib/supabase/setup-status";

function LoginLogo() {
  return (
    <span className="inline-flex items-center gap-1.5 text-2xl font-extrabold tracking-tight text-[#14092A]">
      AI
      <span className="bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] bg-clip-text text-transparent">Mail</span>
      <span className="h-2 w-2 rounded-full bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF]" />
    </span>
  );
}

function getSignInFeedback(error: unknown) {
  const details = typeof error === "object" && error !== null ? error : null;
  const code = details && "code" in details && typeof details.code === "string"
    ? details.code.toLowerCase()
    : "";
  const status = details && "status" in details && typeof details.status === "number"
    ? details.status
    : 0;
  const message = error instanceof Error
    ? error.message.toLowerCase()
    : details && "message" in details && typeof details.message === "string"
      ? details.message.toLowerCase()
      : "";

  if (code === "invalid_credentials" || message.includes("invalid login credentials")) {
    return { message: "The email or password you entered is incorrect.", invalidCredentials: true };
  }
  if (code === "email_not_confirmed") {
    return { message: "Please verify your email address before signing in.", invalidCredentials: false };
  }
  if (status === 429 || code.includes("rate_limit") || code.includes("too_many_requests")) {
    return { message: "Too many sign-in attempts. Please wait a moment and try again.", invalidCredentials: false };
  }
  if (error instanceof TypeError || message.includes("fetch") || message.includes("network")) {
    return { message: "Unable to connect right now. Check your internet connection and try again.", invalidCredentials: false };
  }
  return { message: "We couldn't sign you in. Please try again.", invalidCredentials: false };
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [passwordInvalid, setPasswordInvalid] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [showSetupLink, setShowSetupLink] = useState(false);

  useEffect(() => {
    if (!error) return;
    const timeout = window.setTimeout(() => setError(""), 5000);
    return () => window.clearTimeout(timeout);
  }, [error]);

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      try {
        const {
          data: { user },
          error: sessionError,
        } = await createClient().auth.getUser();

        if (sessionError && sessionError.name !== "AuthSessionMissingError") {
          throw sessionError;
        }
        if (active && user) {
          router.replace("/dashboard");
          return;
        }
      } catch {
        if (active) {
          setError("We couldn't check your sign-in session. Please try signing in again.");
        }
      } finally {
        if (active) setCheckingSession(false);
      }
    };

    void checkSession();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    let active = true;
    isAdminSetupComplete()
      .then((complete) => {
        if (active) setShowSetupLink(!complete);
      })
      .catch(() => {
        if (active) setShowSetupLink(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password.trim()) {
      setError("Please enter both your work email and password.");
      setEmailInvalid(!trimmedEmail);
      setPasswordInvalid(!password.trim());
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(trimmedEmail)) {
      setError("Please enter a valid work email address.");
      setEmailInvalid(true);
      return;
    }

    setError("");
    setEmailInvalid(false);
    setPasswordInvalid(false);
    setSubmitting(true);
    try {
      const supabase = createClient({ rememberMe });
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (signInError) {
        const feedback = getSignInFeedback(signInError);
        setError(feedback.message);
        setEmailInvalid(feedback.invalidCredentials);
        setPasswordInvalid(feedback.invalidCredentials);
        return;
      }

      try {
        await recordAccountActivity("Signed in", "Signed in to the AIMail workspace.");
      } catch (activityError) {
        console.error("Could not save sign-in activity.", activityError);
      }

      router.push("/dashboard");
      router.refresh();
    } catch (signInError) {
      const feedback = getSignInFeedback(signInError);
      setError(feedback.message);
      setEmailInvalid(feedback.invalidCredentials);
      setPasswordInvalid(feedback.invalidCredentials);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[radial-gradient(circle_at_10%_20%,rgba(109,40,217,0.35),transparent_28%),radial-gradient(circle_at_90%_80%,rgba(192,132,252,0.2),transparent_26%),linear-gradient(135deg,#14092A,#241047_52%,#0F0722)] text-[#14092A]">
      {/* Soft layered purple ambient glow shapes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 h-80 w-80 rounded-full bg-purple-500/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 -right-24 h-96 w-96 rounded-full bg-violet-600/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-400/10 blur-3xl"
      />

      {/* Top-Left Navigation */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium text-purple-200 transition-all duration-200 hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Home</span>
        </Link>
      </div>

      {/* Main Centered Content */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-10">
        <div className="grid w-full max-w-6xl grid-cols-1 items-center gap-8 lg:grid-cols-[1fr_440px_1fr] lg:gap-12">
          <aside className="hidden space-y-5 text-white lg:block">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-purple-300">A calmer outreach workflow</p>
            <h2 className="max-w-sm text-4xl font-bold leading-tight tracking-tight">AI Write Drafts. <span className="text-purple-300">Send safely.</span></h2>
            <p className="max-w-sm text-sm leading-relaxed text-purple-200/75">AIMail keeps every AI draft visible to employees before it reaches the company sending queue.</p>
            <div className="flex flex-wrap gap-2 text-xs font-semibold text-purple-100/80">
              <span className="rounded-full border border-purple-300/25 bg-white/10 px-3 py-1.5">AI made drafts</span>
              <span className="rounded-full border border-purple-300/25 bg-white/10 px-3 py-1.5">Employee approval</span>
            </div>
          </aside>

          <div className="mx-auto w-full max-w-[440px] lg:col-start-2">
          <FadeIn delay={0}>
            <div className="overflow-hidden rounded-3xl border border-purple-200/80 bg-white shadow-[0_25px_80px_rgba(8,3,25,0.38)]">
              {/* Purple top gradient accent bar */}
              <div className="h-1.5 w-full bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF]" />

              <div className="p-6 sm:p-8">
                {/* Card Header */}
                <div className="flex flex-col items-center text-center">
                  <LoginLogo />
                  <h1 className="mt-5 text-2xl font-bold tracking-tight text-[#14092A]">
                    Sign in to AIMail
                  </h1>
                  <p className="mt-1.5 text-sm text-[#475569]">
                    AI email outreach — FSudoLab
                  </p>
                </div>

                {/* Form */}
                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="mt-7 space-y-5"
                >
                  {error && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                    >
                      {error}
                    </div>
                  )}

                  {/* Work Email */}
                  <div>
                    <label
                      htmlFor="work-email"
                      className="block text-sm font-medium text-[#14092A]"
                    >
                      Work Email
                    </label>
                    <div className="relative mt-2">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
                      <input
                        id="work-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setEmailInvalid(false);
                          if (error) setError("");
                        }}
                        placeholder="name@fsudolab.com"
                        aria-invalid={emailInvalid}
                        className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#14092A] placeholder:text-[#94A3B8] transition-colors focus:outline-none focus:ring-2 ${emailInvalid ? "border-red-300 focus:border-red-500 focus:ring-red-500/20" : "border-[#E2E8F0] focus:border-[#6D28D9] focus:ring-purple-500/20"}`}
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div>
                    <label
                      htmlFor="password"
                      className="block text-sm font-medium text-[#14092A]"
                    >
                      Password
                    </label>
                    <div className="relative mt-2">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
                      <input
                        id="password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setPasswordInvalid(false);
                          if (error) setError("");
                        }}
                        placeholder="••••••••"
                        aria-invalid={passwordInvalid}
                        className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-10 text-sm text-[#14092A] placeholder:text-[#94A3B8] transition-colors focus:outline-none focus:ring-2 ${passwordInvalid ? "border-red-300 focus:border-red-500 focus:ring-red-500/20" : "border-[#E2E8F0] focus:border-[#6D28D9] focus:ring-purple-500/20"}`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#475569] transition-colors hover:text-[#14092A]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Options Row */}
                  <div className="flex items-center justify-between pt-0.5">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#475569] select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded border-[#CBD5E1] text-[#5B18E6] focus:ring-purple-500"
                      />
                      <span>Remember me</span>
                    </label>

                    <Link href="/forgot-password" className="text-xs font-semibold text-[#6D28D9] transition-colors hover:text-[#5B18E6]">
                      Forgot password?
                    </Link>
                  </div>

                  {/* Primary Submit Button */}
                  <button
                    type="submit"
                    disabled={submitting || checkingSession}
                    className="w-full rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-purple-600/25 transition-all duration-200 ease-out hover:from-[#4C12C7] hover:to-[#891EEB] hover:scale-[1.03] active:scale-[0.98] hover:shadow-lg hover:shadow-purple-600/30 disabled:opacity-60"
                  >
                    {checkingSession ? "Checking session..." : submitting ? "Signing in..." : "Sign In"}
                  </button>
                </form>

                {/* Access Note */}
                <div className="mt-6 border-t border-[#E2E8F0] pt-4 text-center">
                  <p className="text-xs leading-relaxed text-[#475569]">
                    Accounts are invite-only. Ask your System Admin if you need an invite for FSudoLab.
                  </p>
                </div>
              </div>
            </div>
          </FadeIn>

          {showSetupLink && (
            <FadeIn delay={100}>
              <div className="mt-5 rounded-2xl border border-purple-200/60 bg-white/95 p-4 text-center shadow-[0_15px_35px_rgba(8,3,25,0.18)] backdrop-blur-sm">
                <Link href="/setup" className="text-xs font-semibold text-[#6D28D9] hover:text-[#5B18E6]">First time here? Set up the System Admin account</Link>
              </div>
            </FadeIn>
          )}
          </div>

          <aside className="hidden space-y-4 lg:block">
            <div className="rounded-3xl border border-purple-300/20 bg-white/10 p-5 text-white backdrop-blur-md">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-purple-300">Inside AIMail</p>
              <div className="mt-5 space-y-4">
                {[
                  ["01", "Upload company lists"],
                  ["02", "AI writes drafts"],
                  ["03", "Employee approves drafts"],
                  ["04", "Send in batches"],
                ].map(([step, label]) => (
                  <div key={step} className="flex items-center gap-3 text-sm text-purple-100/80">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-purple-500/25 text-[10px] font-bold text-purple-200">{step}</span>
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
