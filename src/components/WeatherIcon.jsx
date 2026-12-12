import React from 'react';
import {
  Sun,
  CloudSun,
  Cloud,
  CloudFog,
  CloudDrizzle,
  CloudRain,
  CloudLightning,
} from 'lucide-react';
import { mapWmoCodeToVi } from '../utils/weather';

export default function WeatherIcon({ code, className = 'w-5 h-5' }) {
  const { icon } = mapWmoCodeToVi(code);

  switch (icon) {
    case 'sun':
      return <Sun className={`${className} text-amber-500`} />;
    case 'cloud-sun':
      return <CloudSun className={`${className} text-amber-400`} />;
    case 'cloud':
      return <Cloud className={`${className} text-slate-400`} />;
    case 'fog':
      return <CloudFog className={`${className} text-slate-400`} />;
    case 'drizzle':
      return <CloudDrizzle className={`${className} text-sky-400`} />;
    case 'rain':
      return <CloudRain className={`${className} text-blue-500`} />;
    case 'storm':
      return <CloudLightning className={`${className} text-violet-500`} />;
    default:
      return <CloudSun className={`${className} text-amber-400`} />;
  }
}
