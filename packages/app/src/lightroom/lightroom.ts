import { invoke } from "@tauri-apps/api/core";
import { interpretarEnviosLightroom, type EnvioLightroom } from "@registro/core";

/**
 * Vinculacion opcional con Lightroom Classic. Recer Studio funciona igual sin ella: si nunca se
 * instala el complemento, la carpeta de entrada no existe y nada de esto hace nada. La carpeta la
 * maneja el lado de Rust (src-tauri/src/lightroom.rs).
 */

/** Lo que mando Lightroom: los datos ya validados y la foto preparada (o null si no llego). */
export interface RecibidoDeLightroom {
  envio: EnvioLightroom;
  imagen: File | null;
}

/** Lo que mando Lightroom y todavia no se cargo (una o varias fotos), o null si no hay nada. */
export async function leerEnvioLightroom(): Promise<RecibidoDeLightroom[] | null> {
  const contenido = await invoke<string | null>("leer_envio_lightroom");
  if (contenido === null) return null;
  const envios = interpretarEnviosLightroom(contenido);
  if (!envios) {
    await borrarEnvioLightroom();
    return null;
  }
  // Las fotos se leen todas antes de vaciar la carpeta: asi un envio nuevo no pisa uno que se esta guardando.
  const recibidos: RecibidoDeLightroom[] = [];
  for (const envio of envios) {
    let imagen: File | null = null;
    if (envio.imagen) {
      try {
        const bytes = await invoke<ArrayBuffer>("leer_imagen_envio_lightroom", { nombre: envio.imagen });
        imagen = new File([bytes], envio.imagen, { type: "image/jpeg" });
      } catch {
        // Si la foto no llego, se cargan igual los datos.
      }
    }
    recibidos.push({ envio, imagen });
  }
  return recibidos;
}

/** Si Lightroom dejo una obra esperando (sin leerla ni vaciar la carpeta). */
export async function hayEnvioLightroom(): Promise<boolean> {
  return (await invoke<string | null>("leer_envio_lightroom")) !== null;
}

/** A qué registro va lo que dejó Lightroom ("" si no lo dice), o null si no hay nada esperando. */
export async function destinoEnvioLightroom(): Promise<"personal" | "galeria" | "" | null> {
  const contenido = await invoke<string | null>("leer_envio_lightroom");
  if (contenido === null) return null;
  return interpretarEnviosLightroom(contenido)?.[0].destino ?? "";
}

/** Vacia la carpeta de entrada, para que el mismo envio no se cargue dos veces. */
export const borrarEnvioLightroom = () => invoke<void>("borrar_envio_lightroom");

export interface EstadoLightroom {
  instalado: boolean;
  desactualizado: boolean;
  lightroomEncontrado: boolean;
  carpeta: string;
}

/** `edicion` es la de la licencia: define si el complemento ofrece el acceso a Recer Studio, a Recer Space o a los dos. */
export const estadoLightroom = (edicion: string) => invoke<EstadoLightroom>("estado_lightroom", { edicion });
export const instalarComplementoLightroom = (edicion: string) => invoke<void>("instalar_complemento_lightroom", { edicion });
export const quitarComplementoLightroom = () => invoke<void>("quitar_complemento_lightroom");

/**
 * Direccion opuesta a leerEnvioLightroom: pide abrir una foto en Lightroom Classic a partir de la
 * ruta del archivo original guardada en una obra ("ubicación del archivo original"). Si Lightroom no
 * esta corriendo, lo abre. El complemento (VigilarPedidos.lua, ya corriendo dentro de Lightroom
 * mientras este abierto) es quien busca la foto y avisa con un cartel propio si no la encuentra —
 * Recer Studio no se entera del resultado, asi que esto no tira error si la foto no estaba.
 */
export const pedirAbrirEnLightroom = (ruta: string) => invoke<void>("pedir_abrir_en_lightroom", { ruta });

/**
 * Guarda el enmarcado junto al archivo original y le pide al complemento que lo agregue al catálogo.
 * Devuelve la ruta del archivo nuevo.
 */
export const guardarEnmarcadoEnLightroom = (original: string, bytes: Uint8Array, extension: "jpg" | "png") =>
  invoke<string>("guardar_enmarcado_en_lightroom", { original, bytes: Array.from(bytes), extension });
