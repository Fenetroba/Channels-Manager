// Server Component wrapper — allows route segment config exports while keeping
// the actual analytics UI as a client component (it uses RTK Query hooks).
export const instant = false;

import AnalyticsPage from './AnalyticsPage';

export default function Page() {
  return <AnalyticsPage />;
}
