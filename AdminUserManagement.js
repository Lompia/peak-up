// Import necessary modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, collection, query, where, getDocs, doc, deleteDoc, updateDoc, serverTimestamp, onSnapshot } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxX",
  authDomain: "peakup-xxxxx.firebaseapp.com",
  projectId: "peakup-xxxxx",
  storageBucket: "peakup-xxxxx.appspot.com",
  messagingSenderId: "xxxxxxxxxxxx",
  appId: "1:xxxxxxxxxxxx:web:xxxxxxxxxxxxxxxxxxxx"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// DOM Elements
const userSearch = document.getElementById('userSearch');
const userTypeFilter = document.getElementById('userTypeFilter');
const statusFilter = document.getElementById('statusFilter');
const usersGrid = document.getElementById('usersGrid');
const approvalsList = document.querySelector('.approvals-list');
const userDetailsModal = document.getElementById('userDetailsModal');
const closeModal = document.querySelector('.close-modal');
const viewButtons = document.querySelectorAll('.view-btn');
const signoutModal = document.getElementById('signout-modal');
const sidebarSignout = document.getElementById('sidebar-signout');
const cancelSignout = document.getElementById('cancel-signout');
const confirmSignout = document.getElementById('confirm-signout');
const statsOverview = document.querySelector('.stats-overview');
const pendingApprovals = document.querySelector('.pending-approvals');
const filterSelects = document.querySelectorAll('.filter-select');

// State
let currentUsers = [];
let filteredUsers = [];
let currentUser = null;
let users = [];
let pendingUsers = [];

// Check authentication state
onAuthStateChanged(auth, (user) => {
  if (user) {
    currentUser = user;
    initializePage();
  } else {
    window.location.href = 'AdminLogin.html';
  }
});

// Initialize page
async function initializePage() {
  await Promise.all([
    loadStats(),
    loadUsers(),
    loadPendingApprovals()
  ]);
  
  setupEventListeners();
}

// Load statistics
async function loadStats() {
  try {
    const stats = {
      totalUsers: 0,
      activeUsers: 0,
      pendingApprovals: 0,
      newUsers: 0
    };

    const usersSnapshot = await getDocs(collection(db, 'users'));
    usersSnapshot.forEach(doc => {
      const userData = doc.data();
      stats.totalUsers++;
      
      if (userData.status === 'active') {
        stats.activeUsers++;
      }
      
      if (userData.status === 'pending') {
        stats.pendingApprovals++;
      }
      
      // Check if user was created in the last 7 days
      const createdAt = userData.createdAt?.toDate();
      if (createdAt && (new Date() - createdAt) < 7 * 24 * 60 * 60 * 1000) {
        stats.newUsers++;
      }
    });

    updateStatsDisplay(stats);
  } catch (error) {
    console.error('Error loading stats:', error);
  }
}

// Update stats display
function updateStatsDisplay(stats) {
  statsOverview.innerHTML = `
    <div class="stat-card">
      <div class="stat-icon">
        <i class="fas fa-users"></i>
      </div>
      <div class="stat-info">
        <h3>Total Users</h3>
        <div class="stat-value">${stats.totalUsers}</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">
        <i class="fas fa-user-check"></i>
      </div>
      <div class="stat-info">
        <h3>Active Users</h3>
        <div class="stat-value">${stats.activeUsers}</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">
        <i class="fas fa-user-clock"></i>
      </div>
      <div class="stat-info">
        <h3>Pending Approvals</h3>
        <div class="stat-value">${stats.pendingApprovals}</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">
        <i class="fas fa-user-plus"></i>
      </div>
      <div class="stat-info">
        <h3>New Users (7d)</h3>
        <div class="stat-value">${stats.newUsers}</div>
      </div>
    </div>
  `;
}

// Load users
async function loadUsers() {
  try {
    const usersSnapshot = await db.collection('users').get();
    const usersGrid = document.getElementById('usersGrid');
    usersGrid.innerHTML = '';

    usersSnapshot.forEach(doc => {
      const user = doc.data();
      const userCard = createUserCard(doc.id, user);
      usersGrid.appendChild(userCard);
    });

    // Apply initial filters
    filterUsers();
  } catch (error) {
    console.error('Error loading users:', error);
    showMessage('Error loading users. Please try again.', 'error');
  }
}

// Load pending approvals
async function loadPendingApprovals() {
  try {
    const pendingQuery = query(
      collection(db, 'users'),
      where('status', '==', 'pending')
    );
    
    onSnapshot(pendingQuery, (snapshot) => {
      pendingUsers = [];
      snapshot.forEach(doc => {
        pendingUsers.push({ id: doc.id, ...doc.data() });
      });
      
      renderPendingApprovals();
    });
  } catch (error) {
    console.error('Error loading pending approvals:', error);
  }
}

// Render users
function renderUsers() {
  const filteredUsers = filterUsers();
  
  usersGrid.innerHTML = filteredUsers.map(user => `
    <div class="user-card">
      <div class="user-header">
        <img src="${user.photoURL || 'https://via.placeholder.com/60'}" alt="${user.displayName}" class="user-avatar">
        <div class="user-info">
          <h4>${user.displayName}</h4>
          <p>${user.email}</p>
          <span class="user-type ${user.userType}">${user.userType}</span>
          <span class="user-status status-${user.status}">${user.status}</span>
        </div>
      </div>
      <div class="user-actions">
        <button class="action-btn primary" onclick="viewUser('${user.id}')">
          <i class="fas fa-eye"></i> View
        </button>
        <button class="action-btn secondary" onclick="editUser('${user.id}')">
          <i class="fas fa-edit"></i> Edit
        </button>
        <button class="action-btn danger" onclick="deleteUser('${user.id}')">
          <i class="fas fa-trash"></i> Delete
        </button>
      </div>
    </div>
  `).join('');
}

// Render pending approvals
function renderPendingApprovals() {
  if (pendingUsers.length === 0) {
    pendingApprovals.innerHTML = `
      <div class="section-header">
        <h2>Pending Approvals</h2>
        <span class="badge">0</span>
      </div>
      <div class="empty-state">
        <i class="fas fa-check-circle"></i>
        <h3>No Pending Approvals</h3>
        <p>All user registrations have been processed.</p>
      </div>
    `;
    return;
  }

  pendingApprovals.innerHTML = `
    <div class="section-header">
      <h2>Pending Approvals</h2>
      <span class="badge">${pendingUsers.length}</span>
    </div>
    <div class="approvals-list">
      ${pendingUsers.map(user => `
        <div class="approval-item">
          <div class="approval-user-info">
            <img src="${user.photoURL || 'https://via.placeholder.com/48'}" alt="${user.displayName}" class="user-avatar">
            <div class="user-details">
              <h3>${user.displayName}</h3>
              <p class="user-email">${user.email}</p>
              <p class="user-type">${user.userType}</p>
            </div>
          </div>
          <div class="approval-actions">
            <button class="action-btn approve" onclick="approveUser('${user.id}')">
              <i class="fas fa-check"></i> Approve
            </button>
            <button class="action-btn reject" onclick="rejectUser('${user.id}')">
              <i class="fas fa-times"></i> Reject
            </button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

// Filter users
function filterUsers() {
  const userTypeFilter = document.getElementById('userTypeFilter').value;
  const statusFilter = document.getElementById('statusFilter').value;
  const userCards = document.querySelectorAll('.user-card');

  userCards.forEach(card => {
    const userType = card.querySelector('.user-type').textContent.toLowerCase();
    const status = card.querySelector('.user-status').textContent.toLowerCase();
    
    const typeMatch = userTypeFilter === 'all' || userType === userTypeFilter;
    const statusMatch = statusFilter === 'all' || status.includes(statusFilter);
    
    card.style.display = typeMatch && statusMatch ? 'flex' : 'none';
  });
}

// Setup event listeners
function setupEventListeners() {
  // Filter event listeners
  document.getElementById('userTypeFilter').addEventListener('change', filterUsers);
  document.getElementById('statusFilter').addEventListener('change', filterUsers);

  // Initialize filters
  filterUsers();
}

// User actions
async function approveUser(userId) {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      status: 'active',
      approvedAt: new Date(),
      approvedBy: currentUser.uid
    });
  } catch (error) {
    console.error('Error approving user:', error);
  }
}

async function rejectUser(userId) {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      status: 'rejected',
      rejectedAt: new Date(),
      rejectedBy: currentUser.uid
    });
  } catch (error) {
    console.error('Error rejecting user:', error);
  }
}

async function deleteUser(userId) {
  if (!confirm('Are you sure you want to delete this user?')) return;
  
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      status: 'deleted',
      deletedAt: new Date(),
      deletedBy: currentUser.uid
    });
  } catch (error) {
    console.error('Error deleting user:', error);
  }
}

// Export functions for use in HTML
window.approveUser = approveUser;
window.rejectUser = rejectUser;
window.deleteUser = deleteUser;
window.viewUser = (userId) => {
  // Implement view user functionality
  console.log('View user:', userId);
};

window.editUser = (userId) => {
  // Implement edit user functionality
  console.log('Edit user:', userId);
};

// Event Listeners
userSearch.addEventListener('input', filterUsers);
userTypeFilter.addEventListener('change', filterUsers);
statusFilter.addEventListener('change', filterUsers);

closeModal.addEventListener('click', () => {
  userDetailsModal.style.display = 'none';
});

viewButtons.forEach(button => {
  button.addEventListener('click', () => {
    viewButtons.forEach(btn => btn.classList.remove('active'));
    button.classList.add('active');
    
    const view = button.dataset.view;
    usersGrid.className = view === 'grid' ? 'users-grid' : 'users-list';
  });
});

// Sign out functionality
sidebarSignout.addEventListener('click', (e) => {
  e.preventDefault();
  signoutModal.style.display = 'flex';
});

cancelSignout.addEventListener('click', () => {
  signoutModal.style.display = 'none';
});

confirmSignout.addEventListener('click', async () => {
  try {
    await signOut(auth);
    window.location.href = 'AdminLogin.html';
  } catch (error) {
    console.error('Error signing out:', error);
  }
});

// Close modals when clicking outside
window.addEventListener('click', (e) => {
  if (e.target === userDetailsModal) {
    userDetailsModal.style.display = 'none';
  }
  if (e.target === signoutModal) {
    signoutModal.style.display = 'none';
  }
});

// Initialize
initializePage();

function createUserCard(userId, user) {
  const card = document.createElement('div');
  card.className = 'user-card';
  
  const userType = user.email.endsWith('@ustp.edu.ph') ? 'Student' : 'Faculty';
  const status = user.isActive ? 'Active' : 'Inactive';
  
  card.innerHTML = `
    <div class="user-header">
      <img src="${user.photoURL || 'https://cdn.builder.io/api/v1/image/assets/TEMP/dec1599325cd21f0edd723788d87abf77cad5fb4'}" 
           alt="User Avatar" class="user-avatar">
      <div class="user-info">
        <h4>${user.displayName || 'User'}</h4>
        <p>${user.email}</p>
        <span class="user-type ${userType.toLowerCase()}">${userType}</span>
      </div>
    </div>
    <div class="user-status status-${status.toLowerCase()}">
      <i class="fas fa-circle"></i> ${status}
    </div>
    <div class="user-actions">
      <button class="action-btn primary" onclick="viewUserDetails('${userId}')">
        <i class="fas fa-eye"></i> View Details
      </button>
      <button class="action-btn danger" onclick="deleteUser('${userId}')">
        <i class="fas fa-trash"></i> Delete
      </button>
    </div>
  `;
  
  return card;
}
