// Direct fix for menu item clickability
document.addEventListener('DOMContentLoaded', function() {
  console.log('Menu item fix script loaded');
  
  // Function to handle item click
  function handleItemClick(item) {
    console.log('Item clicked:', item.dataset.name);
    
    // Get item data
    const itemId = item.dataset.id;
    const itemName = item.dataset.name;
    const itemPrice = parseFloat(item.dataset.price);
    const itemCategory = item.dataset.category;
    const itemImage = item.querySelector('img').src;
    
    // Get or create modal elements
    let modal = document.getElementById('simple-item-modal');
    
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'simple-item-modal';
      modal.style.position = 'fixed';
      modal.style.top = '0';
      modal.style.left = '0';
      modal.style.width = '100%';
      modal.style.height = '100%';
      modal.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
      modal.style.display = 'flex';
      modal.style.alignItems = 'center';
      modal.style.justifyContent = 'center';
      modal.style.zIndex = '9999';
      
      document.body.appendChild(modal);
      
      // Close modal when clicking outside
      modal.addEventListener('click', function(e) {
        if (e.target === modal) {
          modal.style.display = 'none';
        }
      });
    } else {
      // Clear modal content
      modal.innerHTML = '';
      modal.style.display = 'flex';
    }
    
    // Create modal content
    const content = document.createElement('div');
    content.style.backgroundColor = 'white';
    content.style.padding = '20px';
    content.style.borderRadius = '10px';
    content.style.maxWidth = '500px';
    content.style.width = '90%';
    content.style.display = 'flex';
    content.style.flexDirection = 'column';
    content.style.gap = '15px';
    
    // Create close button
    const closeBtn = document.createElement('button');
    closeBtn.textContent = 'Close';
    closeBtn.style.padding = '8px 16px';
    closeBtn.style.marginTop = '15px';
    closeBtn.style.alignSelf = 'flex-end';
    closeBtn.style.backgroundColor = '#396C03';
    closeBtn.style.color = 'white';
    closeBtn.style.border = 'none';
    closeBtn.style.borderRadius = '5px';
    closeBtn.style.cursor = 'pointer';
    
    closeBtn.addEventListener('click', function() {
      modal.style.display = 'none';
    });
    
    // Add content
    content.innerHTML = `
      <div style="display: flex; gap: 20px;">
        <img src="${itemImage}" alt="${itemName}" style="width: 120px; height: 120px; object-fit: cover; border-radius: 10px;">
        <div>
          <h2 style="margin: 0; color: #396C03;">${itemName}</h2>
          <p style="color: #396C03; font-weight: bold; font-size: 18px;">₱${itemPrice.toFixed(2)}</p>
          <p style="margin-top: 10px;">${getItemDescription(itemId) || 'A delicious menu item.'}</p>
        </div>
      </div>
    `;
    
    // Add "Add to Cart" button
    const addBtn = document.createElement('button');
    addBtn.textContent = 'Add to Cart';
    addBtn.style.padding = '10px 20px';
    addBtn.style.marginTop = '15px';
    addBtn.style.alignSelf = 'center';
    addBtn.style.backgroundColor = '#396C03';
    addBtn.style.color = 'white';
    addBtn.style.border = 'none';
    addBtn.style.borderRadius = '5px';
    addBtn.style.cursor = 'pointer';
    addBtn.style.fontWeight = 'bold';
    
    addBtn.addEventListener('click', function() {
      console.log('Add to cart:', itemName);
      
      // Simple add to cart functionality
      const cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
      const existingItem = cartItems.find(item => item.id === itemId);
      
      if (existingItem) {
        existingItem.quantity += 1;
      } else {
        cartItems.push({
          id: itemId,
          name: itemName,
          price: itemPrice,
          image: itemImage,
          category: itemCategory,
          quantity: 1
        });
      }
      
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
      
      // Update cart count
      const cartCount = document.getElementById('cart-count');
      if (cartCount) {
        const count = cartItems.reduce((total, item) => total + item.quantity, 0);
        cartCount.textContent = count;
        cartCount.classList.add('visible');
      }
      
      // Close modal
      modal.style.display = 'none';
      
      // Show success message
      alert(`${itemName} added to cart!`);
    });
    
    content.appendChild(addBtn);
    content.appendChild(closeBtn);
    modal.appendChild(content);
  }
  
  // Function to get item description
  function getItemDescription(itemId) {
    const descriptions = {
      'd1': 'A classic Filipino dish of meat marinated in vinegar, soy sauce, and garlic, then slowly cooked until tender. Served with steamed rice.',
      'd2': 'A sour and savory Filipino soup made with tamarind, various vegetables, and your choice of meat or seafood.',
      'd3': 'A rich and creamy Filipino stew made with oxtail and vegetables in a peanut sauce. Served with shrimp paste on the side.',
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
    
    return descriptions[itemId] || null;
  }
  
  // Find all menu items
  const menuItems = document.querySelectorAll('.menu-item');
  console.log('Found menu items:', menuItems.length);
  
  // Add click event to each menu item
  menuItems.forEach(item => {
    // Remove any existing click events
    const newItem = item.cloneNode(true);
    item.parentNode.replaceChild(newItem, item);
    
    // Add direct onclick attribute
    newItem.setAttribute('onclick', 'event.stopPropagation(); this._handleClick();');
    
    // Add click handler as a property
    newItem._handleClick = function() {
      handleItemClick(newItem);
    };
    
    // Make it visually appear clickable
    newItem.style.cursor = 'pointer';
    newItem.style.transition = 'transform 0.2s ease, box-shadow 0.2s ease';
    
    newItem.addEventListener('mouseenter', function() {
      this.style.transform = 'translateY(-5px)';
      this.style.boxShadow = '0 5px 15px rgba(0, 0, 0, 0.1)';
    });
    
    newItem.addEventListener('mouseleave', function() {
      this.style.transform = 'translateY(0)';
      this.style.boxShadow = '0 2px 5px rgba(0, 0, 0, 0.05)';
    });
    
    console.log('Added click handler to menu item:', newItem.dataset.name);
  });
  
  console.log('All menu items initialized with direct click handlers');
});
