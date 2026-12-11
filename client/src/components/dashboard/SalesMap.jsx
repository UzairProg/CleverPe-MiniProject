import { cityData } from '../../data/cityData';
import './SalesMap.css';

// Geographic box that your India map image covers (tight crop of India).
// If markers look shifted, tweak these 4 numbers (or pass your own via `bounds`).
const DEFAULT_BOUNDS = { minLat: 6.7, maxLat: 37.1, minLng: 68.1, maxLng: 97.4 };

// Convert lat/lng -> % position inside the image
function toPosition(city, bounds) {
  if (city.x !== undefined && city.y !== undefined) return { x: city.x, y: city.y };

  const x = ((city.lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * 100;
  const y = ((bounds.maxLat - city.lat) / (bounds.maxLat - bounds.minLat)) * 100;
  return { x, y };
}

function Pin({ color }) {
  return (
    <svg viewBox="0 0 24 32" className="city-pin-svg" aria-hidden="true">
      <path
        d="M12 31 C6 22 3 17 3 12 A9 9 0 1 1 21 12 C21 17 18 22 12 31 Z"
        fill={color}
        stroke="#fff"
        strokeWidth="1.5"
      />
      <circle cx="12" cy="12" r="3.6" fill="#fff" />
    </svg>
  );
}

/**
 * Props
 *  - mapImage : imported India map image (required)
 *  - cities   : [{ city, sales, lat, lng, x?, y?, labelPosition? }]  (defaults to cityData)
 *  - bounds   : lat/lng box covered by the image (optional)
 *  - debug    : true -> click the map to log x / y % in the console (for manual placement)
 */
function SalesMap({ mapImage, cities = cityData, bounds = DEFAULT_BOUNDS, debug = false }) {
  const maxSales = Math.max(...cities.map((c) => c.sales));
  const ranked = [...cities].sort((a, b) => b.sales - a.sales);
  const pinNames = new Set(ranked.slice(0, 3).map((c) => c.city)); // top 3 get pins

  const handleDebugClick = (e) => {
    if (!debug) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (((e.clientX - rect.left) / rect.width) * 100).toFixed(1);
    const y = (((e.clientY - rect.top) / rect.height) * 100).toFixed(1);
    console.log(`x: ${x}, y: ${y}`);
  };

  return (
    <div className="sbc-wrapper">
      <div className="sbc-map" onClick={handleDebugClick}>
        <img src={mapImage} alt="India map" className="sbc-image" draggable="false" />

        {cities.map((c) => {
          const { x, y } = toPosition(c, bounds);
          const isPin = pinNames.has(c.city);
          // Bigger sales -> bigger marker
          const scale = 0.75 + (c.sales / maxSales) * 0.55;
          const isTop = c.sales === maxSales;

          return (
            <div
              key={c.city}
              className={`sbc-marker label-${c.labelPosition || 'right'}`}
              style={{ left: `${x}%`, top: `${y}%`, '--scale': scale }}
              title={`${c.city}: ₹${c.sales}L`}
            >
              {isPin ? <Pin color={isTop ? '#3b1a8c' : '#5b2fc0'} /> : <span className="sbc-dot" />}
              <span className="sbc-label">{c.city}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default SalesMap;
