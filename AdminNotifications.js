import { auth, db } from './firebase-config.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { collection, query, where, onSnapshot, orderBy, limit } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

let notificationListener = null;

// Create notification dropdown
function createNotificationDropdown() {
  const dropdown = document.createElement('div');
  dropdown.className = 'notification-dropdown';
  dropdown.innerHTML = `
    <div class="notification-header">
      <h3>Notifications</h3>
      <button class="clear-all">Clear All</button>
    </div>
    <div class="notification-list"></div>
  `;
  return dropdown;
}

// Create notification item
function createNotificationItem(notification) {
  const item = document.createElement('div');
  item.className = 'notification-item';
  item.innerHTML = `
    <div class="notification-icon">
      <i class="fas fa-user"></i>
    </div>
    <div class="notification-content">
      <p class="notification-text">${notification.text}</p>
      <p class="notification-time">${formatTimestamp(notification.time)}</p>
    </div>
    <button class="notification-action">View</button>
  `;
  return item;
}

// Format timestamp
function formatTimestamp(timestamp) {
  if (!timestamp) return '';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const now = new Date();
  const diff = now - date;
  
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} minutes ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} hours ago`;
  return date.toLocaleDateString();
}

// Update notification badge
function updateNotificationBadge() {
  const badge = document.querySelector('.notification-badge');
  const dropdown = document.querySelector('.notification-dropdown');
  const notificationList = document.querySelector('.notification-list');
  
  if (!badge || !dropdown || !notificationList) return;

  // Query for pending customers
  const pendingQuery = query(
    collection(db, 'students'),
    where('status', '==', 'pending'),
    orderBy('createdAt', 'desc')
  );

  // Set up real-time listener
  notificationListener = onSnapshot(pendingQuery, (snapshot) => {
    const count = snapshot.size;
    badge.textContent = count;
    badge.style.display = count > 0 ? 'block' : 'none';

    // Update notification list
    notificationList.innerHTML = '';
    if (count === 0) {
      notificationList.innerHTML = '<div class="notification-empty">No new notifications</div>';
      return;
    }

    snapshot.forEach(doc => {
      const customer = doc.data();
      const notification = {
        type: 'customer',
        text: `New customer registration: ${customer.name || 'Unknown'}`,
        time: customer.createdAt,
        id: doc.id
      };
      const item = createNotificationItem(notification);
      notificationList.appendChild(item);
    });
  });
}

// Initialize notifications
function initializeNotifications() {
  const notificationButton = document.querySelector('.notification-button');
  if (!notificationButton) return;

  // Create and append dropdown
  const dropdown = createNotificationDropdown();
  notificationButton.parentElement.appendChild(dropdown);

  // Toggle dropdown visibility
  notificationButton.addEventListener('click', () => {
    dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
  });

  // Close dropdown when clicking outside
  document.addEventListener('click', (event) => {
    if (!notificationButton.contains(event.target) && !dropdown.contains(event.target)) {
      dropdown.style.display = 'none';
    }
  });

  // Clear all notifications
  const clearButton = dropdown.querySelector('.clear-all');
  if (clearButton) {
    clearButton.addEventListener('click', () => {
      const notificationList = dropdown.querySelector('.notification-list');
      if (notificationList) {
        notificationList.innerHTML = '<div class="notification-empty">No new notifications</div>';
      }
    });
  }

  // Start listening for notifications
  updateNotificationBadge();
}

// Cleanup notifications
function cleanupNotifications() {
  if (notificationListener) {
    notificationListener();
    notificationListener = null;
  }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  onAuthStateChanged(auth, (user) => {
    if (user) {
      initializeNotifications();
    }
  });
});

// Cleanup when leaving page
window.addEventListener('beforeunload', cleanupNotifications);

export { initializeNotifications, cleanupNotifications }; 