import { ResponsiveContainer, BarChart, Bar, XAxis, LabelList } from 'recharts';

function CitySales({ data = [] }) {
  const chartData = data.map((item) => ({
    city: item.city ?? item.name ?? item._id ?? '',
    sales:
      Number(
        String(item.sales ?? item.totalSales ?? item.amount ?? 0).replace(/[^\d.-]/g, '')
      ) || 0,
  }));

  return (
    <div style={{ height: 180 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 20 }}>
          <defs>
            <linearGradient id="cityFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8b5cf0" />
              <stop offset="100%" stopColor="#4a1fb0" />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="city"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 10, fill: '#7a6f90' }}
          />
          <Bar dataKey="sales" fill="url(#cityFill)" barSize={20} radius={[4, 4, 0, 0]}>
            <LabelList
              dataKey="sales"
              position="top"
              formatter={(v) => `₹${v}L`}
              style={{ fontSize: 10, fontWeight: 600 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default CitySales;
