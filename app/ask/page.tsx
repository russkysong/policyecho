import { RouteRedirect } from '@/components/RouteRedirect';

export default function AskRedirect() {
  return <RouteRedirect to="/tracker" carry={['q']} />;
}
