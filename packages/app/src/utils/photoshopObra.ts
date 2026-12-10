import { open } from "@tauri-apps/plugin-dialog";
import type { useWorkspace } from "../state/WorkspaceContext.js";
import { abrirEnPhotoshop } from "./photoshop.js";
import { rutasDePiezas } from "../conjunto/conjunto.js";

type Contexto = NonNullable<ReturnType<typeof useWorkspace>["context"]>;

/**
 * Abre una obra en Photoshop. Si todavía no tiene archivo original cargado, lo pide con el diálogo del sistema y lo
 * deja guardado en la obra, para que la próxima vez se abra directo. Nunca se abre la copia de imagen que guarda el
 * programa: editarla ahí no cambiaría el original.
 *
 * Devuelve la ruta abierta, o null si se canceló la elección.
 */
export async function abrirObraEnPhotoshop(
  db: Contexto["db"],
  obra: { id: number; ubicacion_fisica_actual: string | null; conjunto?: string | null },
  tituloDialogo: string,
): Promise<string | null> {
  // Díptico o tríptico con un archivo por pieza: se abren todos.
  const rutas = rutasDePiezas(obra.conjunto);
  if (rutas.length) {
    for (const ruta of rutas) await abrirEnPhotoshop(ruta);
    return null;
  }
  if (obra.ubicacion_fisica_actual) {
    await abrirEnPhotoshop(obra.ubicacion_fisica_actual);
    return obra.ubicacion_fisica_actual;
  }
  const ruta = await open({ multiple: false, directory: false, title: tituloDialogo });
  if (typeof ruta !== "string") return null;
  // Se guarda recién si Photoshop pudo abrirlo.
  await abrirEnPhotoshop(ruta);
  await db.execute("UPDATE obra SET ubicacion_fisica_actual = ? WHERE id = ?", [ruta, obra.id]);
  return ruta;
}
