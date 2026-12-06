import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { EdicionId } from "@registro/core";
import { invoke } from "@tauri-apps/api/core";
import {
  activarEnLinea as activarEnLineaAPI,
  activarLicenciaDesdeArchivo,
  cargarEstadoLicencia,
  desactivarEsteEquipo,
  hayQueRevalidar,
  infoEquipo as infoEquipoAPI,
  revalidarEnLinea,
  type EstadoLicencia,
  type InfoEquipo,
  type ResultadoEnLinea,
} from "../data/licencia.js";
import { isTauri } from "../adapters/detectPlatform.js";
import { setSoloLectura } from "../adapters/modoSoloLectura.js";

function syncNativeMenuEdicion(edicion: EdicionId): void {
  if (!isTauri()) return;
  invoke("set_app_menu_edicion", { edicion }).catch(() => {});
}

interface EdicionContextValue {
  /** Derivado de estadoLicencia: la edición solo existe si hay una licencia válida. */
  edicion: EdicionId | null;
  estadoLicencia: EstadoLicencia;
  /** Abono vencido: se puede ver, buscar y exportar, pero no cargar ni editar. */
  soloLectura: boolean;
  /** Mensaje de por qué se quitó la licencia (por ejemplo, la computadora fue desactivada desde "Mi cuenta"). */
  avisoActivacion: string | null;
  /** Activa con un archivo de licencia del formato anterior (v1). */
  activarLicencia: (ruta: string) => Promise<EstadoLicencia>;
  activarEnLinea: (email: string, clave: string) => Promise<ResultadoEnLinea>;
  /** Pide al servidor una licencia con las fechas al día. */
  verificarAhora: () => Promise<ResultadoEnLinea>;
  desactivarEstaComputadora: () => Promise<{ ok: true } | { ok: false; mensaje: string }>;
  infoEquipo: () => Promise<InfoEquipo | null>;
}

const EdicionReactContext = createContext<EdicionContextValue | null>(null);

const TRES_HORAS = 3 * 60 * 60 * 1000;

export function EdicionProvider({ children }: { children: ReactNode }) {
  const [estadoLicencia, setEstadoLicenciaState] = useState<EstadoLicencia>({ estado: "cargando" });
  const [avisoActivacion, setAvisoActivacion] = useState<string | null>(null);
  const estadoRef = useRef(estadoLicencia);

  function aplicarEstado(estado: EstadoLicencia) {
    estadoRef.current = estado;
    setEstadoLicenciaState(estado);
    if (estado.estado === "valida") syncNativeMenuEdicion(estado.edicion);
  }

  useEffect(() => {
    cargarEstadoLicencia().then(aplicarEstado);
  }, []);

  // El modo solo lectura se aplica a la base de datos (ver adapters/modoSoloLectura.ts).
  const soloLectura = estadoLicencia.estado === "valida" && estadoLicencia.modo === "solo_lectura";
  useEffect(() => {
    setSoloLectura(soloLectura);
  }, [soloLectura]);

  async function verificarAhora(): Promise<ResultadoEnLinea> {
    const r = await revalidarEnLinea();
    if (r.ok) {
      setAvisoActivacion(null);
      aplicarEstado(r.estado);
    } else if (r.licenciaQuitada) {
      setAvisoActivacion(r.mensaje);
      aplicarEstado({ estado: "sin_licencia" });
    }
    return r;
  }

  // Revalidación en segundo plano: al abrir la app y después una vez por día mientras queda abierta.
  // Si no hay conexión no se molesta a nadie; el aviso de "conectate antes del…" sale solo cuando se acerca el límite.
  useEffect(() => {
    if (!isTauri()) return;
    let cancelado = false;
    async function intentar() {
      const e = estadoRef.current;
      const esEnLinea = (e.estado === "valida" && e.version === 2) || e.estado === "revalidar";
      if (!esEnLinea || !(await hayQueRevalidar()) || cancelado) return;
      await verificarAhora();
    }
    const inicial = setTimeout(() => void intentar(), 4000);
    const periodico = setInterval(() => void intentar(), TRES_HORAS);
    return () => {
      cancelado = true;
      clearTimeout(inicial);
      clearInterval(periodico);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function activarLicencia(ruta: string): Promise<EstadoLicencia> {
    const estado = await activarLicenciaDesdeArchivo(ruta);
    if (estado.estado === "valida") setAvisoActivacion(null);
    aplicarEstado(estado);
    return estado;
  }

  async function activarEnLinea(email: string, clave: string): Promise<ResultadoEnLinea> {
    const r = await activarEnLineaAPI(email, clave);
    if (r.ok) {
      setAvisoActivacion(null);
      aplicarEstado(r.estado);
    }
    return r;
  }

  async function desactivarEstaComputadora() {
    const r = await desactivarEsteEquipo();
    if (r.ok) {
      setAvisoActivacion(null);
      aplicarEstado({ estado: "sin_licencia" });
    }
    return r;
  }

  const edicion = estadoLicencia.estado === "valida" ? estadoLicencia.edicion : null;

  return (
    <EdicionReactContext.Provider
      value={{
        edicion,
        estadoLicencia,
        soloLectura,
        avisoActivacion,
        activarLicencia,
        activarEnLinea,
        verificarAhora,
        desactivarEstaComputadora,
        infoEquipo: infoEquipoAPI,
      }}
    >
      {children}
    </EdicionReactContext.Provider>
  );
}

export function useEdicion(): EdicionContextValue {
  const ctx = useContext(EdicionReactContext);
  if (!ctx) throw new Error("useEdicion debe usarse dentro de EdicionProvider");
  return ctx;
}
