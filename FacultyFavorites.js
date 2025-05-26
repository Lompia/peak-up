// Firebase Imports
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js';
import { 
  getAuth, 
  onAuthStateChanged, 
  signOut 
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js';
import { 
  getFirestore, 
  doc, 
  getDoc 
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js';

// For debugging
console.log('FacultyFavorites.js loaded');

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.appspot.com",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// DOM Elements
const favoritesList = document.getElementById('favorites-list');
const cartCount = document.getElementById('cart-count');
const cartIcon = document.getElementById('cart-icon');
const cartModal = document.getElementById('cart-modal');
const closeCart = document.getElementById('close-cart');
const cartItemsContainer = document.getElementById('cart-items');
const cartTotalAmount = document.getElementById('cart-total-amount');
const checkoutBtn = document.getElementById('checkout-btn');
const messageToast = document.getElementById('message-toast');
const messageContent = document.querySelector('.message-content');
const sideMenuSignOut = document.getElementById('side-menu-signout');
const userNameElement = document.querySelector('.user-name');
const userEmailElement = document.querySelector('.user-email');

// Cart state
let cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];

// Initialize the page
document.addEventListener('DOMContentLoaded', () => {
  console.log('DOM fully loaded');
  checkAuthState();
  initializeEventListeners();
  updateCartCount();
  
  // Initialize sign out confirmation modal
  const signOutBtn = document.getElementById('side-menu-signout');
  const signOutModal = document.getElementById('signout-modal');
  const cancelSignOut = document.getElementById('cancel-signout');
  const confirmSignOut = document.getElementById('confirm-signout');
  
  if (signOutBtn) {
    signOutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (signOutModal) signOutModal.style.display = 'flex';
    });
  }
  
  if (cancelSignOut) {
    cancelSignOut.addEventListener('click', () => {
      if (signOutModal) signOutModal.style.display = 'none';
    });
  }
  
  if (confirmSignOut) {
    confirmSignOut.addEventListener('click', handleSignOut);
  }
  
  // Close modal when clicking outside
  if (signOutModal) {
    signOutModal.addEventListener('click', (e) => {
      if (e.target === signOutModal) {
        signOutModal.style.display = 'none';
      }
    });
  }
});

// Check authentication state
function checkAuthState() {
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      // User is signed in
      console.log('User is signed in:', user.uid);
      await updateUserProfile(user);
      loadFavorites(user.uid);
    } else {
      // No user is signed in, redirect to login
      console.log('No user signed in, redirecting to login');
      window.location.href = 'login.html';
    }
  });
}

// Update user profile in side menu
async function updateUserProfile(user) {
  console.log('Updating user profile for:', user.uid);
  if (!user) {
    console.error('No user provided to updateUserProfile');
    return;
  }

  try {
    // Try to get faculty data first
    const userDoc = await getDoc(doc(db, 'faculty', user.uid));
    console.log('Faculty document exists:', userDoc.exists());
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      console.log('User data from Firestore:', userData);
      
      const personal = userData.personal || {};
      const account = userData.account || {};
      
      // Format full name from personal details if available
      const fullName = `${personal.givenName || ''} ${personal.middleInitial ? personal.middleInitial + '.' : ''} ${personal.familyName || ''}`.trim();
      
      console.log('Formatted name:', fullName);
      console.log('Email from account:', account.email || user.email);
      
      // Update the UI elements if they exist
      if (userNameElement) {
        userNameElement.textContent = fullName || 'Faculty';
      } else {
        console.error('userNameElement not found in DOM');
      }
      
      if (userEmailElement) {
        userEmailElement.textContent = account.email || user.email || '';
      } else {
        console.error('userEmailElement not found in DOM');
      }
      
      return;
    }
    
    console.log('No faculty document found, trying users collection');
    
    // If not found in faculty, try users collection
    const userDoc2 = await getDoc(doc(db, 'users', user.uid));
    if (userDoc2.exists()) {
      const userData = userDoc2.data();
      console.log('User data from users collection:', userData);
      
      if (userNameElement) {
        const displayName = userData.name || user.displayName || user.email.split('@')[0];
        userNameElement.textContent = displayName;
        console.log('Set user name to:', displayName);
      }
      
      if (userEmailElement) {
        const email = userData.email || user.email || '';
        userEmailElement.textContent = email;
        console.log('Set user email to:', email);
      }
      
      return;
    }
    
    // Fallback to basic auth info
    console.log('No user document found, using auth info');
    if (userNameElement) {
      const displayName = user.displayName || (user.email ? user.email.split('@')[0] : 'User');
      userNameElement.textContent = displayName;
      console.log('Set fallback user name to:', displayName);
    }
    
    if (userEmailElement) {
      const email = user.email || '';
      userEmailElement.textContent = email;
      console.log('Set fallback email to:', email);
    }
    
  } catch (error) {
    console.error('Error updating user profile:', error);
    
    // Fallback to basic info if there's an error
    if (userNameElement) {
      const displayName = user?.displayName || (user?.email ? user.email.split('@')[0] : 'User');
      userNameElement.textContent = displayName;
      console.log('Set error fallback name to:', displayName);
    }
    
    if (userEmailElement) {
      const email = user?.email || '';
      userEmailElement.textContent = email;
      console.log('Set error fallback email to:', email);
    }
  }
}

// Load user's favorites from Firestore
async function loadFavorites(userId) {
  try {
    const userFaveRef = db.collection('usersfave').doc(userId);
    const doc = await userFaveRef.get();
    
    if (doc.exists) {
      const userFaveData = doc.data();
      const favorites = userFaveData.faveHistory || [];
      
      if (favorites.length > 0) {
        renderFavorites(favorites);
      } else {
        showNoFavorites();
      }
    } else {
      showNoFavorites();
    }
  } catch (error) {
    console.error('Error loading favorites:', error);
    showMessage('Failed to load favorites. Please try again.', 'error');
    showNoFavorites();
  }
}

// Render favorites in the grid
function renderFavorites(favorites) {
  favoritesList.innerHTML = '';
  
  if (favorites.length === 0) {
    showNoFavorites();
    return;
  }
  
  favorites.forEach(item => {
    const favoriteItem = createFavoriteItemElement(item);
    favoritesList.appendChild(favoriteItem);
  });
}

// Create favorite item element
function createFavoriteItemElement(item) {
  const favoriteItem = document.createElement('div');
  favoriteItem.className = 'favorite-item';
  favoriteItem.dataset.id = item.id;
  
  favoriteItem.innerHTML = `
    <img src="${item.image || 'https://via.placeholder.com/300x200?text=No+Image'}" alt="${item.name}" class="favorite-item-image">
    <div class="favorite-item-details">
      <h3 class="favorite-item-name">${item.name}</h3>
      <p class="favorite-item-price">₱${item.price.toFixed(2)}</p>
      <div class="favorite-item-actions">
        <button class="add-to-cart-btn" data-id="${item.id}">
          <i class="fas fa-cart-plus"></i> Add to Cart
        </button>
        <button class="remove-favorite" data-id="${item.id}" title="Remove from Favorites">
          <i class="fas fa-heart-broken"></i>
        </button>
      </div>
    </div>
  `;
  
  return favoriteItem;
}

// Show no favorites message
function showNoFavorites() {
  favoritesList.innerHTML = `
    <div class="empty-favorites">
      <i class="fas fa-heart-broken" style="font-size: 4rem; margin-bottom: 20px; color: #e74c3c; opacity: 0.7;"></i>
      <h2>No favorites yet</h2>
      <p>You haven't added any items to your favorites. Browse the menu and click the heart icon to add items you love!</p>
      <a href="MenuList.html" class="btn" style="display: inline-block; margin-top: 15px; padding: 10px 20px; background-color: #376C03; color: white; text-decoration: none; border-radius: 5px;">
        Browse Menu
      </a>
    </div>
  `;
}

// Initialize event listeners
function initializeEventListeners() {
  // Add to cart
  favoritesList.addEventListener('click', (e) => {
    const addToCartBtn = e.target.closest('.add-to-cart-btn');
    if (addToCartBtn) {
      e.preventDefault();
      const itemId = addToCartBtn.dataset.id;
      addToCart(itemId);
      return;
    }
    
    // Remove from favorites
    const removeFavoriteBtn = e.target.closest('.remove-favorite');
    if (removeFavoriteBtn) {
      e.preventDefault();
      const itemId = removeFavoriteBtn.dataset.id;
      removeFromFavorites(itemId);
    }
  });
  
  // Cart icon click
  if (cartIcon) {
    cartIcon.addEventListener('click', toggleCart);
  }
  
  // Close cart modal
  if (closeCart) {
    closeCart.addEventListener('click', toggleCart);
  }
  
  // Checkout button
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      if (cartItems.length > 0) {
        window.location.href = 'checkout.html';
      }
    });
  }
  
  // Sign out
  if (sideMenuSignOut) {
    sideMenuSignOut.addEventListener('click', handleSignOut);
  }
  
  // Close modals when clicking outside
  window.addEventListener('click', (e) => {
    if (e.target === cartModal) {
      toggleCart();
    }
  });
}

// Add item to cart
function addToCart(itemId) {
  // Find the item in the favorites list
  const favoriteItem = document.querySelector(`.favorite-item[data-id="${itemId}"]`);
  if (!favoriteItem) return;
  
  const itemName = favoriteItem.querySelector('.favorite-item-name').textContent;
  const itemPrice = parseFloat(favoriteItem.querySelector('.favorite-item-price').textContent.replace('₱', ''));
  const itemImage = favoriteItem.querySelector('.favorite-item-image').src;
  
  // Check if item is already in cart
  const existingItemIndex = cartItems.findIndex(item => item.id === itemId);
  
  if (existingItemIndex > -1) {
    // Item already in cart, increment quantity
    cartItems[existingItemIndex].quantity += 1;
  } else {
    // Add new item to cart
    cartItems.push({
      id: itemId,
      name: itemName,
      price: itemPrice,
      quantity: 1,
      image: itemImage
    });
  }
  
  // Save to localStorage
  localStorage.setItem('cartItems', JSON.stringify(cartItems));
  
  // Update cart count
  updateCartCount();
  
  // Show success message
  showMessage(`${itemName} added to cart!`, 'success');
}

// Remove item from favorites
async function removeFromFavorites(itemId) {
  try {
    const user = auth.currentUser;
    if (!user) return;
    
    const userFaveRef = db.collection('usersfave').doc(user.uid);
    const doc = await userFaveRef.get();
    
    if (doc.exists) {
      const userFaveData = doc.data();
      const updatedFavorites = userFaveData.faveHistory.filter(item => item.id !== itemId);
      
      // Update Firestore
      await userFaveRef.update({
        faveHistory: updatedFavorites,
        lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
      });
      
      // Remove from UI
      const favoriteItem = document.querySelector(`.favorite-item[data-id="${itemId}"]`);
      if (favoriteItem) {
        favoriteItem.remove();
      }
      
      // Check if no favorites left
      const remainingFavorites = document.querySelectorAll('.favorite-item').length;
      if (remainingFavorites === 0) {
        showNoFavorites();
      }
      
      // Show success message
      showMessage('Item removed from favorites', 'success');
    }
  } catch (error) {
    console.error('Error removing from favorites:', error);
    showMessage('Failed to remove from favorites. Please try again.', 'error');
  }
}

// Toggle cart modal
function toggleCart() {
  if (cartModal.style.display === 'block') {
    cartModal.style.display = 'none';
  } else {
    updateCartDisplay();
    cartModal.style.display = 'block';
  }
}

// Update cart display
function updateCartDisplay() {
  cartItemsContainer.innerHTML = '';
  
  if (cartItems.length === 0) {
    cartItemsContainer.innerHTML = '<div class="cart-empty">Your cart is empty</div>';
    document.getElementById('cart-total-amount').textContent = '0.00';
    checkoutBtn.disabled = true;
    return;
  }
  
  let total = 0;
  
  cartItems.forEach((item, index) => {
    const itemTotal = item.price * item.quantity;
    total += itemTotal;
    
    const cartItem = document.createElement('div');
    cartItem.className = 'cart-item';
    cartItem.innerHTML = `
      <img src="${item.image}" alt="${item.name}" class="cart-item-image">
      <div class="cart-item-details">
        <h4 class="cart-item-name">${item.name}</h4>
        <p class="cart-item-price">₱${item.price.toFixed(2)} × ${item.quantity}</p>
        <p class="cart-item-total">₱${itemTotal.toFixed(2)}</p>
      </div>
      <div class="cart-item-actions">
        <button class="quantity-btn minus" data-index="${index}">-</button>
        <span class="quantity">${item.quantity}</span>
        <button class="quantity-btn plus" data-index="${index}">+</button>
        <button class="remove-item" data-index="${index}">
          <i class="fas fa-trash"></i>
        </button>
      </div>
    `;
    
    cartItemsContainer.appendChild(cartItem);
  });
  
  document.getElementById('cart-total-amount').textContent = total.toFixed(2);
  checkoutBtn.disabled = false;
  
  // Add event listeners for quantity buttons
  document.querySelectorAll('.quantity-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const index = parseInt(e.target.dataset.index);
      if (e.target.classList.contains('plus')) {
        cartItems[index].quantity += 1;
      } else if (e.target.classList.contains('minus')) {
        if (cartItems[index].quantity > 1) {
          cartItems[index].quantity -= 1;
        } else {
          cartItems.splice(index, 1);
        }
      }
      
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
      updateCartCount();
      updateCartDisplay();
    });
  });
  
  // Add event listeners for remove buttons
  document.querySelectorAll('.remove-item').forEach((btn, index) => {
    btn.addEventListener('click', () => {
      cartItems.splice(index, 1);
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
      updateCartCount();
      updateCartDisplay();
    });
  });
}

// Update cart count
function updateCartCount() {
  const count = cartItems.reduce((total, item) => total + item.quantity, 0);
  cartCount.textContent = count;
  cartCount.style.display = count > 0 ? 'flex' : 'none';
}

// Show message toast
function showMessage(message, type = 'success') {
  messageContent.textContent = message;
  messageToast.className = `message-toast ${type}`;
  messageToast.style.display = 'flex';
  
  // Auto-hide after 3 seconds
  setTimeout(() => {
    messageToast.style.display = 'none';
  }, 3000);
}

// Handle sign out
async function handleSignOut() {
  console.log('Signing out...');
  const signOutModal = document.getElementById('signout-modal');
  try {
    // Close the modal if it's open
    if (signOutModal) signOutModal.style.display = 'none';
    
    // Sign out from Firebase
    await signOut(auth);
    console.log('User signed out');
    
    // Clear cart from local storage
    localStorage.removeItem('cartItems');
    
    // Redirect to login page
    window.location.href = 'UserLogin.html';
  } catch (error) {
    console.error('Error signing out:', error);
    showMessage('Failed to sign out. Please try again.', 'error');
  }
}
