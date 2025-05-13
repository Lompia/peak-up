// Emergency force-click solution
// This script bypasses normal event handling to make menu items clickable

(function() {
  // Function to apply force clicks that runs immediately and repeatedly
  function forceClickable() {
    console.log("Forcing menu items to be clickable...");
    
    // Get all menu items
    const menuItems = document.querySelectorAll('.menu-item');
    console.log(`Found ${menuItems.length} menu items to make clickable`);
    
    // For each menu item
    menuItems.forEach(item => {
      // Make it visibly clickable
      item.style.cursor = 'pointer';
      item.style.position = 'relative';
      item.style.zIndex = '100';
      
      // Stop propagation on all children to prevent interference
      Array.from(item.children).forEach(child => {
        child.style.pointerEvents = 'none';
      });
      
      // Force an inline onclick attribute for maximum compatibility
      item.setAttribute('data-forced-click', 'true');
      
      // Add a completely separate click handler that uses addEventListener
      item.addEventListener('click', handleItemClick, true);
      
      // Also add mousedown and mouseup handlers to catch all possible events
      item.addEventListener('mousedown', function(e) {
        e.stopPropagation();
      }, true);
      
      item.addEventListener('mouseup', function(e) {
        e.stopPropagation();
        handleItemClick.call(this, e);
      }, true);
    });
  }
  
  // Function to handle item clicks
  function handleItemClick(e) {
    // Prevent any other handlers from running
    e.stopPropagation();
    e.preventDefault();
    
    console.log('⭐ Force click detected on menu item!');
    
    // Get data from the menu item
    const item = this;
    const itemId = item.getAttribute('data-id');
    const itemName = item.getAttribute('data-name');
    const itemPrice = parseFloat(item.getAttribute('data-price'));
    const itemImage = item.querySelector('img')?.src || '';
    
    console.log(`Item clicked: ${itemName} (${itemId}) - ₱${itemPrice}`);
    
    // Create the modal directly instead of relying on existing functions
    let modal = document.getElementById('force-modal');
    
    if (!modal) {
      // Create modal from scratch
      modal = document.createElement('div');
      modal.id = 'force-modal';
      modal.style.position = 'fixed';
      modal.style.top = '0';
      modal.style.left = '0';
      modal.style.width = '100%';
      modal.style.height = '100%';
      modal.style.backgroundColor = 'rgba(0, 0, 0, 0.75)';
      modal.style.display = 'flex';
      modal.style.alignItems = 'center';
      modal.style.justifyContent = 'center';
      modal.style.zIndex = '9999';
      document.body.appendChild(modal);
    } else {
      // If modal exists, clear it and show it
      modal.innerHTML = '';
      modal.style.display = 'flex';
    }
    
    // Get description from hardcoded list if available
    const descriptions = {
      'd1': 'A classic Filipino dish of meat marinated in vinegar, soy sauce, and garlic, then slowly cooked until tender.',
      'd2': 'A sour and savory Filipino soup made with tamarind, vegetables, and meat or seafood.',
      'd3': 'A rich and creamy Filipino stew made with oxtail and vegetables in a peanut sauce.',
      'd4': 'Crispy deep-fried pork belly slices served with a special dipping sauce.',
      'd5': 'Stir-fried noodles with vegetables, meat, and seafood in a savory sauce.',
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
    
    // Create modal content
    const modalContent = document.createElement('div');
    modalContent.style.backgroundColor = 'white';
    modalContent.style.padding = '20px';
    modalContent.style.borderRadius = '10px';
    modalContent.style.width = '90%';
    modalContent.style.maxWidth = '500px';
    modalContent.style.position = 'relative';
    
    // Add content
    modalContent.innerHTML = `
      <button id="close-force-modal" style="position: absolute; top: 10px; right: 10px; background: none; border: none; font-size: 20px; cursor: pointer;">×</button>
      <div style="display: flex; gap: 20px; margin-bottom: 20px;">
        <img src="${itemImage}" alt="${itemName}" style="width: 100px; height: 100px; object-fit: cover; border-radius: 8px;">
        <div>
          <h2 style="margin: 0; color: #396C03;">${itemName}</h2>
          <p style="margin: 5px 0; font-weight: bold; color: #396C03;">₱${itemPrice.toFixed(2)}</p>
          <p style="margin-top: 10px;">${itemDescription}</p>
        </div>
      </div>
      <div style="display: flex; justify-content: space-between; margin-top: 20px;">
        <div style="display: flex; align-items: center;">
          <label for="force-quantity" style="margin-right: 10px;">Quantity:</label>
          <div style="display: flex; align-items: center; border: 1px solid #ccc; border-radius: 5px;">
            <button id="decrease-force-quantity" style="width: 30px; height: 30px; background: none; border: none; cursor: pointer;">-</button>
            <input id="force-quantity" type="number" value="1" min="1" style="width: 40px; text-align: center; border: none; font-size: 16px;">
            <button id="increase-force-quantity" style="width: 30px; height: 30px; background: none; border: none; cursor: pointer;">+</button>
          </div>
        </div>
        <button id="add-to-cart-force" style="background-color: #396C03; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-weight: bold;">Add to Cart</button>
      </div>
    `;
    
    modal.appendChild(modalContent);
    
    // Close modal when clicking outside
    modal.addEventListener('click', function(e) {
      if (e.target === modal) {
        modal.style.display = 'none';
      }
    });
    
    // Set up close button
    const closeBtn = document.getElementById('close-force-modal');
    closeBtn.addEventListener('click', function() {
      modal.style.display = 'none';
    });
    
    // Set up quantity buttons
    const quantityInput = document.getElementById('force-quantity');
    
    document.getElementById('decrease-force-quantity').addEventListener('click', function() {
      const currentVal = parseInt(quantityInput.value);
      if (currentVal > 1) {
        quantityInput.value = currentVal - 1;
      }
    });
    
    document.getElementById('increase-force-quantity').addEventListener('click', function() {
      const currentVal = parseInt(quantityInput.value);
      quantityInput.value = currentVal + 1;
    });
    
    // Set up add to cart button
    document.getElementById('add-to-cart-force').addEventListener('click', function() {
      const quantity = parseInt(quantityInput.value);
      
      // Add to cart
      const cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
      const existingItem = cartItems.find(i => i.id === itemId);
      
      if (existingItem) {
        existingItem.quantity += quantity;
      } else {
        cartItems.push({
          id: itemId,
          name: itemName,
          price: itemPrice,
          image: itemImage,
          quantity: quantity
        });
      }
      
      // Save cart
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
      
      // Update UI
      const cartCount = document.getElementById('cart-count');
      if (cartCount) {
        const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
        cartCount.textContent = totalItems;
        cartCount.classList.add('visible');
      }
      
      // Show confirmation
      const confirmDiv = document.createElement('div');
      confirmDiv.style.position = 'fixed';
      confirmDiv.style.bottom = '20px';
      confirmDiv.style.right = '20px';
      confirmDiv.style.padding = '10px 20px';
      confirmDiv.style.backgroundColor = '#396C03';
      confirmDiv.style.color = 'white';
      confirmDiv.style.borderRadius = '5px';
      confirmDiv.style.zIndex = '10000';
      confirmDiv.textContent = `${itemName} added to cart!`;
      document.body.appendChild(confirmDiv);
      
      // Hide confirmation after 3 seconds
      setTimeout(() => {
        confirmDiv.remove();
      }, 3000);
      
      // Close modal
      modal.style.display = 'none';
    });
  }
  
  // Run immediately
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      forceClickable();
      // Run multiple times to catch any dynamic changes
      setInterval(forceClickable, 2000);
    });
  } else {
    forceClickable();
    // Run multiple times to catch any dynamic changes
    setInterval(forceClickable, 2000);
  }
})();
