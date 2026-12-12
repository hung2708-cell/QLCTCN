const WEATHER_CACHE_KEY = 'qlct_weather_cache_v1';
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 phút

export function mapWmoCodeToVi(code) {
  if (code === 0) return { label: 'Trời quang', icon: 'sun' };
  if (code === 1 || code === 2) return { label: 'Nắng nhẹ', icon: 'cloud-sun' };
  if (code === 3) return { label: 'Nhiều mây', icon: 'cloud' };
  if (code === 45 || code === 48) return { label: 'Có sương mù', icon: 'fog' };
  if (code >= 51 && code <= 57) return { label: 'Mưa phùn', icon: 'drizzle' };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { label: 'Mưa rào', icon: 'rain' };
  }
  if (code >= 71 && code <= 77) return { label: 'Có tuyết', icon: 'cloud' };
  if (code >= 95 && code <= 99) return { label: 'Dông bão', icon: 'storm' };
  return { label: 'Có mây', icon: 'cloud-sun' };
}

export function getSmartWeatherAdvice(currentTemp, rainProb, maxTemp, minTemp, wmoCode) {
  if (wmoCode >= 95) {
    return 'Cảnh báo có dông sét, hạn chế di chuyển ngoài trời khi mưa lớn.';
  }
  if (rainProb >= 50 || (wmoCode >= 51 && wmoCode <= 82)) {
    return 'Hôm nay có khả năng mưa, nhớ mang áo mưa hoặc ô khi ra ngoài.';
  }
  if (maxTemp >= 34 || currentTemp >= 34) {
    return 'Trời nắng nóng, nhớ uống đủ nước và che chắn khi ra ngoài.';
  }
  if (minTemp <= 16 || currentTemp <= 17) {
    return 'Thời tiết se lạnh, nhớ mặc thêm áo ấm và giữ ấm cổ.';
  }
  if (rainProb >= 30) {
    return 'Trời có thể có mưa nhẹ rải rác, nên mang theo ô gọn nhẹ.';
  }
  return 'Thời tiết thuận lợi, thích hợp cho công việc và di chuyển ngoài trời.';
}

export function readWeatherCache() {
  try {
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function isWeatherCacheFresh(cache) {
  if (!cache?.updatedAt) return false;
  return Date.now() - cache.updatedAt < CACHE_TTL_MS;
}

export function saveWeatherCache(data) {
  try {
    localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function getCurrentPositionAsync(timeout = 8000) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Trình duyệt không hỗ trợ định vị GPS.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        }),
      (err) => reject(err),
      { enableHighAccuracy: false, timeout, maximumAge: 10 * 60 * 1000 }
    );
  });
}

export async function reverseGeocodeCity(lat, lon) {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=vi`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Reverse geocode failed');
    const data = await res.json();
    const raw =
      data.city ||
      data.principalSubdivision ||
      data.locality ||
      data.countryName ||
      'Vị trí hiện tại';
    return raw.replace(/^(Tỉnh|Thành phố)\s+/i, '').trim();
  } catch {
    return 'Vị trí hiện tại';
  }
}

export async function geocodeCityByName(cityName) {
  const query = String(cityName || '').trim();
  if (!query) throw new Error('Vui lòng nhập tên thành phố.');
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    query
  )}&count=5&language=vi&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Không thể tìm kiếm địa điểm.');
  const data = await res.json();
  const results = data.results || [];
  if (results.length === 0) {
    throw new Error(`Không tìm thấy địa điểm "${query}".`);
  }
  // Prefer Vietnam results if available
  const vnMatch = results.find((r) => r.country_code === 'VN') || results[0];
  return {
    lat: vnMatch.latitude,
    lon: vnMatch.longitude,
    cityName: vnMatch.admin1 && vnMatch.name !== vnMatch.admin1 ? vnMatch.name : vnMatch.name,
  };
}

export async function fetchOpenMeteoForecast(lat, lon, cityName) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FHo_Chi_Minh&forecast_days=6`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Không thể tải dữ liệu thời tiết.');
  const data = await res.json();

  const current = data.current || {};
  const daily = data.daily || {};

  const days = (daily.time || []).map((dateStr, idx) => ({
    date: dateStr,
    code: daily.weather_code?.[idx] ?? 0,
    maxTemp: Math.round(daily.temperature_2m_max?.[idx] ?? 0),
    minTemp: Math.round(daily.temperature_2m_min?.[idx] ?? 0),
    rainProb: Math.round(daily.precipitation_probability_max?.[idx] ?? 0),
  }));

  const today = days[0] || {
    maxTemp: Math.round(current.temperature_2m ?? 0),
    minTemp: Math.round(current.temperature_2m ?? 0),
    rainProb: 0,
  };

  const payload = {
    cityName: cityName || 'Hà Nội',
    lat,
    lon,
    updatedAt: Date.now(),
    current: {
      temp: Math.round(current.temperature_2m ?? 0),
      humidity: Math.round(current.relative_humidity_2m ?? 0),
      windSpeed: Math.round(current.wind_speed_10m ?? 0),
      code: current.weather_code ?? 0,
      maxTemp: today.maxTemp,
      minTemp: today.minTemp,
      rainProb: today.rainProb,
    },
    forecast: days.slice(1, 6), // 5 ngày tiếp theo
  };

  saveWeatherCache(payload);
  return payload;
}

export async function loadWeather({ manualCity = '', forceRefresh = false } = {}) {
  const cached = readWeatherCache();

  // If offline, return cached immediately
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    if (cached) return { data: cached, fromCache: true };
    throw new Error('Đang ngoại tuyến và chưa có dữ liệu thời tiết.');
  }

  // Return fresh cache (< 30 min) if not forced and matches manualCity
  if (
    !forceRefresh &&
    isWeatherCacheFresh(cached) &&
    (!manualCity || cached.cityName?.toLowerCase() === manualCity.toLowerCase())
  ) {
    return { data: cached, fromCache: true };
  }

  try {
    if (manualCity && manualCity.trim()) {
      const geo = await geocodeCityByName(manualCity);
      const data = await fetchOpenMeteoForecast(geo.lat, geo.lon, geo.cityName);
      return { data, fromCache: false };
    }

    // Try GPS
    const pos = await getCurrentPositionAsync();
    const cityName = await reverseGeocodeCity(pos.lat, pos.lon);
    const data = await fetchOpenMeteoForecast(pos.lat, pos.lon, cityName);
    return { data, fromCache: false };
  } catch (err) {
    // Fallback to stale cache if available
    if (cached) {
      return { data: cached, fromCache: true };
    }
    // Fallback to Hanoi default if GPS denied and no manual city yet
    const fallback = await fetchOpenMeteoForecast(21.0285, 105.8542, 'Hà Nội');
    return { data: fallback, fromCache: false, error: err?.message };
  }
}
