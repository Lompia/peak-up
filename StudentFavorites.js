// DOM Elements
const favoritesList = document.getElementById('favorites-list');
const messageToast = document.getElementById('message-toast');
const messageContent = document.querySelector('.message-content');
const sideMenuSignOut = document.getElementById('side-menu-signout');
const userNameElement = document.querySelector('.user-name');
const userEmailElement = document.querySelector('.user-email');
const menuLink = document.querySelector('[data-page="menu"]');

// Initialize the page
document.addEventListener('DOMContentLoaded', () => {
  checkAuthState();
  initializeEventListeners();
});

// Check authentication state
function checkAuthState() {
  auth.onAuthStateChanged(user => {
    if (user) {
      // User is signed in
      updateUserProfile(user);
      loadFavorites(user.uid);
    } else {
      // No user is signed in, redirect to login
      window.location.href = 'login.html';
    }
  });
}

// Update user profile in side menu
async function updateUserProfile(user) {
  try {
    // Try to get user data from Firestore
    const userDoc = await db.collection('students').doc(user.uid).get();
    
    if (userDoc.exists) {
      const userData = userDoc.data();
      
      // Set user's full name (givenName + familyName)
      const givenName = userData.personal?.givenName || '';
      const familyName = userData.personal?.familyName || '';
      const fullName = `${givenName} ${familyName}`.trim() || user.displayName || user.email.split('@')[0];
      
      // Update the user name display
      if (userNameElement) {
        userNameElement.textContent = fullName;
      }
      
      // Update the user email
      if (userEmailElement) {
        userEmailElement.textContent = user.email || '';
      }
      
      // Update the profile picture if available
      const userAvatar = document.querySelector('.user-avatar');
      if (userAvatar) {
        // Add green border to the avatar
        userAvatar.style.border = '2px solid #4CAF50';
        userAvatar.style.borderRadius = '50%';
        
        // Set the profile picture if available
        const profilePic = userData.profilePicture || 
                          userData.profilePictureUrl || 
                          (userData.personal && userData.personal.profilePicture) ||
                          (userData.personal && userData.personal.profilePictureUrl);
        
        if (profilePic) {
          // Check if it's a data URL or needs to be converted
          const picSrc = typeof profilePic === 'string' && profilePic.startsWith('data:image/')
            ? profilePic
            : `data:image/jpeg;base64,${profilePic}`;
            
          userAvatar.src = picSrc;
        } else if (userData.profilePictureBase64) {
          // Handle base64 encoded images
          userAvatar.src = `data:image/jpeg;base64,${userData.profilePictureBase64}`;
        } else {
          // Default avatar if no picture is set
          userAvatar.src = 'https://via.placeholder.com/150?text=No+Image';
        }
      }
    } else {
      // Fallback if user data is not found in Firestore
      if (userNameElement) {
        const nameFromEmail = user.email.split('@')[0];
        userNameElement.textContent = nameFromEmail.charAt(0).toUpperCase() + nameFromEmail.slice(1);
      }
      if (userEmailElement) {
        userEmailElement.textContent = user.email || '';
      }
    }
  } catch (error) {
    console.error('Error loading user profile:', error);
    // Fallback to basic info if there's an error
    if (userNameElement) {
      const nameFromEmail = user.email.split('@')[0];
      userNameElement.textContent = nameFromEmail.charAt(0).toUpperCase() + nameFromEmail.slice(1);
    }
    if (userEmailElement) {
      userEmailElement.textContent = user.email || '';
    }
  }
}

// Load user's favorites from Firestore
async function loadFavorites(userId) {
  try {
    // Show loading screen
    const loadingScreen = document.getElementById('loading-screen');
    if (loadingScreen) {
      loadingScreen.classList.remove('hidden');
    }
    
    // Clear previous content
    favoritesList.innerHTML = '';
    
    // First check usersfave collection for user's favorites history
    const userFaveRef = db.collection('usersfave').doc(userId);
    const userDoc = await userFaveRef.get();
    
    if (userDoc.exists) {
      const userFaveData = userDoc.data();
      const favorites = userFaveData.faveHistory || [];
      
      if (favorites.length > 0) {
        // Sort favorites by most recently added
        const sortedFavorites = [...favorites].sort((a, b) => {
          // Handle cases where timestamp might be missing
          if (!a.timestamp && !b.timestamp) return 0;
          if (!a.timestamp) return 1;
          if (!b.timestamp) return -1;
          
          // Convert Firestore timestamps to milliseconds for comparison
          const timeA = a.timestamp.toMillis ? a.timestamp.toMillis() : a.timestamp;
          const timeB = b.timestamp.toMillis ? b.timestamp.toMillis() : b.timestamp;
          return timeB - timeA; // Most recent first
        });
        
        // Add a small delay for smooth transition
        setTimeout(() => {
          renderFavorites(sortedFavorites);
          hideLoadingScreen();
        }, 300);
        return;
      } else {
        // No favorites found, show empty state
        setTimeout(() => {
          showNoFavorites();
          hideLoadingScreen();
        }, 300);
      }
    }
    
    // If no favorites in usersfave or the collection doesn't exist,
    // check the fave collection as a fallback
    const faveRef = db.collection('fave').where('userId', '==', userId);
    const snapshot = await faveRef.get();
    
    if (!snapshot.empty) {
      const favorites = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: data.itemId,
          name: data.name,
          price: data.price,
          category: data.category,
          image: data.image,
          vendorId: data.vendorId,
          timestamp: data.timestamp
        };
      });
      
      // Add a small delay for smooth transition
      setTimeout(() => {
        renderFavorites(favorites);
        hideLoadingScreen();
      }, 300);
    } else {
      // No favorites found in either collection
      setTimeout(() => {
        showNoFavorites();
        hideLoadingScreen();
      }, 300);
    }
  } catch (error) {
    console.error('Error loading favorites:', error);
    showMessage('Failed to load favorites. Please try again.', 'error');
    showNoFavorites();
    hideLoadingScreen();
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
  favoriteItem.dataset.id = item.itemId || item.id;
  
  // Format the price properly
  const price = typeof item.price === 'number' ? item.price.toFixed(2) : '0.00';
  
  // Get category icon
  const categoryIcon = getCategoryIcon(item.category);
  
  favoriteItem.innerHTML = `
    <div class="favorite-item-image-container">
      <img src="${item.image || 'https://via.placeholder.com/300x200?text=No+Image'}" alt="${item.name}" class="favorite-item-image">
      <button class="favorite-remove-btn" data-id="${item.itemId || item.id}" title="Remove from Favorites">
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

// Format date for display
function formatDate(date) {
  const options = { year: 'numeric', month: 'short', day: 'numeric' };
  return date.toLocaleDateString('en-US', options);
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
  // Handle clicks on favorite items
  favoritesList.addEventListener('click', (e) => {
    const removeBtn = e.target.closest('.favorite-remove-btn');
    if (removeBtn) {
      e.stopPropagation();
      const itemId = removeBtn.dataset.id;
      showRemoveConfirmation(itemId);
    }
  });

  // Handle navigation links in side menu
  document.querySelectorAll('.dashboard-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const page = item.getAttribute('data-page');
      
      switch(page) {
        case 'menu':
          window.location.href = 'MenuList.html';
          break;
        case 'orders':
          window.location.href = '/Student/StudentOrder/StudentOrder.html';
          break;
        case 'favorites':
          // Already on favorites page
          break;
      }
    });
  });
  
  // Initialize remove favorite confirmation modal
  const removeFavoriteModal = document.getElementById('remove-favorite-modal');
  const closeRemoveFavoriteModal = document.getElementById('close-remove-favorite-modal');
  const cancelRemoveFavorite = document.getElementById('cancel-remove-favorite');
  
  // Close modal when clicking the X button
  if (closeRemoveFavoriteModal) {
    closeRemoveFavoriteModal.addEventListener('click', () => {
      removeFavoriteModal.style.display = 'none';
      document.body.style.overflow = '';
    });
  }
  
  // Close modal when clicking cancel button
  if (cancelRemoveFavorite) {
    cancelRemoveFavorite.addEventListener('click', () => {
      removeFavoriteModal.style.display = 'none';
      document.body.style.overflow = '';
    });
  }
  
  // Close modal when clicking outside the modal content
  if (removeFavoriteModal) {
    window.addEventListener('click', (e) => {
      if (e.target === removeFavoriteModal) {
        removeFavoriteModal.style.display = 'none';
        document.body.style.overflow = '';
      }
    });
  }
}

// Show confirmation dialog before removing from favorites
function showRemoveConfirmation(itemId) {
  const modal = document.getElementById('remove-favorite-modal');
  if (modal) {
    modal.style.display = 'flex';
    // Store the item ID in the confirm button's data attribute
    const confirmBtn = document.getElementById('confirm-remove-favorite');
    if (confirmBtn) {
      confirmBtn.onclick = () => removeFromFavorites(itemId);
    }
  } else {
    // Fallback to direct removal if modal fails to load
    removeFromFavorites(itemId);
  }
}

// Remove item from favorites
async function removeFromFavorites(itemId) {
  try {
    const user = auth.currentUser;
    if (!user) {
      showMessage('Please sign in to manage favorites', 'error');
      return;
    }
    
    // Close the modal if it's still open
    const modal = document.getElementById('remove-favorite-modal');
    if (modal) {
      modal.style.display = 'none';
    }
    
    // Show loading state
    const removeBtn = document.querySelector(`.favorite-remove-btn[data-id="${itemId}"]`);
    if (removeBtn) {
      removeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
      removeBtn.disabled = true;
    }
    
    // First try to remove from usersfave collection
    const userFaveRef = db.collection('usersfave').doc(user.uid);
    const userDoc = await userFaveRef.get();
    
    if (userDoc.exists) {
      const userFaveData = userDoc.data();
      const faveHistory = userFaveData.faveHistory || [];
      
      // Find the item in faveHistory by checking both id and itemId fields
      const updatedFavorites = faveHistory.filter(item => 
        (item.id !== itemId) && (item.itemId !== itemId)
      );
      
      // Update Firestore
      await userFaveRef.update({
        faveHistory: updatedFavorites,
        lastUpdated: firebase.firestore.FieldValue.serverTimestamp(),
        totalFavorites: firebase.firestore.FieldValue.increment(-1)
      });
    }
    
    // Also remove from fave collection for backward compatibility
    const faveQuery = db.collection('fave')
      .where('userId', '==', user.uid)
      .where('itemId', '==', itemId);
      
    const snapshot = await faveQuery.get();
    if (!snapshot.empty) {
      // Delete all matching documents
      const deletePromises = snapshot.docs.map(doc => doc.ref.delete());
      await Promise.all(deletePromises);
    }
    
    // Remove from UI with animation
    const favoriteItem = document.querySelector(`.favorite-item[data-id="${itemId}"]`);
    if (favoriteItem) {
      favoriteItem.style.opacity = '0';
      favoriteItem.style.transition = 'opacity 0.3s ease-out';
      setTimeout(() => {
        favoriteItem.remove();
        
        // Check if no favorites left
        const remainingFavorites = document.querySelectorAll('.favorite-item').length;
        if (remainingFavorites === 0) {
          showNoFavorites();
        }
      }, 300);
    }
    
    // Show success message
    showMessage('Item removed from favorites', 'success');
  } catch (error) {
    console.error('Error removing from favorites:', error);
    showMessage('Failed to remove from favorites. Please try again.', 'error');
    
    // Reset the remove button if there was an error
    const removeBtn = document.querySelector(`.favorite-remove-btn[data-id="${itemId}"]`);
    if (removeBtn) {
      removeBtn.innerHTML = '<i class="fas fa-trash"></i>';
      removeBtn.disabled = false;
    }
  }
}

// Helper function to hide loading screen
function hideLoadingScreen() {
  const loadingScreen = document.getElementById('loading-screen');
  if (loadingScreen) {
    loadingScreen.classList.add('hidden');
  }
}

// Show message toast
function showMessage(message, type = 'success') {
  messageContent.textContent = message;
  messageToast.className = `message-toast ${type}`;
  messageToast.style.display = 'block';
  
  // Hide the message after 3 seconds
  setTimeout(() => {
    messageToast.style.display = 'none';
  }, 3000);
}
