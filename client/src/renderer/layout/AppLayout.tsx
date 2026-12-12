import AssignmentIcon from '@mui/icons-material/Assignment';
import DashboardIcon from '@mui/icons-material/Dashboard';
import DescriptionIcon from '@mui/icons-material/Description';
import EngineeringIcon from '@mui/icons-material/Engineering';
import HomeWorkIcon from '@mui/icons-material/HomeWork';
import LogoutIcon from '@mui/icons-material/Logout';
import PaymentsIcon from '@mui/icons-material/Payments';
import SettingsIcon from '@mui/icons-material/Settings';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';
import { useMeQuery } from '../api';
import { signedOut } from '../auth/authSlice';
import { useAppDispatch } from '../hooks';
import { ProjectSwitcher } from '../projects/ProjectSwitcher';

const WIDTH = 240;

const items = [
  { to: '/', key: 'overview', Icon: DashboardIcon },
  { to: '/projects', key: 'projects', Icon: HomeWorkIcon },
  { to: '/tasks', key: 'tasks', Icon: AssignmentIcon },
  { to: '/costs', key: 'costs', Icon: PaymentsIcon },
  { to: '/documents', key: 'documents', Icon: DescriptionIcon },
  { to: '/contractors', key: 'contractors', Icon: EngineeringIcon },
  { to: '/settings', key: 'settings', Icon: SettingsIcon },
] as const;

export function AppLayout() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const { data: user } = useMeQuery();

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Drawer
        variant="permanent"
        sx={{ width: WIDTH, flexShrink: 0, '& .MuiDrawer-paper': { width: WIDTH } }}
      >
        <Typography variant="h6" component="div" sx={{ p: 2 }}>
          {t('app.title')}
        </Typography>
        <Divider />
        <ProjectSwitcher />
        <List component="nav" aria-label={t('nav.label')} sx={{ flexGrow: 1 }}>
          {items.map(({ to, key, Icon }) => (
            <ListItem key={key} component="div" disablePadding>
              <ListItemButton
                component={NavLink}
                to={to}
                end={to === '/'}
                sx={{ '&.active': { bgcolor: 'action.selected', fontWeight: 'fontWeightMedium' } }}
              >
                <ListItemIcon>
                  <Icon />
                </ListItemIcon>
                <ListItemText primary={t(`nav.${key}`)} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
        <Divider />
        <ListItemButton sx={{ flexGrow: 0 }} onClick={() => dispatch(signedOut())}>
          <ListItemIcon>
            <LogoutIcon />
          </ListItemIcon>
          <ListItemText primary={t('auth.signOut')} secondary={user?.displayName} />
        </ListItemButton>
      </Drawer>
      <Box component="main" sx={{ flexGrow: 1, minWidth: 0, p: 3 }}>
        <Outlet />
      </Box>
    </Box>
  );
}
