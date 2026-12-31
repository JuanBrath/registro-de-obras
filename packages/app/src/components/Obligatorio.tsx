import { useLanguage } from "../i18n/LanguageContext.js";

/** Asterisco que va al lado del nombre de un campo que hay que completar para poder guardar. */
export function Obligatorio() {
  const { t } = useLanguage();
  return (
    <span className="marca-obligatorio" title={t("common.campoObligatorio")}>
      *
    </span>
  );
}

/** Aclaración que va al principio de cada ficha con campos obligatorios. */
export function NotaObligatorios() {
  const { t } = useLanguage();
  return (
    <p className="field-note nota-obligatorios">
      <span className="marca-obligatorio">*</span> {t("common.camposObligatoriosNota")}
    </p>
  );
}
