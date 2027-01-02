import { useEffect, useState } from "react";
import { accountTimeZone } from "@/lib/account/account-prefs";
import { dayInZone } from "@/lib/core/fossil";

export function zonedToday(): string {
  return dayInZone(new Date(), accountTimeZone());
}

/** Today's date in the time zone chosen in Settings; it turns over while the page is open. */
export function useZonedToday(): string {
  const [day, setDay] = useState(zonedToday);
  useEffect(() => {
    const check = () => setDay(zonedToday());
    check();
    const timer = setInterval(check, 15_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return day;
}
