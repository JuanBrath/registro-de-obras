import type { DatabaseAdapter } from "@registro/core";
import { formatNumeroArtista } from "../utils/formatNumeroArtista.js";

export interface NuevoArtistaFields {
  nombreCompleto: string;
  fechaNacimiento?: string | null;
  bio?: string | null;
  bioEn?: string | null;
  telefono?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  web?: string | null;
  instagram?: string | null;
  direccion?: string | null;
  x?: string | null;
  facebook?: string | null;
  linkedin?: string | null;
  notas?: string | null;
  nombreArtistico?: string | null;
  nacionalidad?: string | null;
  lugarNacimiento?: string | null;
  lugarFallecimiento?: string | null;
  fechaFallecimiento?: string | null;
  lugarResidenciaTrabajo?: string | null;
  declaracionArtista?: string | null;
  formacionAcademica?: string | null;
  exposicionesIndividuales?: string | null;
  exposicionesColectivas?: string | null;
  premiosBecasReconocimientos?: string | null;
  colecciones?: string | null;
  publicacionesPrensa?: string | null;
}

/** Asigna el próximo número de artista_contador y crea el artista en una sola transacción. */
export async function createArtista(
  db: DatabaseAdapter,
  fields: NuevoArtistaFields,
): Promise<{ id: number; numeroArtista: string }> {
  return db.transaction(async (tx) => {
    const counter = await tx.query<{ siguiente_numero: number }>(
      "SELECT siguiente_numero FROM artista_contador WHERE id = 1",
    );
    const numeroArtista = formatNumeroArtista(counter[0].siguiente_numero);
    await tx.execute("UPDATE artista_contador SET siguiente_numero = siguiente_numero + 1 WHERE id = 1");

    const result = await tx.execute(
      `INSERT INTO artista (
         numero_artista, nombre_completo, es_propio, fecha_nacimiento, bio, bio_en, telefono, email, web, instagram,
         direccion, x, facebook, linkedin, notas, nombre_artistico, nacionalidad, lugar_nacimiento,
         lugar_fallecimiento, fecha_fallecimiento, lugar_residencia_trabajo, declaracion_artista,
         formacion_academica, exposiciones_individuales, exposiciones_colectivas, premios_becas_reconocimientos,
         colecciones, publicaciones_prensa, whatsapp
       )
       VALUES (?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        numeroArtista,
        fields.nombreCompleto,
        fields.fechaNacimiento ?? null,
        fields.bio ?? null,
        fields.bioEn ?? null,
        fields.telefono ?? null,
        fields.email ?? null,
        fields.web ?? null,
        fields.instagram ?? null,
        fields.direccion ?? null,
        fields.x ?? null,
        fields.facebook ?? null,
        fields.linkedin ?? null,
        fields.notas ?? null,
        fields.nombreArtistico ?? null,
        fields.nacionalidad ?? null,
        fields.lugarNacimiento ?? null,
        fields.lugarFallecimiento ?? null,
        fields.fechaFallecimiento ?? null,
        fields.lugarResidenciaTrabajo ?? null,
        fields.declaracionArtista ?? null,
        fields.formacionAcademica ?? null,
        fields.exposicionesIndividuales ?? null,
        fields.exposicionesColectivas ?? null,
        fields.premiosBecasReconocimientos ?? null,
        fields.colecciones ?? null,
        fields.publicacionesPrensa ?? null,
        fields.whatsapp ?? null,
      ],
    );
    if (!result.lastInsertId) throw new Error("No se pudo crear el artista");

    return { id: result.lastInsertId, numeroArtista };
  });
}
