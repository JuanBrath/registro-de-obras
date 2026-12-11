import { useState } from "react";
import { useLanguage } from "../i18n/LanguageContext.js";
import { openExternalUrl } from "../utils/openExternalUrl.js";

/** Teléfono o WhatsApp con botón para copiar el número; con `whatsapp`, además abre el chat. */
export function CampoTelefono({
  value,
  onChange,
  disabled = false,
  whatsapp = false,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  whatsapp?: boolean;
}) {
  const { t } = useLanguage();
  const [copiado, setCopiado] = useState(false);
  const numero = value.trim();

  async function copiar() {
    await navigator.clipboard.writeText(numero);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1500);
  }

  return (
    <div className="link-field-row">
      <input type="tel" value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} />
      {numero && (
        <button type="button" className="link-icon-button" onClick={copiar} aria-label={t("common.copiar")} title={t("common.copiar")}>
          {copiado ? "✓" : "📋"}
        </button>
      )}
      {numero && whatsapp && (
        <button
          type="button"
          className="link-icon-button"
          onClick={() => openExternalUrl(`https://wa.me/${numero.replace(/\D/g, "")}`)}
          aria-label={t("common.abrirEnlace")}
          title={t("common.abrirEnlace")}
        >
          💬
        </button>
      )}
    </div>
  );
}
