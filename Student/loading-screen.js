// Loading Screen Control
document.addEventListener('DOMContentLoaded', function() {
  const loadingScreen = document.querySelector('.loading-screen');
  
  // Show loading screen initially
  if (loadingScreen) {
    loadingScreen.style.display = 'flex';
  }
  
  // Function to hide loading screen (called from other scripts)
  window.hideLoadingScreen = function() {
    if (loadingScreen) {
      loadingScreen.style.display = 'none';
    }
  };
});
