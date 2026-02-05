import { Environment } from './environment.d';

// This file is for development environment
export const environment: Environment = {
  production: false,
  // Local development: serve images from local HTTP server
  // Run: python3 -m http.server 8080 in your images directory
  imageBaseUrl: 'https://mnodson.github.io/recreate-studio-images',

  // Firebase configuration for development
  // Replace these values with your Firebase project credentials
  firebase: {
    apiKey: 'AIzaSyDP6PQ_aQtE9M_zB2n-TiU6HY2mfKxm5BU',
    authDomain: 'photodeck-881c2.firebaseapp.com',
    projectId: 'photodeck-881c2',
    storageBucket: 'photodeck-881c2.firebasestorage.app',
    messagingSenderId: '137363186256',
    appId: '1:137363186256:web:c904cb50714acfed166755',
    measurementId: "G-DLMK3QTHCV"
  },

  // GitHub configuration for image uploads
  // Generate a Personal Access Token at: https://github.com/settings/tokens
  // Required permissions: Contents (Read and Write)
  // IMPORTANT: For local development, replace 'YOUR_GITHUB_PAT_HERE' with your actual PAT
  // Never commit your actual token to the repository
  github: {
    owner: 'mnodson',
    repo: 'recreate-studio-images',
    branch: 'main',
    token: 'YOUR_GITHUB_PAT_HERE' // Replace with your GitHub PAT for local development
  },

  // Admin access control - only these email addresses can access the admin panel
  allowedAdminEmails: [
    'mark.nodson@gmail.com' // Mark
    ,'barnthson@gmail.com' // Laura
    ,'donna.nodson@gmail.com' // Donna
  ],

  // Default tenant for local development (change this to test different tenants)
  // You can also use ?tenant=slug in the URL to override
  devTenantSlug: 'photodeck'
};
