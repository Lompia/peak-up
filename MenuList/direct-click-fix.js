// Direct click fix for menu items
// This script will run after the page loads to force menu items to be clickable
document.addEventListener('DOMContentLoaded', function() {
  console.log('Direct click fix loaded');
  
  // Force direct click event on all menu items
  function forceMenuItemsClickable() {
    // Target all menu items
    const menuItems = document.querySelectorAll('.menu-item');
    console.log('Found menu items:', menuItems.length);
    
    menuItems.forEach(item => {
      // Remove any existing onclick handlers and clone the element to ensure clean state
      const newItem = item.cloneNode(true);
      item.parentNode.replaceChild(newItem, item);
      
      // Create direct force click handler with inline attribute for maximum compatibility
      newItem.setAttribute('onclick', 'this._forceClickHandler(event)');
      
      // Define the force click handler
      newItem._forceClickHandler = function(event) {
        event.stopPropagation();
        console.log('Force click handler activated for:', this.getAttribute('data-name'));
        
        // Get item data
        const itemId = this.getAttribute('data-id');
        const itemName = this.getAttribute('data-name');
        const itemPrice = parseFloat(this.getAttribute('data-price'));
        const itemCategory = this.getAttribute('data-category');
        const itemImage = this.querySelector('img')?.src || '';
        
        // Log the click for debugging
        console.log(`Menu item clicked: ${itemName} (${itemId}) - ${itemPrice}`);
        
        // Get description from global object or use default
        let itemDescription = '';
        try {
          // Try to access the global itemDescriptions object
          if (window.itemDescriptions && window.itemDescriptions[itemId]) {
            itemDescription = window.itemDescriptions[itemId];
          }
        } catch (e) {
          console.log('Could not access itemDescriptions:', e);
        }
        
        // Show item details modal if the global function exists
        if (typeof window.showItemDetailsModal === 'function') {
          window.showItemDetailsModal({
            id: itemId,
            name: itemName,
            price: itemPrice,
            category: itemCategory,
            image: itemImage,
            description: itemDescription || 'A delicious menu item.'
          });
        } else {
          // Fallback: Simple alert if showItemDetailsModal not available
          alert(`${itemName} - ₱${itemPrice}\n${itemDescription || 'A delicious menu item.'}`);
        }
      };
      
      // Make the item look clickable
      newItem.style.cursor = 'pointer';
      newItem.style.position = 'relative';
      newItem.style.zIndex = '10';
      
      // Add hover effect
      newItem.addEventListener('mouseenter', function() {
        this.style.transform = 'translateY(-5px)';
        this.style.boxShadow = '0 5px 15px rgba(0, 0, 0, 0.2)';
        this.style.transition = 'transform 0.2s, box-shadow 0.2s';
      });
      
      newItem.addEventListener('mouseleave', function() {
        this.style.transform = '';
        this.style.boxShadow = '';
      });
      
      console.log('Force click handler added to:', itemName);
    });
  }
  
  // Run the fix immediately
  forceMenuItemsClickable();
  
  // Also run it after a short delay to catch dynamically added items
  setTimeout(forceMenuItemsClickable, 1000);
  setTimeout(forceMenuItemsClickable, 2000);
  
  // Watch for any new menu items being added
  const observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
      if (mutation.addedNodes.length) {
        console.log('New nodes added, checking for menu items...');
        forceMenuItemsClickable();
      }
    });
  });
  
  // Start observing the document for menu list changes
  observer.observe(document, { 
    childList: true, 
    subtree: true 
  });
});
