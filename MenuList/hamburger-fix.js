// Simple hamburger menu fix
document.addEventListener('DOMContentLoaded', function() {
  console.log('Hamburger fix script loaded');
  
  // Get hamburger element
  const hamburger = document.getElementById('hamburger');
  const sideMenu = document.querySelector('.side-menu');
  
  // Add click handler to hamburger icon
  if (hamburger) {
    // Remove any existing event listeners
    const newHamburger = hamburger.cloneNode(true);
    hamburger.parentNode.replaceChild(newHamburger, hamburger);
    
    // Add new event listener
    newHamburger.addEventListener('click', function(e) {
      console.log('Hamburger clicked');
      document.body.classList.toggle('drawer-open');
      e.stopPropagation();
    });
    
    // Make sure it's styled as clickable
    newHamburger.style.cursor = 'pointer';
  }
  
  // Add click handler to document to close the menu when clicking outside
  document.addEventListener('click', function(e) {
    if (document.body.classList.contains('drawer-open')) {
      // Check if click is outside the side menu
      if (sideMenu && !sideMenu.contains(e.target) && e.target !== hamburger) {
        document.body.classList.remove('drawer-open');
      }
    }
  });
  
  console.log('Hamburger menu fix applied');
});
