
    const hamburger = document.getElementById('hamburger');
    hamburger.addEventListener('click', () => {
      document.body.classList.toggle('drawer-open');
    });
 


  function toggleCategory(button) {
    const categoryBox = button.closest('.category-box');
    const extraItems = categoryBox.querySelector('.extra-items');
    if (extraItems) {
      extraItems.style.display = extraItems.style.display === 'none' ? 'flex' : 'none';
    }
  }



  document.querySelectorAll('.expand-btn').forEach(button => {
    button.addEventListener('click', () => {
      const menuItems = button.closest('.category-box').querySelector('.menu-items');
      menuItems.classList.toggle('collapsed');
      menuItems.classList.toggle('expanded');
    });
  });

  let cart = [];
  
    function addToCart(element, itemName) {
      // Visual feedback only
      element.classList.add('added');
      setTimeout(() => {
        element.classList.remove('added');
      }, 1000);
  
      // Add item (even duplicates)
      cart.push(itemName);
      updateCartDisplay();
    }
  
    function updateCartDisplay() {
      const cartCount = document.getElementById("cart-count");
      cartCount.textContent = cart.length;
    }

    document.getElementById('dishes-toggle').addEventListener('click', function() {
      var dishesList = document.getElementById('dishes-list');
      // Toggle visibility
      if (dishesList.style.display === 'none' || dishesList.style.display === '') {
          dishesList.style.display = 'block'; 
      } else {
          dishesList.style.display = 'none'; 
      }
  });

  document.getElementById('beverages-toggle').addEventListener('click', function() {
    var beveragesList = document.getElementById('beverages-list');
    // Toggle visibility
    if (beveragesList.style.display === 'none' || beveragesList.style.display === '') {
        beveragesList.style.display = 'block'; 
    } else {
        beveragesList.style.display = 'none'; 
    }
});

document.getElementById('desserts-toggle').addEventListener('click', function() {
  var dessertsList = document.getElementById('desserts-list');
  // Toggle visibility
  if (dessertsList.style.display === 'none' || dessertsList.style.display === '') {
      dessertsList.style.display = 'block'; 
  } else {
      dessertsList.style.display = 'none'; 
  }
});

document.getElementById('salads-toggle').addEventListener('click', function() {
  var saladsList = document.getElementById('salads-list');
  // Toggle visibility
  if (saladsList.style.display === 'none' || saladsList.style.display === '') {
      saladsList.style.display = 'block'; 
  } else {
      saladsList.style.display = 'none'; 
  }
});

// Get the current page URL
const currentPage = window.location.pathname;

// Check and add 'active' class based on the current page
if (currentPage.includes('Orders.html')) {
  document.getElementById('orders-item').classList.add('active');
} else if (currentPage.includes('menulistsample.html')) {
  document.getElementById('menu-item').classList.add('active');
} else if (currentPage.includes('Billing.html')) {
  document.getElementById('billing-item').classList.add('active');
} else if (currentPage.includes('Sales.html')) {
  document.getElementById('sales-item').classList.add('active');
}

