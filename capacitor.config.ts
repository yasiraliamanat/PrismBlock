interface CapacitorConfigShape {
  appId: string;
  appName: string;
  webDir: string;
  server?: {
    androidScheme?: 'https' | 'http';
  };
  android?: {
    backgroundColor?: string;
    allowMixedContent?: boolean;
  };
  plugins?: Record<string, Record<string, unknown>>;
}

const config: CapacitorConfigShape = {
  appId: 'com.prismblock.puzzle',
  appName: 'PrismBlock',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#0B1124',
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#0B1124',
      showSpinner: false,
    },
  },
};

export default config;
