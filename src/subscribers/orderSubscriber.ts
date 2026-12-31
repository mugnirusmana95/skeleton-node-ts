import { EntitySubscriberInterface, EventSubscriber, InsertEvent } from 'typeorm'
import { Order } from '~/entities/orderEntity'
import { getDatePrefix, randomCode } from '~/helpers/orderNumberHelper'

@EventSubscriber()
export class OrderSubscriber implements EntitySubscriberInterface<Order> {
  listenTo() {
    return Order
  }

  async beforeInsert(event: InsertEvent<Order>) {
    if (event.entity.orderNumber) return

    const prefix = getDatePrefix()

    await event.manager.query(
      `SELECT pg_advisory_xact_lock(hashtext($1))`,
      [`orderNumber:${prefix}`]
    )

    const [row] = await event.manager.query(
      `SELECT COALESCE(MAX(CAST(SUBSTRING(SPLIT_PART("orderNumber", '/', 2) FROM 9) AS int)), 0) AS "last"
          FROM "sales"."orders"
        WHERE "orderNumber" LIKE $1`,
      [`${prefix}%`]
    )

    const next = Number(row.last) + 1
    event.entity.orderNumber = `${prefix}${String(next).padStart(4, '0')}/${randomCode(4)}`
  }
}