import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLanguage } from "../i18n/LanguageContext.js";

/**
 * Sección de un formulario largo que se abre y se cierra, con un aviso en el título de cuántos
 * campos quedan sin completar. El contenido queda siempre montado (solo oculto), así no se pierde
 * nada de lo escrito al cerrarla.
 */
export function SeccionPlegable({
  titulo,
  abierta,
  onCambiar,
  children,
}: {
  titulo: string;
  abierta: boolean;
  onCambiar: (abierta: boolean) => void;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  const cuerpoRef = useRef<HTMLDivElement>(null);
  const avisoVistoRef = useRef(false);
  const [conteo, setConteo] = useState({ total: 0, vacios: 0 });

  // Sin lista de dependencias a propósito: los campos aparecen y cambian según lo que se elige,
  // así que se vuelven a contar después de cada dibujado.
  useEffect(() => {
    const cuerpo = cuerpoRef.current;
    if (!cuerpo) return;
    const campos = Array.from(
      cuerpo.querySelectorAll<HTMLInputElement>("input, select, textarea"),
    ).filter(
      (campo) =>
        !["checkbox", "radio", "file", "hidden", "date"].includes(campo.type) &&
        !campo.disabled &&
        !campo.closest("[data-sin-conteo]"),
    );
    const vacios = campos.filter((campo) => !campo.value.trim()).length;
    setConteo((previo) =>
      previo.total === campos.length && previo.vacios === vacios ? previo : { total: campos.length, vacios },
    );
    // Un campo marcado con advertencia (el archivo original que falta) abre la sección una vez.
    if (!avisoVistoRef.current && cuerpo.querySelector(".con-advertencia")) {
      avisoVistoRef.current = true;
      if (!abierta) onCambiar(true);
    }
  });

  const estado =
    conteo.total === 0
      ? null
      : conteo.vacios === 0
        ? t("seccion.completo")
        : conteo.vacios === conteo.total
          ? t("seccion.vacio")
          : t("seccion.sinCompletar", { n: conteo.vacios });

  return (
    <section className="seccion-plegable">
      <button
        type="button"
        className="seccion-plegable-titulo"
        aria-expanded={abierta}
        onClick={() => onCambiar(!abierta)}
      >
        <span>
          <span aria-hidden="true">{abierta ? "▾" : "▸"}</span> {titulo}
        </span>
        {estado && (
          <span className={`seccion-plegable-estado${conteo.vacios === 0 ? " completo" : ""}`}>{estado}</span>
        )}
      </button>
      <div ref={cuerpoRef} className="seccion-plegable-cuerpo" hidden={!abierta}>
        {children}
      </div>
    </section>
  );
}
