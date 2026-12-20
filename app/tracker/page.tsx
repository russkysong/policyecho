import { lawIndex } from '@/lib/law-index';
import TrackerContent from './TrackerContent';

export default function TrackerPage() {
  return <TrackerContent laws={lawIndex()} />;
}
