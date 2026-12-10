"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { ArrowRight, Check, Eye, EyeOff, MailX, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const PASSWORD_RULES = [
  { id: "length", label: "At least 8 characters", test: (value: string) => value.length >= 8 },
  { id: "number", label: "At least 1 number", test: (value: string) => /\d/.test(value) },
  { id: "special", label: "At least 1 special character", test: (value: string) => /[^A-Za-z0-9]/.test(value) },
  { id: "upper", label: "At least 1 uppercase letter", test: (value: string) => /[A-Z]/.test(value) },
] as const;

const inputClass =
  "mt-1.5 w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm text-[#14092A] outline-none transition focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/20";
const passwordInputClass =
  "w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 pr-11 text-sm text-[#14092A] outline-none transition focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/20";

export default function AcceptInvitePage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [saving, setSaving] = useState(false);

  const metCount = PASSWORD_RULES.filter((rule) => rule.test(password)).length;
  const passwordsMismatch = confirmPassword.length > 0 && confirmPassword !== password;

  useEffect(() => {
    const supabase = createClient();
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const tokenHash = params.get("token_hash");
    const type = params.get("type");

    const loadAccount = async () => {
      const linkError = params.get("error_description") || params.get("error");
      if (linkError) {
        setError("This invite link is invalid or has expired. Ask your admin to resend it.");
        setReady(true);
        return;
      }

      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const accessToken = hash.get("access_token");
      const refreshToken = hash.get("refresh_token");

      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          setError("This invite link is invalid or has expired. Ask your admin to resend it.");
          setReady(true);
          return;
        }
      } else if (tokenHash && type) {
        const { error: verifyError } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: type as EmailOtpType,
        });
        if (verifyError) {
          setError("This invite link is invalid or has expired. Ask your admin to resend it.");
          setReady(true);
          return;
        }
      } else if (accessToken && refreshToken) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (sessionError) {
          setError("This invite link is invalid or has expired. Ask your admin to resend it.");
          setReady(true);
          return;
        }
      } else {
        setError("Open the invite link from your email to set a password.");
        setReady(true);
        return;
      }

      const { data } = await supabase.auth.getUser();
      if (!data.user?.email) {
        setError("This invite link is invalid or has expired. Ask your admin to resend it.");
        setReady(true);
        return;
      }

      const metadata = data.user.user_metadata ?? {};
      setFirstName(typeof metadata.first_name === "string" ? metadata.first_name : "");
      setLastName(typeof metadata.last_name === "string" ? metadata.last_name : "");
      setEmail(data.user.email);
      setReady(true);
    };

    void loadAccount();
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const unmetRule = PASSWORD_RULES.find((rule) => !rule.test(password));
    if (unmetRule) {
      setError(`Password needs: ${unmetRule.label.toLowerCase()}.`);
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    setSaving(true);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setSaving(false);
      setError(updateError.message);
      return;
    }

    const { data } = await supabase.auth.getUser();
    if (data.user) {
      await supabase.from("profiles").update({ status: "Active" }).eq("id", data.user.id);
    }

    router.push("/dashboard");
    router.refresh();
  };

  const strengthLabel = password.length === 0 ? "Not set" : metCount <= 1 ? "Weak" : metCount <= 3 ? "Medium" : "Strong";
  const strengthColor = metCount <= 1 ? "text-red-600" : metCount <= 3 ? "text-amber-600" : "text-emerald-600";
  const strengthBar = metCount <= 1 ? "bg-red-500" : metCount <= 3 ? "bg-amber-500" : "bg-emerald-500";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(157,43,255,0.16),transparent_32%),linear-gradient(180deg,#F7F3FF,#FAF8FF)] px-4 py-10 text-[#14092A]">
      <section className="w-full max-w-lg overflow-hidden rounded-[1.75rem] border border-purple-100 bg-white shadow-[0_24px_70px_rgba(76,29,149,0.14)]">
        {!ready ? (
          <div className="px-8 py-14 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#6D28D9]">Team invite</p>
            <h1 className="mt-3 text-2xl font-bold">Opening your invite</h1>
            <p className="mt-2 text-sm text-[#64748B]">Checking the link from your email.</p>
          </div>
        ) : !email ? (
          <div className="px-8 py-10 text-center sm:px-12 sm:py-12">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <MailX className="h-6 w-6" />
            </span>
            <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-[#6D28D9]">Team invite</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">This invite link has expired</h1>
            <p role="alert" className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[#64748B]">{error}</p>
            <Link href="/login" className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-600/20">
              Go to Sign In
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <>
            <div className="bg-[#14092A] px-6 py-7 text-white sm:px-8">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-purple-300">Team invite</p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight">Set your password</h1>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-purple-200">Your name and email are already on the invite. Choose a password to finish joining.</p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 p-6 sm:p-8">
              {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold">First Name<input value={firstName} readOnly className={`${inputClass} cursor-not-allowed bg-slate-50 text-[#64748B]`} /></label>
                <label className="block text-sm font-semibold">Last Name<input value={lastName} readOnly className={`${inputClass} cursor-not-allowed bg-slate-50 text-[#64748B]`} /></label>
              </div>
              <label className="block text-sm font-semibold">Work Email<input value={email} readOnly className={`${inputClass} cursor-not-allowed bg-slate-50 text-[#64748B]`} /></label>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold">Password<div className="relative mt-1.5"><input required type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" className={passwordInputClass} /><button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748B] hover:text-[#14092A]">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></label>
                <div>
                  <label className="block text-sm font-semibold">Confirm Password<div className="relative mt-1.5"><input required type={showConfirmPassword ? "text" : "password"} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" className={`${passwordInputClass} ${passwordsMismatch ? "border-red-300" : ""}`} /><button type="button" onClick={() => setShowConfirmPassword((current) => !current)} aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748B] hover:text-[#14092A]">{showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></label>
                  {passwordsMismatch && <p role="alert" className="mt-2 text-xs font-medium text-red-600">Passwords do not match.</p>}
                </div>
              </div>
              <div className="rounded-2xl border border-purple-100 bg-[#FAF8FF] p-4">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#64748B]">Password strength</span>
                  <span className={password.length > 0 ? strengthColor : "text-[#94A3B8]"}>{strengthLabel}</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-purple-100">
                  <div className={`h-full rounded-full ${password.length > 0 ? strengthBar : "bg-transparent"}`} style={{ width: `${password.length > 0 ? (metCount / PASSWORD_RULES.length) * 100 : 0}%` }} />
                </div>
                <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                  {PASSWORD_RULES.map((rule) => {
                    const met = rule.test(password);
                    return (
                      <li key={rule.id} className={`flex items-center gap-2 text-xs font-medium ${met ? "text-emerald-700" : "text-[#64748B]"}`}>
                        {met ? <Check className="h-3.5 w-3.5 shrink-0" /> : <X className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />}
                        {rule.label}
                      </li>
                    );
                  })}
                </ul>
              </div>
              <button type="submit" disabled={saving} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-600/20 disabled:opacity-60">{saving ? "Saving password..." : "Join workspace"} <ArrowRight className="h-4 w-4" /></button>
              <p className="text-center text-sm text-[#475569]">Already have an account? <Link href="/login" className="font-semibold text-[#6D28D9] hover:text-[#5B18E6]">Sign in</Link></p>
            </form>
          </>
        )}
      </section>
    </main>
  );
}
