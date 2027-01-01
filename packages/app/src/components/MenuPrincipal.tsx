import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ask } from "@tauri-apps/plugin-dialog";
import { useLanguage, type TranslationKey } from "../i18n/LanguageContext.js";

/** El logo de arriba avisa con este evento que hay que ir al inicio (ver BrandHeader). */
export const EVENTO_IR_INICIO = "recer:ir-inicio";
/** El menú avisa con este evento que hay que cerrar el manual, si está abierto (ver App). */
export const EVENTO_CERRAR_MANUAL = "recer:cerrar-manual";

export interface ItemMenu {
  clave: string;
  texto: TranslationKey;
  activo: boolean;
  ir: () => void;
}

/**
 * Menú fijo en la franja de arriba. Envuelve a la pantalla activa para saber si hay un formulario con cambios
 * sin guardar: en ese caso pregunta antes de cambiar de pantalla.
 */
export function MenuPrincipal({ items, onInicio, children }: { items: ItemMenu[]; onInicio: () => void; children: ReactNode }) {
  const { t } = useLanguage();
  // Formularios que el usuario modificó. Cuenta solo mientras sigan en pantalla: al guardar o cancelar se van.
  const tocados = useRef(new Set<HTMLFormElement>());

  function marcar(e: { target: EventTarget }) {
    const form = (e.target as HTMLElement).closest?.("form");
    if (form && !form.hasAttribute("data-sin-aviso")) tocados.current.add(form);
  }

  async function salir(ir: () => void) {
    const pendiente = [...tocados.current].some((f) => f.isConnected);
    if (pendiente && !(await ask(t("menu.salirSinGuardar"), { kind: "warning", okLabel: t("menu.salir"), cancelLabel: t("common.cancel") }))) {
      return;
    }
    tocados.current.clear();
    window.dispatchEvent(new Event(EVENTO_CERRAR_MANUAL));
    ir();
  }

  const irAlInicio = useRef(() => {});
  irAlInicio.current = () => void salir(onInicio);
  useEffect(() => {
    const ir = () => irAlInicio.current();
    window.addEventListener(EVENTO_IR_INICIO, ir);
    return () => window.removeEventListener(EVENTO_IR_INICIO, ir);
  }, []);

  const destino = document.getElementById("menu-principal");
  return (
    <>
      {destino &&
        items.length > 0 &&
        createPortal(
          items.map((item) => (
            <button
              key={item.clave}
              type="button"
              className={item.activo ? "menu-item activo" : "menu-item"}
              aria-current={item.activo ? "page" : undefined}
              onClick={() => void salir(item.ir)}
            >
              {t(item.texto)}
            </button>
          )),
          destino,
        )}
      <div style={{ display: "contents" }} onInput={marcar} onChange={marcar} onSubmit={(e) => tocados.current.delete(e.target as HTMLFormElement)}>
        {children}
      </div>
    </>
  );
}
