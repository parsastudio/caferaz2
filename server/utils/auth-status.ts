import { and, eq, gte, inArray, ne, sql } from 'drizzle-orm';
import type { H3Event } from 'h3';

export interface StatusResolveOptions {
  forceAdmin?: boolean;
  forceUserPhone?: string;
  ignoreAdmin?: boolean;
  ignoreUser?: boolean;
}

export async function resolveGlobalStatusBarData(
  event: H3Event,
  options: StatusResolveOptions = {},
): Promise<GlobalStatusBarData> {
  try {
    const isAdmin = options.forceAdmin
      ? true
      : options.ignoreAdmin
        ? false
        : await isAdminAuthenticated(event);

    const userPhone = options.forceUserPhone
      ? normalizePhone(options.forceUserPhone)
      : options.ignoreUser
        ? null
        : getAuthenticatedUserPhone(event);

    if (isAdmin) {
      const startOfMonth = getCurrentJalaliMonthStartDate();

      const [pendingOrdersRow, pendingCommentsRow, monthSalesRow, activeCustomerRow] =
        await Promise.all([
          db
            .select({ count: sql<number>`count(*)::int` })
            .from(orders)
            .where(eq(orders.status, 'unreviewed')),
          db
            .select({ count: sql<number>`count(*)::int` })
            .from(comments)
            .where(eq(comments.status, 'pending')),
          db
            .select({
              total: sql<string>`coalesce(sum(greatest(${orders.finalPrice} - ${orders.shippingFee}, 0)), 0)::bigint`,
            })
            .from(orders)
            .where(
              and(
                ne(orders.status, 'cancelled'),
                gte(orders.createdAt, startOfMonth),
              ),
            ),
          userPhone
            ? db.select().from(users).where(eq(users.phone, userPhone)).limit(1)
            : Promise.resolve([]),
        ]);

      return {
        type: 'admin',
        data: {
          monthSales: Number(monthSalesRow[0]?.total ?? 0),
          pendingOrdersCount: pendingOrdersRow[0]?.count ?? 0,
          pendingCommentsCount: pendingCommentsRow[0]?.count ?? 0,
          activeCustomer: activeCustomerRow[0]
            ? toUserDto(activeCustomerRow[0])
            : null,
        },
      };
    }

    if (userPhone) {
      const [userRow] = await db
        .select()
        .from(users)
        .where(eq(users.phone, userPhone))
        .limit(1);

      if (userRow) {
        const [pendingUserOrders] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(orders)
          .where(
            and(
              eq(orders.customerPhone, userRow.phone),
              inArray(orders.status, ['unreviewed', 'pending']),
            ),
          );

        return {
          type: 'user',
          data: {
            user: toUserDto(userRow),
            pendingUserOrdersCount: pendingUserOrders?.count ?? 0,
          },
        };
      }
    }

    return { type: 'none' };
  } catch (err) {
    console.error('[AUTH] resolveGlobalStatusBarData failed:', err);
    return { type: 'none' };
  }
}
