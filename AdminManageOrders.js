// Import Firebase configuration and authentication
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, collection, query, where, getDocs, orderBy, limit, updateDoc, doc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyD4HcJCqJhxGXgQxXxXxXxXxXxXxXxXxXxX",
  authDomain: "peak-up.firebaseapp.com",
  projectId: "peak-up",
  storageBucket: "peak-up.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:1234567890123456789012"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// DOM Elements
const statusFilter = document.getElementById('statusFilter');
const dateFilter = document.getElementById('dateFilter');
const userTypeFilter = document.getElementById('userTypeFilter');
const filterButton = document.querySelector('.filter-button');
const ordersTable = document.querySelector('.orders-table tbody');
const orderDetailsModal = document.getElementById('order-details-modal');
const closeModal = document.querySelector('.close-modal');
const paginationButtons = document.querySelectorAll('.pagination-btn');
const pageInfo = document.querySelector('.page-info');

// State variables
let currentPage = 1;
const ordersPerPage = 10;
let allOrders = [];
let filteredOrders = [];

// Check authentication state
onAuthStateChanged(auth, (user) => {
  if (user) {
    loadOrders();
    loadOrderStatistics();
  } else {
    window.location.href = 'CustomerLogin/UserLogin/UserLogin.html';
  }
});

// Load orders from Firestore
async function loadOrders() {
  try {
    const ordersRef = collection(db, 'orders');
    const q = query(ordersRef, orderBy('timestamp', 'desc'));
    const querySnapshot = await getDocs(q);
    
    allOrders = [];
    querySnapshot.forEach((doc) => {
      allOrders.push({ id: doc.id, ...doc.data() });
    });
    
    applyFilters();
  } catch (error) {
    console.error('Error loading orders:', error);
    showMessage('Error loading orders. Please try again.', 'error');
  }
}

// Load order statistics
async function loadOrderStatistics() {
  try {
    const stats = {
      pending: allOrders.filter(order => order.status === 'pending').length,
      preparing: allOrders.filter(order => order.status === 'preparing').length,
      ready: allOrders.filter(order => order.status === 'ready').length,
      completed: allOrders.filter(order => order.status === 'completed').length
    };

    updateStatisticsUI(stats);
  } catch (error) {
    console.error('Error loading statistics:', error);
  }
}

// Update statistics UI
function updateStatisticsUI(stats) {
  const statValues = document.querySelectorAll('.stat-value');
  statValues[0].textContent = stats.pending;
  statValues[1].textContent = stats.preparing;
  statValues[2].textContent = stats.ready;
  statValues[3].textContent = stats.completed;
}

// Apply filters to orders
function applyFilters() {
  const status = statusFilter.value;
  const date = dateFilter.value;
  const userType = userTypeFilter.value;

  filteredOrders = allOrders.filter(order => {
    const statusMatch = status === 'all' || order.status === status;
    const userTypeMatch = userType === 'all' || order.userType === userType;
    const dateMatch = filterByDate(order.timestamp, date);
    
    return statusMatch && userTypeMatch && dateMatch;
  });

  currentPage = 1;
  displayOrders();
  updatePagination();
}

// Filter orders by date
function filterByDate(timestamp, dateFilter) {
  const orderDate = new Date(timestamp);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  switch (dateFilter) {
    case 'today':
      return orderDate >= today;
    case 'yesterday':
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      return orderDate >= yesterday && orderDate < today;
    case 'week':
      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 7);
      return orderDate >= weekAgo;
    case 'month':
      const monthAgo = new Date(today);
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      return orderDate >= monthAgo;
    default:
      return true;
  }
}

// Display orders in the table
function displayOrders() {
  const startIndex = (currentPage - 1) * ordersPerPage;
  const endIndex = startIndex + ordersPerPage;
  const ordersToShow = filteredOrders.slice(startIndex, endIndex);

  ordersTable.innerHTML = '';

  ordersToShow.forEach(order => {
    const row = createOrderRow(order);
    ordersTable.appendChild(row);
  });
}

// Create order row
function createOrderRow(order) {
  const row = document.createElement('tr');
  row.className = 'order-row';
  
  row.innerHTML = `
    <td>#${order.id.slice(-6)}</td>
    <td>
      <div class="customer-info">
        <img src="${order.userPhotoURL || 'https://cdn.builder.io/api/v1/image/assets/TEMP/dec1599325cd21f0edd723788d87abf77cad5fb4'}" 
             alt="Customer" class="customer-avatar">
        <div>
          <p class="customer-name">${order.userName}</p>
          <p class="customer-type">${order.userType}</p>
        </div>
      </div>
    </td>
    <td>
      <div class="order-items">
        <span class="item-count">${order.items.length} items</span>
        <button class="view-items-btn" onclick="showOrderDetails('${order.id}')">View Details</button>
      </div>
    </td>
    <td>₱${order.total.toFixed(2)}</td>
    <td>
      <span class="status-badge ${order.status}">${order.status}</span>
    </td>
    <td>${formatTime(order.timestamp)}</td>
    <td>
      <div class="action-buttons">
        <button class="action-btn" title="Update Status" onclick="updateOrderStatus('${order.id}')">
          <i class="fas fa-edit"></i>
        </button>
        <button class="action-btn" title="View Details" onclick="showOrderDetails('${order.id}')">
          <i class="fas fa-eye"></i>
        </button>
        <button class="action-btn" title="Cancel Order" onclick="cancelOrder('${order.id}')">
          <i class="fas fa-times"></i>
        </button>
      </div>
    </td>
  `;
  
  return row;
}

// Update pagination
function updatePagination() {
  const totalPages = Math.ceil(filteredOrders.length / ordersPerPage);
  pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
  
  paginationButtons[0].disabled = currentPage === 1;
  paginationButtons[1].disabled = currentPage === totalPages;
}

// Format timestamp
function formatTime(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: true 
  });
}

// Show order details
async function showOrderDetails(orderId) {
  const order = allOrders.find(o => o.id === orderId);
  if (!order) return;

  const modalBody = orderDetailsModal.querySelector('.modal-body');
  modalBody.innerHTML = `
    <div class="order-details">
      <div class="detail-group">
        <h4>Order Information</h4>
        <p><strong>Order ID:</strong> #${order.id.slice(-6)}</p>
        <p><strong>Status:</strong> <span class="status-badge ${order.status}">${order.status}</span></p>
        <p><strong>Time:</strong> ${formatTime(order.timestamp)}</p>
      </div>
      
      <div class="detail-group">
        <h4>Customer Information</h4>
        <p><strong>Name:</strong> ${order.userName}</p>
        <p><strong>Type:</strong> ${order.userType}</p>
      </div>
      
      <div class="detail-group">
        <h4>Order Items</h4>
        <div class="items-list">
          ${order.items.map(item => `
            <div class="item">
              <span>${item.name}</span>
              <span>x${item.quantity}</span>
              <span>₱${(item.price * item.quantity).toFixed(2)}</span>
            </div>
          `).join('')}
        </div>
        <div class="order-total">
          <strong>Total:</strong> ₱${order.total.toFixed(2)}
        </div>
      </div>
    </div>
  `;

  orderDetailsModal.style.display = 'flex';
}

// Update order status
async function updateOrderStatus(orderId) {
  const order = allOrders.find(o => o.id === orderId);
  if (!order) return;

  const newStatus = prompt('Enter new status (pending/preparing/ready/completed):', order.status);
  if (!newStatus || !['pending', 'preparing', 'ready', 'completed'].includes(newStatus)) {
    showMessage('Invalid status. Please try again.', 'error');
    return;
  }

  try {
    const orderRef = doc(db, 'orders', orderId);
    await updateDoc(orderRef, { status: newStatus });
    
    // Update local state
    order.status = newStatus;
    applyFilters();
    loadOrderStatistics();
    showMessage('Order status updated successfully', 'success');
  } catch (error) {
    console.error('Error updating order status:', error);
    showMessage('Error updating order status', 'error');
  }
}

// Cancel order
async function cancelOrder(orderId) {
  if (!confirm('Are you sure you want to cancel this order?')) return;

  try {
    const orderRef = doc(db, 'orders', orderId);
    await updateDoc(orderRef, { status: 'cancelled' });
    
    // Update local state
    const order = allOrders.find(o => o.id === orderId);
    if (order) {
      order.status = 'cancelled';
      applyFilters();
      loadOrderStatistics();
      showMessage('Order cancelled successfully', 'success');
    }
  } catch (error) {
    console.error('Error cancelling order:', error);
    showMessage('Error cancelling order', 'error');
  }
}

// Show message
function showMessage(message, type = 'success') {
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${type}-message`;
  messageDiv.textContent = message;
  
  document.body.appendChild(messageDiv);
  
  setTimeout(() => {
    messageDiv.remove();
  }, 3000);
}

// Event Listeners
filterButton.addEventListener('click', applyFilters);

paginationButtons.forEach(button => {
  button.addEventListener('click', () => {
    if (button.disabled) return;
    
    if (button.querySelector('.fa-chevron-left')) {
      currentPage--;
    } else {
      currentPage++;
    }
    
    displayOrders();
    updatePagination();
  });
});

closeModal.addEventListener('click', () => {
  orderDetailsModal.style.display = 'none';
});

// Close modal when clicking outside
window.addEventListener('click', (e) => {
  if (e.target === orderDetailsModal) {
    orderDetailsModal.style.display = 'none';
  }
});

// Export orders
document.querySelector('.action-button:first-child').addEventListener('click', () => {
  const csvContent = generateCSV();
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `orders_${new Date().toISOString().split('T')[0]}.csv`;
  link.click();
});

// Generate CSV content
function generateCSV() {
  const headers = ['Order ID', 'Customer', 'User Type', 'Items', 'Total', 'Status', 'Time'];
  const rows = filteredOrders.map(order => [
    `#${order.id.slice(-6)}`,
    order.userName,
    order.userType,
    order.items.map(item => `${item.name} (x${item.quantity})`).join(', '),
    `₱${order.total.toFixed(2)}`,
    order.status,
    formatTime(order.timestamp)
  ]);
  
  return [headers, ...rows].map(row => row.join(',')).join('\n');
}

// Print orders
document.querySelector('.action-button:last-child').addEventListener('click', () => {
  window.print();
});
