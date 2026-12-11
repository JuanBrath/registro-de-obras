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
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  exigir?: boolean;
}) {
  const { t } = useLanguage();
  const ref = useRef<HTMLInputElement>(null);
  const invalido = exigir && value.trim() !== "" && !cuitValido(value);

  useEffect(() => {
    ref.current?.setCustomValidity(invalido ? t("common.cuitInvalido") : "");
  }, [invalido, t]);

  return (
    <div>
      <input
        ref={ref}
        type="text"
        inputMode="numeric"
        placeholder="20-12345678-6"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        aria-invalid={invalido}
      />
      {invalido && (
        <span className="error campo-aviso" role="alert">
          ⚠️ {t("common.cuitInvalido")}
        </span>
      )}
    </div>
  );
}
