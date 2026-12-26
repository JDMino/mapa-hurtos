import MapView from './features/map/MapView.tsx'
import { useReports } from './features/reports/useReports.ts'

export default function App() {
  const { data } = useReports()

  return (
    <main className="h-svh w-full">
      <MapView className="h-full w-full" reports={data?.items ?? []} />
    </main>
  )
}
