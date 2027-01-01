import { copiaConPA, imagenDelCertificado, type Certificado } from "../certificado.ts";
import { altoRenglon, fechaLarga, formatoImagen, LETRA, medidaAjustada, nuevoDocumento, rotulo } from "./base.ts";
import { dibujarSinCopyright } from "./sinCopyright.ts";

/**
 * Certificado "simple": sin marco y todo centrado. Titulo, la foto grande, el
 * nombre de la obra destacado con su autor, los datos en renglones chicos y,
 * al pie, lugar, fecha y firma. Las medidas estan en mm sobre A4 y se
 * multiplican por `k` para adaptarse a la hoja elegida.
 */
export async function generarSimple(c: Certificado): Promise<Uint8Array> {
  const { doc, W, H, k } = await nuevoDocumento(c);
  const imagenObra = imagenDelCertificado(c);
  const centro = W / 2;
  const anchoTexto = W - 44 * k;
  const r = (es: string, en: string) => rotulo(c.idioma, es, en);

  function escribir(texto: string, y: number, puntos: number, estilo: "normal" | "italic" | "bold", gris = 20) {
    doc.setFont(LETRA, estilo);
    doc.setFontSize(puntos * k);
    doc.setTextColor(gris, gris, gris);
    doc.text(texto, centro, y, { align: "center" });
  }

  let y = 26 * k;
  if (c.idioma === "ambos") {
    escribir("CERTIFICADO DE AUTENTICIDAD", y, 19, "bold");
    y += 7 * k;
    escribir("CERTIFICATE OF AUTHENTICITY", y, 13, "normal", 90);
  } else {
    escribir(c.idioma === "en" ? "CERTIFICATE OF AUTHENTICITY" : "CERTIFICADO DE AUTENTICIDAD", y, 19, "bold");
  }
  y += 5 * k;
  doc.setDrawColor(120, 120, 120);
  doc.setLineWidth(0.25 * k);
  doc.line(centro - 20 * k, y, centro + 20 * k, y);
  y += 10 * k;

  // Los datos se arman antes que la foto, para saber cuanto alto le queda a ella.
  type Renglon = { lineas: string[]; puntos: number; estilo: "normal" | "italic"; gris: number; despues: number };
  const renglones: Renglon[] = [];
  function agregar(texto: string, puntos: number, estilo: "normal" | "italic" = "normal", gris = 40, despues = 1.5) {
    if (!texto) return;
    doc.setFont(LETRA, estilo);
    doc.setFontSize(puntos * k);
    renglones.push({ lineas: doc.splitTextToSize(texto, anchoTexto) as string[], puntos, estilo, gris, despues });
  }
  const copia = copiaConPA(c);
  agregar(c.titulo ? `“${c.titulo}”` : "", 22, "italic", 15, 2);
  agregar(c.artista, 16, "normal", 20, 5);
  agregar(c.serieProyecto ? `${r("Serie", "Series")}: ${c.serieProyecto}` : "", 12.5);
  agregar([c.anioToma && `${r("Año", "Year")} ${c.anioToma}`, c.medidas].filter(Boolean).join("  ·  "), 12.5);
  agregar([c.captura, c.impresion].filter(Boolean).join("\n"), 12.5);
  agregar(copia ? `${r("Edición", "Edition")} ${copia}` : "", 12.5);

  const alto = (x: Renglon) => x.lineas.length * altoRenglon(x.puntos * k) + x.despues * k;
  const altoDatos = renglones.reduce((total, x) => total + alto(x), 0);

  // El pie va fijo abajo: lugar y fecha, espacio para firmar, linea y nombre.
  const firmaY = H - 34 * k;
  const lugarY = firmaY - 26 * k;

  const formato = imagenObra ? formatoImagen(imagenObra) : null;
  if (imagenObra && formato) {
    const disponible = lugarY - y - altoDatos - 20 * k;
    const { width, height } = await medidaAjustada(imagenObra, anchoTexto, Math.max(45 * k, Math.min(130 * k, disponible)));
    doc.addImage(imagenObra, formato, centro - width / 2, y, width, height);
    y += height + 10 * k;
  }
  y += 5 * k;
  for (const x of renglones) {
    x.lineas.forEach((linea, i) => escribir(linea, y + i * altoRenglon(x.puntos * k), x.puntos, x.estilo, x.gris));
    y += alto(x);
  }

  escribir([c.lugar, fechaLarga(c.fecha, c.idioma)].filter(Boolean).join(", "), lugarY, 12, "normal", 40);

  if (c.firmaArtista) {
    const formatoFirma = formatoImagen(c.firmaArtista);
    if (formatoFirma) {
      const { width, height } = await medidaAjustada(c.firmaArtista, 60 * k, 17 * k);
      doc.addImage(c.firmaArtista, formatoFirma, centro - width / 2, firmaY - height - 1 * k, width, height);
    }
  }
  doc.setDrawColor(90, 90, 90);
  doc.setLineWidth(0.2 * k);
  doc.line(centro - 40 * k, firmaY, centro + 40 * k, firmaY);
  escribir(r("Firma del autor", "Artist's signature"), firmaY + 6 * k, 11.5, "italic", 90);

  if (c.sinCopyright) dibujarSinCopyright(doc, c, centro, H - 12 * k, k);

  return new Uint8Array(doc.output("arraybuffer"));
}
