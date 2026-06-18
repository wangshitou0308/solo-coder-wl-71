import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';

import Dashboard from '@/pages/Dashboard';

import ColonyList from '@/pages/ColonyList';
import ColonyDetail from '@/pages/ColonyDetail';
import ColonyForm from '@/pages/ColonyForm';

import CatList from '@/pages/CatList';
import CatDetail from '@/pages/CatDetail';
import CatForm from '@/pages/CatForm';

import TnrList from '@/pages/TnrList';
import TnrDetail from '@/pages/TnrDetail';
import TnrForm from '@/pages/TnrForm';

import HealthList from '@/pages/HealthList';
import HealthDetail from '@/pages/HealthDetail';
import HealthForm from '@/pages/HealthForm';

import HospitalList from '@/pages/HospitalList';
import SupplyList from '@/pages/SupplyList';

import Statistics from '@/pages/Statistics';

function NotFound() {
  return (
    <div className="flex h-full flex-col items-center justify-center py-20">
      <div className="text-8xl mb-6">🐱</div>
      <h2 className="text-3xl font-serif font-bold text-stone-700 mb-2">走丢了喵~</h2>
      <p className="text-stone-500 mb-8">您访问的页面不存在或者已被移走</p>
      <a href="/" className="btn-primary">
        返回仪表盘
      </a>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />

          <Route path="/colonies" element={<ColonyList />} />
          <Route path="/colonies/new" element={<ColonyForm />} />
          <Route path="/colonies/:id" element={<ColonyDetail />} />
          <Route path="/colonies/:id/edit" element={<ColonyForm />} />

          <Route path="/cats" element={<CatList />} />
          <Route path="/cats/new" element={<CatForm />} />
          <Route path="/cats/:id" element={<CatDetail />} />
          <Route path="/cats/:id/edit" element={<CatForm />} />

          <Route path="/tnr" element={<TnrList />} />
          <Route path="/tnr/new" element={<TnrForm />} />
          <Route path="/tnr/:id" element={<TnrDetail />} />
          <Route path="/tnr/:id/edit" element={<TnrForm />} />

          <Route path="/health" element={<HealthList />} />
          <Route path="/health/new" element={<HealthForm />} />
          <Route path="/health/:id" element={<HealthDetail />} />
          <Route path="/health/:id/edit" element={<HealthForm />} />

          <Route path="/resources/hospitals" element={<HospitalList />} />
          <Route path="/resources/supplies" element={<SupplyList />} />

          <Route path="/statistics" element={<Statistics />} />

          <Route path="/home" element={<Navigate to="/" replace />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}
