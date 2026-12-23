import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";
import type { DatabaseAdapter, ExecuteResult } from "../../adapters/DatabaseAdapter.js";
import { applyMigrations } from "../../schema/migrationRunner.js";
import { ALL_MIGRATIONS } from "../../schema/migrations/0001_init.js";
import { consultarSalidas, SQL_OBRA_CON_SALIDAS } from "../salidas.js";

function adaptNodeSqlite(sqliteDb: DatabaseSync): DatabaseAdapter {
  const adapter: DatabaseAdapter = {
    async execute(sql, params = []): Promise<ExecuteResult> {
      const info = sqliteDb.prepare(sql).run(...(params as never[]));
      return { rowsAffected: Number(info.changes), lastInsertId: Number(info.lastInsertRowid) };
    },
    async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      return sqliteDb.prepare(sql).all(...(params as never[])) as T[];
    },
    async transaction(fn) {
      return fn(adapter);
    },
    async close() {
      sqliteDb.close();
    },
  };
  return adapter;
}

const MARZO = { desde: "2026-03-01", hasta: "2026-03-31" };
let db: DatabaseAdapter;

async function copia(indice: number, estado: string, fechaSalida: string | null = null) {
  await db.execute(
    "INSERT INTO ejemplar (id, obra_id, tipo, indice, total_ediciones, numero, estado, fecha_salida) VALUES (?, 1, 'edicion', ?, 9, ?, ?, ?)",
    [indice, indice, `${indice}/9`, estado, fechaSalida],
  );
}

async function operacion(ejemplarId: number, tipo: string, fecha: string, valor = 0) {
  const { lastInsertId } = await db.execute(
    "INSERT INTO venta (obra_id, ejemplar_id, tipo, comprador_nombre, fecha_venta, valor_venta) VALUES (1, ?, ?, 'C', ?, ?)",
    [ejemplarId, tipo, fecha, valor],
  );
  await db.execute("UPDATE ejemplar SET venta_id = ? WHERE id = ?", [lastInsertId, ejemplarId]);
}

const resumen = async (extra = {}) =>
  (await consultarSalidas(db, { ...MARZO, ...extra })).map((s) => `${s.serie} ${s.tipo} ${s.fecha}`);

describe("consultarSalidas", () => {
  beforeEach(async () => {
    db = adaptNodeSqlite(new DatabaseSync(":memory:"));
    await applyMigrations(db, ALL_MIGRATIONS);
    await db.execute("INSERT INTO artista (nombre_completo) VALUES ('A')");
    await db.execute("INSERT INTO obra (id, titulo, categoria_obra, artista_id, es_seriada) VALUES (1, 'O', 'Fotografia', 1, 1)");
    await db.execute("INSERT INTO obra (id, titulo, categoria_obra, artista_id) VALUES (2, 'Sin salidas', 'Fotografia', 1)");
    await copia(1, "vendida");
    await operacion(1, "venta", "2026-03-20", 100);
    await copia(2, "donada");
    await operacion(2, "donacion", "2026-03-05");
    await copia(3, "obsequiada");
    await operacion(3, "obsequio", "2026-03-10");
    await copia(4, "descartada", "2026-03-15");
    await copia(5, "destruida");
    await copia(6, "reservada");
    await operacion(6, "reserva", "2026-03-12", 50);
    await copia(7, "disponible");
    await copia(8, "destruida", "2026-04-02");
    await copia(9, "consignacion");
  });

  it("junta ventas, donaciones, obsequios y bajas por fecha; las que no tienen fecha van al final", async () => {
    expect(await resumen()).toEqual([
      "2/9 donada 2026-03-05",
      "3/9 obsequiada 2026-03-10",
      "4/9 descartada 2026-03-15",
      "1/9 vendida 2026-03-20",
      "5/9 destruida null",
    ]);
  });

  it("una copia con venta fuera del período no aparece como salida sin fecha", async () => {
    expect(await resumen({ desde: "2026-05-01", hasta: "2026-05-31" })).toEqual(["5/9 destruida null"]);
  });

  it("filtrar por datos de la operación deja afuera las bajas, y la liquidación es solo de ventas", async () => {
    expect(await resumen({ estadoLiquidacion: "pendiente" })).toEqual(["1/9 vendida 2026-03-20"]);
    expect(await resumen({ estadoLiquidacion: "liquidado" })).toEqual([]);
    expect(await resumen({ clienteId: 99 })).toEqual([]);
  });

  it("filtra por artista también las bajas", async () => {
    expect(await resumen({ artistaId: 1 })).toHaveLength(5);
    expect(await resumen({ artistaId: 2 })).toEqual([]);
  });

  it("reconoce las obras que tuvieron alguna salida", async () => {
    expect(await db.query(`SELECT id FROM obra WHERE ${SQL_OBRA_CON_SALIDAS}`)).toEqual([{ id: 1 }]);
  });
});
