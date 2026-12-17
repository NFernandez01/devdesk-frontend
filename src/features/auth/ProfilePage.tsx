import { useEffect, useRef, useState, type FormEvent, type Ref, type RefObject } from "react";
import axios from "axios";
import { useTranslation } from "react-i18next";
import { useBlocker, useOutletContext } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Languages,
  LoaderCircle,
  LockKeyhole,
  Save,
  ShieldCheck,
  TriangleAlert,
  UserRound,
} from "lucide-react";

import { getInitials } from "../../lib/initials";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import LanguageSwitcher from "../../components/ui/LanguageSwitcher";
import type { Translations } from "../../i18n/locales/en";
import { useAuth } from "./useAuth";

const inputClass = "block w-full rounded-xl border bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-70";
const labelClass = "mb-2 block text-sm font-semibold text-slate-700";
const buttonClass = "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none sm:w-auto";

function fieldClass(error?: string) {
  return `${inputClass} ${error ? "border-red-400 focus:border-red-500 focus:ring-red-500/10" : "border-slate-200 hover:border-slate-300"}`;
}

function Feedback({ message, type }: { message: string; type: "error" | "success" }) {
  const isError = type === "error";
  const Icon = isError ? AlertCircle : CheckCircle2;

  return (
    <div
      role={isError ? "alert" : "status"}
      tabIndex={isError ? -1 : undefined}
      ref={isError ? (element) => { element?.focus(); } : undefined}
      className={`flex items-start gap-3 rounded-xl border p-4 text-sm leading-5 outline-none ${
        isError ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"
      }`}
    >
      <Icon size={18} className="shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  disabled: boolean;
  inputRef: Ref<HTMLInputElement>;
  error?: string;
  hint?: string;
}

function PasswordField({ id, label, value, onChange, autoComplete, disabled, inputRef, error, hint }: PasswordFieldProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <label htmlFor={id} className={labelClass}>{label}</label>
      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          type={visible ? "text" : "password"}
          className={`${fieldClass(error)} pr-12`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          required
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          disabled={disabled}
          aria-label={t(visible ? "profile.security.hide" : "profile.security.show", { field: label.toLowerCase() })}
          aria-pressed={visible}
          className="absolute inset-y-0 right-1 flex w-11 items-center justify-center rounded-lg text-slate-400 transition hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-50"
        >
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
      {hint && <p id={`${id}-hint`} className="mt-2 text-xs leading-5 text-slate-500">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}

// Se guarda la clave del mensaje, no el texto: así cambia con el idioma.
type ValidationKey = keyof Translations["profile"]["validation"];
type ProfileErrors = Partial<Record<"name" | "email", ValidationKey>>;
type PasswordErrors = Partial<Record<"current" | "new" | "confirm", ValidationKey>>;

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { t } = useTranslation();
  const unsavedChangesRef = useOutletContext<RefObject<boolean>>();
  const [draft, setDraft] = useState<{ userId: string; name?: string; email?: string } | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profileErrors, setProfileErrors] = useState<ProfileErrors>({});
  const [passwordErrors, setPasswordErrors] = useState<PasswordErrors>({});
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [saving, setSaving] = useState<"profile" | "password" | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const currentPasswordRef = useRef<HTMLInputElement>(null);
  const newPasswordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);

  const currentDraft = draft?.userId === user?.id ? draft : null;
  const name = currentDraft?.name ?? user?.name ?? "";
  const email = currentDraft?.email ?? user?.email ?? "";
  const hasChanges = Boolean(user) && (
    name.trim() !== user?.name || email.trim().toLowerCase() !== user?.email
  );
  const disabled = Boolean(saving);
  const isDirty = hasChanges || Boolean(currentPassword || newPassword || confirmPassword);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname,
  );
  const accountStatus = user?.is_active === true ? "active" : user?.is_active === false ? "inactive" : "signedIn";

  useEffect(() => {
    unsavedChangesRef.current = isDirty;
    return () => { unsavedChangesRef.current = false; };
  }, [isDirty, unsavedChangesRef]);

  useEffect(() => {
    if (!isDirty) return;
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  function updateDraft(field: "name" | "email", value: string) {
    if (!user) return;
    setDraft((current) => ({
      ...(current?.userId === user.id ? current : { userId: user.id }),
      [field]: value,
    }));
    setProfileErrors((current) => ({ ...current, [field]: undefined }));
    setProfileSuccess("");
  }

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !hasChanges || saving) return;
    setProfileError("");
    setProfileSuccess("");

    const errors: ProfileErrors = {};
    if (!name.trim()) errors.name = "nameRequired";
    if (!email.trim() || emailRef.current?.validity.typeMismatch) errors.email = "emailInvalid";
    setProfileErrors(errors);
    if (errors.name || errors.email) {
      (errors.name ? nameRef : emailRef).current?.focus();
      return;
    }

    setSaving("profile");
    try {
      await updateProfile({
        name: name.trim(),
        email: email.trim().toLowerCase(),
      });
      setDraft(null);
      setProfileSuccess(t("profile.personal.success"));
    } catch (error: unknown) {
      const message = axios.isAxiosError(error) ? error.response?.data?.message : undefined;
      setProfileError(typeof message === "string" ? message : t("profile.personal.error"));
    } finally {
      setSaving(null);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setPasswordError("");
    setPasswordSuccess("");

    const errors: PasswordErrors = {};
    if (!currentPassword) errors.current = "currentRequired";
    if (!newPassword) errors.new = "newRequired";
    else if (newPassword.length < 12) errors.new = "newTooShort";
    else if (new TextEncoder().encode(newPassword).length > 72) errors.new = "newTooLong";
    if (!confirmPassword) errors.confirm = "confirmRequired";
    else if (newPassword !== confirmPassword) errors.confirm = "mismatch";
    setPasswordErrors(errors);
    if (errors.current || errors.new || errors.confirm) {
      (errors.current ? currentPasswordRef : errors.new ? newPasswordRef : confirmPasswordRef).current?.focus();
      return;
    }

    setSaving("password");
    try {
      await updateProfile({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordSuccess(t("profile.security.success"));
    } catch (error: unknown) {
      const message = axios.isAxiosError(error) ? error.response?.data?.message : undefined;
      setPasswordError(typeof message === "string" ? message : t("profile.security.error"));
    } finally {
      setSaving(null);
    }
  }

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <header className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="h-2 bg-gradient-to-r from-blue-600 via-indigo-500 to-sky-400" />
        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-xl font-bold text-blue-700 ring-1 ring-blue-100">
              {getInitials(user?.name ?? user?.email)}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">{t("profile.eyebrow")}</p>
              <h1 className="mt-1 truncate text-2xl font-bold tracking-tight text-slate-900">{t("profile.title")}</h1>
              <p className="mt-1 truncate text-sm text-slate-500">{user?.email}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {user?.role && <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">{t(`roles.${user.role}`)}</span>}
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${accountStatus === "inactive" ? "bg-slate-100 text-slate-600" : "bg-emerald-50 text-emerald-700"}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${accountStatus === "inactive" ? "bg-slate-400" : "bg-emerald-500"}`} aria-hidden="true" />
              {t(`profile.status.${accountStatus}`)}
            </span>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <section aria-labelledby="personal-heading" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-7 flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><UserRound size={21} aria-hidden="true" /></div>
            <div>
              <h2 id="personal-heading" className="text-lg font-semibold text-slate-900">{t("profile.personal.title")}</h2>
              <p className="mt-1 text-sm leading-5 text-slate-500">{t("profile.personal.description")}</p>
            </div>
            {blocker.state === "blocked" && (
              <ConfirmDialog
                title={t("profile.discard.title")}
                description={t("profile.discard.description")}
                confirmLabel={t("profile.discard.confirm")}
                cancelLabel={t("profile.discard.cancel")}
                icon={<TriangleAlert size={22} />}
                variant="danger"
                isLoading={disabled}
                loadingLabel={t("common.saving")}
                onCancel={() => blocker.reset()}
                onConfirm={() => blocker.proceed()}
              />
            )}
          </div>
          <form onSubmit={handleProfileSubmit} noValidate className="space-y-5">
            <div>
              <label htmlFor="profile-name" className={labelClass}>{t("profile.personal.name")}</label>
              <input ref={nameRef} id="profile-name" className={fieldClass(profileErrors.name)} value={name} onChange={(event) => updateDraft("name", event.target.value)} autoComplete="name" required maxLength={100} disabled={disabled || !user} aria-invalid={profileErrors.name ? true : undefined} aria-describedby={profileErrors.name ? "profile-name-error" : undefined} />
              {profileErrors.name && <p id="profile-name-error" className="mt-2 text-xs text-red-600">{t(`profile.validation.${profileErrors.name}`)}</p>}
            </div>
            <div>
              <label htmlFor="profile-email" className={labelClass}>{t("profile.personal.email")}</label>
              <input ref={emailRef} id="profile-email" type="email" className={fieldClass(profileErrors.email)} value={email} onChange={(event) => updateDraft("email", event.target.value)} autoComplete="email" required maxLength={150} disabled={disabled || !user} aria-invalid={profileErrors.email ? true : undefined} aria-describedby={profileErrors.email ? "profile-email-error" : undefined} />
              {profileErrors.email && <p id="profile-email-error" className="mt-2 text-xs text-red-600">{t(`profile.validation.${profileErrors.email}`)}</p>}
            </div>
            {profileError && <Feedback message={profileError} type="error" />}
            {profileSuccess && <Feedback message={profileSuccess} type="success" />}
            <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">{hasChanges ? t("profile.personal.unsaved") : t("profile.personal.noChanges")}</p>
              <button type="submit" disabled={disabled || !hasChanges} className={buttonClass}>
                {saving === "profile" ? <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
                {saving === "profile" ? t("common.saving") : t("profile.personal.save")}
              </button>
            </div>
          </form>
        </section>

        <section aria-labelledby="security-heading" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-7 flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><ShieldCheck size={21} aria-hidden="true" /></div>
            <div>
              <h2 id="security-heading" className="text-lg font-semibold text-slate-900">{t("profile.security.title")}</h2>
              <p className="mt-1 text-sm leading-5 text-slate-500">{t("profile.security.description")}</p>
            </div>
          </div>
          <form onSubmit={handlePasswordSubmit} noValidate className="space-y-5">
            <PasswordField id="password-current" label={t("profile.security.current")} value={currentPassword} onChange={(value) => { setCurrentPassword(value); setPasswordErrors((current) => ({ ...current, current: undefined })); setPasswordSuccess(""); }} autoComplete="current-password" disabled={disabled || !user} inputRef={currentPasswordRef} error={passwordErrors.current && t(`profile.validation.${passwordErrors.current}`)} />
            <PasswordField id="profile-new-password" label={t("profile.security.new")} value={newPassword} onChange={(value) => { setNewPassword(value); setPasswordErrors((current) => ({ ...current, new: undefined, confirm: undefined })); setPasswordSuccess(""); }} autoComplete="new-password" disabled={disabled || !user} inputRef={newPasswordRef} error={passwordErrors.new && t(`profile.validation.${passwordErrors.new}`)} hint={t("profile.security.hint")} />
            <PasswordField id="profile-confirm-password" label={t("profile.security.confirm")} value={confirmPassword} onChange={(value) => { setConfirmPassword(value); setPasswordErrors((current) => ({ ...current, confirm: undefined })); setPasswordSuccess(""); }} autoComplete="new-password" disabled={disabled || !user} inputRef={confirmPasswordRef} error={passwordErrors.confirm && t(`profile.validation.${passwordErrors.confirm}`)} />
            {passwordError && <Feedback message={passwordError} type="error" />}
            {passwordSuccess && <Feedback message={passwordSuccess} type="success" />}
            <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-5 text-slate-500">{t("profile.security.sessionsNote")}</p>
              <button type="submit" disabled={disabled || !user} className={buttonClass}>
                {saving === "password" ? <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <LockKeyhole size={16} aria-hidden="true" />}
                {saving === "password" ? t("profile.security.submitting") : t("profile.security.submit")}
              </button>
            </div>
          </form>
        </section>

        <section aria-labelledby="preferences-heading" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-2">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600"><Languages size={21} aria-hidden="true" /></div>
              <div>
                <h2 id="preferences-heading" className="text-lg font-semibold text-slate-900">{t("profile.preferences.title")}</h2>
                <p className="mt-1 text-sm leading-5 text-slate-500">{t("profile.preferences.description")}</p>
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-700">{t("language.label")}</p>
              <LanguageSwitcher tone="light" />
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
