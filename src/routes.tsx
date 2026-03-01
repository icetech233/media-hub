import { Navigate, type RouteObject } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import Login from '@/pages/Login';
import AssetList from '@/pages/AssetList';
import CategoryList from '@/pages/CategoryList';
import AssetUpload from '@/pages/AssetUpload';
import NotFound from '@/pages/NotFound';

export const routes: RouteObject[] = [
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/',
    element: <MainLayout />,
    children: [
      {
        index: true,
        element: <Navigate to="/assets" replace />,
      },
      {
        path: 'assets',
        element: <AssetList />,
      },
      {
        path: 'assets/:type',
        element: <AssetList />,
      },
      {
        path: 'assets/upload',
        element: <AssetUpload />, 
      },
      {
        path: 'categories',
        element: <CategoryList />,
      },
      {
        path: 'settings',
        element: <div className="p-8 text-center text-muted-foreground">个人设置页面正在开发中</div>,
      },
    ],
  },
  {
    path: '*',
    element: <NotFound />,
  },
];
