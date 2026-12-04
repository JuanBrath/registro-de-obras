import { useLanguage } from "../i18n/LanguageContext.js";
import { abrirObraEnPhotoshop } from "../utils/photoshopObra.js";
import { useWorkspace } from "../state/WorkspaceContext.js";
import { pedirAbrirEnLightroom } from "../lightroom/lightroom.js";
import { rutaEnLightroom } from "../utils/rutaEnLightroom.js";
import type { ObraRow } from "./ObraVista.js";

export interface EditoresActivos {
  lightroom: boolean;
  photoshop: boolean;
}

/**
 * Accesos directos sobre la miniatura (aparecen al pasar el cursor): "LrC" en el ángulo izquierdo y "Ps" en el derecho,
 * según los botones habilitados en Obras. Va dentro de un contenedor con la clase "con-accesos". "LrC" aparece solo si la foto está en
 * Lightroom; "Ps" aparece siempre y, sin archivo original cargado, la primera vez pide elegirlo.
 */
export function AccesosEditores({ obra, activos, onError }: { obra: ObraRow; activos: EditoresActivos; onError: (mensaje: string) => void }) {
  const { t } = useLanguage();
  const { context } = useWorkspace();
  const enLightroom = rutaEnLightroom(obra);
  const conLightroom = activos.lightroom && !!enLightroom;
  if (!conLightroom && !activos.photoshop) return null;

  const boton = (clase: string, texto: string, nombre: string, abrir: () => Promise<unknown>, mensajeError: string) => (
    <button
      type="button"
      className={`link-icon-button ${clase}`}
      aria-label={`${nombre}: ${obra.titulo}`}
      title={nombre}
      onClick={(e) => {
        // El clic no debe además abrir la ficha ni ampliar la foto.
        e.stopPropagation();
        abrir().catch(() => onError(mensajeError));
      }}
    >
      {texto}
    </button>
  );

  return (
    <span className="accesos-editores">
      {conLightroom &&
        boton(
          "link-icon-button-lightroom acceso-izquierdo",
          "LrC",
          t("obraDetail.abrirEnLightroom"),
          () => pedirAbrirEnLightroom(enLightroom!),
          t("filePathField.errorNoSePudoAbrir"),
        )}
      {activos.photoshop &&
        boton(
          "link-icon-button-photoshop acceso-derecho",
          "Ps",
          t("obraDetail.abrirEnPhotoshop"),
          async () => {
            const abierta = await abrirObraEnPhotoshop(context!.db, obra, t("obraDetail.elegirOriginalPhotoshop", { titulo: obra.titulo }));
            // La fila de la lista ya está en pantalla: se actualiza acá para no volver a pedir el archivo.
            if (abierta) obra.ubicacion_fisica_actual = abierta;
          },
          t("obraDetail.errorAbrirPhotoshop"),
        )}
    </span>
  );
}
