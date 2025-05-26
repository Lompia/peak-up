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
  getDoc,
  collection,
  getDocs,
  query,
  where,
  deleteDoc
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
const messageToast = document.getElementById('message-toast');
const messageContent = document.querySelector('.message-content');
const sideMenuSignOut = document.getElementById('side-menu-signout');
const userNameElement = document.querySelector('.user-name');
const userEmailElement = document.querySelector('.user-email');

// Favorites state
let favorites = [];

// Handle favorite item actions
function handleFavoriteItemAction(event) {
  const target = event.target.closest('button');
  if (!target) return;
  
  const itemId = target.dataset.id;
  if (!itemId) return;
  
  if (target.classList.contains('remove-favorite')) {
    removeFromFavorites(itemId);
  }
}

// Initialize the page
function initializePage() {
  console.log('Initializing page...');
  
  // Initialize app functionality
  checkAuthState();
  initializeEventListeners();
  
  // Add event delegation for favorite item actions
  if (favoritesList) {
    favoritesList.addEventListener('click', handleFavoriteItemAction);
  }
  
  // Get DOM elements
  const signOutBtn = document.getElementById('side-menu-signout');
  const signOutModal = document.getElementById('sign-out-modal');
  const cancelSignOut = document.getElementById('cancel-sign-out');
  const confirmSignOut = document.getElementById('confirm-sign-out');
  const closeSignOutModal = document.getElementById('close-sign-out-modal');
  
  console.log('Sign out button:', signOutBtn);
  console.log('Sign out modal:', signOutModal);
  console.log('Cancel button:', cancelSignOut);
  console.log('Confirm button:', confirmSignOut);
  
  // Add click event to sign out button
  if (signOutBtn) {
    signOutBtn.addEventListener('click', handleSignOutClick);
  } else {
    console.error('Sign out button not found');
  }
  
  // Add click event to cancel button
  if (cancelSignOut) {
    cancelSignOut.addEventListener('click', handleCancelSignOut);
  } else {
    console.error('Cancel sign out button not found');
  }
  
  // Add click event to confirm sign out button
  if (confirmSignOut) {
    confirmSignOut.addEventListener('click', handleConfirmSignOut);
  } else {
    console.error('Confirm sign out button not found');
  }
  
  // Add click event to close button
  if (closeSignOutModal) {
    closeSignOutModal.addEventListener('click', handleCancelSignOut);
  }
  
  // Close modal when clicking outside
  if (signOutModal) {
    signOutModal.addEventListener('click', handleModalOutsideClick);
  } else {
    console.error('Sign out modal not found');
  }
}

// Handle sign out button click
function handleSignOutClick(e) {
  e.preventDefault();
  e.stopPropagation();
  console.log('Sign out button clicked');
  const signOutModal = document.getElementById('sign-out-modal');
  if (signOutModal) {
    signOutModal.style.display = 'flex';
    document.body.style.overflow = 'hidden'; // Prevent scrolling when modal is open
  } else {
    console.error('Sign out modal not found in handleSignOutClick');
  }
}

// Handle cancel sign out
function handleCancelSignOut(e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  console.log('Cancel sign out clicked');
  const signOutModal = document.getElementById('sign-out-modal');
  if (signOutModal) {
    signOutModal.style.display = 'none';
    document.body.style.overflow = ''; // Restore scrolling
  } else {
    console.error('Sign out modal not found in handleCancelSignOut');
  }
}

// Handle confirm sign out
function handleConfirmSignOut(e) {
  e.preventDefault();
  e.stopPropagation();
  console.log('Confirm sign out clicked');
  const signOutModal = document.getElementById('sign-out-modal');
  if (signOutModal) {
    signOutModal.style.display = 'none';
    document.body.style.overflow = ''; // Restore scrolling
  } else {
    console.error('Sign out modal not found in handleConfirmSignOut');
  }
  
  // Perform sign out
  handleSignOut();
}

// Handle click outside modal
function handleModalOutsideClick(e) {
  if (e.target.id === 'sign-out-modal') {
    handleCancelSignOut();
  }
}

// Initialize the page when the DOM is fully loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializePage);
} else {
  // DOM is already loaded
  initializePage();
}

// Check authentication state
function checkAuthState() {
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      // User is signed in
      const userId = user.uid;
      console.log('User is signed in with ID:', userId);
      await updateUserProfile(user);
      loadFavorites(userId);
    } else {
      // No user is signed in, redirect to login
      console.log('No user signed in, redirecting to login');
      window.location.href = 'CustomerLogin/UserLogin/UserLogin.html';
    }
  });
}

// Update user profile in side menu
async function updateUserProfile(user) {
  console.log('Updating user profile for user ID:', user.uid);
  const userId = user.uid;
  
  if (!userId) {
    console.error('No user ID provided to updateUserProfile');
    return;
  }

  try {
    // Try to get faculty data first
    const userDoc = await getDoc(doc(db, 'faculty', userId));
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
      
      // Update profile picture if available
      const userAvatar = document.querySelector('.user-avatar');
      if (userAvatar) {
        if (userData.profilePictureBase64 && userData.profilePictureMimeType) {
          // Handle Base64 encoded image
          userAvatar.src = `data:${userData.profilePictureMimeType};base64,${userData.profilePictureBase64}`;
          console.log('Updated profile picture from Base64 data in faculty document');
        } else if (userData.profilePicture) {
          // Handle direct URL if available
          userAvatar.src = userData.profilePicture;
          console.log('Updated profile picture from URL in faculty document');
        } else if (user.photoURL) {
          userAvatar.src = user.photoURL;
          console.log('Using auth photo URL');
        } else {
          // Set default avatar if no picture is available
          userAvatar.src = 'https://cdn.builder.io/api/v1/image/assets/TEMP/dec1599325cd21f0edd723788d87abf77cad5fb4';
          console.log('Using default profile picture');
        }
      } else {
        console.error('User avatar element not found in the DOM');
      }
      
      return;
    }
    
    console.log('No faculty document found, trying users collection');
    
    // If not found in faculty, try users collection
    const userDoc2 = await getDoc(doc(db, 'users', userId));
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

async function loadFavorites(userId) {
  try {
    console.log('Loading favorites for user:', userId);

    // Get all favorites for the user from the 'fave' collection where userId matches
    const q = query(collection(db, 'fave'), where('userId', '==', userId));
    const favoritesSnapshot = await getDocs(q);
    
    const favorites = [];
    favoritesSnapshot.forEach(doc => {
      favorites.push({ 
        id: doc.id, 
        ...doc.data()
      });
    });
    
    console.log('Favorites loaded:', favorites);
    
    // Hide loading overlay
    const loadingOverlay = document.getElementById('loading-overlay');
    if (loadingOverlay) {
      loadingOverlay.style.display = 'none';
    }
    
    if (favorites.length === 0) {
      console.log('No favorites found for user:', userId);
      showNoFavorites();
    } else {
      renderFavorites(favorites);
    }
  } catch (error) {
    console.error('Error loading favorites:', error);
    showMessage('Failed to load favorites. Please try again.', 'error');
    showNoFavorites();
  }
}

// Render favorites in the grid
function renderFavorites(favorites) {
  if (!favoritesList) {
    console.error('Favorites list element not found');
    return;
  }
  
  favoritesList.innerHTML = '';
  
  favorites.forEach(item => {
    try {
      const favoriteItem = createFavoriteItemElement(item);
      if (favoriteItem) {
        favoritesList.appendChild(favoriteItem);
      }
    } catch (error) {
      console.error('Error rendering favorite item:', error, item);
    }
  });
}

// Create favorite item element
function createFavoriteItemElement(item) {
  const favoriteItem = document.createElement('div');
  favoriteItem.className = 'favorite-item';
  favoriteItem.dataset.id = item.id;
  
  // Format the price properly
  const price = typeof item.price === 'number' ? item.price.toFixed(2) : '0.00';
  
  // Get category icon
  const categoryIcon = getCategoryIcon(item.category);
  
  favoriteItem.innerHTML = `
    <div class="favorite-item-image-container">
      <img src="${item.image || 'https://via.placeholder.com/300x200?text=No+Image'}" alt="${item.name}" class="favorite-item-image">
      <button class="favorite-remove-btn" data-id="${item.id}" title="Remove from Favorites">
        <i class="fas fa-trash"></i>
      </button>
      <div class="favorite-category-badge">${categoryIcon} ${item.category || 'Dish'}</div>
    </div>
    <div class="favorite-item-details">
      <h3 class="favorite-item-name">${item.name}</h3>
      <p class="favorite-item-price">₱${price}</p>
    </div>
  `;
  
  return favoriteItem;
}

// Get appropriate icon for category
function getCategoryIcon(category) {
  const categoryLower = (category || '').toLowerCase();
  if (categoryLower.includes('beverage') || categoryLower.includes('drink')) {
    return '<i class="fas fa-coffee"></i>';
  } else if (categoryLower.includes('dessert') || categoryLower.includes('sweet')) {
    return '<i class="fas fa-ice-cream"></i>';
  } else if (categoryLower.includes('breakfast')) {
    return '<i class="fas fa-egg"></i>';
  } else if (categoryLower.includes('lunch') || categoryLower.includes('dinner')) {
    return '<i class="fas fa-utensils"></i>';
  } else {
    return '<i class="fas fa-concierge-bell"></i>';
  }
}

// Show no favorites message
function showNoFavorites() {
  // Hide loading overlay
  const loadingOverlay = document.getElementById('loading-overlay');
  if (loadingOverlay) {
    loadingOverlay.style.display = 'none';
  }
  
  if (!favoritesList) {
    console.error('Favorites list element not found');
    return;
  }
  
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
  // Add event listener for favorite item actions
  if (favoritesList) {
    favoritesList.addEventListener('click', (event) => {
      // Check if the clicked element is a remove button or its child
      const removeBtn = event.target.closest('.favorite-remove-btn');
      if (removeBtn) {
        event.preventDefault();
        const itemId = removeBtn.dataset.id;
        if (itemId) {
          showRemoveConfirmation(itemId);
        }
      }
    });
  } else {
    console.error('Favorites list element not found');
  }
  
  // Set up remove favorite confirmation modal event listeners
  const removeFavoriteModal = document.getElementById('remove-favorite-modal');
  const closeRemoveFavoriteModal = document.getElementById('close-remove-favorite-modal');
  const cancelRemoveFavorite = document.getElementById('cancel-remove-favorite');
  const confirmRemoveFavorite = document.getElementById('confirm-remove-favorite');
  
  if (closeRemoveFavoriteModal) {
    closeRemoveFavoriteModal.addEventListener('click', () => {
      removeFavoriteModal.style.display = 'none';
    });
  }
  
  if (cancelRemoveFavorite) {
    cancelRemoveFavorite.addEventListener('click', () => {
      removeFavoriteModal.style.display = 'none';
    });
  }
  
  if (confirmRemoveFavorite) {
    confirmRemoveFavorite.addEventListener('click', () => {
      const itemId = confirmRemoveFavorite.dataset.itemId;
      if (itemId) {
        removeFromFavorites(itemId);
      }
      removeFavoriteModal.style.display = 'none';
    });
  }
  
  // Close modal when clicking outside
  window.addEventListener('click', (event) => {
    if (event.target === removeFavoriteModal) {
      removeFavoriteModal.style.display = 'none';
    }
  });
}

// Show confirmation dialog before removing from favorites
function showRemoveConfirmation(itemId) {
  const modal = document.getElementById('remove-favorite-modal');
  const confirmBtn = document.getElementById('confirm-remove-favorite');
  
  if (modal && confirmBtn) {
    // Set the item ID on the confirm button
    confirmBtn.dataset.itemId = itemId;
    
    // Show the modal
    modal.style.display = 'flex';
  } else {
    console.error('Remove favorite modal elements not found');
    // Fallback to direct removal if modal is not available
    removeFromFavorites(itemId);
  }
}

// Remove item from favorites
async function removeFromFavorites(itemId) {
  try {
    const user = auth.currentUser;
    if (!user) {
      console.error('No user signed in');
      return;
    }
    
    // Reference to the specific favorite item
    // Using 'fave' collection based on the project structure
    const favoriteRef = doc(db, 'fave', itemId);
    
    // Delete the favorite document
    await deleteDoc(favoriteRef);
    console.log('Favorite document deleted successfully');
    
    // Remove from UI
    const favoriteItem = document.querySelector(`.favorite-item[data-id="${itemId}"]`);
    if (favoriteItem) {
      favoriteItem.remove();
      console.log('Favorite item removed from UI');
    }
    
    // Check if no favorites left
    const remainingFavorites = document.querySelectorAll('.favorite-item').length;
    if (remainingFavorites === 0) {
      showNoFavorites();
    }
    
    // Show success message
    showMessage('Item removed from favorites', 'success');
  } catch (error) {
    console.error('Error removing from favorites:', error);
    showMessage('Failed to remove from favorites. Please try again.', 'error');
  }
}

// Show message toast
function showMessage(message, type = 'success') {
  // Create message toast if it doesn't exist
  let messageToast = document.getElementById('message-toast');
  
  if (!messageToast) {
    messageToast = document.createElement('div');
    messageToast.id = 'message-toast';
    messageToast.style.position = 'fixed';
    messageToast.style.bottom = '20px';
    messageToast.style.right = '20px';
    messageToast.style.padding = '12px 20px';
    messageToast.style.borderRadius = '4px';
    messageToast.style.color = 'white';
    messageToast.style.zIndex = '1000';
    messageToast.style.transition = 'opacity 0.3s ease-in-out';
    messageToast.style.opacity = '0';
    messageToast.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.2)';
    document.body.appendChild(messageToast);
  }
  
  // Set message content and style based on type
  messageToast.textContent = message;
  
  if (type === 'success') {
    messageToast.style.backgroundColor = '#4CAF50';
  } else if (type === 'error') {
    messageToast.style.backgroundColor = '#F44336';
  } else if (type === 'warning') {
    messageToast.style.backgroundColor = '#FF9800';
  } else {
    messageToast.style.backgroundColor = '#2196F3';
  }
  
  // Show the message
  messageToast.style.opacity = '1';
  
  // Hide after 3 seconds
  setTimeout(() => {
    messageToast.style.opacity = '0';
  }, 3000);
}

// Handle sign out
async function handleSignOut() {
  console.log('Signing out...');
  try {
    // Sign out from Firebase
    await signOut(auth);
    console.log('User signed out');
    
    // Show success message
    showMessage('You have been successfully signed out. Redirecting to login page...', 'success');
    
    // Wait for the message to be displayed before redirecting
    setTimeout(() => {
      // Redirect to login page
      window.location.href = 'CustomerLogin/UserLogin/UserLogin.html';
    }, 1500); // Wait 1.5 seconds before redirecting
  } catch (error) {
    console.error('Error signing out:', error);
    showMessage('Failed to sign out. Please try again.', 'error');
  }
}
