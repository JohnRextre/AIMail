"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { createPortal } from "react-dom";
import { Camera, CheckCircle2, Eye, EyeOff, KeyRound, UserCircle2, X } from "lucide-react";

export interface EmployeeProfile {
  employeeId: string;
  firstName: string;
  lastName: string;
  name: string;
  photo: string | null;
  photoPath: string | null;
  photoError: string | null;
  photoFile: File | null;
  photoRemoved: boolean;
  email: string;
  phone: string;
  department: string;
}

interface ProfileTabProps {
  profile: EmployeeProfile;
  onSave: (profile: EmployeeProfile) => Promise<{
    profile: EmployeeProfile;
    warnings: string[];
  }>;
  onSavePhoto: (file: File) => Promise<{
    photo: string | null;
    photoPath: string | null;
    photoError: string | null;
    warnings: string[];
  }>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  onToast: (message: string) => void;
  onActivity?: (action: string, detail: string) => void;
}

function initials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "EM";
}

export function ProfileTab({ profile, onSave, onSavePhoto, onChangePassword, onToast, onActivity }: ProfileTabProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [form, setForm] = useState(profile);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [passwordErrors, setPasswordErrors] = useState<Partial<Record<"current" | "new" | "confirm", boolean>>>({});
  const [photoDraft, setPhotoDraft] = useState<string | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [photoZoom, setPhotoZoom] = useState(1);
  const [photoX, setPhotoX] = useState(0);
  const [photoY, setPhotoY] = useState(0);

  useEffect(() => {
    if (!passwordMessage) return;
    const timeout = window.setTimeout(() => setPasswordMessage(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [passwordMessage]);

  const updateForm = (updates: Partial<EmployeeProfile>) => setForm((previous) => ({ ...previous, ...updates }));

  const handlePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      onToast("Choose a JPG, PNG, or WebP profile photo.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onToast("Profile photos must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }
    if (photoDraft) URL.revokeObjectURL(photoDraft);
    setSelectedPhoto(file);
    setPhotoDraft(URL.createObjectURL(file));
    setPhotoZoom(1);
    setPhotoX(0);
    setPhotoY(0);
  };

  const applyPhoto = async () => {
    if (!photoDraft || !selectedPhoto) return;
    setIsSaving(true);
    try {
      const saved = await onSavePhoto(selectedPhoto);
      URL.revokeObjectURL(photoDraft);
      if (form.photo?.startsWith("blob:")) URL.revokeObjectURL(form.photo);
      updateForm({
        photo: saved.photo,
        photoPath: saved.photoPath,
        photoError: saved.photoError,
        photoFile: null,
        photoRemoved: false,
      });
      setPhotoDraft(null);
      setSelectedPhoto(null);
      if (fileRef.current) fileRef.current.value = "";
      onActivity?.("Profile photo uploaded", "A new profile photo was saved.");
      onToast(saved.warnings[0] ?? "Profile photo uploaded and saved.");
    } catch (saveError) {
      onToast(saveError instanceof Error ? saveError.message : "Could not save your profile photo.");
    } finally {
      setIsSaving(false);
    }
  };

  const cancelPhoto = () => {
    if (photoDraft) URL.revokeObjectURL(photoDraft);
    setPhotoDraft(null);
    setSelectedPhoto(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const removePhoto = () => {
    if (form.photo?.startsWith("blob:")) URL.revokeObjectURL(form.photo);
    updateForm({
      photo: null,
      photoFile: null,
      photoRemoved: true,
      photoError: null,
    });
  };

  const handleSave = async () => {
    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    if (!firstName || !lastName) {
      onToast("Please enter your full name.");
      return;
    }
    const updatedProfile = {
      ...form,
      firstName,
      lastName,
      name: `${firstName} ${lastName}`,
    };
    setIsSaving(true);
    try {
      const result = await onSave(updatedProfile);
      if (updatedProfile.photo?.startsWith("blob:")) URL.revokeObjectURL(updatedProfile.photo);
      setForm(result.profile);
      if (profile.name !== updatedProfile.name) {
        onActivity?.("Name changed", `Updated profile name to ${updatedProfile.name}.`);
      }
      if (updatedProfile.photoFile) {
        onActivity?.("Profile photo uploaded", "A new profile photo was saved.");
      } else if (updatedProfile.photoRemoved && profile.photoPath) {
        onActivity?.("Profile photo removed", "The profile photo was removed.");
      }
      const changedFields = [
        profile.employeeId !== updatedProfile.employeeId ? "employee ID" : null,
        profile.phone !== updatedProfile.phone ? "phone number" : null,
        profile.department !== updatedProfile.department ? "department" : null,
      ].filter((field): field is string => field !== null);
      if (changedFields.length > 0) {
        onActivity?.(
          "Profile details updated",
          `Updated ${changedFields.join(", ")}.`
        );
      }
      onToast(result.warnings[0] ?? "Profile updated");
    } catch (saveError) {
      onToast(saveError instanceof Error ? saveError.message : "Could not save your profile.");
    } finally {
      setIsSaving(false);
    }
  };

  const passwordChecks = [
    { label: "At least 8 characters", valid: newPassword.length >= 8 },
    { label: "One uppercase letter", valid: /[A-Z]/.test(newPassword) },
    { label: "One lowercase letter", valid: /[a-z]/.test(newPassword) },
    { label: "One number", valid: /\d/.test(newPassword) },
    { label: "One special character (e.g. ! @ # $)", valid: /[^A-Za-z0-9]/.test(newPassword) },
  ];
  const passwordScore = passwordChecks.filter((check) => check.valid).length;
  const passwordStrength = passwordScore <= 2 ? "Weak" : passwordScore <= 4 ? "Medium" : "Strong";
  const passwordColor = passwordScore <= 2 ? "bg-red-500" : passwordScore <= 4 ? "bg-amber-500" : "bg-emerald-500";

  const handlePassword = async () => {
    const nextErrors: typeof passwordErrors = {};
    if (!currentPassword) nextErrors.current = true;
    if (!newPassword || newPassword.length < 8) nextErrors.new = true;
    if (!confirmPassword) nextErrors.confirm = true;
    if (newPassword && confirmPassword && newPassword !== confirmPassword) {
      nextErrors.new = true;
      nextErrors.confirm = true;
    }

    if (Object.keys(nextErrors).length > 0) {
      setPasswordErrors(nextErrors);
      setPasswordMessage({
        type: "error",
        text: !currentPassword
          ? "Please enter your current password."
          : !newPassword
            ? "Please enter a new password."
          : newPassword.length < 8
            ? "New password must be at least 8 characters."
            : !confirmPassword
              ? "Please confirm your new password."
            : newPassword !== confirmPassword
              ? "New passwords do not match."
              : "Please complete all password fields.",
      });
      return;
    }

    setPasswordMessage(null);
    setIsChangingPassword(true);
    try {
      await onChangePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage({ type: "success", text: "Password updated successfully." });
      onActivity?.("Password changed", "Workspace password was updated successfully.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not update your password.";
      const currentPasswordWasRejected =
        message.toLowerCase().includes("current password") ||
        message.toLowerCase().includes("invalid login credentials");
      setPasswordErrors(currentPasswordWasRejected ? { current: true } : { new: true });
      setPasswordMessage({
        type: "error",
        text: message,
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  const passwordField = (
    key: "current" | "new" | "confirm",
    label: string,
    value: string,
    visible: boolean,
    setVisible: (value: boolean) => void,
  ) => (
    <label className="block text-sm font-semibold text-[#14092A]">
      {label}
      <span className="relative mt-2 block">
        <input
          type={visible ? "text" : "password"}
          value={value}
          aria-invalid={Boolean(passwordErrors[key])}
          onChange={(event) => {
            const nextValue = event.target.value;
            if (key === "current") setCurrentPassword(nextValue);
            if (key === "new") setNewPassword(nextValue);
            if (key === "confirm") setConfirmPassword(nextValue);
            setPasswordErrors((previous) => {
              const next = { ...previous };
              delete next[key];
              if (key === "new" || key === "confirm") {
                delete next.new;
                delete next.confirm;
              }
              return next;
            });
            setPasswordMessage(null);
          }}
          className={`w-full rounded-xl border bg-[#FAF8FF] px-3.5 py-3 pr-11 text-sm font-normal outline-none focus:ring-2 ${
            passwordErrors[key]
              ? "border-red-300 focus:border-red-500 focus:ring-red-500/15"
              : "border-purple-100 focus:border-[#6D28D9] focus:ring-purple-500/15"
          }`}
        />
        <button type="button" onClick={() => setVisible(!visible)} aria-label={`Show or hide ${label}`} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#6D28D9]">
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </span>
    </label>
  );

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-lg shadow-purple-950/10 sm:p-6"><div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-purple-400/15 blur-3xl" /><div className="relative flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-xl font-bold">My Profile</h2><p className="mt-1 text-sm text-purple-200/80">Manage your account details, profile photo, and login security.</p></div><span className="inline-flex w-fit rounded-full border border-purple-400/30 bg-white/10 px-3.5 py-1 text-xs font-semibold text-purple-100">Active • Employee</span></div></div>

      <div className="grid gap-5 lg:grid-cols-[1.1fr_1.9fr]">
        <div className="rounded-2xl border border-purple-100/80 bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-col items-center text-center"><div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#5B18E6] to-[#C084FC] text-2xl font-bold text-white ring-4 ring-purple-100">{form.photo ? <img src={form.photo} alt={`${form.name} profile`} className="h-full w-full object-cover" /> : initials(form.name)}</div><input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} className="hidden" /><div className="mt-4 flex flex-wrap justify-center gap-2"><button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-3.5 py-2 text-xs font-semibold text-white"><Camera className="h-3.5 w-3.5" /> Change Photo</button>{(form.photo || form.photoPath) && <button type="button" onClick={removePhoto} className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 px-3.5 py-2 text-xs font-semibold text-[#6D28D9] hover:bg-purple-50"><X className="h-3.5 w-3.5" /> Remove Photo</button>}</div>{form.photoError && <p role="alert" className="mt-2 text-xs text-red-600">{form.photoError}</p>}</div><div className="mt-6 space-y-3 border-t border-purple-100 pt-5 text-sm"><div className="flex justify-between gap-3"><span className="text-[#64748B]">Employee ID</span><span className="font-semibold text-[#14092A]">{form.employeeId || "Not set"}</span></div><div className="flex justify-between gap-3"><span className="text-[#64748B]">Name</span><span className="text-right font-semibold text-[#14092A]">{form.name}</span></div><div className="flex justify-between gap-3"><span className="text-[#64748B]">Role</span><span className="font-semibold text-[#14092A]">Employee</span></div><div className="flex justify-between gap-3"><span className="text-[#64748B]">Company</span><span className="font-semibold text-[#14092A]">FSudoLab</span></div><div className="flex justify-between gap-3"><span className="text-[#64748B]">Sending address</span><span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-semibold text-[#6D28D9]">hello@fsudolab.com</span></div></div></div>

        <div className="rounded-2xl border border-purple-100/80 bg-white p-5 shadow-sm sm:p-6"><div className="mb-5"><h3 className="text-base font-bold text-[#14092A]">Personal Information</h3><p className="mt-1 text-sm text-[#64748B]">Keep your employee details up to date.</p></div><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold text-[#14092A]">First Name<input maxLength={80} value={form.firstName} onChange={(event) => updateForm({ firstName: event.target.value, name: `${event.target.value} ${form.lastName}`.trim() })} className="mt-2 w-full rounded-xl border border-purple-100 bg-[#FAF8FF] px-3.5 py-3 text-sm font-normal outline-none focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/15" /></label><label className="text-sm font-semibold text-[#14092A]">Last Name<input maxLength={80} value={form.lastName} onChange={(event) => updateForm({ lastName: event.target.value, name: `${form.firstName} ${event.target.value}`.trim() })} className="mt-2 w-full rounded-xl border border-purple-100 bg-[#FAF8FF] px-3.5 py-3 text-sm font-normal outline-none focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/15" /></label><label className="text-sm font-semibold text-[#14092A]">Employee ID<input maxLength={50} value={form.employeeId} onChange={(event) => updateForm({ employeeId: event.target.value })} placeholder="Enter your employee ID" className="mt-2 w-full rounded-xl border border-purple-100 bg-[#FAF8FF] px-3.5 py-3 text-sm font-normal outline-none focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/15" /></label><label className="text-sm font-semibold text-[#14092A]">Work Email<input value={form.email} readOnly className="mt-2 w-full cursor-not-allowed rounded-xl border border-purple-100 bg-slate-50 px-3.5 py-3 text-sm text-[#64748B] outline-none" /></label><label className="text-sm font-semibold text-[#14092A]">Phone Number<input maxLength={40} value={form.phone} onChange={(event) => updateForm({ phone: event.target.value })} placeholder="+63 9XX XXX XXXX" className="mt-2 w-full rounded-xl border border-purple-100 bg-[#FAF8FF] px-3.5 py-3 text-sm font-normal outline-none focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/15" /></label><label className="text-sm font-semibold text-[#14092A]">Department / Team<input maxLength={100} value={form.department} onChange={(event) => updateForm({ department: event.target.value })} placeholder="Enter your department or team" className="mt-2 w-full rounded-xl border border-purple-100 bg-[#FAF8FF] px-3.5 py-3 text-sm font-normal outline-none focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/15" /></label></div><button type="button" onClick={handleSave} disabled={isSaving} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-purple-600/20 disabled:cursor-wait disabled:opacity-70"><CheckCircle2 className="h-4 w-4" /> {isSaving ? "Saving..." : "Save Profile"}</button></div>
      </div>

      <div className="rounded-2xl border border-purple-100/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]"><KeyRound className="h-5 w-5" /></span>
          <div>
            <h3 className="text-base font-bold text-[#14092A]">Account Security</h3>
            <p className="mt-1 text-sm text-[#64748B]">Change your workspace password.</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {passwordField("current", "Current Password", currentPassword, showCurrent, setShowCurrent)}
          {passwordField("new", "New Password", newPassword, showNew, setShowNew)}
          {passwordField("confirm", "Confirm New Password", confirmPassword, showConfirm, setShowConfirm)}
        </div>
        {passwordMessage && (
          <p role={passwordMessage.type === "error" ? "alert" : "status"} className={`mt-3 text-sm ${passwordMessage.type === "error" ? "text-red-600" : "text-emerald-700"}`}>
            {passwordMessage.text}
          </p>
        )}
        {newPassword && (
          <div className="mt-4 rounded-xl border border-purple-100 bg-[#FAF8FF] p-3">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#475569]">Password strength</span>
              <span className={passwordScore <= 2 ? "text-red-600" : passwordScore <= 4 ? "text-amber-600" : "text-emerald-600"}>{passwordStrength}</span>
            </div>
            <div className="mt-2 flex gap-1">{[0, 1, 2, 3, 4].map((index) => <span key={index} className={`h-1.5 flex-1 rounded-full ${index < passwordScore ? passwordColor : "bg-purple-100"}`} />)}</div>
            <div className="mt-3 grid gap-1 text-xs sm:grid-cols-2">
              {passwordChecks.map((check) => <span key={check.label} className={check.valid ? "text-emerald-600" : "text-[#64748B]"}>{check.valid ? "✓" : "○"} {check.label}</span>)}
            </div>
          </div>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button type="button" onClick={() => void handlePassword()} disabled={isChangingPassword} className="inline-flex items-center gap-2 rounded-xl border border-purple-200 bg-white px-5 py-3 text-sm font-semibold text-[#6D28D9] hover:bg-purple-50 disabled:cursor-wait disabled:opacity-60">
            <UserCircle2 className="h-4 w-4" /> {isChangingPassword ? "Updating..." : "Update Password"}
          </button>
        </div>
      </div>

      {photoDraft && typeof document !== "undefined"
        ? createPortal(
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
              <div role="dialog" aria-modal="true" className="w-full max-w-lg rounded-3xl border border-purple-200 bg-white p-6 shadow-2xl">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-[#14092A]">Adjust Profile Photo</h2>
                    <p className="mt-1 text-sm text-[#64748B]">Zoom and position your photo before saving it.</p>
                  </div>
                  <button type="button" onClick={cancelPhoto} disabled={isSaving} aria-label="Close photo editor" className="rounded-xl p-2 text-[#64748B] hover:bg-purple-50 disabled:opacity-50">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="mx-auto mt-5 flex h-64 w-64 items-center justify-center overflow-hidden rounded-full bg-[#14092A] ring-4 ring-purple-100">
                  <img src={photoDraft} alt="Profile preview" className="h-full w-full max-w-none object-cover" style={{ transform: `translate(${photoX}px, ${photoY}px) scale(${photoZoom})` }} />
                </div>
                <div className="mt-5 space-y-3">
                  <label className="block text-xs font-semibold text-[#475569]">Zoom<input type="range" min="1" max="2.5" step="0.05" value={photoZoom} onChange={(event) => setPhotoZoom(Number(event.target.value))} className="mt-1 w-full accent-[#6D28D9]" /></label>
                  <label className="block text-xs font-semibold text-[#475569]">Horizontal position<input type="range" min="-80" max="80" value={photoX} onChange={(event) => setPhotoX(Number(event.target.value))} className="mt-1 w-full accent-[#6D28D9]" /></label>
                  <label className="block text-xs font-semibold text-[#475569]">Vertical position<input type="range" min="-80" max="80" value={photoY} onChange={(event) => setPhotoY(Number(event.target.value))} className="mt-1 w-full accent-[#6D28D9]" /></label>
                </div>
                <div className="mt-6 flex justify-end gap-2">
                  <button type="button" onClick={cancelPhoto} disabled={isSaving} className="rounded-xl border border-purple-200 px-4 py-2.5 text-sm font-semibold text-[#475569] disabled:opacity-50">Cancel</button>
                  <button type="button" onClick={applyPhoto} disabled={isSaving} className="rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-70">{isSaving ? "Uploading..." : "Use This Photo"}</button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
