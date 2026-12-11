function RecentOrders({ data = [], loading = false }) {
  return (
    <div className="table-wrapper">
      <table className="recent-orders-table">
        <thead>
          <tr>
            <th>Order ID</th>
            <th>Customer</th>
            <th>Merchant</th>
            <th>Date</th>
            <th>Amount</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {data.map((order, index) => {
            const id = order.orderNumber ?? order.id ?? order._id ?? `order-${index}`;
            const amount =
              Number(
                String(order.totalAmount ?? order.amount ?? 0).replace(/[^\d.-]/g, '')
              ) || 0;
            const status = order.status ?? 'Unknown';

            return (
              <tr key={id}>
                <td className="order-id">{id}</td>
                <td>{order.customerName ?? order.customer?.name ?? order.customer ?? '-'}</td>
                <td>
                  {order.merchantName ?? order.merchant?.businessName ?? order.merchant ?? '-'}
                </td>
                <td>
                  {order.createdAt
                    ? new Date(order.createdAt).toLocaleDateString('en-IN')
                    : order.date ?? '-'}
                </td>
                <td className="order-amount">₹{amount.toLocaleString('en-IN')}</td>
                <td>
                  <span className={`order-status ${String(status).toLowerCase()}`}>{status}</span>
                </td>
              </tr>
            );
          })}
          {loading && (
            <tr>
              <td colSpan="6" className="empty-message">
                Loading recent orders...
              </td>
            </tr>
          )}
          {!loading && data.length === 0 && (
            <tr>
              <td colSpan="6" className="empty-message">
                No recent orders found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default RecentOrders;
