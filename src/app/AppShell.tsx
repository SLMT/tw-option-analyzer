import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { STRATEGIES } from '../config/strategies'

export default function AppShell() {
  const { pathname } = useLocation()
  const tabValue = STRATEGIES.some(s => s.path === pathname) ? pathname : false

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div">
            台灣選擇權分析器
          </Typography>
        </Toolbar>
        <Tabs
          value={tabValue}
          variant="scrollable"
          scrollButtons="auto"
          textColor="inherit"
          indicatorColor="secondary"
        >
          {STRATEGIES.map(s => (
            <Tab
              key={s.path}
              label={s.label}
              value={s.path}
              component={Link}
              to={s.path}
            />
          ))}
        </Tabs>
      </AppBar>
      <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
        <Outlet />
      </Box>
    </Box>
  )
}
