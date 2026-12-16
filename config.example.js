/* ASCEND online play settings. Copy this file to config.js next to index.html and fill in the values
   from your Firebase project (Project settings > Your apps > Web app > SDK setup and configuration > Config).
   These values identify your project; they are not secret passwords. Security comes from firestore.rules.
   Without config.js, ASCEND stays fully offline and online play says it is not set up. See docs/ONLINE.md. */
window.ASCEND_ONLINE = {
  apiKey: 'PASTE-YOUR-API-KEY',
  authDomain: 'your-project.firebaseapp.com',
  projectId: 'your-project',
  storageBucket: 'your-project.appspot.com',
  messagingSenderId: '000000000000',
  appId: '1:000000000000:web:0000000000000000'
};
