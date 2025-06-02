// Import Firebase configuration and authentication
import { initializeAuthState, db, collection, query, where, onSnapshot, orderBy, getDocs, updateDoc, doc } from './AdminFirebaseConfig.js';

// DOM Elements
const menuToggle = document.querySelector('.menu-toggle');
const sidebar = document.querySelector('.sidebar');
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

// Initialize auth state
initializeAuthState((user) => {
  // Load orders when user is authenticated
  fetchAndSetOrders();
});

// Fetch orders and update UI/statistics
function fetchAndSetOrders() {
  const ordersQuery = query(
    collection(db, 'orders'),
    orderBy('createdAt', 'desc')
  );

  onSnapshot(ordersQuery, (snapshot) => {
    allOrders = [];
    snapshot.forEach(docSnap => {
      const order = docSnap.data();
      order.id = docSnap.id;
      allOrders.push(order);
    });
    // Apply filters and update UI
    applyFilters();
    loadOrderStatistics();
  });
}

// Create order item
function createOrderItem(orderId, order) {
  const item = document.createElement('div');
  item.className = 'order-item';
  item.innerHTML = `
    <div class="order-header">
      <h3>Order #${orderId}</h3>
      <span class="order-status ${order.status.toLowerCase()}">${order.status}</span>
    </div>
    <div class="order-details">
      <p><strong>Customer:</strong> ${order.customerName}</p>
      <p><strong>Date:</strong> ${formatDate(order.createdAt)}</p>
      <p><strong>Total:</strong> $${order.total.toFixed(2)}</p>
    </div>
    <div class="order-actions">
      <button onclick="viewOrderDetails('${orderId}')" class="btn-view">View Details</button>
      <button onclick="updateOrderStatus('${orderId}', '${order.status}')" class="btn-update">Update Status</button>
    </div>
  `;
  return item;
}

// Format date
function formatDate(timestamp) {
  if (!timestamp) return '';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleString();
}

// View order details
function viewOrderDetails(orderId) {
  // Query the specific order
  const orderRef = doc(db, 'orders', orderId);
  
  onSnapshot(orderRef, (doc) => {
    if (doc.exists()) {
      const order = doc.data();
      showOrderDetailsModal(orderId, order);
    }
  });
}

// Show order details modal
function showOrderDetailsModal(orderId, order) {
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `
    <div class="modal-content">
      <span class="close">&times;</span>
      <h2>Order Details #${orderId}</h2>
      <div class="order-info">
        <p><strong>Customer:</strong> ${order.customerName}</p>
        <p><strong>Date:</strong> ${formatDate(order.createdAt)}</p>
        <p><strong>Status:</strong> ${order.status}</p>
        <p><strong>Total:</strong> $${order.total.toFixed(2)}</p>
      </div>
      <div class="order-items">
        <h3>Items</h3>
        <ul>
          ${order.items.map(item => `
            <li>
              ${item.name} x ${item.quantity} - $${(item.price * item.quantity).toFixed(2)}
            </li>
          `).join('')}
        </ul>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  // Close modal when clicking the X
  const closeBtn = modal.querySelector('.close');
  closeBtn.onclick = () => {
    modal.remove();
  };

  // Close modal when clicking outside
  window.onclick = (event) => {
    if (event.target === modal) {
      modal.remove();
    }
  };
}

// Update order status
function updateOrderStatus(orderId, currentStatus) {
  const statuses = ['Pending', 'Processing', 'Completed', 'Cancelled'];
  const currentIndex = statuses.indexOf(currentStatus);
  const nextStatus = statuses[(currentIndex + 1) % statuses.length];

  const orderRef = doc(db, 'orders', orderId);
  updateDoc(orderRef, {
    status: nextStatus
  }).catch(error => {
    console.error("Error updating order status:", error);
    alert("Failed to update order status. Please try again.");
  });
}

// Search orders
function searchOrders(query) {
  const searchTerm = query.toLowerCase();
  const orders = document.querySelectorAll('.order-item');
  
  orders.forEach(order => {
    const orderText = order.textContent.toLowerCase();
    order.style.display = orderText.includes(searchTerm) ? 'block' : 'none';
  });
}

// Filter orders by status
function filterOrders(status) {
  const orders = document.querySelectorAll('.order-item');
  
  orders.forEach(order => {
    const orderStatus = order.querySelector('.order-status').textContent;
    order.style.display = status === 'all' || orderStatus === status ? 'block' : 'none';
  });
}

// Setup event listeners
function setupEventListeners() {
  // Menu toggle
  menuToggle.addEventListener('click', () => {
    sidebar.classList.toggle('active');
  });

  // Search input
  const searchInput = document.querySelector('.search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchOrders(e.target.value);
    });
  }

  // Status filter
  const statusFilter = document.querySelector('.status-filter');
  if (statusFilter) {
    statusFilter.addEventListener('change', (e) => {
      filterOrders(e.target.value);
    });
  }
}

// Initialize page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  // fetchAndSetOrders(); // Already called in auth state callback
});

// Load order statistics
async function loadOrderStatistics() {
  try {
    // Fetch real pending orders count for faculty and students
    const pendingFaculty = allOrders.filter(order => order.status === 'pending' && order.userType === 'faculty').length;
    const pendingStudents = allOrders.filter(order => order.status === 'pending' && order.userType === 'student').length;
    const totalPending = pendingFaculty + pendingStudents;

    const stats = {
      pending: totalPending,
      preparing: allOrders.filter(order => order.status === 'preparing').length,
      ready: allOrders.filter(order => order.status === 'ready').length,
      completed: allOrders.filter(order => order.status === 'completed').length
    };

    updateStatisticsUI(stats);

    // Optionally, you can display breakdown if needed:
    // document.querySelector('.stat-value[data-type="pending-faculty"]').textContent = pendingFaculty;
    // document.querySelector('.stat-value[data-type="pending-student"]').textContent = pendingStudents;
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
