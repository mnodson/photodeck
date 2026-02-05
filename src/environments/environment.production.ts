import { Environment } from './environment.d';

// This file is for production environment
export const environment: Environment = {
  production: true,
  // Production: Replace [YOUR_USERNAME] with your GitHub username
  // Replace [REPO_NAME] with your images repository name (e.g., 'recreate-studio-images')
  imageBaseUrl: 'https://mnodson.github.io/recreate-studio-images',

  // Firebase configuration for production (photodeck-881c2)
  firebase: {
    apiKey: 'AIzaSyDP6PQ_aQtE9M_zB2n-TiU6HY2mfKxm5BU',
    authDomain: 'photodeck-881c2.firebaseapp.com',
    projectId: 'photodeck-881c2',
    storageBucket: 'photodeck-881c2.firebasestorage.app',
    messagingSenderId: '137363186256',
    appId: '1:137363186256:web:c904cb50714acfed166755',
    measurementId: 'G-DLMK3QTHCV'
  },

  // GitHub configuration for image uploads
  // Token will be injected during build from environment variable
  github: {
    owner: 'mnodson',
    repo: 'recreate-studio-images',
    branch: 'main',
    token: '${GITHUB_UPLOAD_TOKEN}' // Will be replaced during build
  },

  // Admin access control - only these email addresses can access the admin panel
  allowedAdminEmails: [
    'mark.nodson@gmail.com' // Mark
    , 'barnthson@gmail.com' // Laura
    , 'donna.nodson@gmail.com' // Donna
  ]
};
