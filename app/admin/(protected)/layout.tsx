import { redirect } from 'next/navigation';

// M1 has no sessions yet. Individual admin pages expose no data or actions.
export default function AdminLayout() {
  redirect('/admin/login');
}
