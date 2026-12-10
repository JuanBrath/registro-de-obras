import { useEffect, useState } from "react";
import { useWorkspace } from "../state/WorkspaceContext.js";
import { useLanguage, type TranslationKey } from "../i18n/LanguageContext.js";
import { resolveObraImagenParaPdf } from "../utils/resolveObraImagenPdf.js";
import { describirEnmarcado, ladoMayorDeTexto, listarPropuestas, tamanoEnmarcado, type Propuesta } from "./datos.js";

/**
 * En la edición de una copia: completa "tipo de enmarcado" y "tamaño final enmarcado" a partir de una
 * propuesta guardada en la obra. No aparece si la obra no tiene ninguna.
 */
export function UsarEnmarcado({
  obraId,
  dimensiones,
  onUsar,
}: {
  obraId: number;
  /** Dimensiones de esta copia: si las tiene, la medida final se calcula con ellas. */
  dimensiones: string;
  onUsar: (tipo: string, tamano: string) => void;
}) {
  const { context } = useWorkspace();
  const { t } = useLanguage();
  const tx = (clave: string) => t(`enmarcado.${clave}` as TranslationKey);
  const [propuestas, setPropuestas] = useState<Propuesta[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!context) return;
    listarPropuestas(context, obraId)
      .then(setPropuestas)
      .catch(() => setPropuestas([]));
  }, [context, obraId]);

  async function usar(propuesta: Propuesta) {
    if (!context) return;
    setError(null);
    try {
      const obra = (
        await context.db.query<{ imagen_alta_resolucion_path: string | null; miniatura_path: string | null }>(
          "SELECT imagen_alta_resolucion_path, miniatura_path FROM obra WHERE id = ?",
          [obraId],
        )
      )[0];
      const leida = obra && (await resolveObraImagenParaPdf(context, obra));
      if (!leida) throw new Error(tx("errorImagen"));
      const imagen = await createImageBitmap(new Blob([leida.bytes as BlobPart]));
      const proporcion = imagen.width / imagen.height;
      imagen.close();
      const config = { ...propuesta.config, ladoMayor: ladoMayorDeTexto(dimensiones) ?? propuesta.config.ladoMayor };
      onUsar(describirEnmarcado(config, proporcion, tx), tamanoEnmarcado(config, proporcion));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  if (propuestas.length === 0) return null;
  return (
    <label>
      <span className="field-label">{tx("usarGuardado")}</span>
      <select
        value=""
        onChange={(e) => {
          const propuesta = propuestas.find((p) => p.id === Number(e.target.value));
          if (propuesta) usar(propuesta);
        }}
      >
        <option value="">{tx("elegirPropuesta")}</option>
        {propuestas.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nombre}
            {p.elegido ? ` — ${tx("elegida")}` : ""}
          </option>
        ))}
      </select>
      {error && (
        <span className="error" role="alert">
          ⚠️ {error}
        </span>
      )}
    </label>
  );
}
