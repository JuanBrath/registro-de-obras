import { ladoMayorDeTexto } from "../enmarcado/datos.js";
import { cantidadSegunFormato, columnasDe, type Conjunto, type Recorte } from "./conjunto.js";

const LADO_MAXIMO = 5000;

/** Une las imágenes de las piezas en una sola, dispuestas como se cuelgan, sobre blanco. */
export async function componerPiezas(archivos: File[], c: Conjunto): Promise<{ archivo: File; recortes: Recorte[] }> {
  const imagenes = await Promise.all(archivos.map((a) => createImageBitmap(a)));
  const n = imagenes.length;
  const columnas = columnasDe(c.disposicion, n);
  const filas = Math.ceil(n / columnas);

  // Con la medida de cada pieza, cada imagen sale a su tamaño relativo; si no, se emparejan.
  const medidas = imagenes.map((_, i) => ladoMayorDeTexto(c.medidas[c.mismaMedida ? 0 : i]));
  const conMedidas = medidas.every((m) => m !== null);
  const base = Math.max(...imagenes.map((im) => Math.max(im.width, im.height)));
  const tamanos = imagenes.map((im, i) => {
    const k = conMedidas
      ? ((medidas[i] as number) / Math.max(...(medidas as number[]))) * (base / Math.max(im.width, im.height))
      : c.disposicion === "fila"
        ? base / im.height
        : base / im.width;
    return { w: im.width * k, h: im.height * k };
  });

  const separacionCm = parseFloat(c.separacion.replace(",", "."));
  const mayor = Math.max(...tamanos.map((t) => Math.max(t.w, t.h)));
  const hueco =
    conMedidas && separacionCm >= 0
      ? (separacionCm / Math.max(...(medidas as number[]))) * mayor
      : mayor * 0.03;

  const anchos = Array.from({ length: columnas }, (_, col) =>
    Math.max(0, ...tamanos.filter((__, i) => i % columnas === col).map((t) => t.w)),
  );
  const altos = Array.from({ length: filas }, (_, fila) =>
    Math.max(0, ...tamanos.filter((__, i) => Math.floor(i / columnas) === fila).map((t) => t.h)),
  );
  const total = (lista: number[]) => lista.reduce((a, b) => a + b, 0) + hueco * (lista.length - 1);
  const ancho = total(anchos);
  const alto = total(altos);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(ancho, alto));

  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(ancho * escala);
  lienzo.height = Math.round(alto * escala);
  const ctx = lienzo.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.imageSmoothingQuality = "high";

  const antes = (lista: number[], i: number) => lista.slice(0, i).reduce((a, b) => a + b + hueco, 0);
  const recortes = imagenes.map((im, i) => {
    const col = i % columnas;
    const fila = Math.floor(i / columnas);
    const t = tamanos[i];
    const x = (antes(anchos, col) + (anchos[col] - t.w) / 2) * escala;
    const y = (antes(altos, fila) + (altos[fila] - t.h) / 2) * escala;
    ctx.drawImage(im, x, y, t.w * escala, t.h * escala);
    im.close();
    return { x: x / lienzo.width, y: y / lienzo.height, w: (t.w * escala) / lienzo.width, h: (t.h * escala) / lienzo.height };
  });

  const blob = await new Promise<Blob | null>((resolve) => lienzo.toBlob(resolve, "image/jpeg", 0.93));
  if (!blob) throw new Error("toBlob");
  return { archivo: new File([blob], "conjunto.jpg", { type: "image/jpeg" }), recortes };
}

export const cantidadDePiezas = (c: Conjunto) => cantidadSegunFormato(c.formato, c.cantidad);
