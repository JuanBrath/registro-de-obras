import { useEffect, useRef } from "react";
import { cuitValido } from "@registro/core";
import { useLanguage } from "../i18n/LanguageContext.js";

/**
 * Campo de CUIT que avisa si el número no es válido y, con `exigir`, impide enviar el formulario.
 * Sin `exigir` (ej. cliente del exterior, con otro documento) no se controla.
 */
export function CampoCuit({
  value,
  onChange,
  disabled = false,
  exigir = true,
  requerido = false,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  exigir?: boolean;
  /** No deja guardar el formulario con el campo vacío. */
  requerido?: boolean;
}) {
  const { t } = useLanguage();
  const ref = useRef<HTMLInputElement>(null);
  const invalido = exigir && value.trim() !== "" && !cuitValido(value);
  const valido = exigir && value.trim() !== "" && !invalido;

  useEffect(() => {
    ref.current?.setCustomValidity(invalido ? t("common.cuitInvalido") : "");
  }, [invalido, t]);

  return (
    <div>
      <input
        ref={ref}
        type="text"
        inputMode="numeric"
        placeholder={t("common.cuitPlaceholder")}
        required={requerido && exigir}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        aria-invalid={invalido}
      />
      {valido && <span className="campo-aviso campo-aviso-ok">✓ {t("common.cuitValido")}</span>}
      {invalido && (
        <span className="error campo-aviso" role="alert">
          ⚠️ {t("common.cuitInvalido")}
        </span>
      )}
    </div>
  );
}
