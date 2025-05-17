import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
  getAuth, 
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { 
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  setDoc,
  arrayUnion,
  serverTimestamp,
  query,
  where,
  orderBy,
  limit
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.firebasestorage.app",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let cartItems = [];
let isCartOpen = false;
let currentUser = null;
let menuItemsData = []; 

const isVendor = false; 

const hamburger = document.getElementById('hamburger');
const cartIcon = document.getElementById('cart-icon');
const cartCount = document.getElementById('cart-count');
const cartModal = document.getElementById('cart-modal');
const closeCart = document.getElementById('close-cart');
const cartItemsContainer = document.getElementById('cart-items');
const cartTotalPrice = document.getElementById('cart-total-price');
const checkoutBtn = document.getElementById('checkout-btn');
const categoryToggles = document.querySelectorAll('.category-header h2');
const expandButtons = document.querySelectorAll('.expand-btn');

document.addEventListener('click', (e) => {
  if (isCartOpen && 
      !cartModal.contains(e.target) && 
      !cartIcon.contains(e.target)) {
    toggleCart();
  }
});

cartModal.addEventListener('click', (e) => {
  e.stopPropagation();
});

const itemDetailsModal = document.getElementById('item-details-modal');
const closeItemDetails = document.getElementById('close-item-details');
const modalItemImage = document.getElementById('modal-item-image');
const modalItemName = document.getElementById('modal-item-name');
const modalItemPrice = document.getElementById('modal-item-price');
const modalItemDescription = document.getElementById('modal-item-description');
const itemQuantityInput = document.getElementById('item-quantity');
const decreaseQuantity = document.getElementById('decrease-quantity');
const increaseQuantity = document.getElementById('increase-quantity');
const cancelAddToCart = document.getElementById('cancel-add-to-cart');
const confirmAddToCart = document.getElementById('confirm-add-to-cart');

let currentItem = null;

const itemDescriptions = {};

async function updateUserProfile(user) {
  try {
    let userDoc = await getDoc(doc(db, "students", user.uid));
    
    if (!userDoc.exists()) {
      userDoc = await getDoc(doc(db, "users", user.uid));
      
      if (!userDoc.exists()) {
        await setDoc(doc(db, "users", user.uid), {
          name: user.displayName || 'User',
          email: user.email,
          createdAt: serverTimestamp(),
          cart: [],
          orderHistory: []
        });
        userDoc = await getDoc(doc(db, "users", user.uid));
      }
    }
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      
      // Update profile image if available
      const userAvatar = document.querySelector('.user-avatar');
      if (userAvatar) {
        // Use user's profile picture if available, otherwise keep default
        if (userData.profilePicture) {
          userAvatar.src = userData.profilePicture;
        }
      }
      
      // Update user name based on collection (students vs users)
      const userName = document.querySelector('.user-name');
      if (userName) {
        if (userData.personal) {
          // Student collection format
          userName.textContent = `${userData.personal?.givenName || ''} ${userData.personal?.familyName || ''}`.trim() || 'Student';
        } else {
          // Users collection format
          userName.textContent = userData.name || 'User';
        }
      }
      
      // Update user email
      const userEmail = document.querySelector('.user-email');
      if (userEmail) {
        userEmail.textContent = userData.account?.email || userData.email || user.email || 'No email';
      }
      
      // Load user cart if any
      if (userData.cart && Array.isArray(userData.cart)) {
        cartItems = userData.cart;
        updateCartDisplay();
      }
    }
  } catch (error) {
    console.error("Error fetching user data:", error);
  }
}

// Fetch and initialize menu items from Firestore
async function fetchMenuItems() {
  try {
    const menuSnapshot = await getDocs(collection(db, 'menus'));
    menuItemsData = [];
    
    menuSnapshot.forEach((doc) => {
      const docData = doc.data();
      
      // Fix URLs that might be pointing to external sources
      let imageURL = docData.imageURL || docData.image || 'FinalAssets/MainDish.png';
      
      // Map item names to their correct local images
      const nameToImageMap = {
        'Adobo': 'FinalAssets/Adobo.jpg',
        'Sinigang': 'FinalAssets/Sinigang.jpg',
        'Kare-Kare': 'FinalAssets/Kare-kare.jpg',
        'Lechon Kawali': 'FinalAssets/Lechon Kawali.jpg',
        'Pancit Canton': 'FinalAssets/Pancit Canton.jpg',
        'Iced Tea': 'FinalAssets/iced Tea.jpg',
        'Calamansi Juice': 'FinalAssets/Calamansi Juice.jpg',
        'Sago\'t Gulaman': 'FinalAssets/Sago\'t Gulaman.jpg',
        'Buko Juice': 'FinalAssets/Buko Juice.jpg',
        'Coffee': 'FinalAssets/Coffee.jpg',
        'Leche Flan': 'FinalAssets/Leche Flan.jpg',
        'Halo-halo': 'FinalAssets/Halo-halo.jpg',
        'Biko': 'FinalAssets/biko.jpg',
        'Bibingka': 'FinalAssets/Bibingka.jpg',
        'Puto': 'FinalAssets/puto.jpg',
        'Fruit Salad': 'FinalAssets/fruit salad.jpg',
        'Ensaladang Talong': 'FinalAssets/Ensaladang talong.jpg',
        'Green Mango Salad': 'FinalAssets/Green mango salad.jpg',
        'Cucumber Salad': 'FinalAssets/Cucumber Salad.jpg',
        'Macaroni Salad': 'FinalAssets/Macaroni Salad.jpg'
      };
      
      // If the item name exists in our map, use the correct local image path
      if (nameToImageMap[docData.name]) {
        imageURL = nameToImageMap[docData.name];
      } else if (imageURL.includes('http') || imageURL.includes('wp-content') || imageURL.includes('unsplash')) {
        // For any other external URLs, use a default image
        imageURL = 'FinalAssets/MainDish.png';
      }
      
      const menuData = {
        id: doc.id,
        ...docData,
        imageURL: imageURL, // Use the fixed image URL
        imageUrl: imageURL  // Also set imageUrl for backward compatibility
      };
      
      menuItemsData.push(menuData);
      
      // Store description in itemDescriptions object for modal display
      if (menuData.description) {
        itemDescriptions[menuData.id] = menuData.description;
      }
    });
    
    // If no menu items exist, seed some initial items for testing
    if (menuItemsData.length === 0) {
      await seedInitialMenuItems();
    }
    
    // Initialize menu items on the page
    displayMenuItems();
  } catch (error) {
    console.error('Error fetching menu items:', error);
    // In case of error, still try to display any available menu items from HTML
    displayMenuItems();
  }
}

// Seed initial menu items for testing
async function seedInitialMenuItems() {
  try {
    // Define all menu items by category using FinalAssets images
    const menuItemsByCategory = {
      'Dishes': [
        {
          name: 'Adobo',
          price: 150,
          description: 'A classic Filipino dish of meat marinated in vinegar, soy sauce, and garlic, then slowly cooked until tender. Served with steamed rice.',
          imageURL: 'FinalAssets/Adobo.jpg'
        },
        {
          name: 'Sinigang',
          price: 180,
          description: 'A sour and savory Filipino soup made with tamarind, various vegetables, and your choice of meat or seafood.',
          imageURL: 'FinalAssets/Sinigang.jpg'
        },
        {
          name: 'Kare-Kare',
          price: 200,
          description: 'A rich and creamy Filipino stew made with oxtail and vegetables in a peanut sauce. Served with shrimp paste on the side.',
          imageURL: 'FinalAssets/Kare-kare.jpg'
        },
        {
          name: 'Lechon Kawali',
          price: 220,
          description: 'Crispy deep-fried pork belly slices served with a special dipping sauce.',
          imageURL: 'FinalAssets/Lechon Kawali.jpg'
        },
        {
          name: 'Pancit Canton',
          price: 150,
          description: 'Stir-fried noodles with vegetables, meat, and seafood in a savory sauce.',
          imageURL: 'FinalAssets/Pancit Canton.jpg'
        }
      ],
      'Beverages': [
        {
          name: 'Iced Tea',
          price: 50,
          description: 'Refreshing sweetened tea served over ice, perfect for hot days.',
          imageURL: 'FinalAssets/iced Tea.jpg'
        },
        {
          name: 'Calamansi Juice',
          price: 60,
          description: 'Fresh calamansi juice sweetened to perfection, a Filipino citrus favorite.',
          imageURL: 'FinalAssets/Calamansi Juice.jpg'
        },
        {
          name: 'Sago\'t Gulaman',
          price: 70,
          description: 'A refreshing mix of sweetened gelatin, sago pearls, and brown sugar syrup.',
          imageURL: 'FinalAssets/Sago\'t Gulaman.jpg'
        },
        {
          name: 'Buko Juice',
          price: 80,
          description: 'Fresh young coconut water with tender coconut meat.',
          imageURL: 'FinalAssets/Buko Juice.jpg'
        },
        {
          name: 'Coffee',
          price: 90,
          description: 'Freshly brewed coffee using locally sourced beans.',
          imageURL: 'FinalAssets/Coffee.jpg'
        }
      ],
      'Desserts': [
        {
          name: 'Leche Flan',
          price: 80,
          description: 'A smooth and creamy Filipino caramel custard made with egg yolks and milk.',
          imageURL: 'FinalAssets/Leche Flan.jpg'
        },
        {
          name: 'Halo-halo',
          price: 120,
          description: 'A popular Filipino dessert with shaved ice, sweet beans, fruits, and ice cream.',
          imageURL: 'FinalAssets/Halo-halo.jpg'
        },
        {
          name: 'Biko',
          price: 60,
          description: 'Sweet and sticky Filipino rice cake made with glutinous rice and coconut milk.',
          imageURL: 'FinalAssets/biko.jpg'
        },
        {
          name: 'Bibingka',
          price: 75,
          description: 'Traditional Filipino rice cake cooked in banana leaves, topped with salted egg and cheese.',
          imageURL: 'FinalAssets/Bibingka.jpg'
        },
        {
          name: 'Puto',
          price: 50,
          description: 'Steamed Filipino rice cakes, soft and fluffy with a slightly sweet taste.',
          imageURL: 'FinalAssets/puto.jpg'
        }
      ],
      'Salads': [
        {
          name: 'Fruit Salad',
          price: 100,
          description: 'A sweet and creamy mix of fresh tropical fruits in cream.',
          imageURL: 'FinalAssets/fruit salad.jpg'
        },
        {
          name: 'Ensaladang Talong',
          price: 80,
          description: 'Grilled eggplant salad with tomatoes, onions, and vinegar dressing.',
          imageURL: 'FinalAssets/Ensaladang talong.jpg'
        },
        {
          name: 'Green Mango Salad',
          price: 90,
          description: 'Tangy green mango strips with shrimp paste dressing.',
          imageURL: 'FinalAssets/Green mango salad.jpg'
        },
        {
          name: 'Cucumber Salad',
          price: 70,
          description: 'Fresh cucumber slices with tomatoes and onions in vinegar dressing.',
          imageURL: 'FinalAssets/Cucumber Salad.jpg'
        },
        {
          name: 'Macaroni Salad',
          price: 110,
          description: 'Creamy macaroni salad with vegetables, chicken, and pineapple.',
          imageURL: 'FinalAssets/Macaroni Salad.jpg'
        }
      ]
    };
    
    // Check if menu items already exist
    const menuSnapshot = await getDocs(collection(db, 'menus'));
    if (menuSnapshot.size > 0) {
      console.log('Menu items already exist, skipping seed');
      return;
    }
    
    // Add all menu items to Firestore by category
    let addedItems = [];
    for (const [category, items] of Object.entries(menuItemsByCategory)) {
      for (const item of items) {
        const docRef = await addDoc(collection(db, 'menus'), {
          ...item,
          category: category,
          createdAt: serverTimestamp()
        });
        
        addedItems.push({
          id: docRef.id,
          ...item,
          category: category
        });
      }
    }
    
    // Store the added items in menuItemsData
    menuItemsData = addedItems;
    console.log(`Added ${menuItemsData.length} menu items to Firestore`);
    
  } catch (error) {
    console.error('Error seeding initial menu items:', error);
  }
}

// Display menu items from Firestore data
function displayMenuItems() {
  // Group items by category
  const categorizedItems = {};
  
  // Group items by their categories
  menuItemsData.forEach(item => {
    const category = item.category || 'Other';
    if (!categorizedItems[category]) {
      categorizedItems[category] = [];
    }
    categorizedItems[category].push(item);
  });
  
  // Get the main content area
  const mainContent = document.querySelector('.main');
  if (!mainContent) {
    console.error('Could not find main content area');
    return;
  }
  
  // Remove only dynamically added categories (leave the original ones in the HTML)
  const dynamicCategoryIds = Object.keys(categorizedItems).map(cat => cat.toLowerCase().replace(/\s+/g, '-'));
  
  // Create or update category sections and add items
  Object.entries(categorizedItems).forEach(([category, items]) => {
    const categoryId = category.toLowerCase().replace(/\s+/g, '-');
    
    // Check if this category already exists
    let categoryBox = document.querySelector(`.category-box:has(#${categoryId}-list), .category-box:has([id$="${categoryId}-list"])`);
    let menuList = document.getElementById(`${categoryId}-list`);
    
    // If category doesn't exist, create it
    if (!categoryBox || !menuList) {
      categoryBox = document.createElement('div');
      categoryBox.className = 'category-box';
      categoryBox.innerHTML = `
        <div class="category-header">
          <h2 id="${categoryId}-toggle"><i class="fas fa-${getCategoryIcon(category)}"></i> ${category}</h2>
          <div class="category-buttons">
            <button class="expand-btn"><i class="fas fa-chevron-down"></i></button>
          </div>
        </div>
        <div class="menu-items" id="${categoryId}-list"></div>
      `;
      
      mainContent.appendChild(categoryBox);
      menuList = document.getElementById(`${categoryId}-list`);
    } else {
      // If it exists, just clear its items
      menuList.innerHTML = '';
    }
    
    // Helper function to get category icon
    function getCategoryIcon(category) {
      const lowerCat = category.toLowerCase();
      if (lowerCat.includes('dish')) return 'concierge-bell';
      if (lowerCat.includes('beverage')) return 'coffee';
      if (lowerCat.includes('dessert')) return 'ice-cream';
      if (lowerCat.includes('salad')) return 'bowl-food';
      return 'utensils';
    }
    
    // Add items to this category
    items.forEach(item => {
      const menuItem = document.createElement('div');
      menuItem.className = 'menu-item';
      menuItem.dataset.id = item.id;
      menuItem.dataset.name = item.name;
      menuItem.dataset.price = item.price;
      menuItem.dataset.category = item.category;
      
      // Use image from FinalAssets or fallback to a placeholder
      const imageUrl = item.imageURL || item.image || `https://via.placeholder.com/400x300?text=${encodeURIComponent(item.name)}`;
      
      menuItem.innerHTML = `
        <img src="${imageUrl}" alt="${item.name}" onerror="this.onerror=null; this.src='FinalAssets/MainDish.png';">
        <div class="cart-hover"><i class="fas fa-cart-plus"></i></div>
        <div class="cart-overlay"><i class="fas fa-check-circle"></i></div>
        <p>${item.name}</p>
      `;
      
      menuList.appendChild(menuItem);
      attachMenuItemListeners(menuItem);
      
      // Store description in itemDescriptions if provided
      if (item.description) {
        itemDescriptions[item.id] = item.description;
      }
    });
    
    // Add scroll functionality if needed
    if (menuList) {
      addScrollButtons(menuList);
    }
  });
  
  // Make sure all categories are visible
  const allCategories = ['dishes', 'beverages', 'desserts', 'salads'];
  allCategories.forEach(category => {
    const categoryList = document.getElementById(`${category}-list`);
    if (categoryList) {
      const categoryBox = categoryList.closest('.category-box');
      if (categoryBox) {
        // Ensure proper display and classes
        categoryList.style.display = 'flex';
        categoryList.classList.remove('collapsed');
        categoryBox.classList.add('open');
      }
    }
  });
  
  // Initialize listeners
  initializeMenuItems();
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  // Check authentication state
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      currentUser = user;
      await updateUserProfile(user);
      await fetchMenuItems();
    } else {
      // Redirect to login if not authenticated
      window.location.href = "CustomerLogin/UserLogin/UserLogin.html";
    }
  });

  // Get modal elements
  const signoutModal = document.getElementById('signout-modal');
  const cancelSignoutBtn = document.getElementById('cancel-signout');
  const confirmSignoutBtn = document.getElementById('confirm-signout');
  const signoutBtn = document.querySelector('.sign-out-button');
  const sideMenuSignoutBtn = document.getElementById('side-menu-signout');

  // Show modal when sign out button is clicked (either top or side menu)
  const showSignOutModal = (e) => {
    e.preventDefault();
    signoutModal.style.display = 'flex';
  };

  if (signoutBtn) signoutBtn.addEventListener('click', showSignOutModal);
  if (sideMenuSignoutBtn) sideMenuSignoutBtn.addEventListener('click', showSignOutModal);

  // Hide modal when cancel is clicked
  cancelSignoutBtn.addEventListener('click', () => {
    signoutModal.style.display = 'none';
  });

  // Handle sign out when confirm is clicked
  confirmSignoutBtn.addEventListener('click', async () => {
    try {
      await signOut(auth);
      window.location.href = 'CustomerLogin/UserLogin/UserLogin.html';
    } catch (error) {
      console.error('Error signing out:', error);
    }
  });

  // Close modal when clicking outside
  window.addEventListener('click', (e) => {
    if (e.target === signoutModal) {
      signoutModal.style.display = 'none';
    }
  });

  // Hide billing and sales for customers
  if (!isVendor) {
    const billingItem = document.querySelector('.dashboard-item[onclick*="Billing.html"]');
    const salesItem = document.querySelector('.dashboard-item[onclick*="Sales.html"]');
    if (billingItem) billingItem.style.display = 'none';
    if (salesItem) salesItem.style.display = 'none';
  }

  // Add event listeners
  hamburger.addEventListener('click', toggleSideMenu);
  cartIcon.addEventListener('click', toggleCart);
  closeCart.addEventListener('click', toggleCart);
  checkoutBtn.addEventListener('click', handleCheckout);
  
  // Add event listeners to category toggles
  categoryToggles.forEach(toggle => {
    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleCategory(toggle.id.split('-')[0]);
    });
  });

  // Add event listeners to expand buttons
  expandButtons.forEach(button => {
    button.addEventListener('click', (e) => {
      e.stopPropagation();
      const categoryHeader = button.closest('.category-header');
      const categoryId = categoryHeader.querySelector('h2').id.split('-')[0];
      toggleCategory(categoryId);
    });
  });

  // Open all categories by default
  ['dishes', 'beverages', 'desserts', 'salads'].forEach(category => {
    const categoryList = document.getElementById(`${category}-list`);
    const categoryBox = categoryList.closest('.category-box');
    
    // Ensure proper display and classes
    categoryList.style.display = 'flex';
    categoryList.classList.remove('collapsed');
    categoryBox.classList.add('open');
    
    // Check for scroll buttons
    const scrollButtons = categoryBox.querySelectorAll('.menu-scroll-button');
    const hasScrollRight = categoryList.scrollWidth > categoryList.clientWidth;
    scrollButtons.forEach(button => {
      if (button.classList.contains('right')) {
        button.classList.toggle('visible', hasScrollRight);
      }
    });
  });
  
  initializeMenuItems();
  initializeDragScroll();
  updateCartDisplay();

});

function initializeMenuItems() {
  const menuItems = document.querySelectorAll('.menu-item');
  menuItems.forEach(attachMenuItemListeners);
  
  const categoryToggles = document.querySelectorAll('.category-header h2');
  categoryToggles.forEach(toggle => {
    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const categoryId = toggle.id.split('-')[0];
      toggleCategory(categoryId);
    });
  });
  
  const expandButtons = document.querySelectorAll('.expand-btn');
  expandButtons.forEach(button => {
    button.addEventListener('click', (e) => {
      e.stopPropagation();
      const categoryHeader = button.closest('.category-header');
      const categoryId = categoryHeader.querySelector('h2').id.split('-')[0];
      toggleCategory(categoryId);
    });
  });
  
  // Initialize horizontal scroll navigation for each menu category
  setupHorizontalScrollers();
}

function attachMenuItemListeners(item) {
  item.addEventListener('click', (e) => {
    const menuList = item.closest('.menu-items');
    if (menuList && menuList.isDragging) {
      return;
    }

    const itemData = {
      id: item.dataset.id,
      name: item.dataset.name,
      price: parseFloat(item.dataset.price),
      category: item.dataset.category,
      image: item.querySelector('img').src
    };
    
    showItemDetailsModal(itemData);
  });
}

// Function to add new menu item to the UI - This is now handled directly in the displayMenuItems function
function addMenuItem(categoryId, itemData) {
  const categoryList = document.getElementById(`${categoryId}-list`);
  if (!categoryList) return;

  const menuItem = document.createElement('div');
  menuItem.className = 'menu-item';
  menuItem.dataset.id = itemData.id;
  menuItem.dataset.name = itemData.name;
  menuItem.dataset.price = itemData.price;
  menuItem.dataset.category = itemData.category || categoryId;
  
  // Add description to itemDescriptions if provided
  if (itemData.description) {
    itemDescriptions[itemData.id] = itemData.description;
  }
  
  // Use imageURL or fallback to image property for backward compatibility
  const imageSource = itemData.imageURL || itemData.image || `https://via.placeholder.com/400x300?text=${encodeURIComponent(itemData.name)}`;
  
  menuItem.innerHTML = `
    <img src="${imageSource}" alt="${itemData.name}" onerror="this.onerror=null; this.src='FinalAssets/MainDish.png';">
    <div class="cart-hover"><i class="fas fa-cart-plus"></i></div>
    <div class="cart-overlay"><i class="fas fa-check-circle"></i></div>
    <p>${itemData.name}</p>
  `;

  categoryList.appendChild(menuItem);
  attachMenuItemListeners(menuItem);
}

// Function to add a new menu item to Firestore
async function addMenuItemToFirestore(itemData) {
  try {
    const docRef = await addDoc(collection(db, 'menus'), {
      name: itemData.name,
      price: itemData.price,
      category: itemData.category,
      description: itemData.description || '',
      imageURL: itemData.imageURL || itemData.image || '',
      createdAt: serverTimestamp()
    });
    
    console.log('New menu item added with ID:', docRef.id);
    return docRef.id;
  } catch (error) {
    console.error('Error adding menu item to Firestore:', error);
    throw error;
  }
}

// Toggle side menu
function toggleSideMenu() {
  document.body.classList.toggle('drawer-open');
}

// Toggle category display
function toggleCategory(category) {
  const categoryList = document.getElementById(`${category}-list`);
  const categoryBox = categoryList.closest('.category-box');
  const scrollButtons = categoryBox.querySelectorAll('.menu-scroll-button');
  const ANIMATION_DURATION = 500; // Increased to 500ms to match CSS
  
  if (categoryList) {
    const isCollapsed = categoryList.classList.contains('collapsed');
    
    if (isCollapsed) {
      // Expand the menu
      categoryList.classList.remove('collapsed');
      categoryList.style.display = 'flex';
      categoryBox.classList.add('open');
      
      // Wait for animation to complete before showing scroll buttons
      setTimeout(() => {
        const hasScrollRight = categoryList.scrollWidth > categoryList.clientWidth;
        scrollButtons.forEach(button => {
          if (button.classList.contains('right')) {
            button.classList.toggle('visible', hasScrollRight);
          }
        });
      }, ANIMATION_DURATION);
    } else {
      // Collapse the menu
      categoryList.classList.add('collapsed');
      categoryBox.classList.remove('open');
      scrollButtons.forEach(button => button.classList.remove('visible'));
      
      // Remove display:flex after animation completes
      setTimeout(() => {
        if (categoryList.classList.contains('collapsed')) {
          categoryList.style.display = 'none';
        }
      }, ANIMATION_DURATION);
    }
  }
}

// Toggle cart modal
function toggleCart() {
  isCartOpen = !isCartOpen;
  
  if (isCartOpen) {
    // First make it display flex, then add the active class for animation
    cartModal.style.display = 'block';
    // Give the browser a moment to register the display change
    setTimeout(() => {
      cartModal.classList.add('active');
      updateCartDisplay();
    }, 10);
  } else {
    // Remove the active class first (for animation)
    cartModal.classList.remove('active');
    // Then hide it after the transition completes
    setTimeout(() => {
      cartModal.style.display = 'none';
    }, 300); // Match this to your CSS transition time
  }
}

// Show item details modal
function showItemDetailsModal(itemData) {
  currentItem = itemData;
  
  // Set modal content
  modalItemImage.src = itemData.imageURL || itemData.image || 'FinalAssets/MainDish.png';
  modalItemImage.onerror = function() {
    this.onerror = null;
    this.src = 'FinalAssets/MainDish.png';
  };
  modalItemName.textContent = itemData.name;
  modalItemPrice.textContent = itemData.price.toFixed(2);
  modalItemDescription.textContent = itemData.description || itemDescriptions[itemData.id] || 'A delicious addition to our menu.';
  itemQuantityInput.value = '1';
  
  // Show modal
  itemDetailsModal.classList.add('active');
}

// Hide item details modal
function hideItemDetailsModal() {
  itemDetailsModal.classList.remove('active');
  currentItem = null;
}

// Quantity controls
decreaseQuantity.addEventListener('click', () => {
  const currentValue = parseInt(itemQuantityInput.value);
  if (currentValue > 1) {
    itemQuantityInput.value = currentValue - 1;
  }
});

increaseQuantity.addEventListener('click', () => {
  const currentValue = parseInt(itemQuantityInput.value);
  if (currentValue < 99) {
    itemQuantityInput.value = currentValue + 1;
  }
});

// Prevent manual input
itemQuantityInput.addEventListener('keydown', (e) => {
  e.preventDefault();
  return false;
});

// Prevent paste
itemQuantityInput.addEventListener('paste', (e) => {
  e.preventDefault();
  return false;
});

// Prevent drag and drop
itemQuantityInput.addEventListener('drop', (e) => {
  e.preventDefault();
  return false;
});

// Modal controls
closeItemDetails.addEventListener('click', hideItemDetailsModal);
cancelAddToCart.addEventListener('click', hideItemDetailsModal);

confirmAddToCart.addEventListener('click', async () => {
  if (currentItem) {
    // Show loading spinner
    const addToCartBtn = document.getElementById('confirm-add-to-cart');
    const originalText = addToCartBtn.innerHTML;
    addToCartBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding...';
    addToCartBtn.disabled = true;
    
    try {
      const quantity = parseInt(itemQuantityInput.value);
      const existingItemIndex = cartItems.findIndex(item => item.id === currentItem.id);
      
      if (existingItemIndex !== -1) {
        // If item already exists, increase quantity
        cartItems[existingItemIndex].quantity += quantity;
      } else {
        // Otherwise add new item with specified quantity
        cartItems.push({
          ...currentItem,
          quantity: quantity
        });
      }
      
      // Save cart to Firestore and update display - simulating a slight delay for UX
      await new Promise(resolve => setTimeout(resolve, 500)); // Small delay to show the spinner
      await saveCartToStorage();
      updateCartDisplay();
      
      // Hide modal
      hideItemDetailsModal();
      
      // Show cart modal
      if (!isCartOpen) {
        toggleCart();
      }
    } catch (error) {
      console.error('Error adding item to cart:', error);
      alert('There was an error adding the item to your cart. Please try again.');
      
      // Reset button
      addToCartBtn.innerHTML = originalText;
      addToCartBtn.disabled = false;
    }
  }
});

// Close modal when clicking outside
itemDetailsModal.addEventListener('click', (e) => {
  if (e.target === itemDetailsModal) {
    hideItemDetailsModal();
  }
});

// Save cart to Firestore and localStorage for backup
async function saveCartToStorage() {
  // Save to localStorage as backup
  localStorage.setItem('cartItems', JSON.stringify(cartItems));
  
  // Save to Firestore if user is logged in
  if (currentUser) {
    try {
      // First check if user record exists
      const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
      if (!userDoc.exists()) {
        // Create a new user record if it doesn't exist
        await setDoc(doc(db, 'users', currentUser.uid), {
          name: currentUser.displayName || '',
          email: currentUser.email || '',
          cart: cartItems,
          orderHistory: [],
          createdAt: serverTimestamp(),
          lastUpdated: serverTimestamp()
        });
      } else {
        // Update existing user record
        await updateDoc(doc(db, 'users', currentUser.uid), {
          cart: cartItems,
          lastUpdated: serverTimestamp()
        });
      }
    } catch (error) {
      console.error('Error saving cart to Firestore:', error);
    }
  }
}

// Update cart display
function updateCartDisplay() {
  // Update cart count
  const totalItems = cartItems.reduce((total, item) => total + item.quantity, 0);
  cartCount.textContent = totalItems;
  cartCount.classList.toggle('visible', totalItems > 0);
  
  // Update cart items
  if (cartItems.length === 0) {
    cartItemsContainer.innerHTML = `
      <div class="cart-empty">
        <i class="fas fa-shopping-cart"></i>
        <p>Your cart is empty</p>
      </div>
    `;
    checkoutBtn.disabled = true;
  } else {
    cartItemsContainer.innerHTML = cartItems.map(item => `
      <div class="cart-item">
        <img src="${item.imageURL || item.image || 'FinalAssets/MainDish.png'}" alt="${item.name}" onerror="this.onerror=null; this.src='FinalAssets/MainDish.png';">
        <div class="cart-item-details">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">₱${item.price.toFixed(2)}</div>
        </div>
        <div class="cart-item-quantity">
          <button class="quantity-btn minus" data-item-id="${item.id}">
            <i class="fas fa-minus"></i>
          </button>
          <span>${item.quantity}</span>
          <button class="quantity-btn plus" data-item-id="${item.id}">
            <i class="fas fa-plus"></i>
          </button>
        </div>
      </div>
    `).join('');

    // Add event listeners to quantity buttons
    const minusButtons = cartItemsContainer.querySelectorAll('.quantity-btn.minus');
    const plusButtons = cartItemsContainer.querySelectorAll('.quantity-btn.plus');

    minusButtons.forEach(button => {
      button.addEventListener('click', () => {
        const itemId = button.dataset.itemId;
        removeFromCart(itemId);
      });
    });

    plusButtons.forEach(button => {
      button.addEventListener('click', () => {
        const itemId = button.dataset.itemId;
        const item = cartItems.find(item => item.id === itemId);
        if (item) {
          addToCart({
            id: item.id,
            name: item.name,
            price: item.price,
            category: item.category,
            image: item.imageURL || item.image || 'images/placeholder.jpg'
          });
        }
      });
    });

    checkoutBtn.disabled = false;
  }
  
  // Update total price
  const totalPrice = cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);
  cartTotalPrice.textContent = `₱${totalPrice.toFixed(2)}`;
  
  // Save to localStorage
  saveCartToStorage();
}

// Add item to cart
async function addToCart(itemData) {
  const existingItemIndex = cartItems.findIndex(item => item.id === itemData.id);
  
  if (existingItemIndex !== -1) {
    // If item exists, increase quantity
    cartItems[existingItemIndex].quantity += 1;
  } else {
    // If item doesn't exist, add it with quantity 1
    cartItems.push({
      ...itemData,
      quantity: 1
    });
  }
  
  // Save to Firestore and update display
  await saveCartToStorage();
  updateCartDisplay();
}

// Remove item from cart
async function removeFromCart(itemId) {
  const existingItemIndex = cartItems.findIndex(item => item.id === itemId);
  
  if (existingItemIndex !== -1) {
    if (cartItems[existingItemIndex].quantity > 1) {
      // If quantity > 1, decrease quantity
      cartItems[existingItemIndex].quantity -= 1;
    } else {
      // Otherwise remove item completely
      cartItems.splice(existingItemIndex, 1);
    }
    
    // Save to Firestore and update display
    await saveCartToStorage();
    updateCartDisplay();
  }
}

// Handle checkout - create order in Firestore
async function handleCheckout() {
  if (cartItems.length === 0) {
    alert('Your cart is empty!');
    return;
  }
  
  if (!currentUser) {
    alert('Please log in to complete your order.');
    return;
  }
  
  try {
    // Show loading spinner
    const checkoutBtn = document.getElementById('checkout-btn');
    checkoutBtn.classList.add('loading');
    checkoutBtn.querySelector('.spinner-border').style.display = 'inline-block';
    checkoutBtn.disabled = true;
    
    // Calculate total amount
    const totalAmount = cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);
    
    // Get user information
    let userName = currentUser.displayName || '';
    let userType = 'general';
    
    // Try to get more user details from students or users collection
    try {
      // First check students collection
      let userDoc = await getDoc(doc(db, "students", currentUser.uid));
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        userType = 'student';
        if (userData.personal) {
          userName = `${userData.personal?.givenName || ''} ${userData.personal?.familyName || ''}`.trim();
        }
      } else {
        // If not in students, check users collection
        userDoc = await getDoc(doc(db, "users", currentUser.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          userName = userData.name || userName;
        }
      }
    } catch (e) {
      console.error("Error getting user details:", e);
      // Continue with order process even if we can't get additional user details
    }
    
    // Prepare detailed order items with proper references to menu items
    const orderItems = [];
    for (const cartItem of cartItems) {
      try {
        let menuItemData;
        if (cartItem.id) {
          const menuItemDoc = await getDoc(doc(db, 'menus', cartItem.id));
          if (menuItemDoc.exists()) {
            menuItemData = menuItemDoc.data();
          }
        }
        
        orderItems.push({
          menuItemId: cartItem.id,
          name: cartItem.name,
          price: cartItem.price,
          category: cartItem.category || (menuItemData ? menuItemData.category : ''),
          quantity: cartItem.quantity,
          subtotal: cartItem.price * cartItem.quantity
        });
      } catch (err) {
        console.error(`Error getting menu item ${cartItem.id}:`, err);
        // Still add the item using cart data if we can't get the menu item details
        orderItems.push({
          menuItemId: cartItem.id,
          name: cartItem.name,
          price: cartItem.price,
          quantity: cartItem.quantity,
          subtotal: cartItem.price * cartItem.quantity
        });
      }
    }
    
    // Create order in Firestore
    const orderData = {
      userId: currentUser.uid,
      userName: userName,
      userEmail: currentUser.email,
      userType: userType,
      items: orderItems,
      itemCount: orderItems.reduce((total, item) => total + item.quantity, 0),
      totalAmount: totalAmount,
      orderDate: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      paymentStatus: 'unpaid',
      pickupLocation: 'Cafeteria',
      notes: ''
    };
    
    // Generate structured order number
    // Format: PUP-CDO-YYYYMMDD-XXXX
    // PUP = Peak Up
    // CDO = Cagayan de Oro (branch location)
    // YYYYMMDD = Current date
    // XXXX = Sequential number for the day
    
    const currentDate = new Date();
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    const day = String(currentDate.getDate()).padStart(2, '0');
    const dateCode = `${year}${month}${day}`;
    
    // Get the current counter for today's date
    const orderCounterRef = doc(db, 'orderCounters', dateCode);
    let orderCounter;
    
    try {
      // Try to get the existing counter document
      const counterDoc = await getDoc(orderCounterRef);
      
      if (counterDoc.exists()) {
        // Update the counter atomically
        const counterData = counterDoc.data();
        orderCounter = counterData.count + 1;
        await updateDoc(orderCounterRef, { count: orderCounter });
      } else {
        // Create a new counter for today starting at 1
        orderCounter = 1;
        await setDoc(orderCounterRef, { count: orderCounter, date: dateCode });
      }
    } catch (error) {
      console.error('Error managing order counter:', error);
      // Fallback to a timestamp-based counter if there's an error
      orderCounter = Math.floor(Math.random() * 9000) + 1000;
    }
    
    // Format the sequential number with leading zeros
    const sequentialNumber = String(orderCounter).padStart(4, '0');
    
    // Create the structured order number
    const structuredOrderNumber = `PUP-CDO-${dateCode}-${sequentialNumber}`;
    
    // Add the structured order number to the order data
    orderData.orderNumber = structuredOrderNumber;
    
    // Add order to 'orders' collection
    const orderRef = await addDoc(collection(db, 'orders'), orderData);
    
    // Get the database ID for internal reference
    const dbOrderId = orderRef.id;
    
    // Use the structured order number for display
    const orderNumber = structuredOrderNumber;
    
    // Update user's order history in 'users' collection
    await setDoc(doc(db, 'users', currentUser.uid), {
      name: userName,
      email: currentUser.email,
      orderHistory: arrayUnion({
        orderId: orderNumber,
        orderDate: new Date().toISOString(),
        totalAmount: totalAmount,
        paymentStatus: 'unpaid'
      }),
      lastUpdated: serverTimestamp()
    }, { merge: true });
    
    // Clear cart
    cartItems = [];
    await saveCartToStorage();
    updateCartDisplay();
    
    // Close cart modal
    toggleCart();
    
    // Reset checkout button
    checkoutBtn.classList.remove('loading');
    checkoutBtn.querySelector('.spinner-border').style.display = 'none';
    checkoutBtn.disabled = false;
    
    // Show success modal with order number
    const orderSuccessModal = document.getElementById('order-success-modal');
    const orderNumberSpan = document.getElementById('order-number');
    orderNumberSpan.textContent = orderNumber;
    orderSuccessModal.classList.add('active');
    
    // Set up confirm button handler
    const confirmOrderBtn = document.getElementById('confirm-order');
    confirmOrderBtn.addEventListener('click', function() {
      orderSuccessModal.classList.remove('active');
    }, { once: true });
    
  } catch (error) {
    console.error('Error processing order:', error);
    
    // Reset checkout button
    const checkoutBtn = document.getElementById('checkout-btn');
    checkoutBtn.classList.remove('loading');
    checkoutBtn.querySelector('.spinner-border').style.display = 'none';
    checkoutBtn.disabled = false;
    
    alert('There was an error processing your order. Please try again.');
  }
}

function updateCartUI() {
  const cartItems = document.getElementById('cart-items');
  const cartCount = document.getElementById('cart-count');
  const cartTotalPrice = document.getElementById('cart-total-price');
  const checkoutBtn = document.getElementById('checkout-btn');
  
  // Clear the cart items container
  cartItems.innerHTML = '';
  
  let total = 0;
  let itemCount = 0;
  
  // Loop through cart items and create elements
  cartItems.forEach((item) => {
    itemCount += item.quantity;
    total += item.price * item.quantity;
    
    const cartItem = document.createElement('div');
    cartItem.className = 'cart-item';
    cartItem.innerHTML = `
      <img src="${item.image}" alt="${item.name}">
      <div class="cart-item-details">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">₱${item.price.toFixed(2)}</div>
        <div class="cart-item-quantity">
          <button class="quantity-btn minus" onclick="updateQuantity('${item.id}', ${item.quantity - 1})">-</button>
          <span>${item.quantity}</span>
          <button class="quantity-btn plus" onclick="updateQuantity('${item.id}', ${item.quantity + 1})">+</button>
        </div>
      </div>
    `;
    cartItems.appendChild(cartItem);
  });
  
  // Update cart count and total
  cartCount.textContent = itemCount;
  cartTotalPrice.textContent = `₱${total.toFixed(2)}`;
  
  // Show empty cart message if no items
  if (cartItems.length === 0) {
    cartItems.innerHTML = `
      <div class="cart-empty">
        <i class="fas fa-shopping-cart"></i>
        <p>Your cart is empty</p>
      </div>
    `;
    checkoutBtn.disabled = true;
  } else {
    checkoutBtn.disabled = false;
  }
}

// Add scroll buttons to menu lists
function addScrollButtons(menuList) {
  const categoryBox = menuList.closest('.category-box');
  
  // Check if buttons already exist to avoid duplicates
  const existingLeftButton = categoryBox.querySelector('.menu-scroll-button.left');
  const existingRightButton = categoryBox.querySelector('.menu-scroll-button.right');
  
  // Remove existing buttons if they exist
  if (existingLeftButton) existingLeftButton.remove();
  if (existingRightButton) existingRightButton.remove();
  
  // Create buttons
  const leftButton = document.createElement('button');
  leftButton.className = 'menu-scroll-button left';
  leftButton.innerHTML = '<i class="fas fa-chevron-left"></i>';
  leftButton.setAttribute('aria-label', 'Scroll left');
  
  const rightButton = document.createElement('button');
  rightButton.className = 'menu-scroll-button right';
  rightButton.innerHTML = '<i class="fas fa-chevron-right"></i>';
  rightButton.setAttribute('aria-label', 'Scroll right');
  
  // Add buttons to category box
  categoryBox.appendChild(leftButton);
  categoryBox.appendChild(rightButton);
  
  // Scroll amount - calculated based on container width
  const getScrollAmount = () => Math.max(200, Math.floor(menuList.clientWidth * 0.75));
  
  // Scroll handling
  leftButton.addEventListener('click', (e) => {
    e.preventDefault(); // Prevent any other actions
    e.stopPropagation(); // Don't bubble up to other handlers
    
    // Calculate the scroll amount based on current width
    const scrollAmount = getScrollAmount();
    
    // Smooth scroll to the left
    menuList.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
    
    // Update buttons after animation completes
    setTimeout(() => updateScrollButtons(), 300);
  });
  
  rightButton.addEventListener('click', (e) => {
    e.preventDefault(); // Prevent any other actions
    e.stopPropagation(); // Don't bubble up to other handlers
    
    // Calculate the scroll amount based on current width
    const scrollAmount = getScrollAmount();
    
    // Smooth scroll to the right
    menuList.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    
    // Update buttons after animation completes
    setTimeout(() => updateScrollButtons(), 300);
  });
  
  // Update button visibility
  function updateScrollButtons() {
    // Don't show buttons if menu is collapsed
    if (menuList.style.display === 'none' || menuList.classList.contains('collapsed')) {
      leftButton.classList.remove('visible');
      rightButton.classList.remove('visible');
      return;
    }
    
    // Check if there's content to scroll
    const hasScrollLeft = menuList.scrollLeft > 10; // Small threshold for better UX
    const hasScrollRight = menuList.scrollLeft < (menuList.scrollWidth - menuList.clientWidth - 10);
    
    // Only show buttons if there's overflow content
    const hasOverflow = checkOverflow(menuList);
    
    // Show/hide the buttons based on scroll position and overflow
    leftButton.classList.toggle('visible', hasOverflow && hasScrollLeft);
    rightButton.classList.toggle('visible', hasOverflow && hasScrollRight);
  }
  
  // Add scroll event listener
  menuList.addEventListener('scroll', updateScrollButtons);
  
  // Update on resize
  window.addEventListener('resize', updateScrollButtons);
  
  // Initial check after a short delay to ensure content is loaded
  setTimeout(updateScrollButtons, 100);
  
  return { leftButton, rightButton, updateScrollButtons };
}

// Add drag scrolling to menu lists
function setupHorizontalScrollers() {
  const menuCategories = document.querySelectorAll('.menu-items');
  
  menuCategories.forEach(category => {
    // Check if this category has overflow and needs scroll buttons
    checkOverflow(category);
    
    // Add navigation buttons
    addScrollButtons(category);
    
    // Listen for resize events to re-check overflow
    window.addEventListener('resize', () => {
      checkOverflow(category);
    });
  });
}

// Function to check if a menu category has overflow content
function checkOverflow(element) {
  // Check if content width exceeds container width
  const hasOverflow = element.scrollWidth > element.clientWidth;
  
  // Add or remove the 'has-overflow' class based on whether there's overflow
  element.classList.toggle('has-overflow', hasOverflow);
  
  return hasOverflow;
}

function initializeDragScroll() {
  const menuLists = document.querySelectorAll('.menu-items');
  
  menuLists.forEach(menuList => {
    let isDown = false;
    let startX;
    let scrollLeft;
    let isDragging = false;
    
    // Update overflow status
    checkOverflow(menuList);

    menuList.addEventListener('mousedown', (e) => {
      isDown = true;
      menuList.style.cursor = 'grabbing';
      startX = e.pageX - menuList.offsetLeft;
      scrollLeft = menuList.scrollLeft;
      
      // Prevent images from being dragged
      e.preventDefault();
    });

    menuList.addEventListener('mouseleave', () => {
      isDown = false;
      isDragging = false;
      menuList.style.cursor = 'grab';
    });

    menuList.addEventListener('mouseup', (e) => {
      isDown = false;
      menuList.style.cursor = 'grab';
      
      // If we were dragging, prevent the click event
      if (isDragging) {
        e.stopPropagation();
      }
      
      // Reset drag state after a short delay
      setTimeout(() => {
        isDragging = false;
      }, 100);
    });

    menuList.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - menuList.offsetLeft;
      const walk = (x - startX) * 2;
      if (Math.abs(walk) > 5) {
        isDragging = true;
      }
      menuList.scrollLeft = scrollLeft - walk;
      
      // Check overflow after scrolling
      checkOverflow(menuList);
    });
    
    // Add touch support for mobile devices
    menuList.addEventListener('touchstart', (e) => {
      startX = e.touches[0].pageX - menuList.offsetLeft;
      scrollLeft = menuList.scrollLeft;
    }, { passive: true });
    
    menuList.addEventListener('touchmove', (e) => {
      const x = e.touches[0].pageX - menuList.offsetLeft;
      const walk = (x - startX);
      menuList.scrollLeft = scrollLeft - walk;
      checkOverflow(menuList);
    }, { passive: true });
  });
}