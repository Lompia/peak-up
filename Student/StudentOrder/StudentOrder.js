document.addEventListener('DOMContentLoaded', () => {
    // Get modal elements
    const signoutModal = document.getElementById('signout-modal');
    const cancelSignoutBtn = document.getElementById('cancel-signout');
    const confirmSignoutBtn = document.getElementById('confirm-signout');
    const signoutBtn = document.querySelector('.sign-out-button');
  
    // Show modal when sign out button is clicked
    signoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      signoutModal.style.display = 'flex';
    });
  
    // Hide modal when cancel is clicked
    cancelSignoutBtn.addEventListener('click', () => {
      signoutModal.style.display = 'none';
    });
  
    // Handle sign out when confirm is clicked
    confirmSignoutBtn.addEventListener('click', async () => {
      try {
        // Redirect to login page
        window.location.href = '../../CustomerLogin/UserLogin/UserLogin.html';
      } catch (error) {
        console.error('Error signing out:', error);
      }
    });
  
    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
      if (e.target === signoutModal) {
        signoutModal.style.display = 'none';
      }
    });
  });