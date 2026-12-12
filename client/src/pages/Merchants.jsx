import { useCallback, useEffect, useState } from 'react';
import './Merchants.css';
import Button from '../components/common/Button';
import DataTable from '../components/common/DataTable';
import FilterDropdown from '../components/common/FilterDropdown';
import Pagination from '../components/common/Pagination';
import SearchBar from '../components/common/SearchBar';
import StatCard from '../components/common/StatCard';
import { Pencil, Trash2 } from 'lucide-react';
import {
  getMerchants,
  createMerchant,
  updateMerchant,
  deleteMerchant,
} from '../services/merchantService';
import { useSuccessModal } from '../context/SuccessModalContext';

// Set false before final submission to remove dummy data
const SHOW_DEMO_MERCHANTS = import.meta.env.VITE_SHOW_DEMO_MERCHANTS !== 'false';

const CATEGORIES = [
  'Electronics',
  'Furniture',
  'Travel',
  'Fashion',
  'Grocery',
  'Pharmacy',
  'Restaurant',
  'Education',
  'Home & Living',
  'Books',
  'Food & Beverage',
  'Sports & Fitness',
];

const CITIES = [
  'Mumbai',
  'Delhi',
  'Bengaluru',
  'Hyderabad',
  'Pune',
  'Chennai',
  'Kolkata',
  'Ahmedabad',
  'Jaipur',
  'Surat',
  'Lucknow',
  'Kochi',
  'Chandigarh',
  'Indore',
  'Nagpur',
];

// Initial dummy merchants for UI testing
const initialMerchants = [
  {
    id: 'demo1',
    name: 'FreshMart',
    owner: 'Rajesh Patil',
    category: 'Grocery',
    city: 'Mumbai',
    commission: '10%',
    status: 'Active',
    isDemo: true,
  },
  {
    id: 'demo2',
    name: 'TechZone',
    owner: 'Neha Desai',
    category: 'Electronics',
    city: 'Pune',
    commission: '12%',
    status: 'Active',
    isDemo: true,
  },
  {
    id: 'demo3',
    name: 'StyleHub',
    owner: 'Kunal Shah',
    category: 'Fashion',
    city: 'Bengaluru',
    commission: '10%',
    status: 'Active',
    isDemo: true,
  },
  {
    id: 'demo4',
    name: 'HomeEase',
    owner: 'Meera Joshi',
    category: 'Home & Living',
    city: 'Delhi',
    commission: '8%',
    status: 'Inactive',
    isDemo: true,
  },
  {
    id: 'demo5',
    name: 'BookWorld',
    owner: 'Amit Kulkarni',
    category: 'Books',
    city: 'Hyderabad',
    commission: '10%',
    status: 'Active',
    isDemo: true,
  },
  {
    id: 'demo6',
    name: 'UrbanBites',
    owner: 'Rohan Malhotra',
    category: 'Food & Beverage',
    city: 'Mumbai',
    commission: '15%',
    status: 'Active',
    isDemo: true,
  },
  {
    id: 'demo7',
    name: 'MedPlus Care',
    owner: 'Priya Nair',
    category: 'Pharmacy',
    city: 'Bengaluru',
    commission: '8%',
    status: 'Active',
    isDemo: true,
  },
  {
    id: 'demo8',
    name: 'CraftNest',
    owner: 'Vikram Singh',
    category: 'Home & Living',
    city: 'Jaipur',
    commission: '10%',
    status: 'Inactive',
    isDemo: true,
  },
  {
    id: 'demo9',
    name: 'FitGear',
    owner: 'Ananya Verma',
    category: 'Sports & Fitness',
    city: 'Pune',
    commission: '12%',
    status: 'Active',
    isDemo: true,
  },
  {
    id: 'demo10',
    name: 'GreenLeaf',
    owner: 'Suresh Iyer',
    category: 'Grocery',
    city: 'Chennai',
    commission: '10%',
    status: 'Active',
    isDemo: true,
  },
];

const emptyForm = {
  name: '',
  owner: '',
  category: '',
  city: '',
  commission: '',
  status: 'Active',
};

// Convert backend merchant into UI format
const formatMerchant = (merchant) => ({
  id: merchant._id || merchant.id,
  name: merchant.businessName || merchant.name || '',
  owner: merchant.ownerName || merchant.owner || '',
  category: merchant.businessType || merchant.category || '',
  city: merchant.city || '',
  commission: `${merchant.commissionRate ?? merchant.commission ?? 0}`.replace('%', '') + '%',
  status: String(merchant.status || 'Inactive').toLowerCase() === 'active' ? 'Active' : 'Inactive',
  isDemo: false,
});

function Merchants() {
  const showSuccess = useSuccessModal();
  const [merchants, setMerchants] = useState(SHOW_DEMO_MERCHANTS ? initialMerchants : []);
  const [merchantToDelete, setMerchantToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0, suspended: 0 });
  const [totalPages, setTotalPages] = useState(1);
  const [totalMerchants, setTotalMerchants] = useState(0);

  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [editingMerchant, setEditingMerchant] = useState(null);

  const pageSize = 10;

  // Debounce free-text search so we don't hit the API on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch merchants from backend (server-side search, filter & pagination)
  const fetchMerchants = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const response = await getMerchants({
        page,
        limit: pageSize,
        q: debouncedSearch || undefined,
        category: category || undefined,
        city: city || undefined,
        status: status ? status.toLowerCase() : undefined,
      });

      const data = Array.isArray(response) ? response : (response.data ?? response.merchants ?? []);

      if (!Array.isArray(data)) {
        throw new Error('Invalid merchant response from server.');
      }

      const backendMerchants = data.map(formatMerchant);
      const meta = response?.meta ?? {};

      setMerchants(
        SHOW_DEMO_MERCHANTS && backendMerchants.length === 0 && page === 1
          ? initialMerchants
          : backendMerchants
      );
      setTotalPages(Math.max(1, meta.totalPages ?? 1));
      setTotalMerchants(meta.total ?? backendMerchants.length);
      setStats(
        meta.stats ?? {
          total: backendMerchants.length,
          active: backendMerchants.filter((m) => m.status === 'Active').length,
          inactive: backendMerchants.filter((m) => m.status === 'Inactive').length,
          suspended: 0,
        }
      );
    } catch (err) {
      console.error('Fetch merchants error:', err);
      setError(err.response?.data?.message || 'Unable to fetch merchants. Please try again.');
      setMerchants(SHOW_DEMO_MERCHANTS ? initialMerchants : []);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, category, city, status]);

  useEffect(() => {
    fetchMerchants();
  }, [fetchMerchants]);

  const activeCount = stats.active ?? 0;
  const inactiveCount = (stats.inactive ?? 0) + (stats.suspended ?? 0);
  const visibleMerchants = merchants;

  // Handle form inputs
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Open Add Merchant modal
  const openAddModal = () => {
    setEditingMerchant(null);
    setFormData(emptyForm);
    setFormError('');
    setShowModal(true);
  };

  // Open Edit Merchant modal
  const openEditModal = (merchant) => {
    setEditingMerchant(merchant);
    setFormError('');

    setFormData({
      name: merchant.name,
      owner: merchant.owner,
      category: merchant.category,
      city: merchant.city,
      commission: merchant.commission.replace('%', ''),
      status: merchant.status,
    });

    setShowModal(true);
  };

  // Add or Update merchant
  const handleSaveMerchant = async (e) => {
    e.preventDefault();
    setFormError('');

    if (
      !formData.name.trim() ||
      !formData.owner.trim() ||
      !formData.category ||
      !formData.city.trim() ||
      formData.commission === ''
    ) {
      setFormError('Please fill all required fields.');
      return;
    }

    const commission = Number(formData.commission);

    if (!Number.isFinite(commission) || commission < 0 || commission > 100) {
      setFormError('Commission must be between 0 and 100.');
      return;
    }

    const payload = {
      businessName: formData.name.trim(),
      ownerName: formData.owner.trim(),
      businessType: formData.category,
      city: formData.city.trim(),
      commissionRate: commission,
      status: formData.status.toLowerCase(),
    };

    try {
      setSaving(true);

      if (editingMerchant) {
        if (editingMerchant.isDemo) {
          // Edit demo merchant locally
          setMerchants((prev) =>
            prev.map((merchant) =>
              merchant.id === editingMerchant.id
                ? {
                    ...merchant,
                    name: payload.businessName,
                    owner: payload.ownerName,
                    category: payload.businessType,
                    city: payload.city,
                    commission: `${commission}%`,
                    status: formData.status,
                  }
                : merchant
            )
          );
        } else {
          // Edit backend merchant
          await updateMerchant(editingMerchant.id, payload);
          await fetchMerchants();
        }
      } else {
        // Add new backend merchant
        await createMerchant(payload);
        await fetchMerchants();
        setPage(1);
      }

      setShowModal(false);
      setEditingMerchant(null);
      setFormData(emptyForm);
      showSuccess({
        title: editingMerchant ? 'Merchant Updated Successfully!' : 'Merchant Added Successfully!',
        message: editingMerchant
          ? 'The merchant profile and commission details have been saved and updated.'
          : 'The merchant profile has been added successfully.',
        buttonLabel: 'Back to Merchants',
      });
    } catch (err) {
      console.error('Save merchant error:', err);

      setFormError(err.response?.data?.message || 'Unable to save merchant. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // Delete merchant
  // Open delete confirmation popup
  const handleDelete = (merchant) => {
    setMerchantToDelete(merchant);
    setDeleteError('');
  };

  // Confirm and delete merchant
  const confirmDeleteMerchant = async () => {
    if (!merchantToDelete) return;

    try {
      setSaving(true);
      setDeleteError('');

      if (merchantToDelete.isDemo) {
        setMerchants((prev) => prev.filter((m) => m.id !== merchantToDelete.id));
      } else {
        await deleteMerchant(merchantToDelete.id);
        await fetchMerchants();
      }

      setMerchantToDelete(null);
      showSuccess({
        title: 'Merchant Deleted Successfully!',
        message: 'The merchant has been deleted.',
        buttonLabel: 'Back to Merchants',
      });
    } catch (err) {
      console.error('Delete merchant error:', err);

      setDeleteError(err.response?.data?.message || 'Unable to delete merchant. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // Edit merchant
  const handleEdit = (merchant) => {
    openEditModal(merchant);
  };

  // Reset filters
  const resetFilters = () => {
    setSearch('');
    setCategory('');
    setCity('');
    setStatus('');
    setPage(1);
  };

  return (
    <div className="merchant-page">
      {/* Page Header */}
      <header className="merchant-header">
        <div>
          <h1>Merchants</h1>
          <p>Manage and monitor all registered merchants</p>
        </div>

        <Button className="add-merchant-btn" onClick={openAddModal}>
          + Add Merchant
        </Button>
      </header>

      {/* Statistics */}
      <section className="merchant-stats">
        <StatCard
          className="merchant-stat-card"
          icon={<span className="merchant-stat-icon">▣</span>}
          iconClassName=""
          contentClassName="merchant-stat-info"
          label="Total Merchants"
          value={stats.total ?? merchants.length}
        />
        <StatCard
          className="merchant-stat-card"
          icon={<span className="merchant-stat-icon">◉</span>}
          iconClassName=""
          contentClassName="merchant-stat-info"
          label="Active Merchants"
          value={activeCount}
        />
        <StatCard
          className="merchant-stat-card"
          icon={<span className="merchant-stat-icon">⊙</span>}
          iconClassName=""
          contentClassName="merchant-stat-info"
          label="Inactive Merchants"
          value={inactiveCount}
        />
      </section>

      {/* Merchant Directory */}
      <section className="merchant-directory">
        <div className="directory-heading">
          <h3>Merchant Directory</h3>
        </div>

        {/* Error message */}
        {error && (
          <div className="merchant-error">
            {error}
            <button onClick={fetchMerchants}>Retry</button>
          </div>
        )}

        {/* Filters */}
        <div className="merchant-filters">
          <SearchBar
            className="merchant-search"
            placeholder="Search by business name, owner or phone..."
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />

          <FilterDropdown
            placeholder="Category"
            value={category}
            options={CATEGORIES}
            onChange={(value) => {
              setCategory(value);
              setPage(1);
            }}
          />

          <FilterDropdown
            placeholder="City"
            value={city}
            options={CITIES}
            onChange={(value) => {
              setCity(value);
              setPage(1);
            }}
          />

          <FilterDropdown
            placeholder="Status"
            value={status}
            options={['Active', 'Inactive']}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          />

          <Button className="filter-reset" onClick={resetFilters} title="Reset filters">
            ↻
          </Button>
        </div>

        {/* Merchant Table */}
        <DataTable
          wrapperClassName="merchant-table-wrapper"
          tableClassName="merchant-table"
          loading={loading}
          loadingMessage="Loading merchants..."
          emptyMessage="No merchants found."
          emptyClassName="empty-message"
          columns={[
            { header: '#' },
            { header: 'Business Name' },
            { header: 'Owner' },
            { header: 'Category' },
            { header: 'City' },
            { header: 'Commission' },
            { header: 'Status' },
            { header: 'Actions' },
          ]}
          rows={visibleMerchants}
          rowKey={(merchant) => merchant.id}
          renderRow={(merchant) => (
            <>
              <td>
                <input type="checkbox" />
              </td>
              <td className="business-name">{merchant.name}</td>
              <td>{merchant.owner}</td>
              <td>{merchant.category}</td>
              <td>{merchant.city}</td>
              <td>{merchant.commission}</td>
              <td>
                <span className={`status-badge ${merchant.status.toLowerCase()}`}>
                  {merchant.status}
                </span>
              </td>
              <td>
                <div className="merchant-actions">
                  <Button className="edit-btn" title="Edit" onClick={() => handleEdit(merchant)}>
                    <Pencil size={14} />
                  </Button>

                  <Button
                    className="delete-btn"
                    title="Delete"
                    onClick={() => handleDelete(merchant)}
                  >
                    <Trash2 size={18} />
                  </Button>
                </div>
              </td>
            </>
          )}
        />

        {/* Pagination */}
        <Pagination
          className="merchant-pagination"
          buttonsClassName="pagination-buttons"
          currentPageClassName="current-page"
          currentPageAsButton
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          summary={`Showing ${totalMerchants === 0 ? 0 : (page - 1) * pageSize + 1}-${Math.min(page * pageSize, totalMerchants)} of ${totalMerchants.toLocaleString('en-IN')} merchants`}
        />
      </section>

      {/* Add / Edit Merchant Modal */}
      {showModal && (
        <div className="merchant-modal-overlay" onClick={() => !saving && setShowModal(false)}>
          <div className="merchant-modal" onClick={(e) => e.stopPropagation()}>
            <div className="merchant-modal-header">
              <div>
                <h2>{editingMerchant ? 'Edit Merchant' : 'Add Merchant'}</h2>

                <p>
                  {editingMerchant
                    ? 'Update the merchant business details'
                    : 'Enter the merchant business details'}
                </p>
              </div>

              <button
                type="button"
                className="modal-close"
                disabled={saving}
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSaveMerchant}>
              <div className="merchant-form-grid">
                <div className="form-group">
                  <label>Business Name *</label>
                  <input
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter business name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Owner Name *</label>
                  <input
                    name="owner"
                    value={formData.owner}
                    onChange={handleChange}
                    placeholder="Enter owner name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Category *</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select category</option>
                    {CATEGORIES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>City *</label>
                  <select name="city" value={formData.city} onChange={handleChange} required>
                    <option value="">Select city</option>
                    {CITIES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Commission (%) *</label>
                  <input
                    type="number"
                    name="commission"
                    value={formData.commission}
                    onChange={handleChange}
                    placeholder="Enter commission"
                    min="0"
                    max="100"
                    step="0.01"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Status</label>
                  <select name="status" value={formData.status} onChange={handleChange}>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {formError && <p className="merchant-form-error">{formError}</p>}

              <div className="merchant-modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  disabled={saving}
                  onClick={() => {
                    setShowModal(false);
                    setEditingMerchant(null);
                  }}
                >
                  Cancel
                </button>

                <button type="submit" className="add-merchant-btn" disabled={saving}>
                  {saving ? 'Saving...' : editingMerchant ? 'Update Merchant' : 'Add Merchant'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {merchantToDelete && (
        <div
          className="merchant-modal-overlay"
          onClick={() => !saving && setMerchantToDelete(null)}
        >
          <div className="merchant-delete-modal" onClick={(e) => e.stopPropagation()}>
            <div className="delete-modal-icon">!</div>

            <h2>Delete Merchant?</h2>

            <p>
              Are you sure you want to delete <strong>{merchantToDelete.name}</strong>? This action
              cannot be undone.
            </p>

            {deleteError && <p className="merchant-form-error">{deleteError}</p>}

            <div className="merchant-modal-actions">
              <button
                type="button"
                className="cancel-btn"
                disabled={saving}
                onClick={() => setMerchantToDelete(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="confirm-delete-btn"
                disabled={saving}
                onClick={confirmDeleteMerchant}
              >
                {saving ? 'Deleting...' : 'Delete Merchant'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Merchants;
