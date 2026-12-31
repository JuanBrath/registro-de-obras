import { NotaObligatorios, Obligatorio } from "../components/Obligatorio.js";
import { useState, type FormEvent } from "react";
import { tituloDeEnvio } from "@registro/core";
import { ArtistaSelector } from "../components/ArtistaSelector.js";
import { useLanguage } from "../i18n/LanguageContext.js";
import type { RecibidoDeLightroom } from "../lightroom/lightroom.js";
import { crearObra } from "../obra/crearObra.js";
import { useWorkspace } from "../state/WorkspaceContext.js";
import { initialFotografiaFieldsState } from "./fields/FotografiaFields.js";
import { initialObraDetalleFieldsState } from "./fields/ObraDetalleFields.js";

type Modalidad = "unica" | "seriada" | "sinSerie";

interface Resumen {
  cargadas: number;
  existentes: number;
  fallidas: string[];
}

/** Varias fotos llegadas juntas desde Lightroom: se pregunta una sola vez lo que falta y se guardan sin abrirlas. */
export function CargaEnTanda({ fotos, onVerObras }: { fotos: RecibidoDeLightroom[]; onVerObras: () => void }) {
  const { context, personalArtista } = useWorkspace();
  const { t } = useLanguage();
  const esRegistroPersonal = context?.workspace === "personal";
  const [modalidad, setModalidad] = useState<Modalidad | null>(null);
  const [cantidadTexto, setCantidadTexto] = useState("1");
  const [artistaElegido, setArtistaElegido] = useState<number | null>(null);
  const [avance, setAvance] = useState<number | null>(null);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [error, setError] = useState<string | null>(null);
  const total = fotos.length;

  async function cargar(e: FormEvent) {
    e.preventDefault();
    if (!esRegistroPersonal && !artistaElegido) return setError(t("obraForm.errorElegirArtista"));
    if (!modalidad) return setError(t("obraForm.errorElegirSeriada"));
    setError(null);
    const { db, fs } = context!;
    const artistaId = esRegistroPersonal ? personalArtista!.id : artistaElegido!;
    const seriada = modalidad === "seriada";
    const cantidad = seriada ? Math.max(1, parseInt(cantidadTexto, 10) || 1) : 1;
    const final: Resumen = { cargadas: 0, existentes: 0, fallidas: [] };

    for (const [i, { envio, imagen }] of fotos.entries()) {
      setAvance(i);
      const titulo = tituloDeEnvio(envio, i + 1);
      try {
        const ruta = envio.rutaOriginal;
        if (ruta) {
          const existentes = await db.query<{ id: number }>(
            "SELECT id FROM obra WHERE ubicacion_fisica_actual = ? LIMIT 1",
            [ruta],
          );
          if (existentes.length > 0) {
            await db.execute("UPDATE obra SET en_lightroom = 'si' WHERE ubicacion_fisica_actual = ?", [ruta]);
            final.existentes++;
            continue;
          }
        }
        await crearObra(db, fs, {
          titulo,
          categoria: "Fotografia",
          artistaId,
          ubicacion: ruta,
          esSeriada: seriada,
          sinLimite: modalidad === "sinSerie",
          tags: envio.palabrasClave,
          subtitulo: "",
          codigoInventario: "",
          anioPeriodo: envio.fechaCaptura.slice(0, 4),
          regimenIngreso: "",
          historialProcedenciaExhibiciones: "",
          notas: "",
          statement: "",
          calificacionDesdeArchivo: envio.calificacion,
          enLightroom: "si",
          conjunto: null,
          fotografia: {
            ...initialFotografiaFieldsState,
            esSeriada: seriada,
            fechaCaptura: envio.fechaCaptura,
            softwareEdicion: "Adobe Lightroom Classic",
            camara: envio.camara,
            iso: envio.iso,
            velocidadObturador: envio.velocidadObturador,
            diafragma: envio.diafragma,
            distanciaFocal: envio.distanciaFocal,
          },
          obraDetalle: initialObraDetalleFieldsState,
          detallesEdiciones: { edicion: [], prueba_artista: [] },
          cantidad,
          hayPruebaAutor: false,
          cantidadPruebaAutorNum: 0,
          imageFile: imagen,
        });
        final.cargadas++;
      } catch (err) {
        final.fallidas.push(`${titulo}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
    setResumen(final);
  }

  if (resumen) {
    return (
      <div className="obra-form-saved">
        <p className="success" role="status">
          ✅ {t("tanda.cargadas", { n: resumen.cargadas })}
          {resumen.existentes > 0 && ` ${t("tanda.existentes", { n: resumen.existentes })}`}
        </p>
        {resumen.fallidas.length > 0 && (
          <div className="error" role="alert">
            <p>{t("tanda.fallidas", { n: resumen.fallidas.length })}</p>
            <ul>
              {resumen.fallidas.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="obra-form-saved-actions">
          <button type="button" onClick={onVerObras}>
            {t("obraForm.volverAObras")}
          </button>
        </div>
      </div>
    );
  }

  const opciones: [Modalidad, string][] = [
    ["unica", t("obraForm.obraUnicaOpcion")],
    ["seriada", t("obraForm.obraSeriadaOpcion")],
    ["sinSerie", t("obraForm.obraSinSerieOpcion")],
  ];

  return (
    <form className="obra-form" onSubmit={cargar}>
      <h2>{t("tanda.titulo", { n: total })}</h2>
      <p className="field-note">{t("tanda.nota")}</p>
      <ul>
        {fotos.map((f, i) => (
          <li key={i}>{tituloDeEnvio(f.envio, i + 1)}</li>
        ))}
      </ul>
      <NotaObligatorios />
      <fieldset disabled={avance !== null}>
        {!esRegistroPersonal && (
          <label>
            {t("obraForm.artistaLabel")} <Obligatorio />
            <ArtistaSelector value={artistaElegido} onChange={setArtistaElegido} />
          </label>
        )}
        <p>
          {t("obraForm.modalidadLabel")} <Obligatorio />
        </p>
        {opciones.map(([valor, texto]) => (
          <label key={valor}>
            <input type="radio" name="modalidad" checked={modalidad === valor} onChange={() => setModalidad(valor)} />
            {texto}
          </label>
        ))}
        {modalidad === "seriada" && (
          <label>
            {t("obraForm.cantidadEdicionesLabel")} <Obligatorio />
            <input type="number" min={1} required value={cantidadTexto} onChange={(e) => setCantidadTexto(e.target.value)} />
          </label>
        )}
      </fieldset>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {avance !== null ? (
        <p role="status">{t("tanda.guardando", { n: avance + 1, total })}</p>
      ) : (
        <div className="obra-form-saved-actions">
          <button type="submit">{t("tanda.crear", { n: total })}</button>
          <button type="button" onClick={onVerObras}>
            {t("common.cancel")}
          </button>
        </div>
      )}
    </form>
  );
}
