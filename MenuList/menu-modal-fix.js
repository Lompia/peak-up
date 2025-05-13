// Menu Modal Fix - Creates the exact modal shown in the screenshot
document.addEventListener('DOMContentLoaded', function() {
  console.log('Menu modal fix loaded');
  
  // Apply click handlers to all menu items
  function makeItemsClickable() {
    const menuItems = document.querySelectorAll('.menu-item');
    console.log('Found menu items:', menuItems.length);
    
    menuItems.forEach(item => {
      // Clean up by removing previous handlers
      const newItem = item.cloneNode(true);
      item.parentNode.replaceChild(newItem, item);
      
      // Add proper styling
      newItem.style.cursor = 'pointer';
      
      // Add click handler
      newItem.addEventListener('click', function() {
        const itemId = this.getAttribute('data-id');
        const itemName = this.getAttribute('data-name');
        const itemPrice = parseFloat(this.getAttribute('data-price'));
        const itemImage = this.querySelector('img').src;
        
        console.log('Menu item clicked:', itemName);
        
        // Show the exact modal from the screenshot
        showExactModal(itemId, itemName, itemPrice, itemImage);
      });
    });
  }
  
  // Show a modal exactly like the one in the screenshot
  function showExactModal(itemId, itemName, itemPrice, itemImage) {
    // Get description from predefined list
    const descriptions = {
      'd1': 'A classic Filipino dish of meat marinated in vinegar, soy sauce, and garlic, then slowly cooked until tender. Served with steamed rice.',
      'd2': 'A sour and savory Filipino soup made with tamarind, various vegetables, and your choice of meat or seafood.',
      'd3': 'A rich and creamy Filipino stew made with oxtail and vegetables in a peanut sauce. Served with shrimp paste on the side.',
      'd4': 'Crispy deep-fried pork belly slices served with a special dipping sauce.',
      'd5': 'Crispy fried noodles topped with meat, seafood, and vegetables in a thick gravy sauce.',
      'b1': 'Refreshing sweetened tea served over ice, perfect for hot days.',
      'b2': 'Fresh calamansi juice sweetened to perfection, a Filipino citrus favorite.',
      'b3': 'A refreshing mix of sweetened gelatin, sago pearls, and brown sugar syrup.',
      'b4': 'Fresh young coconut water with tender coconut meat.',
      'b5': 'Freshly brewed coffee using locally sourced beans.',
      'ds1': 'A smooth and creamy Filipino caramel custard made with egg yolks and milk.',
      'ds2': 'A popular Filipino dessert with shaved ice, sweet beans, fruits, and ice cream.',
      'ds3': 'Sweet and sticky Filipino rice cake made with glutinous rice and coconut milk.',
      'ds4': 'Traditional Filipino rice cake cooked in banana leaves, topped with salted egg and cheese.',
      'ds5': 'Steamed Filipino rice cakes, soft and fluffy with a slightly sweet taste.',
      's1': 'A sweet and creamy mix of fresh tropical fruits in cream.',
      's2': 'Grilled eggplant salad with tomatoes, onions, and vinegar dressing.',
      's3': 'Tangy green mango strips with shrimp paste dressing.',
      's4': 'Fresh cucumber slices with tomatoes and onions in vinegar dressing.',
      's5': 'Creamy macaroni salad with vegetables, chicken, and pineapple.'
    };
    
    const itemDescription = descriptions[itemId] || 'A delicious menu item.';
    
    // Remove any existing modals
    const existingModal = document.getElementById('exact-item-modal');
    if (existingModal) {
      existingModal.remove();
    }
    
    // Create modal container
    const modalContainer = document.createElement('div');
    modalContainer.id = 'exact-item-modal';
    modalContainer.style.position = 'fixed';
    modalContainer.style.top = '0';
    modalContainer.style.left = '0';
    modalContainer.style.width = '100%';
    modalContainer.style.height = '100%';
    modalContainer.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
    modalContainer.style.display = 'flex';
    modalContainer.style.justifyContent = 'center';
    modalContainer.style.alignItems = 'center';
    modalContainer.style.zIndex = '1000';
    
    // Create modal content
    const modalContent = document.createElement('div');
    modalContent.style.backgroundColor = 'white';
    modalContent.style.borderRadius = '10px';
    modalContent.style.width = '90%';
    modalContent.style.maxWidth = '400px';
    modalContent.style.maxHeight = '90vh';
    modalContent.style.overflow = 'auto';
    modalContent.style.position = 'relative';
    modalContent.style.padding = '0';
    modalContent.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.15)';
    
    // Close button
    const closeButton = document.createElement('div');
    closeButton.innerHTML = '×';
    closeButton.style.position = 'absolute';
    closeButton.style.top = '10px';
    closeButton.style.right = '15px';
    closeButton.style.fontSize = '24px';
    closeButton.style.cursor = 'pointer';
    closeButton.style.color = 'white';
    closeButton.style.zIndex = '10';
    closeButton.style.textShadow = '0 0 3px rgba(0, 0, 0, 0.5)';
    
    closeButton.addEventListener('click', function() {
      modalContainer.remove();
    });
    
    // Create modal HTML structure exactly like the screenshot
    modalContent.innerHTML = `
      <div style="width: 100%; height: 200px; overflow: hidden; border-radius: 10px 10px 0 0; position: relative;">
        <img src="${itemImage}" alt="${itemName}" style="width: 100%; height: 100%; object-fit: cover;">
      </div>
      <div style="padding: 20px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
          <h2 style="margin: 0; font-size: 24px; color: #333;">${itemName}</h2>
          <p style="margin: 0; color: #396C03; font-weight: bold; font-size: 18px;">₱${itemPrice.toFixed(2)}</p>
        </div>
        
        <p style="color: #666; margin-bottom: 20px; line-height: 1.5;">
          ${itemDescription}
        </p>
        
        <div style="margin-bottom: 20px;">
          <p style="margin-bottom: 8px; font-weight: 500;">Quantity:</p>
          <div style="display: flex; align-items: center;">
            <button id="decrease-quantity" style="width: 36px; height: 36px; border: 1px solid #ddd; background: none; border-radius: 4px 0 0 4px; cursor: pointer; font-size: 18px;">−</button>
            <input type="text" id="quantity-input" value="1" style="width: 40px; height: 36px; border: 1px solid #ddd; border-left: none; border-right: none; text-align: center; font-size: 16px;">
            <button id="increase-quantity" style="width: 36px; height: 36px; border: 1px solid #ddd; background: none; border-radius: 0 4px 4px 0; cursor: pointer; font-size: 18px;">+</button>
          </div>
        </div>
        
        <div style="display: flex; gap: 10px;">
          <button id="cancel-button" style="flex: 1; padding: 12px; border: 1px solid #ddd; background-color: #f5f5f5; border-radius: 5px; cursor: pointer; font-weight: 500;">Cancel</button>
          <button id="add-to-cart-button" style="flex: 1; padding: 12px; border: none; background-color: #396C03; color: white; border-radius: 5px; cursor: pointer; font-weight: 500;">Add to Cart</button>
        </div>
      </div>
    `;
    
    // Add elements to the DOM
    modalContainer.appendChild(closeButton);
    modalContainer.appendChild(modalContent);
    document.body.appendChild(modalContainer);
    
    // Handle quantity buttons
    const quantityInput = document.getElementById('quantity-input');
    const decreaseBtn = document.getElementById('decrease-quantity');
    const increaseBtn = document.getElementById('increase-quantity');
    
    decreaseBtn.addEventListener('click', function() {
      let value = parseInt(quantityInput.value);
      if (value > 1) {
        quantityInput.value = value - 1;
      }
    });
    
    increaseBtn.addEventListener('click', function() {
      let value = parseInt(quantityInput.value);
      quantityInput.value = value + 1;
    });
    
    // Handle cancel button
    const cancelBtn = document.getElementById('cancel-button');
    cancelBtn.addEventListener('click', function() {
      modalContainer.remove();
    });
    
    // Handle add to cart button
    const addToCartBtn = document.getElementById('add-to-cart-button');
    addToCartBtn.addEventListener('click', function() {
      const quantity = parseInt(quantityInput.value);
      
      // Get cart from localStorage
      const cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
      
      // Check if item already exists in cart
      const existingItemIndex = cartItems.findIndex(item => item.id === itemId);
      
      if (existingItemIndex !== -1) {
        // Update quantity if item exists
        cartItems[existingItemIndex].quantity += quantity;
      } else {
        // Add new item if it doesn't exist
        cartItems.push({
          id: itemId,
          name: itemName,
          price: itemPrice,
          image: itemImage,
          quantity: quantity
        });
      }
      
      // Save to localStorage
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
      
      // Update cart count in the UI
      const cartCount = document.getElementById('cart-count');
      if (cartCount) {
        let totalItems = 0;
        cartItems.forEach(item => {
          totalItems += item.quantity;
        });
        cartCount.textContent = totalItems;
        cartCount.classList.add('visible');
      }
      
      // Close modal
      modalContainer.remove();
      
      // Show confirmation message
      const confirmationMsg = document.createElement('div');
      confirmationMsg.textContent = `${itemName} added to cart!`;
      confirmationMsg.style.position = 'fixed';
      confirmationMsg.style.bottom = '20px';
      confirmationMsg.style.left = '50%';
      confirmationMsg.style.transform = 'translateX(-50%)';
      confirmationMsg.style.backgroundColor = '#396C03';
      confirmationMsg.style.color = 'white';
      confirmationMsg.style.padding = '10px 20px';
      confirmationMsg.style.borderRadius = '5px';
      confirmationMsg.style.zIndex = '1000';
      document.body.appendChild(confirmationMsg);
      
      // Remove confirmation after 3 seconds
      setTimeout(() => {
        confirmationMsg.remove();
      }, 3000);
    });
    
    // Close modal when clicking outside
    modalContainer.addEventListener('click', function(e) {
      if (e.target === modalContainer) {
        modalContainer.remove();
      }
    });
  }
  
  // Run immediately
  makeItemsClickable();
  
  // Also run after a short delay to catch any dynamically added items
  setTimeout(makeItemsClickable, 1000);
});
