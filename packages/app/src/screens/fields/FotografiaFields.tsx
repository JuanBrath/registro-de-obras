import type {
  SubtipoFotografia,
  ClasificacionPositivado,
  PiezaUnicaOMatriz,
  FlujoGenerativo,
  SoporteSalida,
} from "@registro/core";
import { HelpIcon } from "../../components/HelpIcon.js";
import { BotonLightroom } from "../../components/BotonLightroom.js";
import { FilePathField } from "../../components/FilePathField.js";
import { CampoFecha, BotonCalendario } from "../../components/CampoFecha.js";
import { useLanguage } from "../../i18n/LanguageContext.js";
import type { ArchivoMetadata } from "../../utils/readImageMetadata.js";
import type { EnLightroom } from "../../utils/rutaEnLightroom.js";
import { AreaDeTexto } from "../../components/AreaDeTexto.js";

export interface FotografiaFieldsState {
  subtipoFotografia: SubtipoFotografia;
  fechaCaptura: string;
  lugarCaptura: string;
  anioEdicion: string;
  softwareEdicion: string;
  tecnica: string;
  /** Tamano de referencia de la edicion. Solo se muestra/pregunta cuando esSeriada es true (ver ObraForm/ObraDetail, despues de la pregunta "Es seriada"). */
  dimensiones: string;
  escalaPorTamanos: string;
  esSeriada: boolean | null;
  serieProyecto: string;
  // Solo Analogica Clasica
  clasificacionPositivado: ClasificacionPositivado | "";
  procesoQuimicoAnalogica: string;
  virajeConservacion: string;
  formatoNegativo: string;
  estadoNegativo: string;
  // Solo Digital Fine Art
  formatoArchivoMaestro: string;
  espacioColor: string;
  condicionesCustodiaArchivo: string;
  // Solo Procesos Historicos
  procesoQuimicoHistoricos: string;
  preparacionSoporte: string;
  metalesSales: string;
  piezaUnicaOMatriz: PiezaUnicaOMatriz | "";
  // Solo Fotolibros
  estructuraObjeto: string;
  contenedorEstuche: string;
  incluyeCopiaColeccionista: boolean;
  detalleCopiaColeccionista: string;
  creditosEditoriales: string;
  isbn: string;
  colofon: string;
  // Datos de captura (no aplican a Sintografia)
  camara: string;
  iso: string;
  velocidadObturador: string;
  diafragma: string;
  distanciaFocal: string;
  // Solo Sintografia
  motorIa: string;
  promptParametros: string;
  flujoGenerativo: FlujoGenerativo | "";
  intervencionPostproduccion: string;
  soporteSalida: SoporteSalida | "";
  declaracionDerechosIa: string;
}

export const initialFotografiaFieldsState: FotografiaFieldsState = {
  subtipoFotografia: "DigitalFineArt",
  fechaCaptura: "",
  lugarCaptura: "",
  anioEdicion: "",
  softwareEdicion: "",
  tecnica: "",
  dimensiones: "",
  escalaPorTamanos: "",
  esSeriada: null,
  serieProyecto: "",
  clasificacionPositivado: "",
  procesoQuimicoAnalogica: "",
  virajeConservacion: "",
  formatoNegativo: "",
  estadoNegativo: "",
  formatoArchivoMaestro: "",
  espacioColor: "",
  condicionesCustodiaArchivo: "",
  procesoQuimicoHistoricos: "",
  preparacionSoporte: "",
  metalesSales: "",
  piezaUnicaOMatriz: "",
  estructuraObjeto: "",
  contenedorEstuche: "",
  incluyeCopiaColeccionista: false,
  detalleCopiaColeccionista: "",
  creditosEditoriales: "",
  isbn: "",
  colofon: "",
  camara: "",
  iso: "",
  velocidadObturador: "",
  diafragma: "",
  distanciaFocal: "",
  motorIa: "",
  promptParametros: "",
  flujoGenerativo: "",
  intervencionPostproduccion: "",
  soporteSalida: "",
  declaracionDerechosIa: "",
};

/** Grupos en que se puede partir el formulario (la edicion de la obra los muestra en secciones
 *  separadas). Sin grupo, se muestran todos los campos juntos, como en el alta de la obra. */
export type GrupoCampos = "clasificacion" | "creacion" | "rigurosa" | "edicion" | "statement";

export function FotografiaFields({
  grupo,
  value,
  onChange,
  mostrarSoftwareEdicion = true,
  mostrarEsSeriada = true,
  ubicacion,
  onUbicacionChange,
  ubicacionPorPieza,
  onUbicacionMetadata,
  enLightroom = "",
  onEnLightroomChange,
  mostrarUbicacion = false,
  statement,
  onStatementChange,
}: {
  value: FotografiaFieldsState;
  onChange: (next: FotografiaFieldsState) => void;
  mostrarSoftwareEdicion?: boolean;
  mostrarEsSeriada?: boolean;
  ubicacion?: string;
  onUbicacionChange?: (next: string) => void;
  /** Díptico o tríptico con una imagen por pieza: las ubicaciones se cargan junto a cada imagen. */
  ubicacionPorPieza?: boolean;
  /** Metadatos (EXIF) leidos del archivo cuando se indica su ubicacion. */
  onUbicacionMetadata?: (metadata: ArchivoMetadata | null) => void;
  /** Campo "Incluido en Lightroom Classic" (vive en la tabla obra, como ubicacion). */
  enLightroom?: EnLightroom;
  onEnLightroomChange?: (next: EnLightroom) => void;
  mostrarUbicacion?: boolean;
  /** Campo comun a todas las categorias (vive en la tabla obra, no en
     obra_fotografia): se pasa por prop, igual que ubicacion/onUbicacionChange. */
  statement: string;
  onStatementChange: (next: string) => void;
  grupo?: GrupoCampos;
}) {
  const { t } = useLanguage();
  const ver = (g: GrupoCampos) => !grupo || grupo === g;
  // La ubicacion del archivo original va con los datos del archivo: "Archivo maestro" en la fotografia digital y la
  // ficha de IA en la sintografia. La del negativo queda en la clasificacion.
  const tieneArchivoOriginal = value.subtipoFotografia === "DigitalFineArt" || value.subtipoFotografia === "Sintografia";
  const grupoUbicacion: GrupoCampos = tieneArchivoOriginal ? "rigurosa" : "clasificacion";

  const contenido = (
    <>
      {ver("clasificacion") && (
      <label>
        {t("field.subtipo")} <HelpIcon fieldKey="subtipo_fotografia" />
        <select
          value={value.subtipoFotografia}
          onChange={(e) => onChange({ ...value, subtipoFotografia: e.target.value as SubtipoFotografia })}
        >
          <option value="AnalogicaClasica">{t("fields.fotografia.subtipoAnalogicaClasica")}</option>
          <option value="DigitalFineArt">{t("fields.fotografia.subtipoDigitalFineArt")}</option>
          <option value="ProcesosHistoricos">{t("fields.fotografia.subtipoProcesosHistoricos")}</option>
          <option value="Fotolibros">{t("fields.fotografia.subtipoFotolibros")}</option>
          <option value="Sintografia">{t("fields.fotografia.subtipoSintografia")}</option>
        </select>
      </label>
      )}

      {ver("clasificacion") && (
      <label>
        {t("fields.fotografia.serieProyectoLabel")} <HelpIcon fieldKey="serie_proyecto" />
        <input
          type="text"
          value={value.serieProyecto}
          onChange={(e) => onChange({ ...value, serieProyecto: e.target.value })}
        />
      </label>
      )}

      {ver("statement") && (
      <label>
          {t("obraForm.statementLabel")}
        {" "}
        <HelpIcon fieldKey="statement" />
        <AreaDeTexto rows={3} value={statement} onChange={(e) => onStatementChange(e.target.value)} />
      </label>
      )}

      {ver(grupoUbicacion) && mostrarUbicacion &&
        (tieneArchivoOriginal ? (
          <>
            {ubicacionPorPieza ? (
              <p className="field-note">{t("conjunto.ubicacionArriba")}</p>
            ) : (
              <label>
                {t("obraForm.ubicacionArchivoLabel")} <HelpIcon fieldKey="ubicacion_fisica_archivo" />
                <FilePathField
                  value={ubicacion ?? ""}
                  onChange={(next) => onUbicacionChange?.(next)}
                  onMetadata={onUbicacionMetadata}
                />
              </label>
            )}
            <div className="campo-lightroom">
              <span>{t("obraForm.enLightroomLabel")}</span>
              <select
                aria-label={t("obraForm.enLightroomLabel")}
                value={enLightroom}
                onChange={(e) => onEnLightroomChange?.(e.target.value as EnLightroom)}
              >
                <option value="">{t("obraForm.enLightroomSinElegir")}</option>
                <option value="si">{t("common.yes")}</option>
                <option value="no">{t("common.no")}</option>
              </select>
              {enLightroom === "si" && ubicacion && <BotonLightroom ruta={ubicacion} />}
            </div>
          </>
        ) : (
          <label>
            {t("obraForm.ubicacionNegativoLabel")} <HelpIcon fieldKey="ubicacion_fisica_archivo" />
            <input type="text" value={ubicacion ?? ""} onChange={(e) => onUbicacionChange?.(e.target.value)} />
          </label>
        ))}

      {ver("creacion") && (
      <div className="venta-form-row-2 fila-alineada-abajo">
        <label>
          {value.subtipoFotografia === "Sintografia" ? t("field.fechaCreacion") : t("fields.fotografia.fechaCaptura")}{" "}
          <BotonCalendario valorIso={value.fechaCaptura} onChangeIso={(iso) => onChange({ ...value, fechaCaptura: iso })} />
          <CampoFecha
            valorIso={value.fechaCaptura}
            onChangeIso={(iso) => onChange({ ...value, fechaCaptura: iso })}
          />
        </label>
        <label>
          {t("fields.fotografia.anioEdicion")}
          <input
            type="text"
            inputMode="numeric"
            placeholder="AAAA"
            maxLength={4}
            value={value.anioEdicion}
            onChange={(e) => onChange({ ...value, anioEdicion: e.target.value.replace(/\D/g, "").slice(0, 4) })}
          />
        </label>
      </div>
      )}

      {ver("creacion") && value.subtipoFotografia !== "Sintografia" && (
        <label>
            {t("fields.fotografia.lugarCaptura")}
          <AreaDeTexto
            rows={3}
            value={value.lugarCaptura}
            onChange={(e) => onChange({ ...value, lugarCaptura: e.target.value })}
          />
        </label>
      )}

      {ver("creacion") && value.subtipoFotografia !== "Sintografia" && (
        <fieldset>
          <legend>{t("fields.fotografia.datosCapturaLegend")} <HelpIcon fieldKey="datos_captura" /></legend>
          <label>
            {t("fields.fotografia.camaraLabel")}
            <input type="text" value={value.camara} onChange={(e) => onChange({ ...value, camara: e.target.value })} />
          </label>
          <div className="venta-form-row-2">
            <label>
              {t("fields.fotografia.isoLabel")}
              <input type="text" value={value.iso} onChange={(e) => onChange({ ...value, iso: e.target.value })} />
            </label>
            <label>
              {t("fields.fotografia.velocidadObturadorLabel")}
              <input
                type="text"
                value={value.velocidadObturador}
                onChange={(e) => onChange({ ...value, velocidadObturador: e.target.value })}
              />
            </label>
          </div>
          <div className="venta-form-row-2">
            <label>
              {t("fields.fotografia.diafragmaLabel")}
              <input
                type="text"
                value={value.diafragma}
                onChange={(e) => onChange({ ...value, diafragma: e.target.value })}
              />
            </label>
            <label>
              {t("fields.fotografia.distanciaFocalLabel")}
              <input
                type="text"
                value={value.distanciaFocal}
                onChange={(e) => onChange({ ...value, distanciaFocal: e.target.value })}
              />
            </label>
          </div>
        </fieldset>
      )}

      {ver("creacion") && (
      <label>
        {t("field.tecnica")} <HelpIcon fieldKey="tecnica_fotografia" />
        <AreaDeTexto
          rows={2}
          value={value.tecnica}
          onChange={(e) => onChange({ ...value, tecnica: e.target.value })}
        />
      </label>
      )}

      {ver("rigurosa") && value.subtipoFotografia === "AnalogicaClasica" && (
        <fieldset>
          <legend>{t("fields.fotografia.rigurosaAnalogicaLegend")}</legend>

          <label>
            {t("fields.fotografia.clasificacionPositivadoLabel")}{" "}
            <HelpIcon fieldKey="clasificacion_positivado" />
            <select
              value={value.clasificacionPositivado}
              onChange={(e) =>
                onChange({ ...value, clasificacionPositivado: e.target.value as ClasificacionPositivado | "" })
              }
            >
              <option value="">—</option>
              <option value="Vintage">{t("fields.fotografia.clasificacionPositivadoVintage")}</option>
              <option value="Modern">{t("fields.fotografia.clasificacionPositivadoModern")}</option>
              <option value="Estate">{t("fields.fotografia.clasificacionPositivadoEstate")}</option>
            </select>
          </label>

          <label>
            {t("fields.fotografia.procesoQuimicoLabel")} <HelpIcon fieldKey="proceso_quimico_analogica" />
            <AreaDeTexto
              rows={2}
              value={value.procesoQuimicoAnalogica}
              onChange={(e) => onChange({ ...value, procesoQuimicoAnalogica: e.target.value })}
            />
          </label>

          <label>
            {t("fields.fotografia.virajeConservacionLabel")} <HelpIcon fieldKey="viraje_conservacion" />
            <input
              type="text"
              value={value.virajeConservacion}
              onChange={(e) => onChange({ ...value, virajeConservacion: e.target.value })}
            />
          </label>

          <label>
            {t("fields.fotografia.formatoNegativoLabel")} <HelpIcon fieldKey="formato_negativo" />
            <input
              type="text"
              value={value.formatoNegativo}
              onChange={(e) => onChange({ ...value, formatoNegativo: e.target.value })}
            />
          </label>

          <label>
            {t("fields.fotografia.estadoNegativoLabel")} <HelpIcon fieldKey="estado_negativo" />
            <input
              type="text"
              value={value.estadoNegativo}
              onChange={(e) => onChange({ ...value, estadoNegativo: e.target.value })}
            />
          </label>
        </fieldset>
      )}

      {ver("rigurosa") && value.subtipoFotografia === "DigitalFineArt" && (
        <fieldset>
          <legend>{t("fields.fotografia.rigurosaDigitalLegend")}</legend>

          <label>
            {t("fields.fotografia.formatoArchivoMaestroLabel")} <HelpIcon fieldKey="formato_archivo_maestro" />
            <input
              type="text"
              value={value.formatoArchivoMaestro}
              onChange={(e) => onChange({ ...value, formatoArchivoMaestro: e.target.value })}
            />
          </label>

          <label>
            {t("fields.fotografia.espacioColorLabel")} <HelpIcon fieldKey="espacio_color" />
            <input
              type="text"
              value={value.espacioColor}
              onChange={(e) => onChange({ ...value, espacioColor: e.target.value })}
            />
          </label>

          <label>
            {t("fields.fotografia.condicionesCustodiaArchivoLabel")}{" "}
            <HelpIcon fieldKey="condiciones_custodia_archivo" />
            <AreaDeTexto
              rows={2}
              value={value.condicionesCustodiaArchivo}
              onChange={(e) => onChange({ ...value, condicionesCustodiaArchivo: e.target.value })}
            />
          </label>
        </fieldset>
      )}

      {ver("rigurosa") && value.subtipoFotografia === "ProcesosHistoricos" && (
        <fieldset>
          <legend>{t("fields.fotografia.rigurosaHistoricosLegend")}</legend>

          <label>
            {t("fields.fotografia.procesoQuimicoLabel")} <HelpIcon fieldKey="proceso_quimico_historicos" />
            <AreaDeTexto
              rows={2}
              value={value.procesoQuimicoHistoricos}
              onChange={(e) => onChange({ ...value, procesoQuimicoHistoricos: e.target.value })}
            />
          </label>

          <label>
            {t("fields.fotografia.preparacionSoporteLabel")} <HelpIcon fieldKey="preparacion_soporte" />
            <AreaDeTexto
              rows={2}
              value={value.preparacionSoporte}
              onChange={(e) => onChange({ ...value, preparacionSoporte: e.target.value })}
            />
          </label>

          <label>
            {t("fields.fotografia.metalesSalesLabel")} <HelpIcon fieldKey="metales_sales" />
            <input
              type="text"
              value={value.metalesSales}
              onChange={(e) => onChange({ ...value, metalesSales: e.target.value })}
            />
          </label>

          <label>
            {t("fields.fotografia.piezaUnicaOMatrizLabel")} <HelpIcon fieldKey="pieza_unica_o_matriz" />
            <select
              value={value.piezaUnicaOMatriz}
              onChange={(e) => onChange({ ...value, piezaUnicaOMatriz: e.target.value as PiezaUnicaOMatriz | "" })}
            >
              <option value="">—</option>
              <option value="PiezaUnica">{t("fields.fotografia.piezaUnicaOMatrizUnica")}</option>
              <option value="DesdeInternegativo">
                {t("fields.fotografia.piezaUnicaOMatrizInternegativo")}
              </option>
            </select>
          </label>
        </fieldset>
      )}

      {ver("rigurosa") && value.subtipoFotografia === "Fotolibros" && (
        <fieldset>
          <legend>{t("fields.fotografia.rigurosaFotolibrosLegend")}</legend>

          <label>
            {t("fields.fotografia.estructuraObjetoLabel")} <HelpIcon fieldKey="estructura_objeto" />
            <AreaDeTexto
              rows={2}
              value={value.estructuraObjeto}
              onChange={(e) => onChange({ ...value, estructuraObjeto: e.target.value })}
            />
          </label>

          <label>
            {t("fields.fotografia.contenedorEstucheLabel")} <HelpIcon fieldKey="contenedor_estuche" />
            <input
              type="text"
              value={value.contenedorEstuche}
              onChange={(e) => onChange({ ...value, contenedorEstuche: e.target.value })}
            />
          </label>

          <label>
            <input
              type="checkbox"
              checked={value.incluyeCopiaColeccionista}
              onChange={(e) => onChange({ ...value, incluyeCopiaColeccionista: e.target.checked })}
            />
            {t("fields.fotografia.incluyeCopiaColeccionistaLabel")}
          </label>

          {value.incluyeCopiaColeccionista && (
            <label>
              {t("fields.fotografia.detalleCopiaColeccionistaLabel")}{" "}
              <HelpIcon fieldKey="detalle_copia_coleccionista" />
              <AreaDeTexto
                rows={2}
                value={value.detalleCopiaColeccionista}
                onChange={(e) => onChange({ ...value, detalleCopiaColeccionista: e.target.value })}
              />
            </label>
          )}

          <label>
            {t("fields.fotografia.creditosEditorialesLabel")} <HelpIcon fieldKey="creditos_editoriales" />
            <AreaDeTexto
              rows={2}
              value={value.creditosEditoriales}
              onChange={(e) => onChange({ ...value, creditosEditoriales: e.target.value })}
            />
          </label>

          <label>
            {t("fields.fotografia.isbnLabel")} <HelpIcon fieldKey="isbn" />
            <input type="text" value={value.isbn} onChange={(e) => onChange({ ...value, isbn: e.target.value })} />
          </label>

          <label>
            {t("fields.fotografia.colofonLabel")} <HelpIcon fieldKey="colofon" />
            <AreaDeTexto
              rows={3}
              value={value.colofon}
              onChange={(e) => onChange({ ...value, colofon: e.target.value })}
            />
          </label>
        </fieldset>
      )}

      {ver("rigurosa") && value.subtipoFotografia === "Sintografia" && (
        <fieldset>
          <legend>{t("fields.fotografia.rigurosaSintografiaLegend")}</legend>

          <label>
            {t("fields.fotografia.motorIaLabel")} <HelpIcon fieldKey="motor_ia" />
            <input
              type="text"
              value={value.motorIa}
              onChange={(e) => onChange({ ...value, motorIa: e.target.value })}
            />
          </label>

          <label>
            {t("fields.fotografia.promptParametrosLabel")} <HelpIcon fieldKey="prompt_parametros" />
            <AreaDeTexto
              rows={3}
              value={value.promptParametros}
              onChange={(e) => onChange({ ...value, promptParametros: e.target.value })}
            />
          </label>

          <label>
            {t("fields.fotografia.flujoGenerativoLabel")} <HelpIcon fieldKey="flujo_generativo" />
            <select
              value={value.flujoGenerativo}
              onChange={(e) => onChange({ ...value, flujoGenerativo: e.target.value as FlujoGenerativo | "" })}
            >
              <option value="">—</option>
              <option value="TextToImage">{t("fields.fotografia.flujoGenerativoTextToImage")}</option>
              <option value="ImageToImage">{t("fields.fotografia.flujoGenerativoImageToImage")}</option>
              <option value="ControlNet">{t("fields.fotografia.flujoGenerativoControlNet")}</option>
            </select>
          </label>

          <label>
            {t("fields.fotografia.intervencionPostproduccionLabel")}{" "}
            <HelpIcon fieldKey="intervencion_postproduccion" />
            <AreaDeTexto
              rows={2}
              value={value.intervencionPostproduccion}
              onChange={(e) => onChange({ ...value, intervencionPostproduccion: e.target.value })}
            />
          </label>

          <label>
            {t("fields.fotografia.soporteSalidaLabel")} <HelpIcon fieldKey="soporte_salida" />
            <select
              value={value.soporteSalida}
              onChange={(e) => onChange({ ...value, soporteSalida: e.target.value as SoporteSalida | "" })}
            >
              <option value="">—</option>
              <option value="EstampaFisica">{t("fields.fotografia.soporteSalidaEstampaFisica")}</option>
              <option value="ActivoDigitalNativo">
                {t("fields.fotografia.soporteSalidaActivoDigitalNativo")}
              </option>
            </select>
          </label>

          <label>
            {t("fields.fotografia.declaracionDerechosIaLabel")} <HelpIcon fieldKey="declaracion_derechos_ia" />
            <AreaDeTexto
              rows={2}
              value={value.declaracionDerechosIa}
              onChange={(e) => onChange({ ...value, declaracionDerechosIa: e.target.value })}
            />
          </label>
        </fieldset>
      )}

      {ver("edicion") && mostrarSoftwareEdicion &&
        (value.subtipoFotografia === "DigitalFineArt" || value.subtipoFotografia === "Sintografia") && (
        <label>
          {t("fields.fotografia.softwareEdicion")}
          <input
            type="text"
            value={value.softwareEdicion}
            onChange={(e) => onChange({ ...value, softwareEdicion: e.target.value })}
          />
        </label>
      )}

      {ver("edicion") && value.subtipoFotografia === "Sintografia" && (
        <p className="field-note">{t("fields.fotografia.notaSintografia")}</p>
      )}

      {ver("edicion") && mostrarEsSeriada && (
        <label>
          <input
            type="checkbox"
            checked={value.esSeriada === true}
            onChange={(e) => onChange({ ...value, esSeriada: e.target.checked })}
          />
          {t("field.esSeriada")} <HelpIcon fieldKey="es_seriada" />
        </label>
      )}
    </>
  );

  return grupo ? (
    contenido
  ) : (
    <fieldset>
      <legend>{t("fields.fotografia.legend")}</legend>
      {contenido}
    </fieldset>
  );
}
