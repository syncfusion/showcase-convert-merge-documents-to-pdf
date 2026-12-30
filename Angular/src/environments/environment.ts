// Set by scripts/build.mjs from environment variables of the same names. Empty in development.
declare const API_BASE_URL: string;
declare const SYNCFUSION_LICENSE_KEY: string;

// Leave blank for the local /Merge proxy or supply the hosted service base URL.
export const environment = {
  apiBaseUrl: (typeof API_BASE_URL === 'string' && API_BASE_URL) || '',
  syncfusionLicenseKey: (typeof SYNCFUSION_LICENSE_KEY === 'string' && SYNCFUSION_LICENSE_KEY) || '',
};
