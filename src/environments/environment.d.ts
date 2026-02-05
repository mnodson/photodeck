export interface Environment {
  production: boolean;
  imageBaseUrl: string;
  firebase: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
    measurementId: string;
  };
  github?: {
    owner: string;
    repo: string;
    branch: string;
    token: string;
  };
  allowedAdminEmails: string[];
  /** Default tenant slug for local development (only used when no other resolution strategy succeeds) */
  devTenantSlug?: string;
}
