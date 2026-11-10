export default defineEventHandler(async (event) => {
  requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const ordersList = await getOrdersWithItems();

  return {
    orders: ordersList,
  };
});
