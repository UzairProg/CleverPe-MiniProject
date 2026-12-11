import { ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const statusColors = {
  placed: '#6d3fd1',
  confirmed: '#3b82f6',
  delivered: '#22c58b',
  cancelled: '#f59e0b',
  refunded: '#a56cf0',
};

function StatusChart({ data = [], totalOrders = 0 }) {
  const entries = data.map((item) => ({
    name: item.status ?? item.name ?? item._id ?? 'Other',
    count: Number(item.count ?? item.total ?? item.value ?? 0),
    percentage: item.percentage,
  }));
  const total = entries.reduce((sum, item) => sum + item.count, 0);
  const statusData = entries.map((item) => ({
    ...item,
    value: item.count,
    percentage:
      item.percentage == null
        ? total > 0
          ? Math.round((item.count / total) * 100)
          : 0
        : Number(item.percentage),
    color: statusColors[item.name.toLowerCase()] ?? '#a56cf0',
  }));

  return (
    <div className="status-wrap">
      <div className="donut-box">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={statusData}
              dataKey="value"
              innerRadius={55}
              outerRadius={80}
              paddingAngle={2}
              stroke="none"
            >
              {statusData.map((s) => (
                <Cell key={s.name} fill={s.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <strong>{Number(totalOrders || total).toLocaleString('en-IN')}</strong>
          <span>Orders</span>
        </div>
      </div>

      <ul className="legend">
        {statusData.map((s) => (
          <li key={s.name}>
            <i style={{ background: s.color }} />
            <span>{s.name}</span>
            <b>{s.percentage}%</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default StatusChart;
