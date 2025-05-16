// hamburger-fix.js - Reliable hamburger menu functionality for MenuList

document.addEventListener('DOMContentLoaded', function() {
  // Initialize hamburger menu toggle
  initializeHamburgerMenu();
  
  function initializeHamburgerMenu() {
    const hamburger = document.getElementById('hamburger');
    if (!hamburger) return;
    
    // Add click event listener to hamburger icon
    hamburger.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      
      // Toggle drawer open class on body
      document.body.classList.toggle('drawer-open');
    });
    
    // Close menu when clicking outside
    document.addEventListener('click', function(e) {
      const sideMenu = document.querySelector('.side-menu');
      
      // If drawer is open and click is outside menu and not on hamburger
      if (document.body.classList.contains('drawer-open') && 
          sideMenu && 
          !sideMenu.contains(e.target) && 
          !hamburger.contains(e.target)) {
        document.body.classList.remove('drawer-open');
      }
    });
    
    // Add click listeners to dashboard items
    const dashboardItems = document.querySelectorAll('.dashboard-item');
    dashboardItems.forEach(item => {
      item.addEventListener('click', function() {
        // Add active class to clicked item and remove from others
        dashboardItems.forEach(i => i.classList.remove('active'));
        this.classList.add('active');
        
        // Close drawer on mobile after selection
        if (window.innerWidth < 768) {
          document.body.classList.remove('drawer-open');
        }
      });
    });
  }
  
  // Make function available globally
  window.toggleHamburgerMenu = function() {
    document.body.classList.toggle('drawer-open');
  };
});
