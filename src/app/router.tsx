import { createBrowserRouter, Navigate } from 'react-router-dom'
import BullCallSpreadPage from '../features/bull-call-spread/page'
import BullPutSpreadPage from '../features/bull-put-spread/page'
import CallCalendarSpreadPage from '../features/call-calendar-spread/page'
import CoveredCallPage from '../features/covered-call/page'
import LongCallPage from '../features/long-call/page'
import LongPutPage from '../features/long-put/page'
import AboutPage from './AboutPage'
import AppShell from './AppShell'
import NotFoundPage from './NotFoundPage'

export const router = createBrowserRouter(
  [
    {
      path: '/',
      element: <AppShell />,
      children: [
        { index: true, element: <Navigate to="/long-call" replace /> },
        { path: 'long-call', element: <LongCallPage /> },
        { path: 'long-put', element: <LongPutPage /> },
        { path: 'covered-call', element: <CoveredCallPage /> },
        { path: 'bull-call-spread', element: <BullCallSpreadPage /> },
        { path: 'bull-put-spread', element: <BullPutSpreadPage /> },
        { path: 'call-calendar-spread', element: <CallCalendarSpreadPage /> },
        { path: 'about', element: <AboutPage /> },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') },
)
