import { Outlet } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';

export default function AdminLayout() {
  return (
    <div className="mx-auto flex max-w-7xl gap-10 px-5 pb-10 pt-10">
      <Sidebar />
      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  );
}
