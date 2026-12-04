import { useEffect, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { useArchivoOriginal } from "../utils/useArchivoOriginal.js";
import { useWorkspace } from "../state/WorkspaceContext.js";
import { useLanguage } from "../i18n/LanguageContext.js";
import { useEscapeToDismiss } from "../utils/useEscapeToDismiss.js";

/**
 * Advertencia (amarilla) de la ficha de una obra: comprueba que la "ubicación del archivo original" lleve de verdad a
 * un archivo. Avisa si no se encuentra, o si no está cargada en una obra que debería tenerla. Se vuelve a comprobar
 * al volver a la ventana del programa (por ejemplo, después de conectar el disco).
 */
export function AvisoArchivoOriginal({
  obraId,
  titulo,
  ruta,
  requerido,
  onElegido,
}: {
  obraId: number;
  titulo: string;
  ruta: string | null;
  /** La obra tiene que tener archivo original (fotografía digital o sintografía). */
  requerido: boolean;
  onElegido: (ruta: string) => void;
}) {
  const { context } = useWorkspace();
  const { t } = useLanguage();
  const problema = useArchivoOriginal(ruta, requerido);
  const [error, setError] = useState<string | null>(null);
  const [cerrado, setCerrado] = useState(false);
  useEscapeToDismiss(error, setError);

  const visible = problema !== null && !cerrado;
  const cerrableConEsc = visible && !error;
  useEffect(() => {
    if (!cerrableConEsc) return;
    function alPulsar(e: KeyboardEvent) {
      // Si hay una ventana o ayuda encima de la ficha, Esc le corresponde a esa y la advertencia queda.
      if (e.key !== "Escape" || document.querySelector(".modal-backdrop, .lightbox-content, .recorrido-fondo, .menu-contextual")) return;
      setCerrado(true);
    }
    window.addEventListener("keydown", alPulsar, true);
    return () => window.removeEventListener("keydown", alPulsar, true);
  }, [cerrableConEsc]);
  if (problema === null) return null;

  // Cerrada la advertencia, el campo queda marcado hasta que se resuelva; el símbolo vuelve a mostrar el mensaje.
  if (cerrado) {
    return (
      <div className="campo-original-pendiente">
        <span>
          <strong>{t("obraForm.ubicacionArchivoLabel")}:</strong> {ruta ?? t("filePathField.ningunoSeleccionado")}
        </span>
        <button
          type="button"
          className="boton-advertencia"
          onClick={() => setCerrado(false)}
          aria-label={t("filePathField.verAdvertencia")}
          title={t("filePathField.verAdvertencia")}
        >
          ⚠️
        </button>
      </div>
    );
  }

  async function elegir() {
    if (!context) return;
    setError(null);
    try {
      const elegida = await open({
        multiple: false,
        directory: false,
        title: t("obraDetail.elegirOriginalPhotoshop", { titulo }),
      });
      if (typeof elegida !== "string") return;
      await context.db.execute("UPDATE obra SET ubicacion_fisica_actual = ? WHERE id = ?", [elegida, obraId]);
      onElegido(elegida);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <>
      <div className="warning" role="alert">
        ⚠️ {problema}
        <button type="button" onClick={elegir}>
          {t("filePathField.elegirArchivo")}
        </button>
        <button type="button" onClick={() => setCerrado(true)} aria-label={t("common.close")} title={t("common.close")}>
          ✕
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          ⚠️ {error}
        </p>
      )}
    </>
  );
}
