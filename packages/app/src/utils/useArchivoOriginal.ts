import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { isTauri } from "../adapters/detectPlatform.js";
import { useLanguage } from "../i18n/LanguageContext.js";

/**
 * Comprueba la "ubicación del archivo original". Devuelve el texto de la advertencia si hay algo que resolver (no se
 * encuentra el archivo, o no está cargada y la obra la requiere), o null si está todo bien. Se vuelve a comprobar al
 * volver a la ventana del programa (por ejemplo, después de conectar el disco).
 */
export function useArchivoOriginal(ruta: string | null, requerido: boolean): string | null {
  const { t } = useLanguage();
  const [rutaNoEncontrada, setRutaNoEncontrada] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    if (!ruta || !isTauri()) return;
    async function comprobar() {
      try {
        const existe = await invoke<boolean>("fs_existe_absoluta", { path: ruta });
        if (vigente) setRutaNoEncontrada(existe ? null : ruta);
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

  if (!isTauri()) return null;
  if (!ruta) return requerido ? t("obraDetail.avisoOriginalSinCargar") : null;
  return rutaNoEncontrada === ruta ? t("obraDetail.avisoOriginalNoEncontrado", { ruta }) : null;
}
