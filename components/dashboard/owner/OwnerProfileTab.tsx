"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Camera, CheckCircle2, Eye, EyeOff, KeyRound, Mail, Smartphone } from "lucide-react";

export interface OwnerProfileData { firstName: string; lastName: string; name: string; title: string; phone: string; email: string; photo: string | null; }
interface Props {
  profile: OwnerProfileData;
  onSave: (profile: OwnerProfileData, photoFile: File | null, photoRemoved: boolean) => Promise<void>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}
const inputClass = "mt-2 w-full rounded-xl border border-purple-100 bg-[#FAF8FF] px-3.5 py-3 text-sm font-normal text-[#14092A] outline-none focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/15";

export function OwnerProfileTab({ profile, onSave, onChangePassword }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState(profile);
  const [saved, setSaved] = useState(false);
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [visible, setVisible] = useState({ current: false, next: false, confirm: false });
  const [passwordMessage, setPasswordMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [passwordErrors, setPasswordErrors] = useState<Partial<Record<"current" | "next" | "confirm", boolean>>>({});
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const hasProfileChanges =
    form.firstName !== profile.firstName ||
    form.lastName !== profile.lastName ||
    form.title !== profile.title ||
    form.phone !== profile.phone ||
    photoFile !== null ||
    photoRemoved;
  useEffect(() => {
    if (!passwordMessage) return;
    const timeout = window.setTimeout(() => setPasswordMessage(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [passwordMessage]);

  const initials = `${form.firstName[0] ?? ""}${form.lastName[0] ?? ""}`.toUpperCase();
  const update = (key: keyof OwnerProfileData, value: string | null) => {
    setForm((current) => ({ ...current, [key]: value }));
    setSaved(false);
    setProfileMessage(null);
  };
  const save = async () => {
    const next = { ...form, name: `${form.firstName.trim()} ${form.lastName.trim()}`.trim() };
    setIsSavingProfile(true);
    setProfileMessage(null);
    try {
      await onSave(next, photoFile, photoRemoved);
      setForm(next);
      setPhotoFile(null);
      setPhotoRemoved(false);
      setSaved(true);
      setProfileMessage({ type: "success", text: "Profile saved successfully." });
    } catch (error) {
      setProfileMessage({ type: "error", text: error instanceof Error ? error.message : "Could not save the profile." });
    } finally {
      setIsSavingProfile(false);
    }
  };
  const handlePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const photo = URL.createObjectURL(file);
    setPhotoFile(file);
    setPhotoRemoved(false);
    setForm((current) => ({ ...current, photo }));
    setSaved(false);
    setProfileMessage(null);
  };
  const updatePassword = async () => {
    const nextErrors: typeof passwordErrors = {};
    if (!passwords.current) nextErrors.current = true;
    if (!passwords.next || passwords.next.length < 8) nextErrors.next = true;
    if (!passwords.confirm) nextErrors.confirm = true;
    if (passwords.next && passwords.confirm && passwords.next !== passwords.confirm) {
      nextErrors.next = true;
      nextErrors.confirm = true;
    }

    if (Object.keys(nextErrors).length > 0) {
      setPasswordErrors(nextErrors);
      setPasswordMessage({
        type: "error",
        text: !passwords.current
          ? "Please enter your current password."
          : !passwords.next
            ? "Please enter a new password."
          : passwords.next.length < 8
            ? "Your new password must be at least 8 characters."
            : !passwords.confirm
              ? "Please confirm your new password."
            : passwords.next !== passwords.confirm
              ? "The new passwords do not match."
              : "Please complete all password fields.",
      });
      return;
    }

    setPasswordErrors({});
    setPasswordMessage(null);
    setIsChangingPassword(true);
    try {
      await onChangePassword(passwords.current, passwords.next);
      setPasswords({ current: "", next: "", confirm: "" });
      setPasswordMessage({ type: "success", text: "Password updated successfully." });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not update your password.";
      const currentPasswordWasRejected =
        message.toLowerCase().includes("current password") ||
        message.toLowerCase().includes("invalid login credentials");
      setPasswordErrors(currentPasswordWasRejected ? { current: true } : { next: true });
      setPasswordMessage({
        type: "error",
        text: message,
      });
    } finally {
      setIsChangingPassword(false);
    }
  };
  const passwordField = (key: "current" | "next" | "confirm", label: string) => <label className="text-sm font-semibold text-[#14092A]">{label}<span className="relative mt-2 block"><input type={visible[key] ? "text" : "password"} value={passwords[key]} aria-invalid={Boolean(passwordErrors[key])} onChange={(event) => { setPasswords((current) => ({ ...current, [key]: event.target.value })); setPasswordErrors((current) => { const next = { ...current }; delete next[key]; if (key === "next" || key === "confirm") { delete next.next; delete next.confirm; } return next; }); setPasswordMessage(null); }} className={`${inputClass} pr-11 ${passwordErrors[key] ? "border-red-300 bg-red-50 focus:border-red-500 focus:ring-red-500/15" : ""}`} /><button type="button" onClick={() => setVisible((current) => ({ ...current, [key]: !current[key] }))} aria-label={`Show or hide ${label}`} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]">{visible[key] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></span></label>;

  return <div className="space-y-5">
    <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6"><div className="relative flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-xl font-bold">My Profile</h2><p className="mt-1 text-sm text-purple-200/80">Manage your account details, profile photo, and login security.</p></div><span className="inline-flex w-fit rounded-full border border-purple-400/30 bg-white/10 px-3.5 py-1 text-xs font-semibold text-purple-100">Active · Owner</span></div></div>
    <div className="grid gap-5 lg:grid-cols-[1.1fr_1.9fr]">
      <div className="rounded-2xl border border-purple-100/80 bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-col items-center text-center"><div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#5B18E6] to-[#C084FC] text-2xl font-bold text-white ring-4 ring-purple-100">{form.photo ? <img src={form.photo} alt={`${form.name} profile`} className="h-full w-full object-cover" /> : initials}</div><input ref={fileRef} type="file" accept="image/*" onChange={handlePhoto} className="hidden" /><button type="button" onClick={() => fileRef.current?.click()} className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-3.5 py-2 text-xs font-semibold text-white"><Camera className="h-3.5 w-3.5" />Change Photo</button></div><div className="mt-6 space-y-3 border-t border-purple-100 pt-5 text-sm"><div className="flex justify-between gap-3"><span className="text-[#64748B]">Name</span><span className="text-right font-semibold text-[#14092A]">{form.name}</span></div><div className="flex justify-between gap-3"><span className="text-[#64748B]">Role</span><span className="font-semibold text-[#14092A]">Owner</span></div><div className="flex justify-between gap-3"><span className="text-[#64748B]">Company</span><span className="font-semibold text-[#14092A]">FSudoLab</span></div><div className="flex justify-between gap-3"><span className="text-[#64748B]">Sending address</span><span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-semibold text-[#6D28D9]">hello@fsudolab.com</span></div></div></div>
      <div className="rounded-2xl border border-purple-100/80 bg-white p-5 shadow-sm sm:p-6"><div className="mb-5"><h3 className="text-base font-bold text-[#14092A]">Personal Information</h3><p className="mt-1 text-sm text-[#64748B]">Keep your owner details up to date.</p></div><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold text-[#14092A]">First Name<input value={form.firstName} onChange={(event) => update("firstName", event.target.value)} className={inputClass} /></label><label className="text-sm font-semibold text-[#14092A]">Last Name<input value={form.lastName} onChange={(event) => update("lastName", event.target.value)} className={inputClass} /></label><label className="text-sm font-semibold text-[#14092A]">Title / Position<input value={form.title} onChange={(event) => update("title", event.target.value)} className={inputClass} /></label><label className="text-sm font-semibold text-[#14092A]">Work Email<input value={form.email} readOnly className={`${inputClass} cursor-not-allowed bg-slate-50 text-[#64748B]`} /></label><label className="text-sm font-semibold text-[#14092A] sm:col-span-2">Phone Number<div className="relative"><Smartphone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" /><input value={form.phone} onChange={(event) => update("phone", event.target.value)} placeholder="+63 9XX XXX XXXX" className={`${inputClass} pl-9`} /></div></label></div><button type="button" onClick={() => void save()} disabled={isSavingProfile || !hasProfileChanges} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-purple-600/20 disabled:cursor-not-allowed disabled:opacity-60"><CheckCircle2 className="h-4 w-4" />{isSavingProfile ? "Saving..." : "Save Profile"}</button>{saved && !profileMessage && <span className="ml-3 text-xs font-semibold text-emerald-700">Profile saved</span>} {profileMessage && <span role={profileMessage.type === "error" ? "alert" : "status"} className={`ml-3 text-xs font-semibold ${profileMessage.type === "error" ? "text-red-600" : "text-emerald-700"}`}>{profileMessage.text}</span>}</div>
    </div>
    <div className="rounded-2xl border border-purple-100/80 bg-white p-5 shadow-sm sm:p-6"><div className="mb-5 flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]"><KeyRound className="h-5 w-5" /></span><div><h3 className="text-base font-bold text-[#14092A]">Account Security</h3><p className="mt-1 text-sm text-[#64748B]">Change your workspace password.</p></div></div><div className="grid gap-4 md:grid-cols-3">{passwordField("current", "Current Password")}{passwordField("next", "New Password")}{passwordField("confirm", "Confirm New Password")}</div>{passwordMessage && <p role={passwordMessage.type === "error" ? "alert" : "status"} className={`mt-3 text-sm ${passwordMessage.type === "error" ? "text-red-600" : "text-emerald-700"}`}>{passwordMessage.text}</p>}<div className="mt-5 flex flex-wrap items-center gap-4"><button type="button" onClick={() => void updatePassword()} disabled={isChangingPassword || (!passwords.current && !passwords.next && !passwords.confirm)} className="inline-flex items-center gap-2 rounded-xl border border-purple-200 bg-white px-5 py-3 text-sm font-semibold text-[#6D28D9] hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-60">{isChangingPassword ? "Updating..." : "Update Password"}</button></div></div>
    <div className="grid gap-3 sm:grid-cols-2"><div className="flex items-center gap-3 rounded-xl bg-[#FAF8FF] p-4"><Mail className="h-5 w-5 text-[#6D28D9]" /><div><p className="text-xs text-[#64748B]">Work Email</p><p className="text-sm font-semibold text-[#14092A]">{form.email}</p></div></div><div className="flex items-center gap-3 rounded-xl bg-[#FAF8FF] p-4"><Mail className="h-5 w-5 text-[#6D28D9]" /><div><p className="text-xs text-[#64748B]">Monitored sender</p><p className="text-sm font-semibold text-[#14092A]">hello@fsudolab.com</p></div></div></div>
  </div>;
}
