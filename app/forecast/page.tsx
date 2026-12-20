import type { Metadata } from 'next';
import ForecastContent from './ForecastContent';

export const metadata: Metadata = {
  title: 'Forecast: what Korea may adopt next | PolicyEcho',
  description:
    'Our forecasts of global practices that already reach people in Korea but that Korean law has not codified, with reasons, sources and signals to watch.',
};

export default function ForecastPage() {
  return <ForecastContent />;
}
