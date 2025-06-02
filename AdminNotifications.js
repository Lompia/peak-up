import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  query,
  where,
  onSnapshot,
  orderBy,
  getDocs,
  updateDoc,
  doc,
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.appspot.com",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Create notification dropdown HTML
function createNotificationDropdown() {
  const dropdown = document.createElement('div');
  dropdown.className = 'notification-dropdown';
  dropdown.innerHTML = `
    <div class="notification-header">
      <h3>Notifications</h3>
      <button class="clear-all-notifications">Clear All</button>
    </div>
    <div class="notification-list"></div>
  `;
  return dropdown;
}

// Create notification item HTML
function createNotificationItem(notification) {
  const item = document.createElement('div');
  item.className = 'notification-item';
  item.innerHTML = `
    <div class="notification-content">
      <h4>${notification.title}</h4>
      <p>${notification.message}</p>
      <span>${formatTimestamp(notification.timestamp)}</span>
    </div>
  `;
  return item;
}

// Format timestamp
function formatTimestamp(timestamp) {
  if (!timestamp) return '';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const now = new Date();
  const diff = now - date;
  
  // Less than 1 minute
  if (diff < 60000) {
    return 'Just now';
  }
  // Less than 1 hour
  if (diff < 3600000) {
    const minutes = Math.floor(diff / 60000);
    return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  }
  // Less than 24 hours
  if (diff < 86400000) {
    const hours = Math.floor(diff / 3600000);
    return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  }
  // More than 24 hours
  return date.toLocaleDateString();
}

// Update notification badge
async function updateNotificationBadge() {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    const notificationBtn = document.querySelector('.notification-btn');
    if (!notificationBtn) return;

    // Remove existing badge
    const existingBadge = notificationBtn.querySelector('.notification-badge');
    if (existingBadge) existingBadge.remove();

    // Query pending customers
    const customersQuery = query(
      collection(db, 'students'),
      where('status', '==', 'pending'),
      orderBy('createdAt', 'desc')
    );

    // Set up real-time listener
    const unsubscribe = onSnapshot(customersQuery, (snapshot) => {
      // Get the last clear time from localStorage
      const lastClearTime = localStorage.getItem('adminNotificationClearTime') || '0';
      
      // Filter notifications that are newer than the last clear time
      const relevantNotifications = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(notification => {
          const notificationTime = notification.createdAt?.toDate() || new Date(notification.createdAt);
          return notificationTime > new Date(parseInt(lastClearTime));
        });

      // Create or update notification badge
      if (relevantNotifications.length > 0) {
        const badge = document.createElement('span');
        badge.className = 'notification-badge';
        badge.textContent = relevantNotifications.length > 99 ? '99+' : relevantNotifications.length;
        notificationBtn.appendChild(badge);
      }

      // Update notification list if dropdown exists
      const dropdown = document.querySelector('.notification-dropdown');
      if (dropdown) {
        const list = dropdown.querySelector('.notification-list');
        list.innerHTML = '';

        if (relevantNotifications.length === 0) {
          list.innerHTML = '<div class="notification-empty">No new notifications</div>';
        } else {
          relevantNotifications.forEach(notification => {
            const item = createNotificationItem({
              title: 'New Pending Customer',
              message: `${notification.personal?.givenName || 'A customer'} has registered and is pending approval`,
              timestamp: notification.createdAt
            });
            list.appendChild(item);
          });
        }
      }
    });

    // Store unsubscribe function for cleanup
    window.notificationUnsubscribe = unsubscribe;
  } catch (error) {
    console.error('Error updating notification badge:', error);
  }
}

// Initialize notifications
export function initializeNotifications() {
  const notificationBtn = document.querySelector('.notification-btn');
  if (!notificationBtn) return;

  // Create and append dropdown
  const dropdown = createNotificationDropdown();
  notificationBtn.parentElement.appendChild(dropdown);

  // Toggle dropdown on button click
  notificationBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.toggle('show');
  });

  // Close dropdown when clicking outside
  document.addEventListener('click', (e) => {
    if (!dropdown.contains(e.target) && !notificationBtn.contains(e.target)) {
      dropdown.classList.remove('show');
    }
  });

  // Clear all notifications
  const clearAllBtn = dropdown.querySelector('.clear-all-notifications');
  if (clearAllBtn) {
    clearAllBtn.addEventListener('click', async () => {
      try {
        // Update last clear time
        localStorage.setItem('adminNotificationClearTime', Date.now().toString());
        
        // Clear notification list
        const list = dropdown.querySelector('.notification-list');
        list.innerHTML = '<div class="notification-empty">No new notifications</div>';
        
        // Remove badge
        const badge = notificationBtn.querySelector('.notification-badge');
        if (badge) badge.remove();
        
        // Close dropdown
        dropdown.classList.remove('show');
      } catch (error) {
        console.error('Error clearing notifications:', error);
      }
    });
  }

  // Start listening for notifications
  updateNotificationBadge();
}

// Clean up notifications when leaving page
export function cleanupNotifications() {
  if (window.notificationUnsubscribe) {
    window.notificationUnsubscribe();
  }
} 