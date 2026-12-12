import { createTheme } from '@mui/material/styles';

// Follows the operating system until the user picks a scheme. The default selector ("media")
// would ignore that choice.
export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'data' },
  colorSchemes: { light: true, dark: true },
});
