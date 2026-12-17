import "i18next";

import type { en } from "./locales/en";

// Claves tipadas: t("profile.titel") no compila.
declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: { translation: typeof en };
  }
}
