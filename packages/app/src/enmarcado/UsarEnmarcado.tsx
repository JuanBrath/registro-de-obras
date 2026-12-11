import { useEffect, useState } from "react";
import { useWorkspace } from "../state/WorkspaceContext.js";
import { useLanguage, type TranslationKey } from "../i18n/LanguageContext.js";
import { resolveObraImagenParaPdf } from "../utils/resolveObraImagenPdf.js";
import { describirEnmarcado, ladoMayorDeTexto, listarPropuestas, tamanoEnmarcado, type Propuesta } from "./datos.js";
import { leerConjunto, medidaDePieza, recortesDe } from "../conjunto/conjunto.js";

/**
 * En la edición de una copia: completa "tipo de enmarcado" y "tamaño final enmarcado" a partir de una
 * propuesta guardada en la obra. No aparece si la obra no tiene ninguna.
 */
export function UsarEnmarcado({
  obraId,
  dimensiones,
  tipoActual,
  onUsar,
}: {
  obraId: number;
  /** El "tipo de enmarcado" que la copia tiene cargado. */
  tipoActual: string;
  /** Dimensiones de esta copia: si las tiene, la medida final se calcula con ellas. */
  dimensiones: string;
  onUsar: (tipo: string, tamano: string) => void;
}) {
  const { context } = useWorkspace();
  const { t } = useLanguage();
  const tx = (clave: string) => t(`enmarcado.${clave}` as TranslationKey);
  const [propuestas, setPropuestas] = useState<Propuesta[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [elegida, setElegida] = useState<number | null>(null);

  useEffect(() => {
    if (!context) return;
    listarPropuestas(context, obraId)
      .then(setPropuestas)
      .catch(() => setPropuestas([]));
  }, [context, obraId]);

  /** Texto y medida que deja una propuesta en esta copia. */
  async function calcular(propuesta: Propuesta): Promise<[string, string]> {
    const obra = (
      await context!.db.query<{ imagen_alta_resolucion_path: string | null; miniatura_path: string | null; conjunto: string | null }>(
        "SELECT imagen_alta_resolucion_path, miniatura_path, conjunto FROM obra WHERE id = ?",
        [obraId],
      )
    )[0];
    const leida = obra && (await resolveObraImagenParaPdf(context!, { ...obra, conjunto: null }));
    if (!leida) throw new Error(tx("errorImagen"));
    const imagen = await createImageBitmap(new Blob([leida.bytes as BlobPart]));
    const conjunto = leerConjunto(obra.conjunto);
    const ancho = imagen.width, alto = imagen.height;
    imagen.close();
    if (!conjunto) {
      const config = { ...propuesta.config, ladoMayor: ladoMayorDeTexto(dimensiones) ?? propuesta.config.ladoMayor };
      return [describirEnmarcado(config, ancho / alto, tx), tamanoEnmarcado(config, ancho / alto)];
    }
    // En un díptico o tríptico se describe el marco, y la medida de cada cuadro.
    const cuadros = recortesDe(conjunto).map((r, i) => {
      const medida = medidaDePieza(conjunto, i);
      const proporcion = medida ? medida.ancho / medida.alto : (r.w * ancho) / (r.h * alto);
      const ladoMayor = medida ? Math.max(medida.ancho, medida.alto) : propuesta.config.ladoMayor;
      const config = { ...propuesta.config, ladoMayor };
      return { tipo: describirEnmarcado(config, proporcion, tx), tamano: tamanoEnmarcado(config, proporcion) };
    });
    const formato = t(`conjunto.${conjunto.formato}` as TranslationKey).replace(/ \(.*\)$/, "");
    const iguales = cuadros.every((c) => c.tamano === cuadros[0].tamano);
    return [
      `${formato}, ${conjunto.cantidad} ${t("conjunto.cuadros")}. ${cuadros[0].tipo}`,
      iguales ? `${conjunto.cantidad} × (${cuadros[0].tamano})` : cuadros.map((c, i) => `${i + 1}: ${c.tamano}`).join("; "),
    ];
  }

  async function usar(propuesta: Propuesta) {
    if (!context) return;
    setError(null);
    try {
      const [tipo, tamano] = await calcular(propuesta);
      setElegida(propuesta.id);
      onUsar(tipo, tamano);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  // Al volver a abrir la copia, se reconoce cuál de las propuestas guardadas es la que tiene cargada.
  useEffect(() => {
    if (!context || !tipoActual || elegida !== null) return;
    let vivo = true;
    void (async () => {
      for (const p of propuestas) {
        const [tipo] = await calcular(p);
        if (!vivo) return;
        if (tipo === tipoActual) return setElegida(p.id);
      }
    })().catch(() => {});
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context, propuestas]);

  if (propuestas.length === 0) return null;
  return (
    <label>
      <span className="field-label">{tx("usarGuardado")}</span>
      <select
        value={elegida ?? ""}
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
