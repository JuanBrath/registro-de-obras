// Obra formada por varias piezas que se venden juntas. Se guarda como JSON en obra.conjunto.

export type FormatoConjunto = "diptico" | "triptico" | "poliptico";
export type Disposicion = "fila" | "columna" | "cuadricula";

export interface Conjunto {
  formato: FormatoConjunto;
  /** Cantidad de piezas: 2 el díptico, 3 el tríptico, 4 o más el políptico. */
  cantidad: number;
  disposicion: Disposicion;
  /** Separación entre piezas al colgarlas, en cm (texto tal cual se escribe). */
  separacion: string;
  mismaMedida: boolean;
  /** Una sola medida si todas miden igual; si no, una por pieza. */
  medidas: string[];
  /** "dividida": una foto que se reparte entre las piezas. "separadas": una imagen por pieza, unidas en una. */
  imagen: "dividida" | "separadas";
  /** Con imágenes separadas, dónde quedó cada una dentro de la imagen unida. */
  recortes?: Recorte[];
  /** Con imágenes separadas, dónde está el archivo original de cada pieza. */
  ubicaciones?: string[];
}

/** Zona de la imagen, en fracciones de 0 a 1. */
export interface Recorte {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function columnasDe(disposicion: Disposicion, cantidad: number): number {
  return disposicion === "fila" ? cantidad : disposicion === "columna" ? 1 : Math.ceil(Math.sqrt(cantidad));
}

/** Qué zona de la imagen de la obra le toca a cada pieza. */
export function recortesDe(c: Conjunto): Recorte[] {
  if (c.imagen === "separadas" && c.recortes?.length === c.cantidad) return c.recortes;
  const columnas = columnasDe(c.disposicion, c.cantidad);
  const filas = Math.ceil(c.cantidad / columnas);
  // En fila o en columna, con una medida por pieza, la foto se corta en esas proporciones (ej. centro más ancho).
  const medidas = c.mismaMedida || c.disposicion === "cuadricula" ? [] : Array.from({ length: c.cantidad }, (_, i) => medidaDePieza(c, i));
  if (medidas.length && medidas.every(Boolean)) {
    const enFila = c.disposicion === "fila";
    const largos = medidas.map((m) => (enFila ? m!.ancho : m!.alto));
    const cortos = medidas.map((m) => (enFila ? m!.alto : m!.ancho));
    const total = largos.reduce((a, b) => a + b, 0);
    let desde = 0;
    return largos.map((largo, i) => {
      const inicio = desde / total;
      desde += largo;
      const lleno = cortos[i] / Math.max(...cortos);
      return enFila
        ? { x: inicio, y: (1 - lleno) / 2, w: largo / total, h: lleno }
        : { x: (1 - lleno) / 2, y: inicio, w: lleno, h: largo / total };
    });
  }
  return Array.from({ length: c.cantidad }, (_, i) => ({
    x: (i % columnas) / columnas,
    y: Math.floor(i / columnas) / filas,
    w: 1 / columnas,
    h: 1 / filas,
  }));
}

export const MAXIMO_PIEZAS = 24;

export function cantidadSegunFormato(formato: FormatoConjunto, cantidad: number): number {
  if (formato === "diptico") return 2;
  if (formato === "triptico") return 3;
  return Math.min(MAXIMO_PIEZAS, Math.max(4, Math.round(cantidad) || 4));
}

export function conjuntoNuevo(formato: FormatoConjunto): Conjunto {
  return {
    formato,
    cantidad: cantidadSegunFormato(formato, 4),
    disposicion: "fila",
    separacion: "",
    mismaMedida: true,
    medidas: [""],
    imagen: "dividida",
  };
}

export function leerConjunto(texto: string | null | undefined): Conjunto | null {
  if (!texto) return null;
  try {
    const c = JSON.parse(texto) as Partial<Conjunto>;
    if (c.formato !== "diptico" && c.formato !== "triptico" && c.formato !== "poliptico") return null;
    const base = conjuntoNuevo(c.formato);
    return {
      ...base,
      ...c,
      formato: c.formato,
      cantidad: cantidadSegunFormato(c.formato, c.cantidad ?? base.cantidad),
      medidas: Array.isArray(c.medidas) && c.medidas.length ? c.medidas.map(String) : base.medidas,
    };
  } catch {
    return null;
  }
}

/** Texto para guardar: deja una medida por pieza, o una sola si todas miden igual. */
export function guardarConjunto(c: Conjunto | null): string | null {
  if (!c) return null;
  const cantidad = cantidadSegunFormato(c.formato, c.cantidad);
  const medidas = Array.from({ length: c.mismaMedida ? 1 : cantidad }, (_, i) => (c.medidas[i] ?? "").trim());
  const recortes = c.imagen === "separadas" ? c.recortes : undefined;
  const ubicaciones =
    c.imagen === "separadas" ? Array.from({ length: cantidad }, (_, i) => (c.ubicaciones?.[i] ?? "").trim()) : undefined;
  return JSON.stringify({ ...c, cantidad, separacion: c.separacion.trim(), medidas, recortes, ubicaciones });
}

/** El conjunto en una línea. "tx" traduce las claves "conjunto.*". */
export function describirConjunto(c: Conjunto, tx: (clave: string) => string): string {
  const partes = [`${tx(c.formato).replace(/ \(.*\)$/, "")} (${c.cantidad} ${tx("piezas")})`];
  const iguales = c.mismaMedida || (c.medidas.length === c.cantidad && c.medidas.every((m) => m === c.medidas[0]));
  if (iguales) {
    if (c.medidas[0]) partes.push(`${tx("cadaUna")} ${c.medidas[0]}`);
  } else {
    const medidas = c.medidas.map((m, i) => (m ? `${i + 1}: ${m}` : "")).filter(Boolean);
    if (medidas.length) partes.push(medidas.join("; "));
  }
  partes.push(tx(c.disposicion).toLocaleLowerCase());
  if (c.separacion) partes.push(`${tx("separacion")} ${c.separacion.replace(/\s*cm$/i, "")} cm`);
  return partes.join(" · ");
}

const PARTES_MEDIDA = /^\s*([\d.,]*)\s*(?:mm|cm)?\s*[x×]\s*([\d.,]*)/i;

/** Ancho y alto (en cm, como texto) de la medida de una pieza. */
export function partirMedida(texto: string | undefined): [string, string] {
  const m = texto?.match(PARTES_MEDIDA);
  if (!m) return ["", ""];
  const enCm = (v: string) => (v && /mm/i.test(texto!) ? String(Number(v.replace(",", ".")) / 10) : v);
  return [enCm(m[1]), enCm(m[2])];
}

export function unirMedida(ancho: string, alto: string): string {
  return ancho || alto ? `${ancho} × ${alto} cm` : "";
}

/** La medida de la pieza i en cm, si están cargados el ancho y el alto. */
export function medidaDePieza(c: Conjunto, i: number): { ancho: number; alto: number } | null {
  const [ancho, alto] = partirMedida(c.medidas[c.mismaMedida ? 0 : i]).map((v) => Number(v.replace(",", ".")));
  return ancho > 0 && alto > 0 ? { ancho, alto } : null;
}

/** Los archivos originales de las piezas cuando cada una tiene el suyo; vacío en cualquier otro caso. */
export function rutasDePiezas(texto: string | null | undefined): string[] {
  const c = leerConjunto(texto);
  return c?.imagen === "separadas" ? (c.ubicaciones ?? []).slice(0, c.cantidad).filter(Boolean) : [];
}

/** La medida de cada pieza de la obra, como está cargada en "Formato". */
export const medidasPorPieza = (c: Conjunto): string[] =>
  Array.from({ length: c.cantidad }, (_, i) => c.medidas[c.mismaMedida ? 0 : i] ?? "");

/** Las medidas de todas las piezas en una línea, para una copia o un documento. Vacío si no hay ninguna. */
export function textoMedidas(medidas: string[]): string {
  const partes = medidas.map((m) => partirMedida(m)).map(([a, h]) => (a && h ? `${a} × ${h}` : ""));
  if (!partes.length || partes.some((p) => !p)) return "";
  return partes.every((p) => p === partes[0])
    ? `${partes.length} piezas de ${partes[0]} cm`
    : `${partes.length} piezas: ${partes.join(" / ")} cm`;
}

/** Vuelve a separar por pieza un texto armado con textoMedidas. null si es otro texto. */
export function leerTextoMedidas(texto: string, cantidad: number): string[] | null {
  if (!/^\d+ piezas/.test(texto)) return null;
  const partes = [...texto.matchAll(/([\d.,]+) × ([\d.,]+)/g)].map((m) => unirMedida(m[1], m[2]));
  if (partes.length === 1) return Array.from({ length: cantidad }, () => partes[0]);
  return partes.length === cantidad ? partes : null;
}

/** La medida que corresponde a una copia: la suya y, si no tiene, la de las piezas de la obra. */
export function medidaCopia(dimensiones: string | null | undefined, conjuntoTexto: string | null | undefined): string {
  const c = leerConjunto(conjuntoTexto);
  return dimensiones || (c ? textoMedidas(medidasPorPieza(c)) : "");
}
