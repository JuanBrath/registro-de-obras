import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { isTauri } from "../adapters/detectPlatform.js";
import { useWorkspace } from "../state/WorkspaceContext.js";
import { useLanguage } from "../i18n/LanguageContext.js";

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
  onElegido: () => void;
}) {
  const { context } = useWorkspace();
  const { t } = useLanguage();
  const [noEncontrado, setNoEncontrado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    setNoEncontrado(false);
    if (!ruta || !isTauri()) return;
    async function comprobar() {
      try {
        const existe = await invoke<boolean>("fs_existe_absoluta", { path: ruta });
        if (vigente) setNoEncontrado(!existe);
      } catch {
        // Si no se pudo comprobar, no se avisa nada: mejor callar que dar una falsa alarma.
      }
    }
    void comprobar();
    window.addEventListener("focus", comprobar);
    return () => {
      vigente = false;
      window.removeEventListener("focus", comprobar);
    };
  }, [ruta]);

  const sinCargar = !ruta && requerido;
  if (!isTauri() || (!sinCargar && !noEncontrado)) return null;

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
      onElegido();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <>
      <div className="warning" role="alert">
        ⚠️ {sinCargar ? t("obraDetail.avisoOriginalSinCargar") : t("obraDetail.avisoOriginalNoEncontrado", { ruta: ruta ?? "" })}
        <button type="button" onClick={elegir}>
          {t("filePathField.elegirArchivo")}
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
