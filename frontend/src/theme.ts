export const theme = {
  colors: {
    primary: "#2D5A27",
    primaryHover: "#1E401A",
    secondary: "#4A7C43",
    background: "#F9F8F6",
    surface: "#FFFFFF",
    textPrimary: "#1A1D1A",
    textSecondary: "#6B7268",
    border: "#E5E4E0",
    danger: "#E63E11",
    muted: "#9AA095",
    // Nutri-Score
    nutriA: "#038141",
    nutriB: "#85BB2F",
    nutriC: "#FECB02",
    nutriD: "#EE8100",
    nutriE: "#E63E11",
    // NOVA
    nova1: "#00A05A",
    nova2: "#FFC800",
    nova3: "#FF8200",
    nova4: "#FF0000",
  },
  spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
  radius: { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 },
};

export const nutriColor = (g?: string | null): string => {
  switch ((g || "").toLowerCase()) {
    case "a":
      return theme.colors.nutriA;
    case "b":
      return theme.colors.nutriB;
    case "c":
      return theme.colors.nutriC;
    case "d":
      return theme.colors.nutriD;
    case "e":
      return theme.colors.nutriE;
    default:
      return theme.colors.muted;
  }
};

export const novaColor = (n?: number | null): string => {
  switch (n) {
    case 1:
      return theme.colors.nova1;
    case 2:
      return theme.colors.nova2;
    case 3:
      return theme.colors.nova3;
    case 4:
      return theme.colors.nova4;
    default:
      return theme.colors.muted;
  }
};

export const novaLabel = (n?: number | null): string => {
  switch (n) {
    case 1:
      return "Unprocessed";
    case 2:
      return "Processed ingredients";
    case 3:
      return "Processed foods";
    case 4:
      return "Ultra-processed";
    default:
      return "Unknown";
  }
};
