export type CategoriaObra =
  | "Fotografia"
  | "Pintura"
  | "Escultura"
  | "ObraGrafica"
  | "Dibujo"
  | "TextilCeramica"
  | "NuevosMedios";
export type EstadoObra =
  | "disponible"
  | "en_stock"
  | "vendida"
  | "reservada"
  | "exhibicion"
  | "consignacion"
  | "destruida"
  | "descartada"
  | "en_produccion"
  | "coleccion_autor"
  | "donada"
  | "obsequiada";

export type RegimenIngreso = "ConsignacionTaller" | "DepositoColeccionPrivada" | "CompraFirmeGaleria";

export interface Obra {
  id: number;
  titulo: string;
  categoriaObra: CategoriaObra;
  artistaId: number;
  miniaturaPath: string | null;
  imagenAltaResolucionPath: string | null;
  estado: EstadoObra;
  ubicacionFisicaActual: string | null;
  esSeriada: boolean;
  /** Obra sin serie: se puede vender sin limite (cada venta usa una copia propia; ver copiasSinLimite). */
  sinLimite: boolean;
  codigoInventario: string | null;
  subtitulo: string | null;
  anioPeriodo: string | null;
  regimenIngreso: RegimenIngreso | null;
  historialProcedenciaExhibiciones: string | null;
  notas: string | null;
  statement: string | null;
  fechaAltaSistema: string;
}

export interface NuevaObraBase {
  titulo: string;
  artistaId: number;
  ubicacionFisicaActual?: string | null;
  codigoInventario?: string | null;
  subtitulo?: string | null;
  anioPeriodo?: string | null;
  regimenIngreso?: RegimenIngreso | null;
  historialProcedenciaExhibiciones?: string | null;
}
