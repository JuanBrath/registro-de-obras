import { useEffect, useState } from "react";
import { useWorkspace } from "../state/WorkspaceContext.js";
import type { Recorte } from "./conjunto.js";

export interface PiezaGuardada {
  archivo: File;
  miniatura: string;
}

/** Recupera cada pieza de la imagen unida que ya tiene guardada la obra. */
export function usePiezasGuardadas(ruta: string | null | undefined, recortes: Recorte[] | undefined): PiezaGuardada[] {
  const { context } = useWorkspace();
  const [piezas, setPiezas] = useState<PiezaGuardada[]>([]);

  useEffect(() => {
    if (!context || !ruta || !recortes?.length) return;
    let vigente = true;
    (async () => {
      const entera = await createImageBitmap(new Blob([(await context.fs.readFile(ruta)) as BlobPart]));
      const nuevas = await Promise.all(
        recortes.map(async (r, i) => {
          const lienzo = document.createElement("canvas");
          lienzo.width = Math.max(1, Math.round(r.w * entera.width));
          lienzo.height = Math.max(1, Math.round(r.h * entera.height));
          lienzo
            .getContext("2d")!
            .drawImage(entera, r.x * entera.width, r.y * entera.height, r.w * entera.width, r.h * entera.height, 0, 0, lienzo.width, lienzo.height);
          const blob = await new Promise<Blob | null>((resolve) => lienzo.toBlob(resolve, "image/jpeg", 0.95));
          if (!blob) throw new Error("toBlob");
          const chica = document.createElement("canvas");
          const k = 160 / Math.max(lienzo.width, lienzo.height);
          chica.width = Math.max(1, Math.round(lienzo.width * k));
          chica.height = Math.max(1, Math.round(lienzo.height * k));
          chica.getContext("2d")!.drawImage(lienzo, 0, 0, chica.width, chica.height);
          return { archivo: new File([blob], `pieza-${i + 1}.jpg`, { type: "image/jpeg" }), miniatura: chica.toDataURL("image/jpeg", 0.85) };
        }),
      );
      entera.close();
      if (vigente) setPiezas(nuevas);
    })().catch(() => {});
    return () => {
      vigente = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context, ruta]);

  return piezas;
}
