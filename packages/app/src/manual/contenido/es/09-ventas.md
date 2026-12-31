# Ventas, reservas, donaciones y obsequios

Cómo registrar, editar, confirmar y anular una venta, una reserva, una donación o un obsequio de una copia.

## Registrar una venta, reserva, donación u obsequio

1. Abrí la obra y buscá la copia. Ver [Copias y estados](cap:copias).
2. Tocá **Venta / Reserva** (o **Venta / Reserva / Donación / Obsequio** en una prueba de autor). Se abre un panel a la derecha.
3. Elegí el **Tipo**: **Venta**, **Reserva**, **Donación** u **Obsequio**.
4. Completá los datos (más abajo).
5. Tocá el botón de confirmar (**Confirmar venta**, **Confirmar reserva**, **Confirmar donación** o **Confirmar obsequio**).

La copia pasa a estar **Vendida**, **Reservada**, **Donada** u **Obsequiada**. El **Obsequio** funciona igual que la **Donación**: no tiene precio y la copia deja de estar disponible.

Si querés salir sin guardar, tocá **Volver**: el programa avisa "Hay cambios sin guardar" y te deja elegir **Salir sin guardar** o **Seguir editando**.

## El comprador

- **Vincular a un cliente ya registrado (opcional)**: elegí a alguien de la lista y sus datos se completan solos.
- Si no elegís ninguno, escribí el **Nombre del comprador** (obligatorio), **Mail** y **Teléfono**. Al guardar se crea automáticamente un cliente nuevo con esos datos, para que quede en las estadísticas y en los informes de clientes.

## Entrega y confidencialidad

- **Entrega**: **Dirección de entrega**, **Ciudad** y **País**. Si elegiste un cliente, se completan con su domicilio, pero los podés cambiar (por ejemplo, si se envía a un depósito o a un tercero).
- **Venta confidencial**: marca informativa de que el precio o el comprador no deben divulgarse. No restringe el acceso dentro del programa.
- **Cláusula de reventa / primera opción de compra**: texto libre.

## Fecha, lugar y asesor

- **Fecha de venta** (o de reserva / de donación / de obsequio): obligatoria.
- **Lugar de venta**: ciudad, feria, galería o plataforma donde se concretó.
- **Asesor de venta**: quién gestionó la operación (es solo un nombre, no está ligado a un usuario). No aparece en las donaciones ni en los obsequios.

## Valor y moneda

- **Moneda**: **ARS**, **USD** o **EUR**.
- **Valor de venta** (o **Valor de reserva**).
- Las **donaciones** y los **obsequios** no tienen valor comercial: no se registra precio.

También, si no es una donación ni un obsequio:

- **Precio de lista**, **Motivo / autorización del descuento** y **Tipo de cambio aplicado**.
- La **Forma de pago** (ver abajo).

Los costos (impresión, enmarcado, embalaje, etc.) no se cargan en la venta sino en cada copia: ver [Copias y estados](cap:copias).

En Recer Studio el artista recibe el valor total: no hay comisión. Las comisiones, el IVA y otros datos comerciales existen en Recer Space. Ver [Recer Space](cap:recer-space).

## Forma de pago

En las ventas y las reservas, el cuadro **Forma de pago** registra cómo se paga. En una venta nueva es obligatorio elegir la forma y el método; en una reserva se puede dejar **Sin definir**.

- **Hay seña**: marcá la casilla si el comprador adelantó dinero, y completá su importe. Se descuenta del total.
- **Forma de pago**: **Al contado** o **En cuotas**.
- **Método de pago**: efectivo, transferencia bancaria, tarjeta de crédito o débito, Mercado Pago / billetera virtual, PayPal, cheque u otro.

**Al contado** se abre un registro por el total, o por lo que falta después de la seña. Con **Agregar otro pago** lo repartís, por ejemplo una parte en efectivo y otra con tarjeta.

**En cuotas** se abre un registro por cada cuota:

1. Escribí la **Cantidad de cuotas**. El saldo se reparte en partes iguales.
2. Elegí el **Primer vencimiento** y la **Frecuencia** (**Mensual**, **Cada 15 días** o **Semanal**): los demás vencimientos se calculan solos.
3. Si cobrás interés, completá **Recargo (%)**. Se suma a las cuotas y no cambia el valor de venta, la comisión ni los reportes.

En cada registro podés cambiar el importe, la moneda, el vencimiento y el método, y anotar un **Comprobante / detalle**. Si alguien paga en una moneda distinta a la de la venta, indicá en **Equivale a** cuánto cancela.

Para registrar un cobro, tocá **Editar venta** en la copia, marcá **Cobrado** en la cuota que corresponda, revisá la **Fecha de cobro** y guardá. El programa calcula lo cobrado, el saldo y el próximo vencimiento, los muestra en la copia y avisa si hay pagos vencidos. El detalle sale también en el comprobante de venta y en el contrato.

> Si cambiás el valor de venta, la seña o la cantidad de cuotas, el saldo se vuelve a repartir entre las cuotas que faltan cobrar. Las que ya cobraste no se tocan. Si los importes no suman el total, aparece un aviso.

## El número de certificado

Cada **venta** recibe automáticamente un **número de certificado** correlativo (1, 2, 3…). Lo ves al editar la venta, en el historial del cliente y como número del **Comprobante de venta**. Las reservas, donaciones y obsequios no reciben número.

## Editar una venta

1. En la copia, tocá **Editar venta** (o **Editar reserva** / **Editar donación** / **Editar obsequio**).
2. Cambiá lo que haga falta y guardá.

El número de certificado no se puede modificar.

## Confirmar una reserva

Cuando la reserva se concreta en venta, tocá **Confirmar venta** en la fila de la copia reservada. La reserva pasa a ser una venta, la copia pasa a **Vendida**, se le asigna su **número de certificado** y la reserva queda anotada como **cumplida** (esto se cuenta en el [Reporte de ventas](cap:reporte-ventas)).

## Anular una venta, reserva, donación u obsequio

1. Tocá **Anular venta** (o **Anular reserva** / **Anular donación** / **Anular obsequio**).
2. El programa pregunta "¿Está seguro que quiere cancelar…?" y "¿En qué estado queda la copia?": **Disponible**, **En stock**, **En exhibición** o **Consignación**.
3. Confirmá con **Sí, anular**.

La copia vuelve al estado que elegiste y queda libre para otra operación.

> Anular **borra** la venta, reserva, donación u obsequio del registro, junto con sus pagos (también los ya cobrados): ya no aparece en el historial del cliente ni en el reporte de ventas. El número de certificado que tenía una venta anulada queda sin uso (no se vuelve a asignar). Si anulás una **reserva**, el programa la cuenta como reserva **caída** en el Reporte de ventas.

## Ver las ventas en conjunto

Para un balance por fechas, artistas o técnicas, usá el [Reporte de ventas](cap:reporte-ventas). Para ver todo lo que compró una persona, la ficha del cliente: [Clientes](cap:clientes).
