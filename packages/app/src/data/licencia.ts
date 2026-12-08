import { getIdioma } from "./idioma.js";
import type { EdicionId } from "@registro/core";
import { invoke } from "@tauri-apps/api/core";
import { isTauri } from "../adapters/detectPlatform.js";
import { readAbsoluteFileBytes } from "../adapters/tauri/TauriFileSystemAdapter.js";
import { todayISO } from "../utils/today.js";

const LICENCIA_STORE_FILE = "licencia.json";

/** "solo_lectura": abono vencido. Se puede ver, buscar y exportar; no cargar ni editar. */
export type ModoLicencia = "normal" | "solo_lectura";

export interface DatosLicencia {
  edicion: EdicionId;
  titular: string;
  email: string;
  emitida: string;
  vence: string | null;
  /** 1 = archivo suelto anterior (sin control de computadoras); 2 = activada en línea. */
  version: 1 | 2;
  modalidad: "perpetua" | "abono" | null;
  modo: ModoLicencia;
  actualizacionesHasta: string | null;
  /** Fecha límite para usar sin conexión (solo versión 2). */
  revalidarAntes: string | null;
}

export type EstadoLicencia =
  | { estado: "cargando" }
  | { estado: "sin_licencia"; aviso?: string }
  | { estado: "invalida"; motivo: string }
  // Licencia en línea de esta computadora a la que se le pasó el plazo sin conexión: hay que conectarse una vez.
  | { estado: "revalidar"; revalidarAntes: string }
  | ({ estado: "valida" } & DatosLicencia);

interface LicenciaValidaDesdeRust extends DatosLicencia {
  firma: string;
}

type ErrorLicenciaDesdeRust =
  | { tipo: "vencida"; firma: string; vence: string }
  | { tipo: "revalidar"; firma: string; revalidarAntes: string }
  | { tipo: "invalida"; motivo: string };

type ErrorServidor = { tipo: "servidor"; codigo: string; mensaje: string } | { tipo: "red"; motivo: string };

export interface InfoEquipo {
  equipoId: string;
  nombre: string;
}

/** Respuestas del servidor tras las cuales esta computadora ya no puede usar su licencia guardada. */
const CODIGOS_QUE_QUITAN_LA_LICENCIA = ["equipo_liberado", "licencia_anulada", "licencia_invalida"];

function esErrorLicencia(error: unknown): error is ErrorLicenciaDesdeRust {
  return typeof error === "object" && error !== null && "tipo" in error;
}

function esErrorServidor(error: unknown): error is ErrorServidor {
  return typeof error === "object" && error !== null && "tipo" in error && ((error as { tipo: string }).tipo === "servidor" || (error as { tipo: string }).tipo === "red");
}

async function abrirStore() {
  const { Store } = await import("@tauri-apps/plugin-store");
  return Store.load(LICENCIA_STORE_FILE);
}

/**
 * La fecha que se usa para validar nunca retrocede: si alguien atrasa el reloj de la computadora para
 * estirar el plazo sin conexión o un vencimiento, se sigue usando la fecha más reciente que ya se vio.
 */
async function fechaEfectiva(): Promise<string> {
  const hoy = todayISO();
  const store = await abrirStore();
  const vista = await store.get<string>("ultimaFechaVista");
  const efectiva = vista && vista > hoy ? vista : hoy;
  if (efectiva !== vista) {
    await store.set("ultimaFechaVista", efectiva);
    await store.save();
  }
  return efectiva;
}

async function leerFirmasVencidas(): Promise<string[]> {
  if (!isTauri()) return [];
  const store = await abrirStore();
  return (await store.get<string[]>("firmasVencidas")) ?? [];
}

/** Licencias v1 que ya se vieron vencer: no se vuelven a aceptar aunque se atrase el reloj. */
async function agregarFirmaVencida(firma: string): Promise<void> {
  if (!isTauri()) return;
  const store = await abrirStore();
  const actuales = (await store.get<string[]>("firmasVencidas")) ?? [];
  if (actuales.includes(firma)) return;
  await store.set("firmasVencidas", [...actuales, firma]);
  await store.save();
}

async function evaluar(contenido: string, hoy: string): Promise<EstadoLicencia> {
  try {
    const { firma, ...datos } = await invoke<LicenciaValidaDesdeRust>("validar_licencia", { contenido, hoy });
    if (datos.version === 1 && (await leerFirmasVencidas()).includes(firma)) {
      return { estado: "invalida", motivo: "Esta licencia ya se había detectado vencida anteriormente." };
    }
    return { estado: "valida", ...datos };
  } catch (error) {
    if (esErrorLicencia(error)) {
      if (error.tipo === "vencida") {
        await agregarFirmaVencida(error.firma);
        return { estado: "invalida", motivo: `La licencia venció el ${error.vence}.` };
      }
      if (error.tipo === "revalidar") return { estado: "revalidar", revalidarAntes: error.revalidarAntes };
      return { estado: "invalida", motivo: error.motivo };
    }
    return { estado: "invalida", motivo: String(error) };
  }
}

async function guardarLicencia(contenido: string): Promise<void> {
  const store = await abrirStore();
  await store.set("archivo", contenido);
  await store.set("ultimaRevalidacion", Date.now());
  // Recién conectado con el servidor: se parte de la fecha de hoy.
  await store.set("ultimaFechaVista", todayISO());
  await store.save();
}

async function borrarLicenciaLocal(): Promise<void> {
  const store = await abrirStore();
  await store.delete("archivo");
  await store.delete("ultimaRevalidacion");
  await store.save();
}

/**
 * Estado de la licencia de esta instalación, re-validado contra lo guardado. Se re-valida en cada
 * arranque porque los plazos dependen de "hoy": una licencia válida ayer puede necesitar conexión hoy.
 */
export async function cargarEstadoLicencia(): Promise<EstadoLicencia> {
  if (!isTauri()) {
    // Mobile/Capacitor: sin flujo de activación todavía, se habilita todo.
    return {
      estado: "valida",
      edicion: "personal_galeria",
      titular: "",
      email: "",
      emitida: "",
      vence: null,
      version: 1,
      modalidad: null,
      modo: "normal",
      actualizacionesHasta: null,
      revalidarAntes: null,
    };
  }
  const store = await abrirStore();
  const contenido = await store.get<string>("archivo");
  if (!contenido) return { estado: "sin_licencia" };
  return evaluar(contenido, await fechaEfectiva());
}

export type ResultadoEnLinea =
  | { ok: true; estado: EstadoLicencia }
  | {
      ok: false;
      mensaje: string;
      /** No se pudo hablar con el servidor (no es un rechazo de la licencia). */
      sinConexion: boolean;
      /** El servidor dijo que esta computadora ya no puede usar la licencia: se borró la copia local. */
      licenciaQuitada: boolean;
    };

/** Para los mensajes que arma la app: los del servidor ya llegan en el idioma que se le avisa. */
function enIdioma(idioma: string, es: string, en: string): string {
  return idioma === "en" ? en : es;
}

function describirError(error: unknown, idioma: string): { mensaje: string; sinConexion: boolean; codigo?: string } {
  if (esErrorServidor(error)) {
    return error.tipo === "servidor"
      ? { mensaje: error.mensaje, sinConexion: false, codigo: error.codigo }
      : { mensaje: enIdioma(idioma, error.motivo, "Could not connect to the license server. Check your internet connection and try again."), sinConexion: true };
  }
  return { mensaje: String(error), sinConexion: false };
}

/** Activa esta computadora con el mail y la clave de la compra. */
export async function activarEnLinea(email: string, clave: string): Promise<ResultadoEnLinea> {
  const idioma = await getIdioma();
  try {
    const contenido = await invoke<string>("activar_en_linea", { email, clave, idioma });
    const estado = await evaluar(contenido, todayISO());
    if (estado.estado === "valida") {
      await guardarLicencia(contenido);
      return { ok: true, estado };
    }
    return {
      ok: false,
      mensaje: estado.estado === "invalida" ? estado.motivo : enIdioma(idioma, "La licencia recibida no se pudo usar en esta computadora.", "The license received could not be used on this computer."),
      sinConexion: false,
      licenciaQuitada: false,
    };
  } catch (error) {
    const d = describirError(error, idioma);
    return { ok: false, mensaje: d.mensaje, sinConexion: d.sinConexion, licenciaQuitada: false };
  }
}

/** Pide al servidor una licencia con las fechas al día. Para las licencias en línea (versión 2). */
export async function revalidarEnLinea(): Promise<ResultadoEnLinea> {
  const idioma = await getIdioma();
  const store = await abrirStore();
  const actual = await store.get<string>("archivo");
  if (!actual) return { ok: false, mensaje: enIdioma(idioma, "No hay licencia para verificar.", "There is no license to check."), sinConexion: false, licenciaQuitada: false };
  try {
    const contenido = await invoke<string>("revalidar_en_linea", { contenido: actual, idioma });
    const estado = await evaluar(contenido, todayISO());
    if (estado.estado === "valida") {
      await guardarLicencia(contenido);
      return { ok: true, estado };
    }
    return { ok: false, mensaje: enIdioma(idioma, "La licencia recibida no se pudo usar en esta computadora.", "The license received could not be used on this computer."), sinConexion: false, licenciaQuitada: false };
  } catch (error) {
    const d = describirError(error, idioma);
    if (d.codigo && CODIGOS_QUE_QUITAN_LA_LICENCIA.includes(d.codigo)) {
      await borrarLicenciaLocal();
      return { ok: false, mensaje: d.mensaje, sinConexion: false, licenciaQuitada: true };
    }
    return { ok: false, mensaje: d.mensaje, sinConexion: d.sinConexion, licenciaQuitada: false };
  }
}

/** Intento silencioso al abrir la app y una vez por día: ¿hace falta hablar con el servidor? */
export async function hayQueRevalidar(): Promise<boolean> {
  if (!isTauri()) return false;
  const store = await abrirStore();
  const ultima = await store.get<number>("ultimaRevalidacion");
  return !ultima || Date.now() - ultima > 20 * 60 * 60 * 1000;
}

/** Libera esta computadora en el servidor y borra la licencia guardada acá. */
export async function desactivarEsteEquipo(): Promise<{ ok: true } | { ok: false; mensaje: string }> {
  const idioma = await getIdioma();
  const store = await abrirStore();
  const actual = await store.get<string>("archivo");
  if (!actual) return { ok: true };
  try {
    await invoke("desactivar_en_linea", { contenido: actual, idioma });
    await borrarLicenciaLocal();
    return { ok: true };
  } catch (error) {
    return { ok: false, mensaje: describirError(error, idioma).mensaje };
  }
}

export async function infoEquipo(): Promise<InfoEquipo | null> {
  if (!isTauri()) return null;
  try {
    return await invoke<InfoEquipo>("equipo_info");
  } catch {
    return null;
  }
}

/**
 * Activa (o reemplaza) la licencia a partir de un archivo del formato anterior (v1), por ejemplo el de
 * quien probaba gratis. Guarda el CONTENIDO CRUDO: se vuelve a validar en cada arranque.
 */
export async function activarLicenciaDesdeArchivo(ruta: string): Promise<EstadoLicencia> {
  let contenido: string;
  try {
    const bytes = await readAbsoluteFileBytes(ruta);
    contenido = new TextDecoder().decode(bytes);
  } catch (err) {
    // No se re-lanza: si falla la lectura (por ejemplo, macOS bloqueando el acceso a Escritorio/
    // Documentos/Descargas en esta app no firmada) hay que poder mostrarlo como motivo.
    return { estado: "invalida", motivo: err instanceof Error ? err.message : String(err) };
  }
  const resultado = await evaluar(contenido, await fechaEfectiva());
  if (resultado.estado === "valida") await guardarLicencia(contenido);
  return resultado;
}

/** Días que faltan hasta una fecha ISO (negativo si ya pasó). */
export function diasHasta(fechaISO: string): number {
  const a = Date.parse(`${todayISO()}T00:00:00Z`);
  const b = Date.parse(`${fechaISO}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}
