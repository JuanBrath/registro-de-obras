import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage, type TranslationKey } from "../i18n/LanguageContext.js";
import {
  cantidadSegunFormato,
  conjuntoNuevo,
  MAXIMO_PIEZAS,
  partirMedida,
  unirMedida,
  type Conjunto,
  type Disposicion,
  type FormatoConjunto,
} from "./conjunto.js";
import { componerPiezas } from "./componer.js";
import { usePiezasGuardadas } from "./usePiezasGuardadas.js";
import { ImageFileField } from "../components/ImageFileField.js";
import { FilePathField } from "../components/FilePathField.js";
import { BotonLightroom } from "../components/BotonLightroom.js";

/** Formato de la obra (una pieza, díptico, tríptico, políptico) y los datos de sus piezas. */
export function ConjuntoFields({
  value,
  onChange,
  onImagen,
  imagenGuardada,
  enLightroom,
}: {
  value: Conjunto | null;
  onChange: (c: Conjunto | null) => void;
  /** Recibe la imagen armada con las de las piezas. */
  onImagen: (archivo: File) => void;
  /** Al editar: la imagen que la obra ya tiene guardada, de donde salen las piezas que no se cambian. */
  imagenGuardada?: string | null;
  /** El campo "Incluido en Lightroom Classic": los botones LrC aparecen solo si dice "si". */
  enLightroom: string;
}) {
  const { t } = useLanguage();
  const tx = (clave: string) => t(`conjunto.${clave}` as TranslationKey);

  const [archivos, setArchivos] = useState<(File | null)[]>([]);
  const [error, setError] = useState<string | null>(null);
  const actual = useRef(value);
  actual.current = value;

  const cantidad = value ? cantidadSegunFormato(value.formato, value.cantidad) : 0;
  const elegidos = Array.from({ length: cantidad }, (_, i) => archivos[i] ?? null);
  // Las piezas tal como estaban al abrir el formulario.
  const [recortesIniciales] = useState(() => (value?.imagen === "separadas" ? value.recortes : undefined));
  const guardadas = usePiezasGuardadas(imagenGuardada, recortesIniciales);
  const fuentes = elegidos.map((a, i) => a ?? guardadas[i]?.archivo ?? null);
  // La miniatura de cada casillero: la recién elegida o, si no se cambió, la guardada.
  const nuevas = useMemo(() => archivos.map((a) => (a ? URL.createObjectURL(a) : null)), [archivos]);
  useEffect(() => () => nuevas.forEach((u) => u && URL.revokeObjectURL(u)), [nuevas]);
  const miniatura = (i: number) => nuevas[i] ?? guardadas[i]?.miniatura;

  const claveDe = (c: Conjunto) => JSON.stringify([c.disposicion, c.separacion, c.mismaMedida, c.medidas]);
  const [claveInicial] = useState(() => (value ? claveDe(value) : ""));
  const hayCambios = elegidos.some(Boolean) || (guardadas.length > 0 && !!value && claveDe(value) !== claveInicial);
  const clave =
    value?.imagen === "separadas" && hayCambios && fuentes.every(Boolean)
      ? JSON.stringify([fuentes.map((a) => [a!.name, a!.size, a!.lastModified]), claveDe(value)])
      : "";

  // Con todas las piezas a mano, se arma la imagen de la obra (y se rearma si cambia la disposición).
  useEffect(() => {
    if (!clave || !actual.current) return;
    let vigente = true;
    const espera = setTimeout(() => {
      setError(null);
      componerPiezas(fuentes as File[], actual.current!)
        .then(({ archivo, recortes }) => {
          if (!vigente || !actual.current) return;
          onChange({ ...actual.current, recortes });
          onImagen(archivo);
        })
        .catch(() => vigente && setError(tx("errorUnir")));
    }, 500);
    return () => {
      vigente = false;
      clearTimeout(espera);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  function cambiarUbicacion(i: number, ruta: string) {
    const previo = actual.current;
    if (!previo) return;
    const ubicaciones = Array.from({ length: Math.max(previo.ubicaciones?.length ?? 0, i + 1) }, (_, n) => previo.ubicaciones?.[n] ?? "");
    ubicaciones[i] = ruta;
    const nuevo = { ...previo, ubicaciones };
    actual.current = nuevo;
    onChange(nuevo);
  }

  /** Ancho y alto de la pieza i. Con imágenes separadas se cargan siempre pieza por pieza. */
  function camposMedida(i: number, nombre: string) {
    if (!value) return null;
    const [ancho, alto] = partirMedida(value.medidas[value.mismaMedida ? 0 : i]);
    const solo = (v: string) => v.replace(/[^\d.,]/g, "");
    const cambiar = (texto: string) => {
      if (value.imagen === "dividida") return cambiarMedida(i, texto);
      const medidas = Array.from({ length: cantidadSegunFormato(value.formato, value.cantidad) }, (_, n) =>
        n === i ? texto : (value.medidas[value.mismaMedida ? 0 : n] ?? ""),
      );
      onChange({ ...value, mismaMedida: false, medidas });
    };
    return (
      <div className="venta-form-row-2">
        <label>
          <span className="field-label">{`${nombre}: ${tx("anchoCm")}`}</span>
          <input type="text" inputMode="decimal" value={ancho} onChange={(e) => cambiar(unirMedida(solo(e.target.value), alto))} />
        </label>
        <label>
          <span className="field-label">{tx("altoCm")}</span>
          <input type="text" inputMode="decimal" value={alto} onChange={(e) => cambiar(unirMedida(ancho, solo(e.target.value)))} />
        </label>
      </div>
    );
  }

  function elegirFormato(formato: FormatoConjunto | "") {
    if (!formato) return onChange(null);
    const base = value ?? conjuntoNuevo(formato);
    onChange({ ...base, formato, cantidad: cantidadSegunFormato(formato, base.cantidad) });
  }

  function cambiarMedida(i: number, texto: string) {
    if (!value) return;
    const medidas = Array.from({ length: Math.max(value.medidas.length, i + 1) }, (_, n) => value.medidas[n] ?? "");
    medidas[i] = texto;
    onChange({ ...value, medidas });
  }

  return (
    <>
      <label>
        <span className="field-label">{tx("formatoLabel")}</span>
        <select value={value?.formato ?? ""} onChange={(e) => elegirFormato(e.target.value as FormatoConjunto | "")}>
          <option value="">{tx("unaPieza")}</option>
          <option value="diptico">{tx("diptico")}</option>
          <option value="triptico">{tx("triptico")}</option>
          <option value="poliptico">{tx("poliptico")}</option>
        </select>
      </label>
      {value && (
        <>
          <p className="field-note">{tx("seVendeJunto")}</p>
          <label>
            <span className="field-label">{tx("imagenLabel")}</span>
            <select value={value.imagen} onChange={(e) => onChange({ ...value, imagen: e.target.value as Conjunto["imagen"] })}>
              <option value="dividida">{tx("dividida")}</option>
              <option value="separadas">{tx("separadas")}</option>
            </select>
          </label>
          {value.formato === "poliptico" && (
            <label>
              <span className="field-label">{tx("cantidadLabel")}</span>
              <input
                type="number"
                min={4}
                max={MAXIMO_PIEZAS}
                value={value.cantidad || ""}
                onChange={(e) => onChange({ ...value, cantidad: parseInt(e.target.value, 10) || 0 })}
                onBlur={() => onChange({ ...value, cantidad: cantidadSegunFormato(value.formato, value.cantidad) })}
              />
            </label>
          )}
          <label>
            <span className="field-label">{tx("disposicionLabel")}</span>
            <select
              value={value.disposicion}
              onChange={(e) => onChange({ ...value, disposicion: e.target.value as Disposicion })}
            >
              <option value="fila">{tx("fila")}</option>
              <option value="columna">{tx("columna")}</option>
              <option value="cuadricula">{tx("cuadricula")}</option>
            </select>
          </label>
          <label>
            <span className="field-label">{tx("separacionLabel")}</span>
            <input
              type="text"
              inputMode="decimal"
              value={value.separacion}
              onChange={(e) => onChange({ ...value, separacion: e.target.value })}
            />
          </label>
          {value.imagen === "dividida" && (
          <label>
            <input
              type="checkbox"
              checked={value.mismaMedida}
              onChange={(e) => onChange({ ...value, mismaMedida: e.target.checked })}
            />
            {tx("mismaMedida")}
          </label>
          )}
          {value.imagen === "separadas" && (
            <>
              <p className="field-note">{tx("separadasAyuda")}</p>
              {elegidos.map((archivoElegido, i) => (
                <div key={i} className="conjunto-pieza">
                  <span className="field-label">{`${tx("imagenPieza")} ${i + 1}`}</span>
                  <div className="image-file-field-row">
                    {miniatura(i) && <img src={miniatura(i)} alt="" className="conjunto-pieza-miniatura" />}
                    <ImageFileField
                      value={archivoElegido}
                      hasImage={!!guardadas[i]}
                      onRuta={(ruta) => cambiarUbicacion(i, ruta)}
                      onChange={(archivo) =>
                        setArchivos((previos) => {
                          const nuevos = Array.from({ length: Math.max(previos.length, i + 1) }, (_, n) => previos[n] ?? null);
                          nuevos[i] = archivo;
                          return nuevos;
                        })
                      }
                    />
                  </div>
                  {camposMedida(i, `${tx("medidaPieza")} ${i + 1}`)}
                  <label>
                    <span className="field-label">{`${tx("ubicacionPieza")} ${i + 1}`}</span>
                    <FilePathField value={value.ubicaciones?.[i] ?? ""} onChange={(ruta) => cambiarUbicacion(i, ruta)} />
                  </label>
                  {enLightroom === "si" && value.ubicaciones?.[i] && <BotonLightroom ruta={value.ubicaciones[i]} />}
                </div>
              ))}
              {error && (
                <p className="error" role="alert">
                  ⚠️ {error}
                </p>
              )}
            </>
          )}
          {value.imagen === "dividida" &&
            Array.from(
              { length: value.mismaMedida ? 1 : cantidadSegunFormato(value.formato, value.cantidad) },
              (_, i) => (
                <div key={i}>
                  {camposMedida(i, value.mismaMedida ? tx("medidaLabel") : `${tx("medidaPieza")} ${i + 1}`)}
                </div>
              ),
            )}
        </>
      )}
    </>
  );
}
