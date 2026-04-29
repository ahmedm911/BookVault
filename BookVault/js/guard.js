/* =========================================================
   BookVault — guard.js
   Route protection: redirects unauthenticated users to login.
   Include this script in ALL protected pages (dashboard.html).
========================================================= */

(function() {
  const SESSION_KEY = 'bv_current_user';

  function getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)); }
    catch { return null; }
  }

  const session = getSession();

  // Not logged in → send to login
  if (!session) {
    window.location.replace('login.html');
  }

  // Expose session to the rest of the page
  window.BV_USER = session;
})();
