function TopMerchantChart({ data = [] }) {
  const merchants = data.map((merchant) => ({
    name: merchant.businessName ?? merchant.name ?? merchant.merchantName ?? 'Merchant',
    amount:
      Number(
        String(merchant.sales ?? merchant.totalSales ?? merchant.amount ?? 0).replace(
          /[^\d.-]/g,
          ''
        )
      ) || 0,
  }));
  const maximumAmount = Math.max(...merchants.map((merchant) => merchant.amount), 0);

  return (
    <div>
      {merchants.map((m) => (
        <div className="merchant-row" key={m.name}>
          <span>{m.name}</span>
          <div className="merchant-track">
            <div
              className="merchant-fill"
              style={{ width: `${maximumAmount ? (m.amount / maximumAmount) * 100 : 0}%` }}
            />
          </div>
          <span className="merchant-amount">
            ₹{m.amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </span>
        </div>
      ))}
    </div>
  );
}

export default TopMerchantChart;
