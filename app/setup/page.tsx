"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, CheckCircle2, Clock3, Eye, EyeOff, Mail, ShieldCheck, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isAdminSetupComplete } from "@/lib/supabase/setup-status";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm text-[#14092A] outline-none transition focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/20";

const PASSWORD_RULES = [
  { id: "length", label: "At least 8 characters", test: (value: string) => value.length >= 8 },
  { id: "number", label: "At least 1 number", test: (value: string) => /\d/.test(value) },
  { id: "special", label: "At least 1 special character", test: (value: string) => /[^A-Za-z0-9]/.test(value) },
  { id: "upper", label: "At least 1 uppercase letter", test: (value: string) => /[A-Z]/.test(value) },
] as const;

function passwordStrength(password: string) {
  const met = PASSWORD_RULES.filter((rule) => rule.test(password)).length;
  if (met <= 1) return { label: "Weak", met, bar: "bg-red-500", text: "text-red-600" };
  if (met <= 3) return { label: "Medium", met, bar: "bg-amber-500", text: "text-amber-600" };
  return { label: "Strong", met, bar: "bg-emerald-500", text: "text-emerald-600" };
}

function Logo() {
  return (
    <span className="inline-flex items-center gap-1.5 text-2xl font-extrabold tracking-tight text-[#14092A]">
      AI<span className="bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] bg-clip-text text-transparent">Mail</span>
      <span className="h-2 w-2 rounded-full bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF]" />
    </span>
  );
}

export default function SetupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    company: "FSudoLab",
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [created, setCreated] = useState(false);
  const [needsEmailConfirm, setNeedsEmailConfirm] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [setupClosed, setSetupClosed] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    isAdminSetupComplete()
      .then((complete) => {
        if (active) setSetupClosed(complete);
      })
      .catch(() => {
        if (active) setSetupClosed(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const update = (key: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  const strength = passwordStrength(form.password);
  const confirmIsEmpty = form.confirmPassword.length === 0;
  const passwordsMismatch = !confirmIsEmpty && form.confirmPassword !== form.password;
  const passwordsMatch = !confirmIsEmpty && form.confirmPassword === form.password;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const unmetRule = PASSWORD_RULES.find((rule) => !rule.test(form.password));
    if (unmetRule) {
      setError(`Password needs: ${unmetRule.label.toLowerCase()}.`);
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match yet.");
      return;
    }

    const alreadyComplete = setupClosed || (await isAdminSetupComplete());
    if (alreadyComplete) {
      setSetupClosed(true);
      setSubmitting(false);
      return;
    }

    setError("");
    setSubmitting(true);
    let supabase;
    try {
      supabase = createClient();
    } catch (clientError) {
      setSubmitting(false);
      setError(clientError instanceof Error ? clientError.message : "Supabase is not configured.");
      return;
    }
    const fullName = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
      options: {
        data: {
          role: "System Admin",
          first_name: form.firstName.trim(),
          last_name: form.lastName.trim(),
          full_name: fullName,
        },
      },
    });
    setSubmitting(false);

    if (signUpError) {
      setError(signUpError.message);
      return;
    }

    if (data.session && data.user) {
      await supabase
        .from("profiles")
        .update({
          role: "System Admin",
          first_name: form.firstName.trim(),
          last_name: form.lastName.trim(),
          full_name: fullName,
          access_summary: "Manage sending rules, users, API keys, and blocked list",
        })
        .eq("id", data.user.id);
      await supabase
        .from("workspace_settings")
        .update({ company_name: form.company.trim() || "FSudoLab" })
        .eq("id", 1);
      router.push("/dashboard");
      router.refresh();
      return;
    }

    setNeedsEmailConfirm(true);
    setCreated(true);
  };

  return (
    <main className="min-h-screen bg-[#FAF8FF] px-4 py-8 text-[#14092A] sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-6">
          <Link href="/" aria-label="AIMail home"><Logo /></Link>
        </div>

        {setupClosed === null ? (
          <section className="rounded-3xl border border-purple-100 bg-white p-8 text-center text-sm font-medium text-[#475569] shadow-[0_20px_60px_rgba(76,29,149,0.12)]">
            Checking workspace setup...
          </section>
        ) : setupClosed ? (
          <section className="rounded-3xl border border-purple-100 bg-white p-8 text-center shadow-[0_20px_60px_rgba(76,29,149,0.12)] sm:p-12">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-100 text-[#6D28D9]"><ShieldCheck /></span>
            <h1 className="mt-5 text-2xl font-bold">System Admin setup is closed</h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#475569]">An admin account already exists for this workspace. New teammates join by invite, then sign in.</p>
            <Link href="/login" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-600/20">Go to Sign In <ArrowRight className="h-4 w-4" /></Link>
          </section>
        ) : created ? (
          <section className="rounded-3xl border border-purple-100 bg-white p-8 text-center shadow-[0_20px_60px_rgba(76,29,149,0.12)] sm:p-12">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600"><CheckCircle2 /></span>
            <h1 className="mt-5 text-2xl font-bold">{needsEmailConfirm ? "Confirm your email" : "Your admin workspace is ready"}</h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#475569]">{needsEmailConfirm ? `Supabase sent a confirmation link to ${form.email}. Open it, then sign in.` : `The System Admin account for ${form.email} is saved. You can invite owners and employees next.`}</p>
            <Link href="/login" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-600/20">Continue to Sign In <ArrowRight className="h-4 w-4" /></Link>
          </section>
        ) : (
          <section className="overflow-hidden rounded-3xl border border-purple-100 bg-white shadow-[0_20px_60px_rgba(76,29,149,0.12)]">
            <div className="bg-[#14092A] px-6 py-7 text-white sm:px-10">
              <div className="flex flex-wrap items-center gap-2"><span className="rounded-full border border-purple-300/30 bg-purple-500/20 px-3 py-1 text-xs font-semibold text-purple-200">First-Time Setup</span><span className="text-xs text-purple-200/70">One admin account to start</span></div>
              <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">Set up your System Admin account</h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-purple-200/80">Create the main System Admin account to manage your company workspace and team invites.</p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-6 p-6 sm:p-10">
              {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}
              <div className="space-y-5">
                <label className="block text-sm font-semibold">Company / Workspace Name<input required value={form.company} onChange={(e) => update("company", e.target.value)} className={inputClass} /></label>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="text-sm font-semibold">Admin First Name<input required value={form.firstName} onChange={(e) => update("firstName", e.target.value)} className={inputClass} /></label>
                  <label className="text-sm font-semibold">Admin Last Name<input required value={form.lastName} onChange={(e) => update("lastName", e.target.value)} className={inputClass} /></label>
                </div>
                <label className="block text-sm font-semibold">Admin Work Email<div className="relative"><Mail className="pointer-events-none absolute left-3 top-4 h-4 w-4 text-[#94A3B8]" /><input required type="email" value={form.email} onChange={(e) => update("email", e.target.value)} className={`${inputClass} pl-9`} /></div></label>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="text-sm font-semibold">Password<div className="relative"><input required type={showPassword ? "text" : "password"} value={form.password} onChange={(e) => update("password", e.target.value)} autoComplete="new-password" className={`${inputClass} pr-11`} /><button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></label>
                  <div>
                    <label className="text-sm font-semibold">Confirm Password<div className="relative"><input required type={showConfirmPassword ? "text" : "password"} value={form.confirmPassword} onChange={(e) => update("confirmPassword", e.target.value)} autoComplete="new-password" aria-invalid={passwordsMismatch || (form.password.length > 0 && confirmIsEmpty)} className={`${inputClass} pr-11 ${passwordsMismatch ? "border-red-300 focus:border-red-500 focus:ring-red-500/20" : ""}`} /><button type="button" onClick={() => setShowConfirmPassword((current) => !current)} aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]">{showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></label>
                    {form.password.length > 0 && confirmIsEmpty && (
                      <p role="status" className="mt-2 text-xs font-medium text-amber-700">Confirm password is still empty.</p>
                    )}
                    {passwordsMismatch && (
                      <p role="alert" className="mt-2 text-xs font-medium text-red-600">Passwords do not match.</p>
                    )}
                    {passwordsMatch && (
                      <p role="status" className="mt-2 text-xs font-medium text-emerald-700">Passwords match.</p>
                    )}
                  </div>
                </div>
                <div className="rounded-2xl border border-purple-100 bg-[#FAF8FF] p-4">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#64748B]">Password strength</span>
                    <span className={form.password.length > 0 ? strength.text : "text-[#94A3B8]"}>{form.password.length > 0 ? strength.label : "Not set"}</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-purple-100">
                    <div className={`h-full rounded-full transition-all ${form.password.length > 0 ? strength.bar : "bg-transparent"}`} style={{ width: `${form.password.length > 0 ? (strength.met / PASSWORD_RULES.length) * 100 : 0}%` }} />
                  </div>
                  <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                    {PASSWORD_RULES.map((rule) => {
                      const met = rule.test(form.password);
                      return (
                        <li key={rule.id} className={`flex items-center gap-2 text-xs font-medium ${met ? "text-emerald-700" : "text-[#64748B]"}`}>
                          {met ? <Check className="h-3.5 w-3.5 shrink-0" /> : <X className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />}
                          {rule.label}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-purple-100 bg-[#FAF8FF] p-4 text-sm text-[#475569]"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#6D28D9]" /><span>This creates the first System Admin in Supabase. If email confirmation is on, open the link before signing in.</span></div>
              <button type="submit" disabled={submitting} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-600/20 transition hover:opacity-90 disabled:opacity-60">{submitting ? "Creating account..." : "Create Admin Account & Continue"} <ArrowRight className="h-4 w-4" /></button>
              <p className="text-center text-sm text-[#475569]">Already have an invite? <Link href="/login" className="font-semibold text-[#6D28D9] hover:text-[#5B18E6]">Sign in</Link></p>
            </form>
          </section>
        )}
        <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-[#64748B]"><Clock3 className="h-3.5 w-3.5" /> You can invite your team after setup.</p>
      </div>
    </main>
  );
}
