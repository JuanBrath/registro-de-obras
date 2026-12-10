import type { WorkspaceContext } from "@registro/core";
import { columnasDe, leerConjunto, medidaDePieza, recortesDe, type Conjunto } from "../conjunto/conjunto.js";
import { resolveObraImagenParaPdf } from "../utils/resolveObraImagenPdf.js";
import { listarPropuestas } from "./datos.js";
import { dibujarConjunto, medidasDelConjunto, type ImagenCargada } from "./motor.js";

export async function cargarImagen(bytes: Uint8Array): Promise<ImagenCargada> {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart]));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return { fuente: img, width: img.naturalWidth, height: img.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * La imagen de cada pieza (la obra entera si es de una sola). Con la medida de todas cargada, cada foto se recorta
 * desde el centro a la proporción de su pieza.
 */
export function cortarPiezas(imagen: ImagenCargada, conjunto: Conjunto | null): ImagenCargada[] {
  if (!conjunto) return [imagen];
  const medidas = recortesDe(conjunto).map((_, i) => medidaDePieza(conjunto, i));
  const conMedidas = medidas.every(Boolean);
  return recortesDe(conjunto).map((r, i) => {
    let x = r.x * imagen.width, y = r.y * imagen.height, w = r.w * imagen.width, h = r.h * imagen.height;
    const medida = conMedidas ? medidas[i]! : null;
    if (medida) {
      const proporcion = medida.ancho / medida.alto;
      if (w / h > proporcion) {
        x += (w - h * proporcion) / 2;
        w = h * proporcion;
      } else {
        y += (h - w / proporcion) / 2;
        h = w / proporcion;
      }
    }
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.max(1, Math.round(w));
    lienzo.height = Math.max(1, Math.round(h));
    lienzo.getContext("2d")!.drawImage(imagen.fuente, x, y, w, h, 0, 0, lienzo.width, lienzo.height);
    return { fuente: lienzo, width: lienzo.width, height: lienzo.height, lado: medida ? Math.max(medida.ancho, medida.alto) : undefined };
  });
}

/** Cuántas columnas y qué separación (cm) usa el colgado de una obra. */
export function colgadoDe(conjunto: Conjunto | null, entrePiezas: number | undefined) {
  const guardada = parseFloat((conjunto?.separacion ?? "").replace(",", "."));
  return {
    columnas: conjunto ? columnasDe(conjunto.disposicion, conjunto.cantidad) : 1,
    hueco: entrePiezas ?? (guardada >= 0 ? guardada : 5),
  };
}

/**
 * La obra con su enmarcado elegido, sin pared: solo los cuadros con una sombra suave, sobre fondo transparente.
 * null si la obra no tiene un enmarcado marcado como elegido.
 */
export async function renderEnmarcado(
  context: WorkspaceContext,
  obra: { id: number; imagen_alta_resolucion_path: string | null; miniatura_path: string | null; conjunto?: string | null },
): Promise<{ bytes: Uint8Array; formato: "PNG" } | null> {
  const propuesta = (await listarPropuestas(context, obra.id)).find((p) => p.elegido);
  if (!propuesta) return null;
  const leida = await resolveObraImagenParaPdf(context, { ...obra, conjunto: null });
  if (!leida) return null;
  const conjunto = leerConjunto(obra.conjunto);
  const piezas = cortarPiezas(await cargarImagen(leida.bytes), conjunto);
  const ladoReal = piezas[0].lado ? Math.max(...piezas.map((p) => p.lado ?? 0)) : null;
  const config = ladoReal ? { ...propuesta.config, ladoMayor: ladoReal } : propuesta.config;
  const fondo = propuesta.fondoPath
    ? await context.fs.readFile(propuesta.fondoPath).then(cargarImagen).catch(() => null)
    : null;
  const colgado = colgadoDe(conjunto, config.entrePiezas);

  const med = medidasDelConjunto(config, piezas, colgado);
  const escala = 1600 / Math.max(med.tw, med.th);
  const cuadros = document.createElement("canvas");
  cuadros.width = Math.round(med.tw * escala);
  cuadros.height = Math.round(med.th * escala);
  dibujarConjunto(cuadros.getContext("2d")!, { config, piezas, colgado, fondo, escala, conPared: false });

  const margen = 40;
  const lienzo = document.createElement("canvas");
  lienzo.width = cuadros.width + margen * 2;
  lienzo.height = cuadros.height + margen * 2;
  const ctx = lienzo.getContext("2d")!;
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 10;
  ctx.drawImage(cuadros, margen, margen);
  const blob = await new Promise<Blob | null>((resolve) => lienzo.toBlob(resolve, "image/png"));
  return blob ? { bytes: new Uint8Array(await blob.arrayBuffer()), formato: "PNG" } : null;
}
