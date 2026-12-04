import { useState } from "react";
import { isTauri } from "../adapters/detectPlatform.js";
import { pedirAbrirEnLightroom } from "../lightroom/lightroom.js";
import { useLanguage } from "../i18n/LanguageContext.js";
import { useEscapeToDismiss } from "../utils/useEscapeToDismiss.js";

/**
 * Acceso "LrC": trae Lightroom Classic al frente (lo abre si no estaba) y le pide que seleccione
 * la foto de esa ruta. Si Lightroom no la encuentra, el aviso sale dentro de Lightroom
 * (VigilarPedidos.lua); acá solo puede fallar el pedido en sí.
 */
export function BotonLightroom({ ruta }: { ruta: string }) {
  const { t } = useLanguage();
  const [error, setError] = useState<string | null>(null);
  useEscapeToDismiss(error, setError);

  if (!isTauri()) return null;

  async function abrir() {
    setError(null);
    try {
      await pedirAbrirEnLightroom(ruta);
    } catch {
      setError(t("filePathField.errorNoSePudoAbrir"));
    }
  }

  return (
    <>
      <button
        type="button"
        className="link-icon-button link-icon-button-lightroom"
        onClick={abrir}
        aria-label={t("filePathField.abrirEnLightroom")}
        title={t("filePathField.abrirEnLightroom")}
      >
        LrC
      </button>
      {error && (
        <p className="error file-path-field-error" role="alert">
          ⚠️ {error}
        </p>
      )}
    </>
  );
}
