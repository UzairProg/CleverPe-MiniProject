import { useEffect, useState } from 'react';
import { ShoppingBag, IndianRupee, Store, Users, TrendingUp, ArrowUp } from 'lucide-react';

import {
  getDashboardStats,
  getOrdersOverTime,
  getTopMerchants,
  getOrderStatusBreakdown,
  getSalesByCity,
} from '../services/dashboardService';
import { getOrders } from '../services/orderService';
import dashboardDemoData from '../data/dashboardDemoData';

import OrderChart from '../components/dashboard/OrderChart';
import TopMerchantChart from '../components/dashboard/TopMerchantChart';
import StatusChart from '../components/dashboard/StatusChart';
import SalesByCity from '../components/dashboard/SalesByCity';
// import RecentOrders from '../components/dashboard/RecentOrders';
import SalesMap from '../components/dashboard/SalesMap';
import mapImage from '../assets/indiamap.jpeg';

import './Dashboard.css';

const SHOW_DASHBOARD_DEMO = import.meta.env.VITE_SHOW_DASHBOARD_DEMO !== 'false';

const ranges = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
];

const formatCurrency = (value) => `₹${Math.round(Number(value || 0)).toLocaleString('en-IN')}`;

const unwrapResponse = (response) => {
  if (response?.success === true && Object.prototype.hasOwnProperty.call(response, 'data')) {
    return response.data;
  }
  return response;
};

const toArray = (response, keys = []) => {
  const payload = unwrapResponse(response);
  const candidates = [payload, payload?.data];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
    if (Array.isArray(candidate?.results)) return candidate.results;

    for (const key of keys) {
      if (Array.isArray(candidate?.[key])) return candidate[key];
    }
  }

  throw new Error('Invalid list response from dashboard API.');
};

function Dashboard() {
  const [range, setRange] = useState('month');
  const [refreshToken, setRefreshToken] = useState(0);

  const [stats, setStats] = useState(null);
  const [ordersOverTime, setOrdersOverTime] = useState([]);
  const [topMerchants, setTopMerchants] = useState([]);
  const [orderStatus, setOrderStatus] = useState([]);
  const [salesByCity, setSalesByCity] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [usingDemoData, setUsingDemoData] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    const fetchDashboardData = async () => {
      setLoading(true);
      setError('');
      setUsingDemoData(false);
      setStats(null);
      setOrdersOverTime([]);
      setTopMerchants([]);
      setOrderStatus([]);
      setSalesByCity([]);
      setRecentOrders([]);

      const responses = await Promise.allSettled([
        getDashboardStats(range),
        getOrdersOverTime(range),
        getTopMerchants(range, 5),
        getOrderStatusBreakdown(range),
        getSalesByCity(range),
        getOrders({ range, limit: 5 }),
      ]);

      if (!isCurrent) return;

      const failedRequests = [];
      const applyResponse = (index, label, normalize, setter, emptyValue, demoValue) => {
        const result = responses[index];
        const useFallback = () => setter(SHOW_DASHBOARD_DEMO ? demoValue : emptyValue);

        if (result.status === 'rejected') {
          console.error(`${label} request failed:`, result.reason);
          failedRequests.push(label);
          useFallback();
          return;
        }

        try {
          setter(normalize(result.value));
        } catch (err) {
          console.error(`${label} response error:`, err);
          failedRequests.push(label);
          useFallback();
        }
      };

      applyResponse(
        0,
        'Dashboard statistics',
        (response) => {
          const payload = unwrapResponse(response);
          const data = payload?.stats ?? payload?.data?.stats ?? payload?.data ?? payload;

          if (!data || typeof data !== 'object' || Array.isArray(data)) {
            throw new Error('Invalid statistics response from dashboard API.');
          }

          return data;
        },
        setStats,
        null,
        dashboardDemoData.stats
      );
      applyResponse(
        1,
        'Orders over time',
        (response) => toArray(response, ['orders', 'series', 'ordersOverTime']),
        setOrdersOverTime,
        [],
        dashboardDemoData.ordersOverTime
      );
      applyResponse(
        2,
        'Top merchants',
        (response) => toArray(response, ['merchants', 'topMerchants']),
        setTopMerchants,
        [],
        dashboardDemoData.topMerchants
      );
      applyResponse(
        3,
        'Order status',
        (response) =>
          toArray(response, ['statuses', 'breakdown', 'orderStatuses', 'statusBreakdown']),
        setOrderStatus,
        [],
        dashboardDemoData.orderStatus
      );
      applyResponse(
        4,
        'Sales by city',
        (response) => toArray(response, ['cities', 'salesByCity', 'citySales']),
        setSalesByCity,
        [],
        dashboardDemoData.salesByCity
      );
      applyResponse(
        5,
        'Recent orders',
        (response) => toArray(response, ['orders']),
        setRecentOrders,
        [],
        dashboardDemoData.recentOrders
      );
      const hasFailures = failedRequests.length > 0;
      setUsingDemoData(hasFailures && SHOW_DASHBOARD_DEMO);
      setError(hasFailures ? failedRequests.join(', ') : '');
      setLoading(false);
    };

    fetchDashboardData();
    return () => {
      isCurrent = false;
    };
  }, [range, refreshToken]);

  const statsCards = [
    {
      title: 'Total Orders',
      value: stats?.totalOrders ?? 0,
      change: stats?.totalOrdersChange,
      icon: ShoppingBag,
    },
    {
      title: 'Order Value',
      value: formatCurrency(stats?.totalOrderValue),
      change: stats?.orderValueChange,
      icon: IndianRupee,
    },
    {
      title: 'Total Merchants',
      value: stats?.totalMerchants ?? 0,
      change: stats?.merchantsChange,
      icon: Store,
    },
    {
      title: 'Total Customers',
      value: stats?.totalCustomers ?? 0,
      change: stats?.customersChange,
      icon: Users,
    },
  ];

  return (
    <div className="dashboard-page">
      <div className="dashboard-filter-row">
        <div className="range-toggle" role="group" aria-label="Dashboard date range">
          {ranges.map((r) => (
            <button
              key={r.key}
              className={range === r.key ? 'active' : ''}
              type="button"
              aria-pressed={range === r.key}
              onClick={() => setRange(r.key)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
      {usingDemoData && (
        <p className="dashboard-demo-notice" role="status">
          Preview data is shown for unavailable sections: {error}.
          <button type="button" onClick={() => setRefreshToken((token) => token + 1)}>
            Retry
          </button>
        </p>
      )}
      {error && !usingDemoData && (
        <p className="dashboard-error" role="alert">
          Unable to load: {error}.
          <button type="button" onClick={() => setRefreshToken((token) => token + 1)}>
            Retry
          </button>
        </p>
      )}

      {/* Stats Cards */}
      <div className="stats-grid">
        {statsCards.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="stat-card" key={stat.title}>
              <div className="stat-card-top">
                <span className="stat-title">{stat.title}</span>
                <Icon size={16} className="stat-icon" />
              </div>

              <h3>{loading ? '...' : stats ? stat.value : '—'}</h3>

              <div className="stat-change">
                {stat.change != null && (
                  <span className="change-badge">
                    <ArrowUp size={10} /> {stat.change}
                  </span>
                )}
                <TrendingUp size={14} className="stat-trend" />
              </div>
            </div>
          );
        })}
      </div>

      {/* First Row Charts */}
      <div className="dashboard-charts-grid two-column">
        <div className="dashboard-panel">
          <h3>Orders Over Time</h3>
          <OrderChart data={ordersOverTime} />
        </div>

        <div className="dashboard-panel">
          <h3>Order Status</h3>
          <StatusChart data={orderStatus} totalOrders={stats?.totalOrders} />
        </div>
      </div>

      {/* Second Row Charts */}
      <div className="dashboard-charts-grid three-column">
        <div className="dashboard-panel">
          <h4>Top Merchants by Sales</h4>
          <TopMerchantChart data={topMerchants} />
        </div>

        <div className="dashboard-panel">
          <h4>Sales by City</h4>
          <SalesByCity data={salesByCity} />
        </div>

        <div className="dashboard-panel">
          <h4>City Sales Map</h4>
          <SalesMap mapImage={mapImage} loading={loading} />
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
