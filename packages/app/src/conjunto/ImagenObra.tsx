import { useEffect, useState, type ImgHTMLAttributes } from "react";
import { columnasDe, leerConjunto, recortesDe } from "./conjunto.js";

const LADO_MAXIMO = 5000;

/**
 * La imagen de la obra repartida en sus piezas, con la separación transparente. En una obra de una sola pieza
 * devuelve la imagen tal cual.
 */
export function useImagenPorPiezas(url: string | null | undefined, conjuntoTexto: string | null | undefined) {
  const [hecha, setHecha] = useState<{ de: string; url: string } | null>(null);
  const clave = `${url ?? ""}|${conjuntoTexto ?? ""}`;

  useEffect(() => {
    const conjunto = leerConjunto(conjuntoTexto);
    // Con imágenes separadas todavía sin unir no hay nada que repartir.
    if (!url || !conjunto || (conjunto.imagen === "separadas" && !conjunto.recortes)) return;
    let vigente = true;
    let creada: string | null = null;
    const img = new Image();
    img.onload = () => {
      const recortes = recortesDe(conjunto);
      const k = Math.min(1, LADO_MAXIMO / Math.max(img.naturalWidth, img.naturalHeight));
      const W = img.naturalWidth * k;
      const H = img.naturalHeight * k;
      // Una foto dividida se abre con un hueco; las imágenes unidas ya vienen separadas.
      const dividida = conjunto.imagen === "dividida";
      const columnas = columnasDe(conjunto.disposicion, recortes.length);
      const filas = Math.ceil(recortes.length / columnas);
      const hueco = dividida ? Math.round(Math.max(W, H) * 0.025) : 0;
      const lienzo = document.createElement("canvas");
      lienzo.width = Math.round(W + hueco * (columnas - 1));
      lienzo.height = Math.round(H + hueco * (filas - 1));
      const ctx = lienzo.getContext("2d")!;
      recortes.forEach((r, i) => {
        ctx.drawImage(
          img,
          r.x * img.naturalWidth, r.y * img.naturalHeight, r.w * img.naturalWidth, r.h * img.naturalHeight,
          r.x * W + (i % columnas) * hueco, r.y * H + Math.floor(i / columnas) * hueco, r.w * W, r.h * H,
        );
      });
      lienzo.toBlob((blob) => {
        if (!vigente || !blob) return;
        creada = URL.createObjectURL(blob);
        setHecha({ de: clave, url: creada });
      }, "image/png");
    };
    img.src = url;
    return () => {
      vigente = false;
      if (creada) URL.revokeObjectURL(creada);
    };
  }, [url, conjuntoTexto, clave]);

  return hecha?.de === clave ? hecha.url : (url ?? undefined);
}

/** Un <img> de obra que respeta sus piezas. */
export function ImagenObra({ src, conjunto, ...resto }: ImgHTMLAttributes<HTMLImageElement> & { conjunto?: string | null }) {
  const url = useImagenPorPiezas(src, conjunto);
  return <img {...resto} src={url} />;
}
