import { useEffect, useState } from "react";
import { useLanguage } from "../i18n/LanguageContext.js";
import { MiniaturasSizeSlider } from "./MiniaturasSizeSlider.js";

/** Clase que se pone en <body> mientras una vista de obras esta en pantalla completa (ver App.css). */
const CLASE_BODY = "vista-pantalla-completa";

/**
 * Pantalla completa de una vista de obras (columnas, tarjetas o imagenes):
 * oculta la franja de arriba (marca y engranaje), el titulo de la pantalla y
 * las barras de herramientas, para que la grilla ocupe toda la ventana. Lo que
 * se oculta se oculta con CSS (no se desmonta), asi al salir quedan los
 * filtros, la busqueda y el orden tal cual estaban. Se sale con el boton
 * flotante o con Escape. No se recuerda entre sesiones.
 *
 * Compartido entre ObrasList y SeleccionesScreen.
 */
export function usePantallaCompleta() {
  const [activa, setActiva] = useState(false);

  useEffect(() => {
    if (!activa) return;
    document.body.classList.add(CLASE_BODY);
    // Fase de burbujeo (no captura): si hay un cartel o ventana abierta encima
    // que tambien cierra con Escape (esos escuchan en captura y frenan la
    // propagacion), se cierra eso primero y no se sale de pantalla completa.
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !e.defaultPrevented) setActiva(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.classList.remove(CLASE_BODY);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activa]);

  return { activa, entrar: () => setActiva(true), salir: () => setActiva(false) };
}

/** Boton "Pantalla completa" para la barra de vistas (junto al tamano de miniaturas). */
export function BotonPantallaCompleta({ onClick }: { onClick: () => void }) {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      className="obras-vista-toggle-boton obras-pantalla-completa-boton"
      onClick={onClick}
      title={t("obrasList.pantallaCompletaAyuda")}
    >
      ⛶ {t("obrasList.pantallaCompleta")}
    </button>
  );
}

/** Barra flotante que queda visible en pantalla completa: tamano de miniaturas y Salir. */
export function BarraPantallaCompleta({
  columnas,
  onCambiarTamano,
  onSalir,
}: {
  columnas: number;
  onCambiarTamano: (columnas: number) => void;
  onSalir: () => void;
}) {
  const { t } = useLanguage();
  return (
    <div className="obras-pantalla-completa-flotante">
      <MiniaturasSizeSlider columnas={columnas} onChange={onCambiarTamano} />
      <button type="button" onClick={onSalir} title={t("obrasList.salirPantallaCompletaAyuda")}>
        ✕ {t("obrasList.salirPantallaCompleta")}
      </button>
    </div>
  );
}
