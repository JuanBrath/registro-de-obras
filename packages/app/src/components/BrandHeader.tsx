import type { EdicionId } from "@registro/core";
import gsMonograma from "../assets/brand/rs-monograma.png";
import { EVENTO_IR_INICIO } from "./MenuPrincipal.js";
import { useEdicion } from "../state/EdicionContext.js";
import { useLanguage, type TranslationKey } from "../i18n/LanguageContext.js";

const SUFFIX_KEY: Record<EdicionId, TranslationKey> = {
  personal: "brand.suffixStudio",
  galeria: "brand.suffixSpace",
  personal_galeria: "brand.suffixSuite",
};

export function BrandHeader({
  size = "navbar",
  className,
  onClick,
}: {
  size?: "navbar" | "splash";
  className?: string;
  /** Si se pasa, reemplaza la accion por defecto (volver a la seleccion de modulo). */
  onClick?: () => void;
}) {
  const { edicion } = useEdicion();
  const { t } = useLanguage();

  // El logo lleva al inicio del registro abierto; sin registro abierto nadie escucha el aviso.
  return (
    <button
      type="button"
      className={`brand-header brand-header-${size}${className ? ` ${className}` : ""}`}
      onClick={onClick ?? (() => window.dispatchEvent(new Event(EVENTO_IR_INICIO)))}
      aria-label={onClick ? t("porQueRecer.titulo") : t("brand.irAInicio")}
    >
      <img src={gsMonograma} alt="" className="brand-header-icon" />
      <span className="brand-header-text">
        Recer
        {edicion && <span className="brand-header-suffix">{t(SUFFIX_KEY[edicion])}</span>}
      </span>
    </button>
  );
}
