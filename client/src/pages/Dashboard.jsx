import { useState } from 'react';
import {
  ShoppingBag,
  IndianRupee,
  Store,
  Users,
  TrendingUp,
  TrendingDown,
  CalendarDays,
  ArrowUpRight,
  MoreHorizontal,
} from 'lucide-react';

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

import './Dashboard.css';

const stats = [
  {
    title: 'Total Orders',
    value: '12,458',
    change: '+12.8%',
    positive: true,
    icon: ShoppingBag,
    color: 'purple',
  },
  {
    title: 'Total Order Value',
    value: '₹24.8L',
    change: '+8.2%',
    positive: true,
    icon: IndianRupee,
    color: 'blue',
  },
  {
    title: 'Total Merchants',
    value: '1,248',
    change: '+5.4%',
    positive: true,
    icon: Store,
    color: 'orange',
  },
  {
    title: 'Total Customers',
    value: '8,642',
    change: '-2.1%',
    positive: false,
    icon: Users,
    color: 'green',
  },
];

const ordersData = {
  today: [
    { name: '9 AM', orders: 20 },
    { name: '10 AM', orders: 35 },
    { name: '11 AM', orders: 28 },
    { name: '12 PM', orders: 55 },
    { name: '1 PM', orders: 42 },
    { name: '2 PM', orders: 68 },
    { name: '3 PM', orders: 50 },
    { name: '4 PM', orders: 80 },
  ],
  week: [
    { name: 'Mon', orders: 120 },
    { name: 'Tue', orders: 180 },
    { name: 'Wed', orders: 150 },
    { name: 'Thu', orders: 230 },
    { name: 'Fri', orders: 190 },
    { name: 'Sat', orders: 280 },
    { name: 'Sun', orders: 240 },
  ],
  month: [
    { name: 'Week 1', orders: 620 },
    { name: 'Week 2', orders: 780 },
    { name: 'Week 3', orders: 690 },
    { name: 'Week 4', orders: 920 },
  ],
};

const merchants = [
  { name: 'Fresh Mart', category: 'Grocery', sales: '₹4,82,000', percentage: 85 },
  { name: 'Urban Fashion', category: 'Fashion', sales: '₹3,64,500', percentage: 68 },
  { name: 'Tech World', category: 'Electronics', sales: '₹2,91,000', percentage: 54 },
  { name: 'Daily Needs', category: 'Grocery', sales: '₹2,15,800', percentage: 40 },
  { name: 'Style Hub', category: 'Fashion', sales: '₹1,78,200', percentage: 32 },
];

const statusData = [
  { name: 'Completed', value: 65, color: '#6C5CE7' },
  { name: 'Pending', value: 20, color: '#F5A623' },
  { name: 'Cancelled', value: 15, color: '#F06B6B' },
];

const cityData = [
  { city: 'Mumbai', sales: 85 },
  { city: 'Pune', sales: 68 },
  { city: 'Delhi', sales: 55 },
  { city: 'Bengaluru', sales: 42 },
  { city: 'Hyderabad', sales: 30 },
];

const recentOrders = [
  {
    id: '#ORD-10245',
    customer: 'Rahul Sharma',
    merchant: 'Fresh Mart',
    date: '10 Dec 2026',
    amount: '₹2,450',
    status: 'Completed',
  },
  {
    id: '#ORD-10244',
    customer: 'Priya Patel',
    merchant: 'Urban Fashion',
    date: '10 Dec 2026',
    amount: '₹1,890',
    status: 'Pending',
  },
  {
    id: '#ORD-10243',
    customer: 'Amit Verma',
    merchant: 'Tech World',
    date: '09 Dec 2026',
    amount: '₹8,500',
    status: 'Completed',
  },
  {
    id: '#ORD-10242',
    customer: 'Sneha Joshi',
    merchant: 'Daily Needs',
    date: '09 Dec 2026',
    amount: '₹960',
    status: 'Cancelled',
  },
  {
    id: '#ORD-10241',
    customer: 'Karan Mehta',
    merchant: 'Style Hub',
    date: '08 Dec 2026',
    amount: '₹3,200',
    status: 'Completed',
  },
];

function Dashboard() {
  const [range, setRange] = useState('week');

  return (
    <div className="dashboard-page">
      {/* Page heading */}
      <div className="dashboard-header">
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back! Here's what's happening with your business.</p>
        </div>

        <div className="dashboard-date">
          <CalendarDays size={17} />
          <span>December 10, 2026</span>
        </div>
      </div>

      {/* Stats */}
      <div className="dashboard-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="stat-card" key={stat.title}>
              <div className="stat-card-top">
                <div className={`stat-icon ${stat.color}`}>
                  <Icon size={21} />
                </div>
                <button className="more-button" aria-label="More options">
                  <MoreHorizontal size={20} />
                </button>
              </div>

              <p className="stat-title">{stat.title}</p>
              <div className="stat-bottom">
                <h2>{stat.value}</h2>
                <span className={stat.positive ? 'trend-up' : 'trend-down'}>
                  {stat.positive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                  {stat.change}
                </span>
              </div>
              <p className="stat-note">Compared to previous period</p>
            </div>
          );
        })}
      </div>

      {/* Main charts */}
      <div className="dashboard-chart-grid">
        <section className="dashboard-panel orders-panel">
          <div className="panel-header">
            <div>
              <h3>Orders Overview</h3>
              <p>Track your orders over time</p>
            </div>

            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="range-select"
            >
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
            </select>
          </div>

          <div className="orders-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={ordersData[range]}>
                <defs>
                  <linearGradient id="ordersGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7965E8" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#7965E8" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eeeeF4" />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#9292A3', fontSize: 12 }}
                  dy={10}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#9292A3', fontSize: 12 }}
                  width={35}
                />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="orders"
                  stroke="#7965E8"
                  strokeWidth={3}
                  fill="url(#ordersGradient)"
                  activeDot={{ r: 6 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="dashboard-panel status-panel">
          <div className="panel-header">
            <div>
              <h3>Order Status</h3>
              <p>Order distribution</p>
            </div>
          </div>

          <div className="status-chart">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={85}
                  paddingAngle={4}
                >
                  {statusData.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="status-legend">
            {statusData.map((item) => (
              <div className="legend-item" key={item.name}>
                <span className="legend-label">
                  <span className="legend-dot" style={{ backgroundColor: item.color }} />
                  {item.name}
                </span>
                <strong>{item.value}%</strong>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Merchants and city sales */}
      <div className="dashboard-chart-grid">
        <section className="dashboard-panel merchants-panel">
          <div className="panel-header">
            <div>
              <h3>Top Merchants</h3>
              <p>Top performing merchants by sales</p>
            </div>
            <button className="view-all-button">
              View all <ArrowUpRight size={15} />
            </button>
          </div>

          <div className="merchant-list">
            {merchants.map((merchant, index) => (
              <div className="merchant-row" key={merchant.name}>
                <div className="merchant-rank">{index + 1}</div>
                <div className="merchant-info">
                  <strong>{merchant.name}</strong>
                  <span>{merchant.category}</span>
                  <div className="merchant-progress">
                    <div style={{ width: `${merchant.percentage}%` }} />
                  </div>
                </div>
                <strong className="merchant-sales">{merchant.sales}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="dashboard-panel city-panel">
          <div className="panel-header">
            <div>
              <h3>Sales by City</h3>
              <p>Sales distribution across cities</p>
            </div>
          </div>

          <div className="city-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cityData} layout="vertical" margin={{ left: 5, right: 15 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eeeeF4" />
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="city"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#77778A', fontSize: 12 }}
                  width={82}
                />
                <Tooltip />
                <Bar dataKey="sales" fill="#7965E8" radius={[0, 6, 6, 0]} barSize={15} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Recent orders */}
      <section className="dashboard-panel recent-orders-panel">
        <div className="panel-header">
          <div>
            <h3>Recent Orders</h3>
            <p>Latest transactions on your platform</p>
          </div>
          <button className="view-all-button">
            View all <ArrowUpRight size={15} />
          </button>
        </div>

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
              {recentOrders.map((order) => (
                <tr key={order.id}>
                  <td className="order-id">{order.id}</td>
                  <td>{order.customer}</td>
                  <td>{order.merchant}</td>
                  <td>{order.date}</td>
                  <td className="order-amount">{order.amount}</td>
                  <td>
                    <span className={`order-status ${order.status.toLowerCase()}`}>
                      {order.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
