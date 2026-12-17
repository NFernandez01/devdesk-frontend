import { Languages } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useAuth } from "../../features/auth/useAuth";
import { SUPPORTED_LANGUAGES, useLanguage, type Language } from "../../i18n/languages";

interface LanguageSwitcherProps {
  /** dark: sobre fondo oscuro (sidebar, login). light: sobre tarjetas blancas. */
  tone?: "dark" | "light";
  className?: string;
}

const styles = {
  dark: {
    group: "border-slate-700 bg-slate-900/60",
    icon: "text-slate-400",
    active: "bg-slate-700 text-white",
    idle: "text-slate-400 hover:text-white",
    focus: "focus-visible:outline-blue-400",
  },
  light: {
    group: "border-slate-200 bg-slate-50",
    icon: "text-slate-400",
    active: "bg-white text-slate-900 shadow-sm",
    idle: "text-slate-500 hover:text-slate-900",
    focus: "focus-visible:outline-blue-600",
  },
} as const;

export default function LanguageSwitcher({ tone = "light", className = "" }: LanguageSwitcherProps) {
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();
  // Con sesión iniciada, el cambio también se guarda en la cuenta.
  const { updateLanguage } = useAuth();
  const style = styles[tone];

  function choose(option: Language) {
    void (updateLanguage ? updateLanguage(option) : setLanguage(option));
  }

  return (
    <div
      role="group"
      aria-label={t("language.label")}
      className={`inline-flex items-center gap-1 rounded-lg border p-1 ${style.group} ${className}`}
    >
      <Languages size={15} className={`mx-1 shrink-0 ${style.icon}`} aria-hidden="true" />
      {SUPPORTED_LANGUAGES.map((option) => (
        <button
          key={option}
          type="button"
          lang={option}
          aria-pressed={language === option}
          onClick={() => choose(option)}
          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition focus-visible:outline-2 ${style.focus} ${
            language === option ? style.active : style.idle
          }`}
        >
          {t(`language.options.${option}`)}
        </button>
      ))}
    </div>
  );
}
