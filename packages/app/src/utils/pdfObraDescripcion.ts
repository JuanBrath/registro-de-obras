import type { jsPDF } from "jspdf";
import { detectImageFormat } from "./detectImageFormat.js";
import { fittedImageSize } from "./pdfBranding.js";

/**
 * Descripción de una obra para los informes en PDF: la imagen centrada y, debajo, los datos a todo
 * el ancho agrupados con los mismos títulos que la ficha en pantalla.
 *
 * La descripción llega como una lista de líneas ("Nombre: valor"). Dos marcas especiales la
 * ordenan en grupos: MARCA_GRUPO + título abre un grupo (barra gris con línea azul) y
 * MARCA_TEXTO + texto es un párrafo a todo el ancho (statement, notas, etiquetas).
 */
export const MARCA_GRUPO = "\u0001";
export const MARCA_TEXTO = "\u0002";

const TAMANO_IMAGEN = 70;
const ANCHO_ETIQUETA = 52;
const AZUL = [28, 42, 68] as const;
const GRIS_FONDO = [240, 240, 243] as const;
const GRIS_LINEA = [226, 226, 230] as const;
const GRIS_TEXTO = [105, 105, 115] as const;

/** Quita las marcas de grupo: "Statement" + texto vuelve a ser "Statement: texto". Para los documentos que siguen en texto corrido. */
export function aplanarLineas(lineas: string[]): string[] {
  const salida: string[] = [];
  let titulo = "";
  for (const linea of lineas) {
    if (linea.startsWith(MARCA_GRUPO)) {
      titulo = linea.slice(1);
    } else if (linea.startsWith(MARCA_TEXTO)) {
      salida.push(`${titulo}: ${linea.slice(1)}`);
    } else {
      salida.push(linea);
    }
  }
  return salida;
}

/** Saca los grupos que quedaron vacíos (marca seguida de otra marca de grupo o del final). */
export function limpiarGruposVacios(lineas: string[]): string[] {
  return lineas.filter((linea, i) => {
    if (!linea.startsWith(MARCA_GRUPO)) return true;
    const siguiente = lineas[i + 1];
    return siguiente !== undefined && !siguiente.startsWith(MARCA_GRUPO);
  });
}

function separarEtiqueta(linea: string): { etiqueta: string; valor: string } | null {
  const i = linea.indexOf(": ");
  if (i <= 0 || i > 90) return null;
  return { etiqueta: linea.slice(0, i), valor: linea.slice(i + 2) };
}

/**
 * Dibuja la imagen centrada y la descripción agrupada. Devuelve el Y (mm) donde termina.
 * `formato` se detecta de los bytes si no se pasa.
 */
export async function dibujarObraEnPdf(
  doc: jsPDF,
  {
    imgBytes,
    formato,
    lineas,
    marginLeft,
    startY,
  }: { imgBytes: Uint8Array | null; formato?: string | null; lineas: string[]; marginLeft: number; startY: number },
): Promise<number> {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const ancho = pageWidth - marginLeft * 2;
  const limiteY = pageHeight - 20;
  let y = startY;

  if (imgBytes) {
    const fmt = formato ?? detectImageFormat(imgBytes);
    if (fmt) {
      try {
        const { width, height } = await fittedImageSize(imgBytes, TAMANO_IMAGEN);
        doc.addImage(imgBytes, fmt, (pageWidth - width) / 2, y, width, height);
        y += height + 8;
      } catch {
        // Imagen que no se pudo decodificar: el informe sigue sin ella.
      }
    }
  }

  const nuevaPaginaSiHaceFalta = (alto: number) => {
    if (y + alto > limiteY) {
      doc.addPage();
      y = 20;
    }
  };

  let primerGrupo = true;
  for (const linea of lineas) {
    if (linea.startsWith(MARCA_GRUPO)) {
      nuevaPaginaSiHaceFalta(24);
      if (!primerGrupo) y += 4;
      primerGrupo = false;
      doc.setFillColor(...GRIS_FONDO);
      doc.roundedRect(marginLeft, y, ancho, 7.5, 1.5, 1.5, "F");
      doc.setDrawColor(...AZUL);
      doc.setLineWidth(0.25);
      doc.line(marginLeft + 1, y + 7.5, marginLeft + ancho - 1, y + 7.5);
      doc.setFont("Inter", "medium");
      doc.setFontSize(11);
      doc.setTextColor(0, 0, 0);
      doc.text(linea.slice(1), marginLeft + 3, y + 5.2);
      y += 7.5 + 4;
      continue;
    }

    doc.setFontSize(10);
    if (linea.startsWith(MARCA_TEXTO)) {
      doc.setFont("Inter", "normal");
      doc.setTextColor(0, 0, 0);
      const partes = doc.splitTextToSize(linea.slice(1), ancho - 2) as string[];
      for (const parte of partes) {
        nuevaPaginaSiHaceFalta(5.5);
        doc.text(parte, marginLeft + 1, y);
        y += 5.5;
      }
      y += 1.5;
      continue;
    }

    const par = separarEtiqueta(linea);
    const valorX = marginLeft + 1 + ANCHO_ETIQUETA + 3;
    const anchoValor = ancho - (valorX - marginLeft) - 1;
    const valores = doc.splitTextToSize(par ? par.valor : linea, par ? anchoValor : ancho - 2) as string[];
    nuevaPaginaSiHaceFalta(5.5);
    if (par) {
      doc.setFont("Inter", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...GRIS_TEXTO);
      const etiquetas = doc.splitTextToSize(par.etiqueta, ANCHO_ETIQUETA) as string[];
      let yEtiqueta = y;
      for (const e of etiquetas) {
        doc.text(e, marginLeft + 1, yEtiqueta);
        yEtiqueta += 4.5;
      }
    }
    doc.setFont("Inter", "normal");
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    const xValor = par ? valorX : marginLeft + 1;
    valores.forEach((v, i) => {
      if (i > 0) nuevaPaginaSiHaceFalta(5.5);
      doc.text(v, xValor, y);
      y += 5.5;
    });
    if (par) {
      const etiquetaLineas = (doc.splitTextToSize(par.etiqueta, ANCHO_ETIQUETA) as string[]).length;
      if (etiquetaLineas > valores.length) y += (etiquetaLineas - valores.length) * 4.5;
    }
    y += 0.8;
    doc.setDrawColor(...GRIS_LINEA);
    doc.setLineWidth(0.15);
    doc.line(marginLeft + 1, y - 3.4, marginLeft + ancho - 1, y - 3.4);
    y += 0.6;
  }

  doc.setFont("Inter", "normal");
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  return y;
}
