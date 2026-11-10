import { and, eq, gte, inArray, ne, sql } from 'drizzle-orm';
import type { H3Event } from 'h3';
import { db } from '../db';
import { comments, orders, users } from '../db/schema';
import {
  getAuthenticatedUserPhone,
  isAdminAuthenticated,
} from './session';
import { toUserDto } from './dto-mappers';
import type { GlobalStatusBarData } from '~/domain/auth.schema';
import { getTehranTodayString } from '~/core/jalali';

export async function resolveGlobalStatusBarData(
  event: H3Event,
): Promise<GlobalStatusBarData> {
  try {
    const isAdmin = isAdminAuthenticated(event);

    if (isAdmin) {
      const tehranToday = getTehranTodayString();
      const [yearStr, monthStr] = tehranToday.split('-');
      const year = parseInt(yearStr || '2026', 10);
      const month = parseInt(monthStr || '1', 10);
      const startOfMonth = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));

      const [pendingOrdersRow, pendingCommentsRow, monthSalesRow] =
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
              total: sql<number>`coalesce(sum(${orders.finalPrice}), 0)::int`,
            })
            .from(orders)
            .where(
              and(
                ne(orders.status, 'cancelled'),
                gte(orders.createdAt, startOfMonth),
              ),
            ),
        ]);

      return {
        type: 'admin',
        data: {
          monthSales: monthSalesRow[0]?.total ?? 0,
          pendingOrdersCount: pendingOrdersRow[0]?.count ?? 0,
          pendingCommentsCount: pendingCommentsRow[0]?.count ?? 0,
        },
      };
    }

    const userPhone = getAuthenticatedUserPhone(event);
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
  } catch {
    return { type: 'none' };
  }
}
