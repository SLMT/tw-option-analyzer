import { alpha, createTheme } from '@mui/material/styles'

// Color tokens matching the MUI dashboard template (themePrimitives.ts)
const gray = {
  50:  'hsl(220, 35%, 97%)',
  100: 'hsl(220, 30%, 94%)',
  200: 'hsl(220, 20%, 88%)',
  300: 'hsl(220, 20%, 77%)',
  400: 'hsl(220, 20%, 65%)',
  500: 'hsl(220, 20%, 42%)',
  600: 'hsl(220, 20%, 35%)',
  700: 'hsl(220, 20%, 25%)',
  800: 'hsl(220, 30%, 10%)',
  900: 'hsl(220, 35%, 5%)',
}

const brand = {
  200: 'hsl(210, 100%, 80%)',
  300: 'hsl(210, 100%, 65%)',
  400: 'hsl(210, 98%, 48%)',
}

const theme = createTheme({
  // colorSchemes sets up CSS variables (var(--mui-palette-*)) which MUI X Charts
  // relies on for dark mode text and color tokens.
  colorSchemes: {
    dark: {
      palette: {
        background: {
          default: gray[900],
          paper:   gray[800],
        },
        primary: {
          main:  brand[300],
          light: brand[200],
          dark:  brand[400],
        },
        divider: gray[700],
        success: {
          main: 'hsl(120, 75%, 55%)',
        },
        error: {
          main: 'hsl(0, 90%, 65%)',
        },
        text: {
          primary:   'hsl(0, 0%, 100%)',
          secondary: gray[400],
        },
      },
    },
  },
  shape: {
    borderRadius: 8,
  },
  typography: {
    fontFamily: '"Noto Sans TC", sans-serif',
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
    subtitle1: { fontWeight: 600 },
    subtitle2: { fontWeight: 500 },
  },
  components: {
    // ── Surfaces ──────────────────────────────────────────────────────
    MuiPaper: {
      defaultProps: { elevation: 0 },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          padding: 16,
          gap: 16,
          backgroundColor: 'hsl(220, 20%, 18%)',
          border: `1px solid ${gray[700]}`,
          boxShadow: 'none',
          transition: 'all 100ms ease',
        },
      },
    },
    MuiCardContent: {
      styleOverrides: {
        root: {
          padding: 0,
          '&:last-child': { paddingBottom: 0 },
        },
      },
    },
    MuiCardHeader: {
      styleOverrides: {
        root: { padding: 0 },
      },
    },
    MuiCardActions: {
      styleOverrides: {
        root: { padding: 0 },
      },
    },
    // ── App bar ───────────────────────────────────────────────────────
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: alpha(gray[900], 0.9),
          backdropFilter: 'blur(8px)',
          borderBottom: `1px solid ${gray[700]}`,
          boxShadow: 'none',
        },
      },
    },
    // ── Inputs ────────────────────────────────────────────────────────
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: gray[700],
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: gray[500],
          },
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: { color: gray[400] },
      },
    },
    // ── Divider ───────────────────────────────────────────────────────
    MuiDivider: {
      styleOverrides: {
        root: { borderColor: gray[700] },
      },
    },
  },
})

export default theme
