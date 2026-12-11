import { drawPdfHeader, writeWrappedText } from "../utils/pdfBranding.js";
import type { TranslationKey } from "../i18n/LanguageContext.js";

type TFn = (key: TranslationKey) => string;
interface Marca {
  logoBytes: Uint8Array | null;
  incluirLogo: boolean;
}

const MARGEN = 14;

/** Campos de la ficha, en el mismo orden que el formulario. El número es la cantidad de renglones para escribir. */
const SECCIONES: [TranslationKey, [TranslationKey, number][]][] = [
  [
    "artistas.seccionIdentificacion",
    [
      ["artistaSelector.nombreCompleto", 1],
      ["artistas.nombreArtisticoLabel", 1],
      ["artistas.nacionalidadLabel", 1],
      ["artistas.fechaNacimiento", 1],
      ["artistas.lugarNacimientoLabel", 1],
      ["artistas.fechaFallecimientoLabel", 1],
      ["artistas.lugarFallecimientoLabel", 1],
      ["artistas.lugarResidenciaTrabajoLabel", 1],
      ["artistas.telefono", 1],
      ["artistas.whatsapp", 1],
      ["artistas.email", 1],
      ["artistas.direccion", 1],
      ["artistas.web", 1],
      ["artistas.instagram", 1],
      ["artistas.facebook", 1],
      ["artistas.x", 1],
      ["artistas.linkedinLabel", 1],
    ],
  ],
  ["artistas.seccionBiografia", [["artistas.bio", 7], ["artistas.bioEnLabel", 7], ["artistas.declaracionArtistaLabel", 7]]],
  [
    "artistas.seccionCv",
    [
      ["artistas.formacionAcademicaLabel", 5],
      ["artistas.exposicionesIndividualesLabel", 6],
      ["artistas.exposicionesColectivasLabel", 6],
      ["artistas.premiosBecasReconocimientosLabel", 5],
      ["artistas.coleccionesLabel", 4],
      ["artistas.publicacionesPrensaLabel", 4],
    ],
  ],
];

/** Planilla en blanco para que un artista nuevo complete sus datos a mano. */
export async function buildPlanillaArtistaPdfBytes(t: TFn, titulo: string, marca: Marca): Promise<Uint8Array> {
  const { default: jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const ancho = doc.internal.pageSize.getWidth();
  const alto = doc.internal.pageSize.getHeight();
  let y = (await drawPdfHeader(doc, titulo, { marginLeft: MARGEN, ...marca })) + 6;

  const asegurar = (necesario: number) => {
    if (y + necesario > alto - MARGEN) {
      doc.addPage();
      y = MARGEN + 6;
    }
  };

  doc.setDrawColor(170);
  for (const [seccion, campos] of SECCIONES) {
    asegurar(20);
    doc.setFontSize(12);
    doc.text(t(seccion), MARGEN, y);
    y += 8;
    doc.setFontSize(10);
    for (const [campo, renglones] of campos) {
      const etiqueta = `${t(campo)}:`;
      if (renglones === 1) {
        asegurar(9);
        doc.text(etiqueta, MARGEN, y);
        doc.line(MARGEN + doc.getTextWidth(etiqueta) + 3, y + 1, ancho - MARGEN, y + 1);
        y += 9;
      } else {
        asegurar(renglones * 8 + 8);
        doc.text(etiqueta, MARGEN, y);
        for (let i = 0; i < renglones; i++) {
          y += 8;
          doc.line(MARGEN, y, ancho - MARGEN, y);
        }
        y += 9;
      }
    }
  }
  return new Uint8Array(doc.output("arraybuffer"));
}

export interface ArtistaDeListado {
  numero: string | null;
  nombre: string;
  nacionalidad: string | null;
  telefono: string | null;
  whatsapp: string | null;
  email: string | null;
}

/** Listado de todos los artistas con sus datos principales. */
export async function buildListadoArtistasPdfBytes(
  t: TFn,
  titulo: string,
  artistas: ArtistaDeListado[],
  marca: Marca,
): Promise<Uint8Array> {
  const { default: jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const ancho = doc.internal.pageSize.getWidth() - MARGEN * 2;
  const alto = doc.internal.pageSize.getHeight();
  let y = (await drawPdfHeader(doc, titulo, { marginLeft: MARGEN, ...marca })) + 6;

  for (const a of artistas) {
    if (y > alto - 30) {
      doc.addPage();
      y = MARGEN + 6;
    }
    doc.setFontSize(11);
    y = writeWrappedText(doc, a.numero ? `${a.numero} — ${a.nombre}` : a.nombre, MARGEN, y, ancho, { lineHeight: 5.5 });
    doc.setFontSize(9);
    const datos: [TranslationKey, string | null][] = [
      ["artistas.nacionalidadLabel", a.nacionalidad],
      ["artistas.telefono", a.telefono],
      ["artistas.whatsapp", a.whatsapp],
      ["artistas.email", a.email],
    ];
    const linea = datos
      .filter(([, valor]) => valor)
      .map(([clave, valor]) => `${t(clave)}: ${valor}`)
      .join("   ·   ");
    if (linea) y = writeWrappedText(doc, linea, MARGEN, y, ancho, { lineHeight: 5 });
    y += 4;
  }
  return new Uint8Array(doc.output("arraybuffer"));
}
