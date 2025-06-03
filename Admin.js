import { initializeAuthState, auth, db } from './AdminFirebaseConfig.js';
import {
    collection,
    query,
    where,
    onSnapshot,
    orderBy,
    getDocs,
    doc,
    getDoc
} from './AdminFirebaseConfig.js';
import { initializeNotifications } from './AdminNotifications.js';

// DOM Elements
const menuToggle = document.getElementById('menuToggle');
const sidebar = document.querySelector('.sidebar');
const adminProfile = document.querySelector('.admin-profile');
const signoutModal = document.getElementById('signout-modal');
const cancelButton = document.querySelector('.cancel-button');
const signoutButton = document.querySelector('.signout-button');
const notificationBtn = document.querySelector('.notification-btn');
const notificationBadge = document.querySelector('.notification-badge');
const actionCards = document.querySelectorAll('.action-card');
const sidebarSignout = document.getElementById('sidebar-signout');
const loadingSpinner = document.getElementById('loadingSpinner');
const pendingApprovalsList = document.getElementById('pendingApprovalsList');
const activityList = document.getElementById('activityList');
const notificationContainer = document.getElementById('notificationContainer');

// State
let pendingUsers = [];
let recentActivities = [];

// Initialize auth state
initializeAuthState((user) => {
  // Load admin data when user is authenticated
  loadAdminData(user);
});

// Load admin data
async function loadAdminData(user) {
  try {
    // Load statistics
    await loadStats();
    
    // Load recent activity
    await loadRecentActivity();
    
    // Load system status
    loadSystemStatus();
    
    // Initialize notifications
    initializeNotifications();
  } catch (error) {
    console.error("Error loading admin data:", error);
  }
}

// Load dashboard statistics
async function loadStats() {
    try {
        const usersRef = collection(db, 'users');
        const usersSnapshot = await getDocs(usersRef);
        
        let totalUsers = 0;
        let activeUsers = 0;
        let facultyUsers = 0;
        let studentUsers = 0;

        usersSnapshot.forEach(doc => {
            const userData = doc.data();
            totalUsers++;
            
            if (userData.status === 'confirmed') {
                activeUsers++;
                if (userData.userType === 'faculty') {
                    facultyUsers++;
                } else if (userData.userType === 'student') {
                    studentUsers++;
                }
            }
        });

        // Update stats in the UI
        document.querySelectorAll('.stat-value').forEach((element, index) => {
            const values = [totalUsers, activeUsers, facultyUsers, studentUsers];
            element.textContent = values[index];
        });
    } catch (error) {
        console.error('Error loading stats:', error);
        throw error;
    }
}

// Load pending approvals
async function loadPendingApprovals() {
    try {
        const usersRef = collection(db, 'users');
        const q = query(
            usersRef,
            where('status', '==', 'pending'),
            orderBy('timestamp', 'desc')
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            pendingUsers = [];
            snapshot.forEach(doc => {
                pendingUsers.push({ id: doc.id, ...doc.data() });
            });
            renderPendingApprovals();
        });

        return unsubscribe;
    } catch (error) {
        console.error('Error loading pending approvals:', error);
        throw error;
    }
}

// Render pending approvals
function renderPendingApprovals() {
    if (pendingUsers.length === 0) {
        pendingApprovalsList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-check-circle"></i>
                <h3>No Pending Approvals</h3>
                <p>All user registrations have been processed.</p>
            </div>
        `;
        return;
    }

    pendingApprovalsList.innerHTML = pendingUsers.map(user => `
        <div class="approval-item">
            <div class="approval-user-info">
                <img src="${user.photoURL || 'https://via.placeholder.com/48'}" alt="${user.name}" class="user-avatar">
                <div class="user-details">
                    <h3>${user.name}</h3>
                    <p class="user-email">${user.email}</p>
                    <span class="user-type ${user.userType}">${user.userType}</span>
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
    `).join('');
}

// Load recent activity
async function loadRecentActivity() {
    try {
        const activitiesRef = collection(db, 'activities');
        const q = query(
            activitiesRef,
            orderBy('timestamp', 'desc'),
            limit(5)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            recentActivities = [];
            snapshot.forEach(doc => {
                recentActivities.push({ id: doc.id, ...doc.data() });
            });
            renderRecentActivity();
        });

        return unsubscribe;
    } catch (error) {
        console.error('Error loading recent activity:', error);
        throw error;
    }
}

// Render recent activity
function renderRecentActivity() {
    if (recentActivities.length === 0) {
        activityList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-history"></i>
                <h3>No Recent Activity</h3>
                <p>Activity will appear here as users interact with the system.</p>
            </div>
        `;
        return;
    }

    activityList.innerHTML = recentActivities.map(activity => `
        <div class="activity-item">
            <div class="activity-icon">
                <i class="fas ${getActivityIcon(activity.type)}"></i>
            </div>
            <div class="activity-details">
                <p class="activity-text">${activity.description}</p>
                <span class="activity-time">${formatTimestamp(activity.timestamp)}</span>
            </div>
        </div>
    `).join('');
}

// Helper functions
function getActivityIcon(type) {
    const icons = {
        'user_approved': 'fa-user-check',
        'user_rejected': 'fa-user-times',
        'order_placed': 'fa-shopping-cart',
        'order_completed': 'fa-check-circle',
        'default': 'fa-info-circle'
    };
    return icons[type] || icons.default;
}

function formatTimestamp(timestamp) {
    if (!timestamp) return '';
    const date = timestamp.toDate();
    return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(
        Math.ceil((date - new Date()) / (1000 * 60 * 60 * 24)),
        'day'
    );
}

function showLoading(show) {
    loadingSpinner.style.display = show ? 'flex' : 'none';
}

function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `toast-notification ${type}`;
    notification.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
        <span>${message}</span>
    `;
    notificationContainer.appendChild(notification);
    setTimeout(() => notification.remove(), 3000);
}

// Load system status
function loadSystemStatus() {
  // For now, we'll just set everything as operational
  // In a real application, you would check actual system status
  updateSystemStatusUI({
    server: 'Operational',
    database: 'Operational',
    api: 'Operational',
    payment: 'Operational'
  });
}

// Update system status UI
function updateSystemStatusUI(data) {
  const statusItems = document.querySelectorAll('.status-item');
  statusItems.forEach(item => {
    const statusDot = item.querySelector('.status-dot');
    const statusText = item.querySelector('.status-details span:last-child');
    if (statusDot && statusText) {
      statusDot.className = 'status-dot online';
      statusText.textContent = 'Operational';
    }
  });
}

// Event Listeners
function setupEventListeners() {
    // Menu toggle for mobile
    menuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('active');
    });

    // Close sidebar when clicking outside on mobile
    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 768 && 
            !sidebar.contains(e.target) && 
            !menuToggle.contains(e.target) && 
            sidebar.classList.contains('active')) {
            sidebar.classList.remove('active');
        }
    });

    // Show signout modal when clicking profile or sidebar logout
    adminProfile.addEventListener('click', () => {
        signoutModal.style.display = 'flex';
        setTimeout(() => signoutModal.classList.add('show'), 10);
    });

    sidebarSignout.addEventListener('click', (e) => {
        e.preventDefault();
        signoutModal.style.display = 'flex';
        setTimeout(() => signoutModal.classList.add('show'), 10);
    });

    // Hide signout modal when clicking cancel
    cancelButton.addEventListener('click', () => {
        signoutModal.classList.remove('show');
        setTimeout(() => signoutModal.style.display = 'none', 300);
    });

    // Handle signout
    signoutButton.addEventListener('click', () => {
        auth.signOut().then(() => {
            window.location.href = 'login.html';
        }).catch((error) => {
            console.error("Error signing out:", error);
        });
    });

    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === signoutModal) {
            signoutModal.classList.remove('show');
            setTimeout(() => signoutModal.style.display = 'none', 300);
        }
    });

    // Handle notification click
    notificationBtn.addEventListener('click', () => {
        // Implement notification panel
        console.log('Show notifications');
    });

    // Handle quick actions
    actionCards.forEach(card => {
        card.addEventListener('click', () => {
            const action = card.getAttribute('data-action');
            switch (action) {
                case 'orders':
                    window.location.href = 'AdminManageOrders.html';
                    break;
                case 'vendor':
                    window.location.href = 'AdminVendorManagement.html';
                    break;
                case 'users':
                    window.location.href = 'AdminUserManagement.html';
                    break;
                case 'menu':
                    window.location.href = 'AdminMenuInventory.html';
                    break;
            }
        });
    });
}

// Initialize the page
async function initializePage() {
    showLoading(true);
    try {
        await Promise.all([
            loadStats(),
            loadPendingApprovals(),
            loadRecentActivity()
        ]);
        setupEventListeners();
    } catch (error) {
        console.error('Error initializing page:', error);
        showNotification('Error loading dashboard data', 'error');
    } finally {
        showLoading(false);
    }
}

// Initialize the page
initializePage(); 