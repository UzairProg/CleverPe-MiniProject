import { useEffect, useMemo, useState } from 'react';
import { Check, Download, Eye, Pencil, Trash2, X } from 'lucide-react';
import Button from '../components/common/Button';
import DataTable from '../components/common/DataTable';
import FilterDropdown from '../components/common/FilterDropdown';
import Pagination from '../components/common/Pagination';
import SearchBar from '../components/common/SearchBar';
import { deleteOrder, getOrders, updateOrder } from '../services/orderService';
import dashboardDemoData from '../data/dashboardDemoData';
import './Orders.css';

const SHOW_DEMO_ORDERS = import.meta.env.VITE_SHOW_DEMO_ORDERS !== 'false';
const PAGE_SIZE = 10;
const ORDER_STATUSES = ['Placed', 'Confirmed', 'Delivered', 'Cancelled', 'Refunded'];
const PAYMENT_METHODS = ['UPI', 'Card', 'COD', 'Netbanking'];

const demoOrders = dashboardDemoData.recentOrders.map((order, index) => ({
  ...order,
  paymentMethod: ['UPI', 'Card', 'COD', 'Netbanking', 'UPI'][index],
  customerEmail: `customer${index + 1}@example.com`,
  customerPhone: '+91 98201 45112',
  customerCity: 'Mumbai',
  merchantCategory: 'Grocery',
  items: [
    { name: 'Organic Apples (1 kg)', quantity: 2, price: 240 },
    { name: 'Almonds (250 g)', quantity: 1, price: 360 },
    { name: 'Cold-Pressed Groundnut Oil (1 L)', quantity: 1, price: 280 },
  ],
}));

function formatCurrency(value) {
  const amount = Number(String(value ?? 0).replace(/[^\d.-]/g, '')) || 0;
  return `₹${amount.toLocaleString('en-IN')}`;
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatOrder(order, index, isDemo = false) {
  return {
    ...order,
    id: String(order._id ?? order.id ?? `order-${index}`),
    orderNumber: String(order.orderNumber ?? order.id ?? order._id ?? `Order ${index + 1}`),
    customerName:
      order.customerName ??
      order.customer?.name ??
      (typeof order.customer === 'string' ? order.customer : 'Unknown customer'),
    customerEmail: order.customerEmail ?? order.customer?.email ?? '',
    customerPhone: order.customerPhone ?? order.customer?.phone ?? '',
    customerCity: order.customerCity ?? order.customer?.city ?? '',
    merchantName:
      order.merchantName ??
      order.merchant?.businessName ??
      order.merchant?.name ??
      (typeof order.merchant === 'string' ? order.merchant : 'Unknown merchant'),
    merchantCategory: order.merchantCategory ?? order.merchant?.businessType ?? '',
    amount: Number(String(order.totalAmount ?? order.amount ?? 0).replace(/[^\d.-]/g, '')) || 0,
    paymentMethod:
      order.paymentMethod ??
      (typeof order.payment === 'string' ? order.payment : order.payment?.method) ??
      '—',
    status: String(order.status ?? 'Placed'),
    date: order.createdAt ?? order.date ?? '',
    items: Array.isArray(order.items)
      ? order.items
      : Array.isArray(order.orderItems)
        ? order.orderItems
        : [],
    isDemo,
  };
}

function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [usingDemoOrders, setUsingDemoOrders] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [merchantFilter, setMerchantFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);
  const [viewingOrder, setViewingOrder] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);
  const [editStatus, setEditStatus] = useState('');
  const [editPayment, setEditPayment] = useState('');
  const [editError, setEditError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingOrder, setDeletingOrder] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
    const [deletedOrder, setDeletedOrder] = useState(null);

  useEffect(() => {
    async function loadOrders() {
      try {
        const response = await getOrders();
        const result = response?.success ? response.data : response;
        const rows = Array.isArray(result)
          ? result
          : (result?.orders ??
            result?.results ??
            result?.data?.orders ??
            result?.data?.results ??
            result?.data ??
            []);
        if (!Array.isArray(rows)) throw new Error('Invalid orders response from server.');
        setOrders(rows.map((order, index) => formatOrder(order, index)));
      } catch (loadError) {
        console.error('Load orders error:', loadError);
        if (SHOW_DEMO_ORDERS) {
          setOrders(demoOrders.map((order, index) => formatOrder(order, index, true)));
          setUsingDemoOrders(true);
        } else {
          setError(loadError.response?.data?.message || 'Unable to load orders.');
        }
      } finally {
        setLoading(false);
      }
    }

    loadOrders();
  }, []);

  const merchants = [...new Set(orders.map((order) => order.merchantName))].sort();
  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    const cutoff = new Date();
    if (dateFilter) cutoff.setDate(cutoff.getDate() - Number(dateFilter));

    return orders.filter((order) => {
      const matchesSearch =
        !query ||
        [order.orderNumber, order.customerName, order.merchantName].some((value) =>
          String(value).toLowerCase().includes(query)
        );
      const orderDate = new Date(order.date);
      const matchesDate =
        !dateFilter || (!Number.isNaN(orderDate.getTime()) && orderDate >= cutoff);
      return (
        matchesSearch &&
        (!statusFilter || order.status === statusFilter) &&
        (!merchantFilter || order.merchantName === merchantFilter) &&
        matchesDate
      );
    });
  }, [orders, search, statusFilter, merchantFilter, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const pageOrders = filteredOrders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage((current) => Math.min(current, totalPages));
  }, [totalPages]);

  function openEdit(order) {
    setEditingOrder(order);
    setEditStatus(order.status);
    setEditPayment(order.paymentMethod);
    setEditError('');
  }

  async function saveOrder(event) {
    event.preventDefault();
    if (!editingOrder) return;

    setSaving(true);
    try {
      const changes = { status: editStatus, paymentMethod: editPayment };
      if (!editingOrder.isDemo) await updateOrder(editingOrder.id, changes);
      setOrders((current) =>
        current.map((order) => (order.id === editingOrder.id ? { ...order, ...changes } : order))
      );
      setEditingOrder(null);
    } catch (saveError) {
      console.error('Update order error:', saveError);
      setEditError(saveError.response?.data?.message || 'Unable to update order.');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deletingOrder) return;

    setDeleting(true);
    try {
      if (!deletingOrder.isDemo) await deleteOrder(deletingOrder.id);
            setOrders((current) => current.filter((order) => order.id !== deletingOrder.id));
      setDeletedOrder(deletingOrder);
      setDeletingOrder(null);
    } catch (removeError) {
      console.error('Delete order error:', removeError);
      setDeleteError(removeError.response?.data?.message || 'Unable to delete order.');
    } finally {
      setDeleting(false);
    }
  }

  function exportCsv() {
    const headings = [
      'Order Number',
      'Customer',
      'Merchant',
      'Amount',
      'Payment Method',
      'Status',
      'Order Date',
    ];
    const rows = filteredOrders.map((order) => [
      order.orderNumber,
      order.customerName,
      order.merchantName,
      order.amount,
      order.paymentMethod,
      order.status,
      formatDate(order.date),
    ]);
    const csv = [headings, ...rows]
      .map((row) => row.map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'orders.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="orders-page">
      <header className="orders-header">
        <div>
          <h1>Orders</h1>
          <p>View and manage all customer orders.</p>
        </div>
      </header>

      {usingDemoOrders && (
        <p className="orders-notice">Showing sample orders while the order API is unavailable.</p>
      )}
      {error && (
        <p className="orders-error" role="alert">
          {error}
        </p>
      )}

      <section className="orders-list">
        <div className="orders-toolbar">
          <SearchBar
            className="orders-search"
            placeholder="Search order number..."
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
          <FilterDropdown
            ariaLabel="Filter by order status"
            value={statusFilter}
            placeholder="Order Status"
            options={ORDER_STATUSES}
            onChange={(value) => {
              setStatusFilter(value);
              setPage(1);
            }}
          />
          <FilterDropdown
            ariaLabel="Filter by merchant"
            value={merchantFilter}
            placeholder="Merchant"
            options={merchants}
            onChange={(value) => {
              setMerchantFilter(value);
              setPage(1);
            }}
          />
          <FilterDropdown
            ariaLabel="Filter by date range"
            value={dateFilter}
            placeholder="Date Range"
            options={[
              { value: '30', label: 'Last 30 Days' },
              { value: '90', label: 'Last 90 Days' },
            ]}
            onChange={(value) => {
              setDateFilter(value);
              setPage(1);
            }}
          />
          <Button className="orders-export" onClick={exportCsv}>
            <Download size={15} /> Export CSV
          </Button>
        </div>

        <DataTable
          wrapperClassName="orders-table-wrap"
          tableClassName="orders-table"
          loading={loading}
          loadingMessage="Loading orders..."
          emptyMessage="No orders match your filters."
          emptyClassName="orders-empty"
          columns={[
            { header: 'Order Number' },
            { header: 'Customer Name' },
            { header: 'Merchant Name' },
            { header: 'Amount' },
            { header: 'Payment Method' },
            { header: 'Order Status' },
            { header: 'Order Date' },
            { header: 'Actions', headerClassName: 'orders-actions-heading' },
          ]}
          rows={pageOrders}
          rowKey={(order) => order.id}
          renderRow={(order) => (
            <>
              <td className="orders-number">{order.orderNumber}</td>
              <td>{order.customerName}</td>
              <td>{order.merchantName}</td>
              <td className="orders-amount">{formatCurrency(order.amount)}</td>
              <td><span className="orders-payment">{order.paymentMethod}</span></td>
              <td>
                <span className={`orders-status ${order.status.toLowerCase()}`}>
                  {order.status}
                </span>
              </td>
              <td>{formatDate(order.date)}</td>
              <td className="orders-actions-cell">
                <div className="orders-actions">
                  <Button ariaLabel={`View ${order.orderNumber}`} title="View" onClick={() => setViewingOrder(order)}>
                    <Eye size={14} />
                  </Button>
                  <Button ariaLabel={`Edit ${order.orderNumber}`} title="Edit" onClick={() => openEdit(order)}>
                    <Pencil size={14} />
                  </Button>
                  <Button
                    className="orders-delete-icon"
                    ariaLabel={`Delete ${order.orderNumber}`}
                    title="Delete"
                    onClick={() => {
                      setDeletingOrder(order);
                      setDeleteError('');
                    }}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </td>
            </>
          )}
        />

        <Pagination
          className="orders-pagination"
          buttonsClassName=""
          currentPageClassName=""
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          summary={`Showing ${filteredOrders.length ? (page - 1) * PAGE_SIZE + 1 : 0}-${Math.min(page * PAGE_SIZE, filteredOrders.length)} of ${filteredOrders.length} orders`}
        />
      </section>

      {viewingOrder && (
        <div className="orders-overlay" onClick={() => setViewingOrder(null)}>
          <section
            className="orders-dialog orders-details"
            role="dialog"
            aria-modal="true"
            aria-labelledby="orders-details-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="orders-dialog-header">
              <div>
                <h2 id="orders-details-title">Order Details</h2>
                <span className="orders-number">{viewingOrder.orderNumber}</span>
                <span className={`orders-status ${viewingOrder.status.toLowerCase()}`}>
                  {viewingOrder.status}
                </span>
              </div>
              <button type="button" aria-label="Close" onClick={() => setViewingOrder(null)}>
                <X size={17} />
              </button>
            </header>
            <div className="orders-info-grid">
              <section>
                <h3>Order Information</h3>
                <p>
                  <span>Order Number</span>
                  <strong>{viewingOrder.orderNumber}</strong>
                </p>
                <p>
                  <span>Order Date</span>
                  <strong>{formatDate(viewingOrder.date)}</strong>
                </p>
                <p>
                  <span>Order Status</span>
                  <strong>{viewingOrder.status}</strong>
                </p>
              </section>
              <section>
                <h3>Customer Details</h3>
                <p>
                  <span>Customer Name</span>
                  <strong>{viewingOrder.customerName}</strong>
                </p>
                <p>
                  <span>Email</span>
                  <strong>{viewingOrder.customerEmail || '—'}</strong>
                </p>
                <p>
                  <span>Phone</span>
                  <strong>{viewingOrder.customerPhone || '—'}</strong>
                </p>
              </section>
              <section>
                <h3>Merchant Details</h3>
                <p>
                  <span>Business Name</span>
                  <strong>{viewingOrder.merchantName}</strong>
                </p>
                <p>
                  <span>Category</span>
                  <strong>{viewingOrder.merchantCategory || '—'}</strong>
                </p>
              </section>
            </div>
            <section className="orders-items">
              <h3>
                Order Items <span>{viewingOrder.items.length} Items</span>
              </h3>
              {viewingOrder.items.length ? (
                viewingOrder.items.map((item, index) => (
                  <div className="orders-item-row" key={item._id ?? item.id ?? index}>
                    <span>
                      {item.name ?? item.productName ?? item.product?.name ?? 'Order item'}
                    </span>
                    <span>{item.quantity ?? 1}</span>
                    <span>{formatCurrency(item.price ?? item.unitPrice)}</span>
                    <strong>
                      {formatCurrency((item.price ?? item.unitPrice ?? 0) * (item.quantity ?? 1))}
                    </strong>
                  </div>
                ))
              ) : (
                <p className="orders-no-items">No item details available.</p>
              )}
            </section>
            <footer className="orders-payment-details">
              <strong>Payment Details</strong>
              <span>
                Payment Method <b>{viewingOrder.paymentMethod}</b>
              </span>
              <span>
                Total Amount <b>{formatCurrency(viewingOrder.amount)}</b>
              </span>
            </footer>
          </section>
        </div>
      )}

      {editingOrder && (
        <div className="orders-overlay" onClick={() => !saving && setEditingOrder(null)}>
          <section
            className="orders-dialog orders-edit-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="orders-edit-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="orders-dialog-header">
              <div>
                <h2 id="orders-edit-title">Edit Order</h2>
                <p>{editingOrder.orderNumber}</p>
              </div>
              <button
                type="button"
                aria-label="Close"
                disabled={saving}
                onClick={() => setEditingOrder(null)}
              >
                <X size={17} />
              </button>
            </header>
            <form onSubmit={saveOrder}>
              <label>
                Order Status
                <select value={editStatus} onChange={(event) => setEditStatus(event.target.value)}>
                  {ORDER_STATUSES.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              </label>
              <label>
                Payment Method
                <select
                  value={editPayment}
                  onChange={(event) => setEditPayment(event.target.value)}
                >
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method}>{method}</option>
                  ))}
                  {!PAYMENT_METHODS.includes(editPayment) && <option>{editPayment}</option>}
                </select>
              </label>
              {editError && (
                <p className="orders-error" role="alert">
                  {editError}
                </p>
              )}
              <footer className="orders-dialog-actions">
                <button
                  type="button"
                  className="orders-cancel"
                  disabled={saving}
                  onClick={() => setEditingOrder(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="orders-save" disabled={saving}>
                  {saving ? 'Saving...' : 'Update Order'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {deletingOrder && (
        <div className="orders-overlay" onClick={() => !deleting && setDeletingOrder(null)}>
          <section
            className="orders-dialog orders-delete-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="orders-delete-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="orders-delete-modal-icon">
              <Trash2 size={18} />
            </div>
            <h2 id="orders-delete-title">Delete Order?</h2>
            <p>
              Are you sure you want to delete <strong>{deletingOrder.orderNumber}</strong>? This
              action cannot be undone.
            </p>
            {deleteError && (
              <p className="orders-error" role="alert">
                {deleteError}
              </p>
            )}
            <footer className="orders-dialog-actions">
              <button
                type="button"
                className="orders-cancel"
                disabled={deleting}
                onClick={() => setDeletingOrder(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="orders-confirm-delete"
                disabled={deleting}
                onClick={confirmDelete}
              >
                {deleting ? 'Deleting...' : 'Delete Order'}
              </button>
            </footer>
          </section>
        </div>
      )}
          {deletedOrder && (
        <div className="orders-overlay" onClick={() => setDeletedOrder(null)}>
          <section
            className="orders-dialog orders-success-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="orders-success-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="orders-success-icon">
              <Check size={20} />
            </div>
            <h2 id="orders-success-title">Order Deleted Successfully!</h2>
            <p>
              Order <strong>{deletedOrder.orderNumber}</strong> has been permanently removed from
              the platform.
            </p>
            <button type="button" className="orders-back" onClick={() => setDeletedOrder(null)}>
              Back to Orders
            </button>
          </section>
        </div>
      )}
      </div>
  );
}

export default Orders;
