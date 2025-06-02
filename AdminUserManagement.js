// Import necessary modules
import { initializeAuthState, db, collection, query, where, onSnapshot, orderBy, getDocs, updateDoc, doc } from './AdminFirebaseConfig.js';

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

// Initialize auth state
initializeAuthState((user) => {
  // Load data when user is authenticated
  initializePage();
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

    const usersSnapshot = await getDocs(collection(db, 'students'));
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
function loadUsers() {
  const usersQuery = query(
    collection(db, 'students'),
    orderBy('createdAt', 'desc')
  );

  onSnapshot(usersQuery, (snapshot) => {
    users = [];
    snapshot.forEach(doc => {
      users.push({ id: doc.id, ...doc.data() });
    });
    renderUsers();
  });
}

// Load pending approvals
function loadPendingApprovals() {
  const pendingQuery = query(
    collection(db, 'students'),
    where('status', '==', 'pending')
  );
  
  onSnapshot(pendingQuery, (snapshot) => {
    pendingUsers = [];
    snapshot.forEach(doc => {
      pendingUsers.push({ id: doc.id, ...doc.data() });
    });
    renderPendingApprovals();
  });
}

// Render users
function renderUsers() {
  const filteredUsers = filterUsers();
  
  usersGrid.innerHTML = filteredUsers.map(user => `
    <div class="user-card">
      <div class="user-header">
        <img src="${user.photoURL || 'https://via.placeholder.com/60'}" alt="${user.name}" class="user-avatar">
        <div class="user-info">
          <h4>${user.name}</h4>
          <p>${user.email}</p>
          <span class="user-type">Student</span>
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
            <img src="${user.photoURL || 'https://via.placeholder.com/48'}" alt="${user.name}" class="user-avatar">
            <div class="user-details">
              <h3>${user.name}</h3>
              <p class="user-email">${user.email}</p>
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
  const searchTerm = userSearch.value.toLowerCase();
  const typeFilter = userTypeFilter.value;
  const statusFilterValue = statusFilter.value;

  return users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm) ||
                         user.email.toLowerCase().includes(searchTerm);
    const matchesType = typeFilter === 'all' || user.userType === typeFilter;
    const matchesStatus = statusFilterValue === 'all' || user.status === statusFilterValue;

    return matchesSearch && matchesType && matchesStatus;
  });
}

// Setup event listeners
function setupEventListeners() {
  // Search and filter inputs
  userSearch.addEventListener('input', () => renderUsers());
  userTypeFilter.addEventListener('change', () => renderUsers());
  statusFilter.addEventListener('change', () => renderUsers());

  // Modal close button
  closeModal.addEventListener('click', () => {
    userDetailsModal.style.display = 'none';
  });

  // Sign out modal
  sidebarSignout.addEventListener('click', () => {
    signoutModal.style.display = 'flex';
  });

  cancelSignout.addEventListener('click', () => {
    signoutModal.style.display = 'none';
  });

  confirmSignout.addEventListener('click', () => {
    window.location.href = 'login.html';
  });
}

// Approve user
async function approveUser(userId) {
  try {
    const userRef = doc(db, 'students', userId);
    await updateDoc(userRef, {
      status: 'active',
      approvedAt: new Date()
    });
  } catch (error) {
    console.error('Error approving user:', error);
    alert('Failed to approve user. Please try again.');
  }
}

// Reject user
async function rejectUser(userId) {
  try {
    const userRef = doc(db, 'students', userId);
    await updateDoc(userRef, {
      status: 'rejected',
      rejectedAt: new Date()
    });
  } catch (error) {
    console.error('Error rejecting user:', error);
    alert('Failed to reject user. Please try again.');
  }
}

// Delete user
async function deleteUser(userId) {
  if (!confirm('Are you sure you want to delete this user?')) {
    return;
  }

  try {
    const userRef = doc(db, 'students', userId);
    await updateDoc(userRef, {
      status: 'deleted',
      deletedAt: new Date()
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    alert('Failed to delete user. Please try again.');
  }
}

// View user details
function viewUser(userId) {
  const user = users.find(u => u.id === userId);
  if (!user) return;

  userDetailsModal.innerHTML = `
    <div class="modal-content">
      <span class="close-modal">&times;</span>
      <h2>User Details</h2>
      <div class="user-details-grid">
        <div class="detail-item">
          <label>Name:</label>
          <span>${user.name}</span>
        </div>
        <div class="detail-item">
          <label>Email:</label>
          <span>${user.email}</span>
        </div>
        <div class="detail-item">
          <label>Status:</label>
          <span class="status-${user.status}">${user.status}</span>
        </div>
        <div class="detail-item">
          <label>Joined:</label>
          <span>${formatDate(user.createdAt)}</span>
        </div>
        <div class="detail-item">
          <label>Last Login:</label>
          <span>${formatDate(user.lastLogin)}</span>
        </div>
      </div>
    </div>
  `;

  userDetailsModal.style.display = 'flex';
}

// Format date
function formatDate(timestamp) {
  if (!timestamp) return 'Never';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleString();
}

// Initialize page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  initializePage();
});
