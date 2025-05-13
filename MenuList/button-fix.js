// Direct fix for hamburger and cart buttons
(function() {
  // Function to run when DOM is loaded
  function fixButtons() {
    console.log('Applying button fixes...');
    
    // Fix 1: Hamburger button
    const hamburger = document.getElementById('hamburger');
    if (hamburger) {
      console.log('Found hamburger button, applying fix');
      
      // Clone and replace to remove existing handlers
      const newHamburger = hamburger.cloneNode(true);
      hamburger.parentNode.replaceChild(newHamburger, hamburger);
      
      // Add direct click handler
      newHamburger.style.cursor = 'pointer';
      newHamburger.style.zIndex = '100';
      
      newHamburger.onclick = function(e) {
        e.stopPropagation();
        console.log('Hamburger clicked!');
        document.body.classList.toggle('drawer-open');
      };
    } else {
      console.error('Hamburger button not found!');
    }
    
    // Fix 2: Cart icon button
    const cartIcon = document.getElementById('cart-icon');
    if (cartIcon) {
      console.log('Found cart icon, applying fix');
      
      // Clone and replace to remove existing handlers
      const newCartIcon = cartIcon.cloneNode(true);
      cartIcon.parentNode.replaceChild(newCartIcon, cartIcon);
      
      // Add direct click handler
      newCartIcon.style.cursor = 'pointer';
      newCartIcon.style.zIndex = '100';
      
      newCartIcon.onclick = function(e) {
        e.stopPropagation();
        console.log('Cart icon clicked!');
        
        // Find cart panel
        const cartPanel = document.getElementById('cart-panel');
        if (cartPanel) {
          cartPanel.classList.toggle('active');
        }
        
        // Or find cart modal
        const cartModal = document.getElementById('cart-modal');
        if (cartModal) {
          cartModal.classList.toggle('active');
        }
      };
    } else {
      console.error('Cart icon not found!');
    }
    
    // Fix 3: Cart close button
    const closeCart = document.getElementById('close-cart');
    if (closeCart) {
      console.log('Found close cart button, applying fix');
      
      // Clone and replace
      const newCloseCart = closeCart.cloneNode(true);
      closeCart.parentNode.replaceChild(newCloseCart, closeCart);
      
      // Add direct click handler
      newCloseCart.style.cursor = 'pointer';
      
      newCloseCart.onclick = function(e) {
        e.stopPropagation();
        console.log('Close cart button clicked!');
        
        // Find cart panel
        const cartPanel = document.getElementById('cart-panel');
        if (cartPanel) {
          cartPanel.classList.remove('active');
        }
        
        // Or find cart modal
        const cartModal = document.getElementById('cart-modal');
        if (cartModal) {
          cartModal.classList.remove('active');
        }
      };
    }
    
    // Fix 4: Dashboard items
    const dashboardItems = document.querySelectorAll('.dashboard-item');
    dashboardItems.forEach(function(item) {
      console.log('Found dashboard item, applying fix');
      
      // Clone and replace
      const newItem = item.cloneNode(true);
      item.parentNode.replaceChild(newItem, item);
      
      // Extract onclick URL
      const onclickAttr = newItem.getAttribute('onclick') || '';
      const match = onclickAttr.match(/location\.href='([^']+)'/);
      const targetUrl = match ? match[1] : '';
      
      newItem.style.cursor = 'pointer';
      
      newItem.onclick = function(e) {
        e.stopPropagation();
        console.log('Dashboard item clicked, navigating to:', targetUrl);
        if (targetUrl) {
          window.location.href = targetUrl;
        }
      };
    });
    
    console.log('All button fixes applied successfully!');
  }
  
  // Run when DOM is loaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fixButtons);
  } else {
    fixButtons();
  }
  
  // Also run after a short delay to catch any dynamic elements
  setTimeout(fixButtons, 1000);
})();
