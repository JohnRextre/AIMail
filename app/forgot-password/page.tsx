"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!feedback) return;
    const timeout = window.setTimeout(() => setFeedback(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setEmailInvalid(true);
      setFeedback({ type: "error", text: "Enter a valid email address." });
      return;
    }

    setEmailInvalid(false);
    setFeedback(null);
    setSending(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) {
        setFeedback({
          type: "error",
          text: "We couldn't send a reset email right now. Please try again.",
        });
        return;
      }

      setFeedback({
        type: "success",
        text: "If an account exists for that email, a password reset link is on its way.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        text: error instanceof Error ? error.message : "We couldn't send a reset email right now.",
      });
    } finally {
      setSending(false);
    }
  };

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
                <p className="mt-6 text-xs font-bold uppercase tracking-[0.24em] text-purple-200">Account recovery</p>
                <h2 className="mt-3 max-w-sm text-4xl font-bold leading-[1.08] tracking-tight">
                  Restore access,<br />stay protected.
                </h2>
                <p className="mt-5 max-w-sm text-sm leading-7 text-purple-100/75">
                  We&apos;ll send a secure, single-use link to the email address linked to your AIMail account.
                </p>
              </div>

              <div className="relative space-y-3">
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.07] px-4 py-3 backdrop-blur-sm">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10"><KeyRound className="h-4 w-4" /></span>
                  <div>
                    <p className="text-xs text-purple-200">Secure link</p>
                    <p className="mt-0.5 text-sm font-semibold">Expires after use</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 px-1 text-xs text-purple-200/75">
                  <Sparkles className="h-3.5 w-3.5" />
                  Your account stays private and protected
                </div>
              </div>
            </aside>

            <div className="min-h-[520px] p-6 sm:p-10 lg:p-12">
              <div className="flex h-full flex-col">
                <div>
                  <span className="inline-flex items-center rounded-full border border-purple-100 bg-purple-50 px-3 py-1 text-xs font-bold text-[#6D28D9]">
                    Password recovery
                  </span>
                  <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#14092A] sm:text-[2rem]">
                    Forgot your password?
                  </h1>
                  <p className="mt-3 max-w-md text-sm leading-6 text-[#64748B]">
                    Enter your work email and we&apos;ll prepare a secure reset link for you.
                  </p>
                </div>

                <form onSubmit={handleSubmit} noValidate className="mt-8">
                  <label htmlFor="reset-email" className="block text-sm font-bold text-[#14092A]">
                    Work email address
                  </label>
                  <div className="relative mt-2.5">
                    <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#7C6F94]" />
                    <input
                      id="reset-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      aria-invalid={emailInvalid}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        setEmailInvalid(false);
                        setFeedback(null);
                      }}
                      placeholder="you@fsudolab.com"
                      className={`w-full rounded-2xl border bg-[#FCFBFF] py-4 pl-12 pr-4 text-sm text-[#14092A] outline-none transition placeholder:text-[#AAA2B8] focus:ring-4 ${
                        emailInvalid
                          ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
                          : "border-[#DED8E9] focus:border-[#7C3AED] focus:ring-purple-500/10"
                      }`}
                    />
                  </div>

                  {feedback && (
                    <div role={feedback.type === "error" ? "alert" : "status"} className={`mt-4 rounded-xl border px-4 py-3 text-sm font-medium ${feedback.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
                      {feedback.text}
                    </div>
                  )}

                  <button type="submit" disabled={sending} className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#6D28D9] px-5 py-4 text-sm font-bold text-white shadow-[0_12px_30px_rgba(109,40,217,0.28)] transition hover:-translate-y-0.5 hover:bg-[#5B21B6] hover:shadow-[0_16px_34px_rgba(109,40,217,0.32)] disabled:cursor-wait disabled:opacity-60 disabled:hover:translate-y-0">
                    {sending ? "Sending secure link..." : "Send reset link"}
                    {!sending && <ArrowLeft className="h-4 w-4 rotate-180" />}
                  </button>
                </form>

                <div className="mt-auto pt-8">
                  <p className="text-xs leading-5 text-[#94A3B8]">
                    Remembered your password?{" "}
                    <Link href="/login" className="font-bold text-[#6D28D9] hover:text-[#4C1D95]">Sign in instead</Link>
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
