// Loading overlay functions
function showLoading() {
  const loadingOverlay = document.getElementById('loading-overlay');
  if (loadingOverlay) {
    loadingOverlay.classList.remove('hidden');
  }
}

function hideLoading() {
  const loadingOverlay = document.getElementById('loading-overlay');
  if (loadingOverlay) {
    loadingOverlay.classList.add('hidden');
  }
}

// Initialize Firebase
document.addEventListener('DOMContentLoaded', function() {
  // Show loading overlay when page loads
  showLoading();
  // Your Firebase configuration
  const firebaseConfig = {
    // Add your Firebase configuration here
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_AUTH_DOMAIN",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_STORAGE_BUCKET",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
  };

  // Initialize Firebase if not already initialized
  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }
  
  const auth = firebase.auth();
  const db = firebase.firestore();
  
  // Check authentication state
  auth.onAuthStateChanged(user => {
    if (user) {
      // User is signed in
      loadFavorites(user.uid);
    } else {
      // User is signed out, redirect to login
      hideLoading(); // Hide loading before redirect
      window.location.href = '/CustomerLogin/UserLogin/UserLogin.html';
    }
  });
  
  // Load user's favorite items
  function loadFavorites(userId) {
    const favoritesGrid = document.querySelector('.favorites-grid');
    
    if (!favoritesGrid) {
      hideLoading();
      return;
    }
    
    // Clear the grid
    favoritesGrid.innerHTML = '';
    
    // Get user's favorite items from Firestore
    db.collection('usersfave').doc(userId).get()
      .then(doc => {
        if (doc.exists) {
          const userData = doc.data();
          const favorites = userData.faveHistory || [];
          
          if (favorites.length === 0) {
            favoritesGrid.innerHTML = `
              <div class="no-favorites">
                <i class="fas fa-heart-broken"></i>
                <p>You haven't added any favorites yet</p>
                <a href="MenuList.html" class="btn">Browse Menu</a>
              </div>
            `;
            return;
          }
          
          // Display favorite items
          let html = '';
          favorites.forEach(item => {
            html += `
              <div class="favorite-item" data-id="${item.id || item.itemId}">
                <img src="${item.image || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiB2aWV3Qm94PSIwIDAgMjQgMjQiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2RkZCIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIGQ9Ik0xOC44OCAxMi44MzJjLS43NTUtMy41ODEtMy4zMjctNi4wMy02Ljg4LTYuMDNzLTYuMTI1IDIuNDQ5LTYuODggNi4wM2MtLjA3NC4zNS0uMTIuNzA5LS4xMiAxLjA2OCAwIDEuMTAyLjg5NyAxLjk5OSAxLjk5OSAxLjk5OWguMTAxYy4wMjUgMCAuMDUxLS4wMDIuMDc2LS4wMDRsLjA4NC4wMDRoOS44NDlsLjA4NC0uMDA0Yy4wMjUuMDAyLjA1MS4wMDQuMDc2LjAwNGguMWMxLjEwMiAwIDEuOTk5LS44OTcgMS45OTktMS45OTkgMC0uMzU5LS4wNDYtLjcxOC0uMTItMS4wNjh6Ii8+PHBhdGggZD0iTTguNTE0IDEyLjQ4N2wtLjAwMS0uMDAyYy4wMDItLjAwMy4wMDQtLjAwNS4wMDctLjAwOGwuMzYtMS4yNDVjLjA1NS0uMTkuMTUyLS4zNTUuMjg1LS40NzRsLjAwMS0uMDAxYy4xMzQtLjExOS4zLS4xOTUuNDc0LS4yMjhsMS4yNDUtLjM2Yy4xNzgtLjA1MS4zNjYtLjA1MS41NDQgMGwxLjI0NS4zNmMuMTc0LjA1LjMzMy4xMzYuNDY1LjI0MWwuMDA0LjAwM2MuMTMxLjEwNS4yMzkuMjQyLjMwOC40MDFsLjM2IDEuMjQ1Yy4wNTEuMTc4LjA1MS4zNjYgMCAuNTQ0bC0uMzYgMS4yNDVjLS4wNjkuMTU5LS4xNzcuMjk2LS4zMDguNDAxbC0uMDA0LjAwM2MtLjEzMi4xMDUtLjI5LjE5MS0uNDY1LjI0MWwtMS4yNDUuMzZjLS4xNzguMDUxLS4zNjYuMDUxLS41NDQgMGwtMS4yNDUtLjM2Yy0uMTc0LS4wNTEtLjMzMy0uMTM2LS40NjUtLjI0MWwtLjAwNC0uMDAzYy0uMTMxLS4xMDUtLjIzOS0uMjQyLS4zMDgtLjQwMWwtLjM2LTEuMjQ1Yy0uMDUxLS4xNzgtLjA1MS0uMzY2IDAtLjU0NHoiLz48cGF0aCBkPSJNMTUuNDg2IDEyLjQ4N2wtLjAwMS0uMDAyYy4wMDItLjAwMy4wMDQtLjAwNS4wMDctLjAwOGwuMzYtMS4yNDVjLjA1NS0uMTkuMTUyLS4zNTUuMjg1LS40NzRsLjAwMS0uMDAxYy4xMzQtLjExOS4zLS4xOTUuNDc0LS4yMjhsMS4yNDUtLjM2Yy4xNzgtLjA1MS4zNjYtLjA1MS41NDQgMGwxLjI0NS4zNmMuMTc0LjA1LjMzMy4xMzYuNDY1LjI0MWwuMDA0LjAwM2MuMTMxLjEwNS4yMzkuMjQyLjMwOC40MDFsLjM2IDEuMjQ1Yy4wNTEuMTc4LjA1MS4zNjYgMCAuNTQ0bC0uMzYgMS4yNDVjLS4wNjkuMTU5LS4xNzcuMjk2LS4zMDguNDAxbC0uMDA0LjAwM2MtLjEzMi4xMDUtLjI5LjE5MS0uNDY1LjI0MWwtMS4yNDUuM2MtLjE3OC4wNTEtLjM2Ni4wNTEtLjU0NCAwbC0xLjI0NS0uMzZjLS4xNzQtLjA1MS0uMzMzLS4xMzYtLjQ2NS0uMjQxbC0uMDA0LS4wMDNjLS4xMzEtLjEwNS0uMjM5LS4yNDItLjMwOC0uNDAxbC0uMzYtMS4yNDVjLS4wNTEtLjE3OC0uMDUxLS4zNjYgMC0uNTQ0eiIvPjwvc3ZnPg=='}" alt="${item.name || 'Favorite Item'}">
                <div class="favorite-item-details">
                  <h3>${item.name || 'Item Name'}</h3>
                  <p class="price">₱${item.price || '0.00'}</p>
                  <button class="remove-favorite" data-id="${item.id || item.itemId}">
                    <i class="fas fa-trash"></i> Remove
                  </button>
                </div>
              </div>
            `;
          });
          
          favoritesGrid.innerHTML = html;
          
          // Add event listeners to remove buttons
          document.querySelectorAll('.remove-favorite').forEach(button => {
            button.addEventListener('click', (e) => {
              e.stopPropagation();
              const itemId = button.getAttribute('data-id');
              removeFromFavorites(userId, itemId);
            });
          });
          
          // Make favorite items clickable
          document.querySelectorAll('.favorite-item').forEach(item => {
            item.addEventListener('click', () => {
              const itemId = item.getAttribute('data-id');
              // Navigate to item details or show modal
              console.log('View item:', itemId);
            });
          });
          
        } else {
          // No favorites found
          favoritesGrid.innerHTML = `
            <div class="no-favorites">
              <i class="fas fa-heart-broken"></i>
              <p>You haven't added any favorites yet</p>
              <a href="MenuList.html" class="btn">Browse Menu</a>
            </div>
          `;
        }
      })
      .catch(error => {
        console.error('Error loading favorites:', error);
        favoritesGrid.innerHTML = `
          <div class="error">
            <i class="fas fa-exclamation-triangle"></i>
            <p>Failed to load favorites. Please try again later.</p>
          </div>
        `;
      })
      .finally(() => {
        // Hide loading overlay when done
        hideLoading();
      });
  }
  
  // Remove item from favorites
  function removeFromFavorites(userId, itemId) {
    if (!confirm('Are you sure you want to remove this item from your favorites?')) {
      return;
    }
    
    // Show loading overlay during removal
    showLoading();
    
    const userFaveRef = db.collection('usersfave').doc(userId);
    
    db.runTransaction(transaction => {
      return transaction.get(userFaveRef).then(doc => {
        if (!doc.exists) {
          throw new Error('Document does not exist!');
        }
        
        const userData = doc.data();
        const favorites = userData.faveHistory || [];
        const updatedFavorites = favorites.filter(item => (item.id || item.itemId) !== itemId);
        
        transaction.update(userFaveRef, {
          faveHistory: updatedFavorites,
          lastUpdated: firebase.firestore.FieldValue.serverTimestamp(),
          totalFavorites: updatedFavorites.length
        });
        
        return updatedFavorites;
      });
    })
    .then(() => {
      // Remove item from UI
      const itemToRemove = document.querySelector(`.favorite-item[data-id="${itemId}"]`);
      if (itemToRemove) {
        itemToRemove.remove();
      }
      
      // Show success message
      alert('Item removed from favorites');
      
      // Reload favorites if no items left
      const favoritesGrid = document.querySelector('.favorites-grid');
      if (favoritesGrid && favoritesGrid.children.length === 0) {
        loadFavorites(userId);
      }
    })
    .catch(error => {
      console.error('Error removing favorite:', error);
      alert('Failed to remove item from favorites. Please try again.');
    })
    .finally(() => {
      // Hide loading overlay when done
      hideLoading();
    });
  }
});
