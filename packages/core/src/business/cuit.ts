/** Valida un CUIT/CUIL argentino: 11 dígitos (se admiten guiones y espacios) con su dígito verificador. */
export function cuitValido(valor: string): boolean {
  if (!/^[\d\s-]+$/.test(valor.trim())) return false;
  const d = valor.replace(/\D/g, "");
  if (d.length !== 11) return false;
  const pesos = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  const suma = pesos.reduce((total, peso, i) => total + peso * Number(d[i]), 0);
  const verificador = (11 - (suma % 11)) % 11;
  return verificador !== 10 && verificador === Number(d[10]);
}
