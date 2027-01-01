import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminAccessDeniedPage } from './AdminAccessDeniedPage.tsx'
import { AdminGuard } from './AdminGuard.tsx'
import { AdminHomePage } from './AdminHomePage.tsx'
import { AdminLayout } from './AdminLayout.tsx'
import { AdminLoginPage } from './AdminLoginPage.tsx'
import { AdminPendingPage } from './AdminPendingPage.tsx'
import { AdminReportEditPage } from './AdminReportEditPage.tsx'
import { AdminReportsPage } from './AdminReportsPage.tsx'

export default function AdminApp() {
  return (
    <Routes>
      <Route path="login" element={<AdminLoginPage />} />
      <Route path="denegado" element={<AdminAccessDeniedPage />} />
      <Route element={<AdminGuard />}>
        <Route element={<AdminLayout />}>
          <Route index element={<AdminHomePage />} />
          <Route path="moderacion" element={<AdminPendingPage />} />
          <Route path="reportes" element={<AdminReportsPage />} />
          <Route path="reportes/:id" element={<AdminReportEditPage />} />
          <Route path="*" element={<Navigate to="/admin/denegado" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
