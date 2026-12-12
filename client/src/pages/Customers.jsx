import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Download,
  Pencil,
  ShoppingBag,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Button from '../components/common/Button';
import DataTable from '../components/common/DataTable';
import FilterDropdown from '../components/common/FilterDropdown';
import Modal from '../components/common/Modal';
import Pagination from '../components/common/Pagination';
import SearchBar from '../components/common/SearchBar';
import StatCard from '../components/common/StatCard';
import customerDemoData, { customerDemoSummary } from '../data/customerDemoData';
import {
  deleteCustomer,
  exportCustomers,
  getCustomerOrders,
  getCustomers,
  updateCustomer,
} from '../services/customerService';
import { useSuccessModal } from '../context/SuccessModalContext';
import './Customers.css';

const SHOW_DEMO_CUSTOMERS = import.meta.env.VITE_SHOW_DEMO_CUSTOMERS !== 'false';
const PAGE_SIZE = 10;

const toNumber = (value) => Number(String(value ?? 0).replace(/[^\d.-]/g, '')) || 0;
const currency = (value) => `₹${toNumber(value).toLocaleString('en-IN')}`;
const dateLabel = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

function Customers() {
  const showSuccess = useSuccessModal();
  const [customers, setCustomers] = useState(SHOW_DEMO_CUSTOMERS ? customerDemoData : []);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const [joinedRange, setJoinedRange] = useState('all');
  const [sortBy, setSortBy] = useState('spent');
  const [page, setPage] = useState(1);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '', city: '' });
  const [editError, setEditError] = useState('');
  const [savingCustomer, setSavingCustomer] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deletingCustomer, setDeletingCustomer] = useState(false);
  const [customerOrders, setCustomerOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await getCustomers();
      const result = response?.success ? response.data : response;
      const rows = Array.isArray(result)
        ? result
        : result?.customers ?? result?.results ?? result?.data?.customers ?? result?.data;

      if (!Array.isArray(rows)) throw new Error('Invalid customer response from server.');

      const liveCustomers = rows.map((customer, index) => ({
        id: String(customer._id ?? customer.id ?? `customer-${index}`),
        name: String(customer.name ?? customer.fullName ?? customer.customerName ?? 'Unnamed customer'),
        email: String(customer.email ?? ''),
        phone: String(customer.phone ?? customer.phoneNumber ?? ''),
        city: String(customer.city ?? ''),
        joinedDate: customer.joinedDate ?? customer.createdAt ?? '',
        totalOrders: toNumber(customer.totalOrders ?? customer.orderCount),
        totalSpent: toNumber(customer.totalSpent ?? customer.totalAmount),
        isDemo: false,
      }));

      setCustomers([...(SHOW_DEMO_CUSTOMERS ? customerDemoData : []), ...liveCustomers]);
      setSummary(result?.summary ?? result?.stats ?? null);
    } catch (fetchError) {
      console.error('Fetch customers error:', fetchError);
      setError(fetchError.response?.data?.message || 'Unable to load customers.');
      setCustomers(SHOW_DEMO_CUSTOMERS ? customerDemoData : []);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const cities = [...new Set(customers.map((customer) => customer.city).filter(Boolean))].sort();

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();
    const cutoff = new Date();
    if (joinedRange !== 'all') cutoff.setDate(cutoff.getDate() - Number(joinedRange));

    return customers
      .filter((customer) => {
        const matchesQuery =
          !query ||
          [customer.name, customer.email, customer.phone].some((value) =>
            value.toLowerCase().includes(query)
          );
        const joined = new Date(customer.joinedDate);
        const matchesDate =
          joinedRange === 'all' || (!Number.isNaN(joined.getTime()) && joined >= cutoff);
        return matchesQuery && (!city || customer.city === city) && matchesDate;
      })
      .sort((a, b) => {
        if (sortBy === 'orders') return b.totalOrders - a.totalOrders;
        if (sortBy === 'joined') return new Date(b.joinedDate) - new Date(a.joinedDate);
        return b.totalSpent - a.totalSpent;
      });
  }, [customers, search, city, joinedRange, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / PAGE_SIZE));
  const visibleCustomers = filteredCustomers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totals =
    summary ??
    (SHOW_DEMO_CUSTOMERS && error
      ? customerDemoSummary
      : {
          totalCustomers: customers.length,
          totalOrders: customers.reduce((sum, customer) => sum + customer.totalOrders, 0),
          totalSpent: customers.reduce((sum, customer) => sum + customer.totalSpent, 0),
        });

  useEffect(() => {
    setPage((current) => Math.min(current, totalPages));
  }, [totalPages]);

  const openEditCustomer = (customer) => {
    setEditingCustomer(customer);
    setEditForm({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      city: customer.city,
    });
    setEditError('');
  };

  const saveCustomer = async (event) => {
    event.preventDefault();
    if (!editingCustomer) return;

    const updatedCustomer = {
      name: editForm.name.trim(),
      email: editForm.email.trim(),
      phone: editForm.phone.trim(),
      city: editForm.city.trim(),
    };
    if (
      updatedCustomer.name === editingCustomer.name &&
      updatedCustomer.email === editingCustomer.email &&
      updatedCustomer.phone === editingCustomer.phone &&
      updatedCustomer.city === editingCustomer.city
    ) {
      setEditingCustomer(null);
      return;
    }

    setSavingCustomer(true);
    try {
      if (!editingCustomer.isDemo) {
        await updateCustomer(editingCustomer.id, updatedCustomer);
      }
      setCustomers((previous) =>
        previous.map((item) =>
          item.id === editingCustomer.id ? { ...item, ...updatedCustomer } : item
        )
      );
      setEditingCustomer(null);
      showSuccess({
        title: 'Customer Updated Successfully!',
        message: 'The customer details have been saved and updated.',
        buttonLabel: 'Back to Customers',
      });
    } catch (editError) {
      console.error('Update customer error:', editError);
      setEditError(editError.response?.data?.message || 'Unable to update customer.');
    } finally {
      setSavingCustomer(false);
    }
  };

  const confirmRemoveCustomer = async () => {
    if (!customerToDelete) return;
    setDeletingCustomer(true);
    try {
      if (!customerToDelete.isDemo) await deleteCustomer(customerToDelete.id);
      setCustomers((previous) =>
        previous.filter((item) => item.id !== customerToDelete.id)
      );
      setCustomerToDelete(null);
      showSuccess({
        title: 'Customer Deleted Successfully!',
        message: 'The customer has been deleted.',
        buttonLabel: 'Back to Customers',
      });
    } catch (deleteError) {
      console.error('Delete customer error:', deleteError);
      setDeleteError(deleteError.response?.data?.message || 'Unable to delete customer.');
    } finally {
      setDeletingCustomer(false);
    }
  };

  const showOrderHistory = async (customer) => {
    setSelectedCustomer(customer);
    setCustomerOrders([]);
    setHistoryError('');
    if (customer.isDemo) {
      setCustomerOrders(customer.orders ?? []);
      return;
    }

    setOrdersLoading(true);
    try {
      const response = await getCustomerOrders(customer.id);
      const result = response?.success ? response.data : response;
      const orders = Array.isArray(result) ? result : result?.orders ?? result?.data ?? [];
      if (!Array.isArray(orders)) throw new Error('Invalid customer order response.');
      setCustomerOrders(orders);
    } catch (fetchError) {
      console.error('Fetch customer order history error:', fetchError);
      setCustomerOrders([]);
      setHistoryError(fetchError.response?.data?.message || 'Unable to load purchase history.');
    } finally {
      setOrdersLoading(false);
    }
  };

  const exportCsv = async () => {
    try {
      if (!SHOW_DEMO_CUSTOMERS) {
        await exportCustomers({ search, city, joinedRange, sortBy });
        return;
      }

      const headings = ['Customer', 'Email', 'Phone', 'City', 'Joined Date', 'Total Orders', 'Total Spent'];
      const rows = filteredCustomers.map((customer) => [
        customer.name,
        customer.email,
        customer.phone,
        customer.city,
        dateLabel(customer.joinedDate),
        customer.totalOrders,
        customer.totalSpent,
      ]);
      const csv = [headings, ...rows]
        .map((row) => row.map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`).join(','))
        .join('\r\n');
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'customers.csv';
      link.click();
      URL.revokeObjectURL(url);
    } catch (exportError) {
      console.error('Export customers error:', exportError);
      setError(exportError.response?.data?.message || 'Unable to export customers.');
    }
  };

  return (
    <div className="customers-page">
      <header className="customers-header">
        <div>
          <h1>Customers</h1>
          <p>Manage customers and view their information and purchase history.</p>
        </div>
        <Button className="customers-export-btn" onClick={exportCsv}>
          <Download size={15} /> Export CSV
        </Button>
      </header>

      {SHOW_DEMO_CUSTOMERS && (
        <p className="customers-notice">
          {error
            ? 'Showing sample records while the customer API is unavailable.'
            : 'Sample customer records are enabled for preview.'}
        </p>
      )}
      {error && (
        <div className="customers-error" role="alert">
          {error} <button type="button" onClick={fetchCustomers}>Retry</button>
        </div>
      )}

      <section className="customers-stats">
        <StatCard
          className="customers-stat-card"
          icon={<Users size={17} />}
          label="Total Customers"
          value={toNumber(totals.totalCustomers ?? customers.length).toLocaleString('en-IN')}
        />
        <StatCard
          className="customers-stat-card"
          icon={<ShoppingBag size={17} />}
          label="Total Orders"
          value={toNumber(totals.totalOrders).toLocaleString('en-IN')}
        />
        <StatCard
          className="customers-stat-card"
          icon={<Wallet size={17} />}
          label="Total Customer Spending"
          value={currency(totals.totalSpent ?? totals.totalCustomerSpending)}
        />
      </section>

      <section className="customers-directory">
        <div className="customers-toolbar">
          <SearchBar
            className="customers-search"
            placeholder="Search by customer name or phone number..."
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
          <FilterDropdown
            className=""
            ariaLabel="Filter by city"
            placeholder="City"
            value={city}
            options={cities}
            onChange={(value) => {
              setCity(value);
              setPage(1);
            }}
          />
          <FilterDropdown
            ariaLabel="Filter by joined date"
            placeholder="Joined Date"
            value={joinedRange}
            options={[
              { value: 'all', label: 'Joined Date: All' },
              { value: '30', label: 'Joined: Last 30 Days' },
              { value: '90', label: 'Joined: Last 90 Days' },
              { value: '365', label: 'Joined: Last Year' },
            ]}
            onChange={(value) => {
              setJoinedRange(value);
              setPage(1);
            }}
          />
          <FilterDropdown
            ariaLabel="Sort customers"
            placeholder="Sort"
            value={sortBy}
            options={[
              { value: 'spent', label: 'Sort: Highest Spent' },
              { value: 'orders', label: 'Sort: Most Orders' },
              { value: 'joined', label: 'Sort: Newest Joined' },
            ]}
            onChange={(value) => {
              setSortBy(value);
              setPage(1);
            }}
          />
        </div>

        <DataTable
          wrapperClassName="customers-table-wrap"
          tableClassName="customers-table"
          loading={loading}
          loadingMessage="Loading customers..."
          emptyMessage="No customers match your filters."
          emptyClassName="customers-empty"
          columns={[
            { header: 'Customer' },
            { header: 'Email' },
            { header: 'Phone' },
            { header: 'City' },
            { header: 'Joined Date' },
            { header: 'Total Orders' },
            { header: 'Total Spent' },
            { header: 'Actions' },
          ]}
          rows={visibleCustomers}
          rowKey={(customer) => customer.id}
          renderRow={(customer) => (
            <>
              <td>
                <Button className="customer-name-button" onClick={() => showOrderHistory(customer)}>
                  <span className="customer-avatar">
                    {customer.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}
                  </span>
                  {customer.name}
                </Button>
              </td>
              <td>{customer.email || '—'}</td>
              <td>{customer.phone || '—'}</td>
              <td>{customer.city || '—'}</td>
              <td>{dateLabel(customer.joinedDate)}</td>
              <td className="customers-number">{customer.totalOrders}</td>
              <td className="customers-spent">{currency(customer.totalSpent)}</td>
              <td>
                <div className="customers-actions">
                  <Button className="customer-action-edit" title="Edit" ariaLabel={`Edit ${customer.name}`} onClick={() => openEditCustomer(customer)}>
                    <Pencil size={14} />
                  </Button>
                  <Button className="customer-action-delete" title="Delete" ariaLabel={`Delete ${customer.name}`} onClick={() => {
                    setCustomerToDelete(customer);
                    setDeleteError('');
                  }}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              </td>
            </>
          )}
        />

        <Pagination
          className="customers-pagination"
          buttonsClassName="customers-page-buttons"
          currentPageClassName="current"
          currentPageAsButton
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          summary={`Showing ${filteredCustomers.length ? (page - 1) * PAGE_SIZE + 1 : 0}-${Math.min(page * PAGE_SIZE, filteredCustomers.length)} of ${filteredCustomers.length.toLocaleString('en-IN')} customers`}
        />
      </section>

      {selectedCustomer && (
        <div className="customers-modal-overlay" onClick={() => setSelectedCustomer(null)}>
          <section className="customers-modal" role="dialog" aria-modal="true" aria-labelledby="customer-history-title" onClick={(event) => event.stopPropagation()}>
            <header className="customers-modal-header">
              <div><h2 id="customer-history-title">Purchase History</h2><p>{selectedCustomer.name}</p></div>
              <button type="button" className="customers-modal-close" aria-label="Close" onClick={() => setSelectedCustomer(null)}><X size={18} /></button>
            </header>
            {ordersLoading ? (
              <p className="customers-history-empty">Loading orders...</p>
            ) : historyError ? (
              <p className="customers-history-error">{historyError}</p>
            ) : customerOrders.length ? (
              <div className="customers-history-list">
                {customerOrders.map((order, index) => (
                  <div className="customers-history-row" key={order._id ?? order.id ?? index}>
                    <span>{order.orderNumber ?? order.id ?? `Order ${index + 1}`}</span>
                    <span>{dateLabel(order.date ?? order.createdAt)}</span>
                    <strong>{currency(order.totalAmount ?? order.amount)}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <p className="customers-history-empty">No purchase history found.</p>
            )}
          </section>
        </div>
      )}

      {editingCustomer && (
        <div
          className="customers-modal-overlay"
          onClick={() => !savingCustomer && setEditingCustomer(null)}
        >
          <section
            className="customers-edit-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-edit-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="customers-edit-header">
              <div>
                <h2 id="customer-edit-title">Edit Customer</h2>
                <p>Update customer information.</p>
              </div>
              <button
                type="button"
                className="customers-modal-close"
                aria-label="Close"
                disabled={savingCustomer}
                onClick={() => setEditingCustomer(null)}
              >
                <X size={18} />
              </button>
            </header>
            <form className="customers-edit-form" onSubmit={saveCustomer}>
              <label>
                <span>Full Name</span>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(event) => setEditForm({ ...editForm, name: event.target.value })}
                  autoComplete="name"
                  required
                />
              </label>
              <label>
                <span>Email Address</span>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(event) => setEditForm({ ...editForm, email: event.target.value })}
                  autoComplete="email"
                  required
                />
              </label>
              <label>
                <span>Phone Number</span>
                <input
                  type="tel"
                  value={editForm.phone}
                  onChange={(event) => setEditForm({ ...editForm, phone: event.target.value })}
                  autoComplete="tel"
                  required
                />
              </label>
              <label>
                <span>City</span>
                <input
                  type="text"
                  value={editForm.city}
                  onChange={(event) => setEditForm({ ...editForm, city: event.target.value })}
                  autoComplete="address-level2"
                  required
                />
              </label>
              {editError && <p className="customers-dialog-error" role="alert">{editError}</p>}
              <footer className="customers-dialog-actions">
                <button
                  type="button"
                  className="customers-dialog-cancel"
                  disabled={savingCustomer}
                  onClick={() => setEditingCustomer(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="customers-dialog-submit" disabled={savingCustomer}>
                  {savingCustomer ? 'Saving...' : 'Update Customer'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {customerToDelete && (
        <div
          className="customers-modal-overlay"
          onClick={() => !deletingCustomer && setCustomerToDelete(null)}
        >
          <section
            className="customers-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-delete-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="customers-delete-icon"><Trash2 size={18} /></div>
            <h2 id="customer-delete-title">Delete Customer?</h2>
            <p>Are you sure you want to delete this customer? This action cannot be undone.</p>
            <div className="customers-delete-summary">
              <strong>{customerToDelete.name}</strong>
              <span>{customerToDelete.email || 'No email address'}</span>
            </div>
            {deleteError && <p className="customers-dialog-error" role="alert">{deleteError}</p>}
            <footer className="customers-dialog-actions">
              <button
                type="button"
                className="customers-dialog-cancel"
                disabled={deletingCustomer}
                onClick={() => setCustomerToDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="customers-dialog-delete"
                disabled={deletingCustomer}
                onClick={confirmRemoveCustomer}
              >
                {deletingCustomer ? 'Deleting...' : 'Delete Customer'}
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}

export default Customers;
