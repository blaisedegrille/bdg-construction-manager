import { createTheme } from '@mui/material/styles';

// With both schemes enabled MUI follows the operating system's light/dark setting.
export const theme = createTheme({
  cssVariables: true,
  colorSchemes: { light: true, dark: true },
});
