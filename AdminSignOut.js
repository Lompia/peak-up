// Import necessary Firebase modules
import { auth } from './AdminFirebaseConfig.js';
import { signOut } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

// Create and append the sign out modal to the body
function createSignOutModal() {
  const modalHTML = `
    <div id="signOutModal" class="modal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>Sign Out</h3>
          <button class="close-modal" onclick="closeSignOutModal()">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="modal-body">
          <p>Are you sure you want to sign out?</p>
        </div>
        <div class="modal-footer">
          <button class="action-btn secondary" onclick="closeSignOutModal()">Cancel</button>
          <button class="action-btn danger" onclick="confirmSignOut()">Sign Out</button>
        </div>
      </div>
    </div>
  `;

  const modalContainer = document.createElement('div');
  modalContainer.innerHTML = modalHTML;
  document.body.appendChild(modalContainer.firstElementChild);
}

// Show the sign out modal
function showSignOutModal() {
  const modal = document.getElementById('signOutModal');
  if (modal) {
    modal.style.display = 'flex';
  }
}

// Close the sign out modal
function closeSignOutModal() {
  const modal = document.getElementById('signOutModal');
  if (modal) {
    modal.style.display = 'none';
  }
}

// Handle sign out confirmation
async function confirmSignOut() {
  try {
    await signOut(auth);
    window.location.href = 'AdminLogin.html';
  } catch (error) {
    console.error('Error signing out:', error);
  }
}

// Initialize sign out functionality
function initializeSignOut() {
  // Create the modal
  createSignOutModal();

  // Add click event listener to the sign out button
  const signOutBtn = document.getElementById('sidebar-signout');
  if (signOutBtn) {
    signOutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      showSignOutModal();
    });
  }
}

// Export the initialization function
export { initializeSignOut }; 