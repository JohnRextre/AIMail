"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock3, Eye, EyeOff, Mail, ShieldCheck } from "lucide-react";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm text-[#14092A] outline-none transition focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/20";

function Logo() {
  return (
    <span className="inline-flex items-center gap-1.5 text-2xl font-extrabold tracking-tight text-[#14092A]">
      AI<span className="bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] bg-clip-text text-transparent">Mail</span>
      <span className="h-2 w-2 rounded-full bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF]" />
    </span>
  );
}

export default function SetupPage() {
  const [form, setForm] = useState({
    company: "FSudoLab",
    firstName: "Marco",
    lastName: "Mendoza",
    email: "admin@fsudolab.com",
    password: "FSudoLab2026!",
    confirmPassword: "FSudoLab2026!",
  });
  const [created, setCreated] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const update = (key: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match yet.");
      return;
    }
    setError("");
    setCreated(true);
  };

  return (
    <main className="min-h-screen bg-[#FAF8FF] px-4 py-8 text-[#14092A] sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" aria-label="AIMail home"><Logo /></Link>
          <Link href="/login" className="text-sm font-semibold text-[#6D28D9] hover:text-[#5B18E6]">Already have an invite? Sign in</Link>
        </div>

        {created ? (
          <section className="rounded-3xl border border-purple-100 bg-white p-8 text-center shadow-[0_20px_60px_rgba(76,29,149,0.12)] sm:p-12">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600"><CheckCircle2 /></span>
            <h1 className="mt-5 text-2xl font-bold">Your admin workspace is ready</h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#475569]">The sample admin account for {form.email} has been saved in this demo. You can now invite owners and employees.</p>
            <Link href="/dashboard?role=admin" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-600/20">Continue to Team & Invites <ArrowRight className="h-4 w-4" /></Link>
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
                  <label className="text-sm font-semibold">Password<div className="relative"><input required type={showPassword ? "text" : "password"} value={form.password} onChange={(e) => update("password", e.target.value)} className={`${inputClass} pr-11`} /><button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></label>
                  <label className="text-sm font-semibold">Confirm Password<div className="relative"><input required type={showConfirmPassword ? "text" : "password"} value={form.confirmPassword} onChange={(e) => update("confirmPassword", e.target.value)} className={`${inputClass} pr-11`} /><button type="button" onClick={() => setShowConfirmPassword((current) => !current)} aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]">{showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></label>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-purple-100 bg-[#FAF8FF] p-4 text-sm text-[#475569]"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#6D28D9]" /><span>This is a demo setup. Nothing is sent or saved to a real account yet.</span></div>
              <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-600/20 transition hover:opacity-90">Create Admin Account &amp; Continue <ArrowRight className="h-4 w-4" /></button>
            </form>
          </section>
        )}
        <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-[#64748B]"><Clock3 className="h-3.5 w-3.5" /> You can invite your team after setup.</p>
      </div>
    </main>
  );
}
