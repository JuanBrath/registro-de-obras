import { invoke } from "@tauri-apps/api/core";
import { save, ask } from "@tauri-apps/plugin-dialog";
import { isTauri } from "../adapters/detectPlatform.js";
import { openLocalFile } from "./openExternalUrl.js";
import { getTraductor } from "../i18n/getTraductor.js";

/**
 * Guarda bytes ya generados eligiendo el destino con el diálogo nativo
 * "Guardar como" en Tauri. Fuera de Tauri (web/dev) cae a la descarga
 * estándar del navegador (en ese caso no hay una ruta real en disco que
 * despues se pueda abrir, por eso "path" da null). Devuelve saved:false si
 * el usuario cancela el diálogo de guardado.
 */
async function saveBytesWithDialog(
  bytes: Uint8Array,
  defaultFileName: string,
  mimeType: string,
  filterName: string,
  extensions: string[],
): Promise<{ saved: boolean; path: string | null }> {
  if (!isTauri()) {
    const blob = new Blob([bytes as BlobPart], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = defaultFileName;
    a.click();
    URL.revokeObjectURL(url);
    return { saved: true, path: null };
  }

  const path = await save({
    defaultPath: defaultFileName,
    filters: [{ name: filterName, extensions }],
  });
  if (!path) return { saved: false, path: null };

  await invoke("fs_write_absolute", { path, data: Array.from(bytes) });
  return { saved: true, path };
}

/**
 * Igual que savePdfWithDialog (mismo aviso de "¿Lo abrís?"), pero ademas devuelve la ruta donde
 * quedo guardado — para poder volver a abrirlo mas adelante sin pasar de nuevo por el diálogo
 * (ver el botón "Certificado" en ObraDetail.tsx).
 */
export async function savePdfWithDialogAndPath(
  bytes: Uint8Array,
  defaultFileName: string,
): Promise<{ saved: boolean; path: string | null }> {
  const { saved, path } = await saveBytesWithDialog(bytes, defaultFileName, "application/pdf", "PDF", ["pdf"]);
  if (saved && path) {
    const t = await getTraductor();
    const verlo = await ask(t("dialogo.pdfGuardadoMensaje"), {
      title: t("dialogo.pdfGuardadoTitulo"),
      kind: "info",
      okLabel: t("dialogo.pdfGuardadoAbrir"),
      cancelLabel: t("common.close"),
    });
    if (verlo) await openLocalFile(path);
  }
  return { saved, path };
}

/** Guarda el PDF sin preguntar si abrirlo (quien llama lo abre con otro programa). */
export const guardarPdfSinAbrir = (bytes: Uint8Array, defaultFileName: string) =>
  saveBytesWithDialog(bytes, defaultFileName, "application/pdf", "PDF", ["pdf"]);

/** Como saveImagenWithDialog, pero devuelve la ruta donde quedó (null si se canceló o fuera del programa). */
export async function guardarImagenConRuta(bytes: Uint8Array, defaultFileName: string, formato: "jpg" | "png"): Promise<string | null> {
  const mime = formato === "png" ? "image/png" : "image/jpeg";
  return (await saveBytesWithDialog(bytes, defaultFileName, mime, formato.toUpperCase(), [formato])).path;
}

export async function savePdfWithDialog(bytes: Uint8Array, defaultFileName: string): Promise<boolean> {
  const { saved } = await savePdfWithDialogAndPath(bytes, defaultFileName);
  return saved;
}

export async function saveXlsxWithDialog(bytes: Uint8Array, defaultFileName: string): Promise<boolean> {
  const { saved } = await saveBytesWithDialog(
    bytes,
    defaultFileName,
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "Excel",
    ["xlsx"],
  );
  return saved;
}

export async function saveImagenWithDialog(bytes: Uint8Array, defaultFileName: string, formato: "jpg" | "png"): Promise<boolean> {
  const { saved } = await saveBytesWithDialog(
    bytes,
    defaultFileName,
    formato === "png" ? "image/png" : "image/jpeg",
    formato.toUpperCase(),
    [formato],
  );
  return saved;
}
