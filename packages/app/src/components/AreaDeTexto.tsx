import { useEffect, useState, type TextareaHTMLAttributes } from "react";
import { useLanguage } from "../i18n/LanguageContext.js";
import { useEscapeToDismiss } from "../utils/useEscapeToDismiss.js";
import { Modal } from "./Modal.js";

/** Botón que copia un texto al portapapeles y lo confirma por un momento. Sin texto, no se muestra. */
export function BotonCopiar({ texto }: { texto: string }) {
  const { t } = useLanguage();
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (!copiado) return;
    const reloj = setTimeout(() => setCopiado(false), 1500);
    return () => clearTimeout(reloj);
  }, [copiado]);

  if (!texto.trim()) return null;

  return (
    <button
      type="button"
      className="notas-expandir-boton"
      title={t("common.copiarAlPortapapeles")}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        navigator.clipboard.writeText(texto).then(
          () => setCopiado(true),
          () => {},
        );
      }}
    >
      {copiado ? t("common.copiado") : t("common.copiar")}
    </button>
  );
}

/**
 * El campo de notas de todo el programa: el cuadro de texto con sus botones para verlo completo en una
 * ventana grande (y escribir ahí) y para copiarlo al portapapeles. Se usa igual que un `textarea`.
 */
export function AreaDeTexto(props: TextareaHTMLAttributes<HTMLTextAreaElement> & { value: string }) {
  const { t } = useLanguage();
  const [abierta, setAbierta] = useState(false);
  useEscapeToDismiss(abierta, () => setAbierta(false));
  const soloLectura = Boolean(props.disabled || props.readOnly);

  return (
    <>
      <span className="notas-botones">
        {(!soloLectura || props.value.trim()) && (
          <button
            type="button"
            className="notas-expandir-boton"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setAbierta(true);
            }}
          >
            {t("common.verCompleto")}
          </button>
        )}
        <BotonCopiar texto={props.value} />
      </span>
      <textarea {...props} />
      {abierta && (
        <Modal onClose={() => setAbierta(false)} maximizable>
          {soloLectura ? (
            <p className="notas-ampliadas-texto">{props.value}</p>
          ) : (
            <textarea className="notas-ampliadas-textarea" value={props.value} onChange={props.onChange} autoFocus />
          )}
        </Modal>
      )}
    </>
  );
}
