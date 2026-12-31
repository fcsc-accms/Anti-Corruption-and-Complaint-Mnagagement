import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'gov.fcsc.accms',
  appName: 'FCSC ACCMS',
  webDir: 'out',
  server: {
    url: 'https://frontend-production-eb1ad00e.up.railway.app',
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
