// hamburger-fix.js - Standalone hamburger menu functionality script

document.addEventListener('DOMContentLoaded', function() {
  initializeHamburgerMenu();
});

// Function to initialize hamburger menu functionality
function initializeHamburgerMenu() {
  const hamburger = document.getElementById('hamburger');
  const body = document.body;
  
  if (!hamburger) {
    console.error('Hamburger menu element not found');
    return;
  }
  
  // Remove any existing event listeners
  const newHamburger = hamburger.cloneNode(true);
  hamburger.parentNode.replaceChild(newHamburger, hamburger);
  
  // Add fresh event listener
  newHamburger.addEventListener('click', function(e) {
    e.preventDefault();
    e.stopPropagation();
    body.classList.toggle('drawer-open');
    console.log('Hamburger clicked, drawer-open class:', body.classList.contains('drawer-open'));
  });
  
  // Add click outside to close menu
  document.addEventListener('click', function(e) {
    // If menu is open and click is outside menu
    if (body.classList.contains('drawer-open') && 
        !e.target.closest('.side-menu') && 
        !e.target.closest('#hamburger')) {
      body.classList.remove('drawer-open');
    }
  });
}

// Make function globally available
window.initializeHamburgerMenu = initializeHamburgerMenu;
