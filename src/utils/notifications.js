import {
  convertLunar2Solar,
  convertSolar2Lunar,
  getVNDateParts,
} from './lunarCalendar';

export const getNotificationPermission = () => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
};

export const requestNotificationPermission = async () => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
};

export const sendLocalNotification = async (title, body, tag) => {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const options = {
    body,
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    tag: tag || `task-${Date.now()}`,
    renotify: true,
    vibrate: [200, 100, 200],
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg?.showNotification) {
        await reg.showNotification(title, options);
        return true;
      }
    }
    new Notification(title, options);
    return true;
  } catch {
    try {
      new Notification(title, options);
      return true;
    } catch {
      return false;
    }
  }
};

export const getNextRecurringDate = (dueDateStr, repeat) => {
  const date = new Date(dueDateStr);
  if (Number.isNaN(date.getTime())) return null;

  switch (repeat) {
    case 'daily':
      date.setDate(date.getDate() + 1);
      return date.toISOString();
    case 'weekly':
      date.setDate(date.getDate() + 7);
      return date.toISOString();
    case 'monthly':
      date.setMonth(date.getMonth() + 1);
      return date.toISOString();
    case 'lunar_monthly': {
      const vn = getVNDateParts(date);
      const lunar = convertSolar2Lunar(vn.day, vn.month, vn.year);
      let nextMonth = lunar.month + 1;
      let nextYear = lunar.year;
      if (nextMonth > 12) {
        nextMonth = 1;
        nextYear += 1;
      }
      // Try same lunar day, fallback to 29 if month is short
      let solar = convertLunar2Solar(lunar.day, nextMonth, nextYear, false);
      if (!solar && lunar.day === 30) {
        solar = convertLunar2Solar(29, nextMonth, nextYear, false);
      }
      if (!solar) return null;
      const nextDate = new Date(date);
      nextDate.setFullYear(solar.year, solar.month - 1, solar.day);
      return nextDate.toISOString();
    }
    case 'lunar_yearly': {
      const vn = getVNDateParts(date);
      const lunar = convertSolar2Lunar(vn.day, vn.month, vn.year);
      const nextYear = lunar.year + 1;
      let solar = convertLunar2Solar(lunar.day, lunar.month, nextYear, false);
      if (!solar && lunar.day === 30) {
        solar = convertLunar2Solar(29, lunar.month, nextYear, false);
      }
      if (!solar) return null;
      const nextDate = new Date(date);
      nextDate.setFullYear(solar.year, solar.month - 1, solar.day);
      return nextDate.toISOString();
    }
    default:
      return null;
  }
};
