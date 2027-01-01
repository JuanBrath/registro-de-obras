import { useEffect, useState, type FormEvent } from "react";
import { ask } from "@tauri-apps/plugin-dialog";
import type { EdicionId } from "@registro/core";
import { useLanguage, type TranslationKey } from "../i18n/LanguageContext.js";
import { useEdicion } from "../state/EdicionContext.js";
import { pickTauriFilePath } from "../adapters/tauri/TauriFileSystemAdapter.js";
import type { InfoEquipo } from "../data/licencia.js";
import { formatFechaDDMMYYYY } from "../utils/formatFecha.js";
import { BrandHeader } from "./BrandHeader.js";

const EDICION_LABEL_KEY: Record<EdicionId, TranslationKey> = {
  personal: "workspacePicker.personal",
  galeria: "workspacePicker.galeria",
  personal_galeria: "settings.licenciaEdicionSuite",
};

/**
 * En macOS, leer un archivo de Escritorio/Documentos/Descargas puede fallar
 * con un "Permission denied (os error 13)" crudo del sistema operativo si la
 * app todavia no tiene el permiso de privacidad correspondiente — mismo caso
 * que describirErrorMudanza en SettingsModal.tsx, pero para elegir el
 * archivo de licencia en vez de mover la carpeta de datos.
 */
function describirErrorLicencia(motivo: string, t: (key: TranslationKey) => string): string {
  if (/permission denied|os error 13/i.test(motivo)) {
    return t("settings.licenciaErrorPermisos");
  }
  return motivo;
}

/**
 * Estado de la licencia + activación con mail y clave. Se usa en dos lugares con el mismo contenido
 * (ver variant): la seccion "Licencia" de Configuracion, y la pantalla completa que bloquea la app
 * cuando no hay ninguna licencia valida (ActivarLicencia.tsx).
 */
export function LicenciaSettings({ variant = "settings" }: { variant?: "settings" | "pantalla" }) {
  const { estadoLicencia, activarLicencia, activarEnLinea, verificarAhora, desactivarEstaComputadora, infoEquipo, avisoActivacion } = useEdicion();
  const { t } = useLanguage();
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [otraClave, setOtraClave] = useState(false);
  const [equipo, setEquipo] = useState<InfoEquipo | null>(null);

  const valida = estadoLicencia.estado === "valida" ? estadoLicencia : null;
  const enLinea = valida !== null && valida.version === 2;

  useEffect(() => {
    if (!enLinea) return;
    let vivo = true;
    void infoEquipo().then((e) => vivo && setEquipo(e));
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enLinea]);

  async function alActivar(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !clave.trim()) return;
    setOcupado(true);
    setMensaje(null);
    try {
      const r = await activarEnLinea(email, clave);
      if (r.ok) {
        setClave("");
        setMensaje({ tipo: "ok", texto: t("settings.licenciaActivadaOk") });
      } else {
        setMensaje({ tipo: "error", texto: r.sinConexion ? `${r.mensaje}` : r.mensaje });
      }
    } finally {
      setOcupado(false);
    }
  }

  async function alVerificar() {
    setOcupado(true);
    setMensaje(null);
    try {
      const r = await verificarAhora();
      setMensaje(r.ok ? { tipo: "ok", texto: t("licencia.verificadaOk") } : { tipo: "error", texto: r.sinConexion ? t("licencia.sinConexion") : r.mensaje });
    } finally {
      setOcupado(false);
    }
  }

  async function alDesactivar() {
    const seguro = await ask(t("licencia.desactivarConfirmar"), { kind: "warning", okLabel: t("licencia.desactivar"), cancelLabel: t("common.cancel") });
    if (!seguro) return;
    setOcupado(true);
    setMensaje(null);
    try {
      const r = await desactivarEstaComputadora();
      if (!r.ok) setMensaje({ tipo: "error", texto: r.mensaje });
    } finally {
      setOcupado(false);
    }
  }

  async function elegirArchivo() {
    setOcupado(true);
    setMensaje(null);
    try {
      const ruta = await pickTauriFilePath();
      if (!ruta) return;
      const resultado = await activarLicencia(ruta);
      if (resultado.estado === "valida") {
        setMensaje({ tipo: "ok", texto: t("settings.licenciaActivadaOk") });
      } else if (resultado.estado === "invalida") {
        setMensaje({ tipo: "error", texto: describirErrorLicencia(resultado.motivo, t) });
      }
    } finally {
      setOcupado(false);
    }
  }

  const formulario = (
    <form onSubmit={alActivar} className="licencia-form">
      <p className="field-note">{t("licencia.ayudaActivar")}</p>
      <label>
        {t("licencia.emailEtiqueta")}
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      </label>
      <label>
        {t("licencia.claveEtiqueta")}
        <input
          type="text"
          value={clave}
          onChange={(e) => setClave(e.target.value.toUpperCase())}
          placeholder={t("licencia.clavePlaceholder")}
          autoComplete="off"
          spellCheck={false}
          required
        />
      </label>
      <button type="submit" disabled={ocupado}>
        {ocupado ? t("licencia.activando") : t("licencia.activar")}
      </button>
    </form>
  );

  const nucleo = (
    <>
      {avisoActivacion && estadoLicencia.estado !== "valida" && (
        <p className="error" role="alert">
          ⚠️ {avisoActivacion}
        </p>
      )}
      {valida ? (
        <>
          <p className="field-note">{t("settings.licenciaTitular", { titular: valida.titular })}</p>
          <p className="field-note">{t(EDICION_LABEL_KEY[valida.edicion])}</p>
          {valida.modalidad && (
            <p className="field-note">{valida.modalidad === "abono" ? t("licencia.modalidadAbono") : t("licencia.modalidadPerpetua")}</p>
          )}
          <p className="field-note">
            {valida.vence ? t("settings.licenciaVence", { vence: formatFechaDDMMYYYY(valida.vence) }) : t("settings.licenciaSinVencimiento")}
          </p>
          {valida.modo === "solo_lectura" && <p className="field-note">{t("licencia.soloLecturaEtiqueta")}</p>}
          {valida.actualizacionesHasta && (
            <p className="field-note">{t("licencia.actualizacionesHasta", { fecha: formatFechaDDMMYYYY(valida.actualizacionesHasta) })}</p>
          )}
          {equipo && <p className="field-note">{t("licencia.equipo", { nombre: equipo.nombre })}</p>}
        </>
      ) : estadoLicencia.estado === "revalidar" ? (
        <>
          <p className="field-note">
            <strong>{t("licencia.revalidarTitulo")}</strong>
          </p>
          <p className="field-note">{t("licencia.revalidarAyuda")}</p>
        </>
      ) : (
        <p className="field-note">{t("settings.licenciaNinguna")}</p>
      )}

      {enLinea ? (
        <div className="ventana-acciones">
          <button type="button" disabled={ocupado} onClick={alVerificar}>
            {ocupado ? t("licencia.verificando") : t("licencia.verificarAhora")}
          </button>
          <button type="button" disabled={ocupado} onClick={alDesactivar}>
            {t("licencia.desactivar")}
          </button>
        </div>
      ) : valida && valida.modo !== "solo_lectura" && !otraClave ? (
        <button type="button" className="licencia-enlace" onClick={() => setOtraClave(true)}>
          {t("licencia.otraClave")}
        </button>
      ) : (
        <>
          {estadoLicencia.estado === "revalidar" && (
            <div className="ventana-acciones">
              <button type="button" disabled={ocupado} onClick={alVerificar}>
                {ocupado ? t("licencia.verificando") : t("licencia.verificarAhora")}
              </button>
            </div>
          )}
          {formulario}
          <button type="button" className="licencia-enlace" disabled={ocupado} onClick={elegirArchivo}>
            {t("licencia.tengoArchivo")}
          </button>
        </>
      )}
      {mensaje && (
        <p className={mensaje.tipo === "ok" ? "success" : "error"} role={mensaje.tipo === "ok" ? "status" : "alert"}>
          {mensaje.tipo === "ok" ? "✅ " : "⚠️ "}
          {mensaje.texto}
        </p>
      )}
    </>
  );

  if (variant === "pantalla") {
    return (
      <div className="workspace-picker">
        <BrandHeader size="splash" className="workspace-picker-brand" />
        <div className="activar-licencia-contenido">
          <h1>{t("activarLicencia.titulo")}</h1>
          <p>{t("activarLicencia.ayuda")}</p>
          {nucleo}
        </div>
      </div>
    );
  }

  return (
    <fieldset className="settings-idioma-fieldset settings-seccion tono-dorado">
      <legend>{t("settings.licenciaTitulo")}</legend>
      {nucleo}
    </fieldset>
  );
}
