import { useEffect, useMemo, useRef, useState } from "react";
import type { WorkspaceContext } from "@registro/core";
import { generarMiniatura } from "./generarMiniatura.js";
import { bytesToObjectUrl } from "./imageObjectUrl.js";

/**
 * Miniatura "grande" de cada obra (obras/<id>/miniatura-grande.jpg), aparte
 * de la miniatura chica de siempre (miniatura.jpg, 480 px de lado). La chica
 * alcanza para muchas columnas, pero con el regulador de tamano al maximo (o
 * en pantalla completa) cada imagen ocupa en una pantalla Retina mas de
 * 1000 px reales, y la de 480 px se veia estirada y borrosa.
 *
 * - Se genera junto con la chica cada vez que se carga o cambia la imagen de
 *   una obra (ver guardarMiniaturaGrande), asi nunca queda vieja.
 * - Para las obras cargadas antes de que existiera, se genera la primera vez
 *   que hace falta, a partir de la imagen de la ficha, y queda guardada.
 * - Solo se lee cuando la celda es lo bastante grande como para que la chica
 *   se note (ver useMiniaturasGrandes): con muchas columnas se sigue usando la
 *   chica, que pesa mucho menos.
 */
const LADO_MINIATURA_GRANDE = 1600;
/** Ancho real (en pixeles de pantalla) a partir del cual la miniatura chica se empieza a ver estirada. */
const UMBRAL_PIXELES_REALES = 560;
/** Cuantas miniaturas grandes se leen/generan a la vez. */
const EN_PARALELO = 3;

export function obraMiniaturaGrandePath(idObra: number): string {
  return `obras/${idObra}/miniatura-grande.jpg`;
}

const TIPO_POR_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  heic: "image/heic",
};

/** Genera y guarda la miniatura grande a partir de la imagen de la ficha. Si falla, no rompe nada. */
export async function guardarMiniaturaGrande(
  fs: WorkspaceContext["fs"],
  idObra: number,
  archivo: File,
  bytes: Uint8Array,
): Promise<Uint8Array | null> {
  try {
    const grande = await generarMiniatura(archivo, bytes, LADO_MINIATURA_GRANDE);
    await fs.writeFile(obraMiniaturaGrandePath(idObra), grande);
    return grande;
  } catch {
    // Que no quede la de una imagen anterior: sin esta, se muestra la chica y se vuelve a generar cuando haga falta.
    await borrarMiniaturaGrande(fs, idObra);
    return null;
  }
}

/** Borra la miniatura grande de una obra, si existe. */
export async function borrarMiniaturaGrande(fs: WorkspaceContext["fs"], idObra: number): Promise<void> {
  await fs.remove(obraMiniaturaGrandePath(idObra)).catch(() => {});
}

async function obtenerMiniaturaGrande(context: Pick<WorkspaceContext, "db" | "fs">, idObra: number): Promise<Uint8Array | null> {
  try {
    return await context.fs.readFile(obraMiniaturaGrandePath(idObra));
  } catch {
    // Todavia no existe (obra cargada antes de esta funcion): se genera ahora desde la imagen de la ficha.
  }
  try {
    const fila = (
      await context.db.query<{ imagen_alta_resolucion_path: string | null }>(
        "SELECT imagen_alta_resolucion_path FROM obra WHERE id = ?",
        [idObra],
      )
    )[0];
    const ruta = fila?.imagen_alta_resolucion_path;
    if (!ruta) return null;
    const bytes = await context.fs.readFile(ruta);
    const extension = ruta.split(".").pop()?.toLowerCase() ?? "";
    const archivo = new File([bytes as BlobPart], `ficha.${extension}`, { type: TIPO_POR_EXTENSION[extension] ?? "" });
    return await guardarMiniaturaGrande(context.fs, idObra, archivo, bytes);
  } catch {
    return null;
  }
}

function anchoDeLaVentana(): number {
  return typeof window === "undefined" ? 0 : window.innerWidth;
}

/** Las imágenes de la ficha de las obras a la vista, solo mientras hacen falta. */
function useImagenesDeFicha(
  context: Pick<WorkspaceContext, "db" | "fs"> | null,
  obras: { id: number }[],
  activo: boolean,
): Map<number, string> {
  const [urls, setUrls] = useState(() => new Map<number, string>());
  const clave = activo ? obras.map((o) => o.id).join(",") : "";

  useEffect(() => {
    if (!context || !clave) return;
    let cancelado = false;
    const hechas = new Map<number, string>();
    void (async () => {
      for (const id of clave.split(",").map(Number)) {
        try {
          const [fila] = await context.db.query<{ imagen_alta_resolucion_path: string | null }>(
            "SELECT imagen_alta_resolucion_path FROM obra WHERE id = ?",
            [id],
          );
          if (!fila?.imagen_alta_resolucion_path) continue;
          const bytes = await context.fs.readFile(fila.imagen_alta_resolucion_path);
          if (cancelado) return;
          hechas.set(id, bytesToObjectUrl(bytes));
          setUrls(new Map(hechas));
        } catch {
          // Sin la imagen de la ficha queda la miniatura.
        }
      }
    })();
    return () => {
      cancelado = true;
      for (const url of hechas.values()) URL.revokeObjectURL(url);
      setUrls(new Map());
    };
  }, [context, clave]);

  return urls;
}

/**
 * Devuelve el mapa de miniaturas a mostrar: el mismo `thumbs` de siempre o,
 * cuando las celdas son grandes, con la miniatura grande en lugar de la chica
 * para cada obra a medida que se va leyendo (mientras tanto se ve la chica).
 * Compartido entre Obras y Selecciones (vistas Tarjetas e Imagenes; en
 * Columnas la imagen es chica y no hace falta).
 */
export function useMiniaturasGrandes(
  context: Pick<WorkspaceContext, "db" | "fs"> | null,
  obras: { id: number }[],
  thumbs: Record<number, string>,
  columnas: number,
  activo: boolean,
): Record<number, string> {
  const [anchoVentana, setAnchoVentana] = useState(anchoDeLaVentana);
  const grandesRef = useRef(new Map<number, string>());
  // Las que se están leyendo o generando (para no hacerlas dos veces) y las que no se pudieron (para no insistir).
  const enCursoRef = useRef(new Set<number>());
  const fallidasRef = useRef(new Set<number>());
  const montadoRef = useRef(true);
  const [, setVersion] = useState(0);

  useEffect(() => {
    const alCambiar = () => setAnchoVentana(anchoDeLaVentana());
    window.addEventListener("resize", alCambiar);
    return () => window.removeEventListener("resize", alCambiar);
  }, []);

  useEffect(() => {
    const grandes = grandesRef.current;
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
      for (const url of grandes.values()) URL.revokeObjectURL(url);
      grandes.clear();
    };
  }, []);

  const densidad = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const anchoCelda = Math.min(anchoVentana, 1800) / Math.max(1, columnas);
  const hacenFalta = activo && anchoCelda * densidad > UMBRAL_PIXELES_REALES;

  // Con una o dos columnas, 1600 px tampoco alcanzan: se muestra directamente la imagen de la ficha.
  const originales = useImagenesDeFicha(context, obras, activo && anchoCelda * densidad > LADO_MINIATURA_GRANDE);
  const idsPendientes = hacenFalta
    ? obras.filter((o) => thumbs[o.id] && !grandesRef.current.has(o.id) && !fallidasRef.current.has(o.id)).map((o) => o.id)
    : [];
  const clavePendientes = idsPendientes.join(",");

  useEffect(() => {
    if (!context || !hacenFalta || idsPendientes.length === 0) return;
    let cancelado = false;
    const cola = [...idsPendientes];
    async function trabajar() {
      while (!cancelado && cola.length > 0) {
        const id = cola.shift()!;
        if (grandesRef.current.has(id) || enCursoRef.current.has(id)) continue;
        enCursoRef.current.add(id);
        const bytes = await obtenerMiniaturaGrande(context!, id);
        enCursoRef.current.delete(id);
        if (!montadoRef.current) return;
        // Lo que ya se hizo se guarda aunque la lista haya cambiado mientras tanto: "cancelado" solo frena lo que sigue.
        if (bytes) grandesRef.current.set(id, bytesToObjectUrl(bytes));
        else fallidasRef.current.add(id);
        setVersion((v) => v + 1);
      }
    }
    for (let i = 0; i < EN_PARALELO; i++) void trabajar();
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context, hacenFalta, clavePendientes]);

  const version = grandesRef.current.size;
  return useMemo(() => {
    if (!hacenFalta || (grandesRef.current.size === 0 && originales.size === 0)) return thumbs;
    const combinado: Record<number, string> = { ...thumbs };
    for (const [id, url] of [...grandesRef.current, ...originales]) {
      if (thumbs[id]) combinado[id] = url;
    }
    return combinado;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thumbs, hacenFalta, version, originales]);
}
