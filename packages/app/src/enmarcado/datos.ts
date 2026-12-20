import type { DatabaseAdapter, FileSystemAdapter, WorkspaceContext } from "@registro/core";
import {
  COLORES_PASPARTU,
  COLORES_VARILLA,
  CONFIG_INICIAL,
  medidasDelCuadro,
  type ConfigEnmarcado,
  type Muestra,
} from "./motor.js";

export interface Propuesta {
  id: number;
  nombre: string;
  config: ConfigEnmarcado;
  fondoPath: string | null;
  elegido: boolean;
}

type Acceso = { db: DatabaseAdapter; fs: FileSystemAdapter } | WorkspaceContext;

/** Saca el lado más largo (en cm) de un texto de dimensiones como "380 mm x 560 mm" o "50 x 70 cm". */
export function ladoMayorDeTexto(texto: string | null | undefined): number | null {
  const m = texto?.match(/(\d+(?:[.,]\d+)?)\s*(?:cm|mm)?\s*[x×X]\s*(\d+(?:[.,]\d+)?)/);
  if (!m) return null;
  const leido = Math.max(Number(m[1].replace(",", ".")), Number(m[2].replace(",", ".")));
  // Sin unidad, un número tan grande solo puede ser milímetros.
  const mayor = leido / (/mm/i.test(texto!) || (!/cm/i.test(texto!) && leido > 300) ? 10 : 1);
  return mayor >= 5 && mayor <= 300 ? mayor : null;
}

function leerConfig(json: string): ConfigEnmarcado {
  try {
    return { ...CONFIG_INICIAL, ...(JSON.parse(json) as Partial<ConfigEnmarcado>) };
  } catch {
    return { ...CONFIG_INICIAL };
  }
}

export async function listarPropuestas({ db }: Acceso, obraId: number): Promise<Propuesta[]> {
  const filas = await db.query<{ id: number; nombre: string; config: string; fondo_path: string | null; elegido: number }>(
    "SELECT id, nombre, config, fondo_path, elegido FROM enmarcado WHERE obra_id = ? ORDER BY id",
    [obraId],
  );
  return filas.map((f) => ({
    id: f.id,
    nombre: f.nombre,
    config: leerConfig(f.config),
    fondoPath: f.fondo_path,
    elegido: Number(f.elegido) === 1,
  }));
}

/** Crea o actualiza una propuesta. "fondoNuevo" es la imagen propia recién elegida, si la hay. Devuelve su id. */
export async function guardarPropuesta(
  { db, fs }: Acceso,
  obraId: number,
  propuesta: Omit<Propuesta, "id"> & { id: number | null },
  fondoNuevo: Uint8Array | null,
): Promise<number> {
  const { nombre, config, elegido } = propuesta;
  let id = propuesta.id;
  if (id == null) {
    const r = await db.execute("INSERT INTO enmarcado (obra_id, nombre, config) VALUES (?, ?, ?)", [obraId, nombre, JSON.stringify(config)]);
    id = r.lastInsertId ?? (await db.query<{ id: number }>("SELECT MAX(id) AS id FROM enmarcado WHERE obra_id = ?", [obraId]))[0].id;
  }
  let fondoPath = propuesta.fondoPath;
  const fondoPropio = `enmarcados/fondo-${id}.img`;
  if (fondoNuevo) {
    await fs.ensureDir("enmarcados");
    await fs.writeFile(fondoPropio, fondoNuevo, { overwrite: true });
    fondoPath = fondoPropio;
  } else if (fondoPath && fondoPath !== fondoPropio) {
    // "Guardar como nueva": la copia necesita su propio archivo, para que borrar una no afecte a la otra.
    await fs.ensureDir("enmarcados");
    await fs.writeFile(fondoPropio, await fs.readFile(fondoPath), { overwrite: true });
    fondoPath = fondoPropio;
  }
  if (elegido) await db.execute("UPDATE enmarcado SET elegido = 0 WHERE obra_id = ?", [obraId]);
  await db.execute("UPDATE enmarcado SET nombre = ?, config = ?, fondo_path = ?, elegido = ? WHERE id = ?", [
    nombre,
    JSON.stringify(config),
    fondoPath,
    elegido ? 1 : 0,
    id,
  ]);
  return id;
}

export async function eliminarPropuesta({ db, fs }: Acceso, propuesta: Propuesta): Promise<void> {
  await db.execute("DELETE FROM enmarcado WHERE id = ?", [propuesta.id]);
  if (propuesta.fondoPath) await fs.remove(propuesta.fondoPath).catch(() => {});
}

export interface ObraDeSerie {
  id: number;
  dimensiones: string | null;
}

/** Las otras obras del mismo artista con el mismo "Serie o proyecto". */
export async function obrasDeLaSerie({ db }: Acceso, obraId: number): Promise<{ serie: string; obras: ObraDeSerie[] }> {
  const propia = await db.query<{ serie: string | null; artista_id: number }>(
    `SELECT TRIM(obra_fotografia.serie_proyecto) AS serie, obra.artista_id
     FROM obra JOIN obra_fotografia ON obra_fotografia.obra_id = obra.id WHERE obra.id = ?`,
    [obraId],
  );
  const serie = propia[0]?.serie ?? "";
  if (!serie) return { serie: "", obras: [] };
  const obras = await db.query<ObraDeSerie>(
    `SELECT obra.id,
            COALESCE(NULLIF(obra_fotografia.dimensiones, ''),
              (SELECT dimensiones FROM ejemplar WHERE ejemplar.obra_id = obra.id AND dimensiones <> '' ORDER BY id LIMIT 1)) AS dimensiones
     FROM obra JOIN obra_fotografia ON obra_fotografia.obra_id = obra.id
     WHERE obra.id <> ? AND obra.artista_id = ? AND TRIM(obra_fotografia.serie_proyecto) = ? COLLATE NOCASE`,
    [obraId, propia[0].artista_id, serie],
  );
  return { serie, obras };
}

/**
 * Copia el enmarcado a las demás obras de la serie y lo deja como el elegido. Cada obra conserva su
 * medida y su propia foto; un fondo hecho a medida sirve solo para su obra, así que se reemplaza por liso.
 */
export async function aplicarASerie(acceso: Acceso, obras: ObraDeSerie[], nombre: string, config: ConfigEnmarcado): Promise<void> {
  for (const obra of obras) {
    const existentes = await listarPropuestas(acceso, obra.id);
    const igual = existentes.find((p) => p.nombre === nombre);
    await guardarPropuesta(
      acceso,
      obra.id,
      {
        id: igual?.id ?? null,
        nombre,
        elegido: true,
        fondoPath: null,
        config: {
          ...config,
          trama: config.trama === "propio" ? "liso" : config.trama,
          ladoMayor: ladoMayorDeTexto(obra.dimensiones) ?? config.ladoMayor,
        },
      },
      null,
    );
  }
}

/** El enmarcado en palabras, para anotarlo en una copia. "tx" traduce las claves "enmarcado.*". */
export function describirEnmarcado(config: ConfigEnmarcado, proporcion: number, tx: (clave: string) => string): string {
  const med = medidasDelCuadro(config, proporcion);
  const min = (clave: string) => tx(clave).toLocaleLowerCase();
  const cm = (v: number) => `${String(Math.round(v * 10) / 10).replace(".", tx("decimal"))} cm`;
  const color = (lista: Muestra[], valor: string) => {
    const clave = lista.find(([, c]) => c === valor)?.[0];
    return clave ? ` ${min(`color.${clave}`)}` : ` ${valor}`; // un color propio se anota con su código
  };

  const partes: string[] = [];
  if (config.tipo === "ninguno") partes.push(tx("sinMarco"));
  else {
    const terminacion = config.material === "madera" ? (config.acabado === "veta" ? "conVeta" : "lisa") : config.perfil === "media" ? "mediaCana" : "chata";
    partes.push(
      `${tx(config.tipo)}: ${min(config.material)} ${min(terminacion)},${color(COLORES_VARILLA[config.material], config.color)}, ${cm(config.ancho)}`,
    );
  }
  const distinto = med.iSup !== med.iInf;
  const arribaAbajo = (clave: string) => (distinto ? ` (${tx(clave)} ${cm(med.iSup)} / ${cm(med.iInf)})` : "");
  if (config.tipo === "flotante") partes.push(med.separacion ? `${tx("distancia")} ${cm(med.separacion)}${arribaAbajo("margenArribaAbajo")}` : tx("aFilo"));
  if (med.invertido) partes.push(`${tx("ranura")} ${config.ranura ? cm(config.ranura) : tx("alRas")}`);
  if (med.conP) {
    partes.push(`${tx("paspartu")}${color(COLORES_PASPARTU, config.pColor)}, ${min("margen")} ${cm(config.margen)}${arribaAbajo("margenArribaAbajo")}`);
    partes.push(config.montaje === "pisa" ? tx("pisaFoto") : `${tx("bordeBlanco")} ${cm(config.borde)}`);
  }
  partes.push(`${tx("impresion")}: ${min(config.superficie)} ${min(config.brillo)}`);
  return `${partes.join(". ")}.`;
}

/** Medida final del cuadro armado, ancho × alto, en mm (la unidad de ese campo en la copia). */
export function tamanoEnmarcado(config: ConfigEnmarcado, proporcion: number): string {
  const { tw, th } = medidasDelCuadro(config, proporcion);
  return `${Math.round(tw * 10)} × ${Math.round(th * 10)} mm`;
}
