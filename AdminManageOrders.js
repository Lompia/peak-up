// Import Firebase configuration and authentication
import { initializeAuthState, db, collection, query, where, onSnapshot, orderBy, getDocs, updateDoc, doc } from './AdminFirebaseConfig.js';

// DOM Elements
const menuToggle = document.querySelector('.menu-toggle');
const sidebar = document.querySelector('.sidebar');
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
async function fetchAndSetOrders() {
  try {
    console.log('Setting up real-time orders listener for pending, preparing, ready, completed and cancelled orders');
    
    // First, get all orders
    const ordersQuery = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc')
    );

    onSnapshot(ordersQuery, async (snapshot) => {
      console.log('Received orders snapshot with', snapshot.docs.length, 'orders');
      
      if (snapshot.empty) {
        console.log('No orders found in the database');
        allOrders = [];
        applyFilters();
        loadOrderStatistics();
        return;
      }
      
      allOrders = [];
      
      // Process each order to include billing information
      for (const docSnap of snapshot.docs) {
        const order = docSnap.data();
        order.id = docSnap.id;
        
        // Get billing information if it exists
        try {
          const billingQuery = query(
            collection(db, 'billing'),
            where('orderId', '==', order.id)
          );
          
          const billingSnapshot = await getDocs(billingQuery);
          if (!billingSnapshot.empty) {
            const billingData = billingSnapshot.docs[0].data();
            order.billing = {
              paymentStatus: billingData.paymentStatus || 'Pending',
              paymentMethod: billingData.paymentMethod || 'Not specified',
              totalAmount: billingData.totalAmount || order.total || 0,
              billingDate: billingData.billingDate || order.createdAt
            };
          } else {
            // Default billing info if no billing record exists
            order.billing = {
              paymentStatus: 'Pending',
              paymentMethod: 'Not specified',
              totalAmount: order.total || 0,
              billingDate: order.createdAt
            };
          }
        } catch (error) {
          console.error('Error fetching billing data:', error);
          // Continue with default billing info
          order.billing = {
            paymentStatus: 'Error',
            paymentMethod: 'Error',
            totalAmount: order.total || 0,
            billingDate: order.createdAt
          };
        }
        
        allOrders.push(order);
      }
      
      console.log('Processed', allOrders.length, 'orders with billing information');
      
      // Apply filters and update UI
      applyFilters();
      loadOrderStatistics();
    });
  } catch (error) {
    console.error('Error in fetchAndSetOrders:', error);
    showMessage('Error loading orders. Please try again.', 'error');
  }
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

// Apply filters to orders - now simplified since filter UI was removed
function applyFilters() {
  try {
    // Without filter UI, we'll show all orders
    console.log('Filters removed - showing all orders');
    
    filteredOrders = [...allOrders];
    
    console.log('Total orders to display:', filteredOrders.length);

    currentPage = 1; // Reset to first page
    displayOrders();
    updatePagination();
  } catch (error) {
    console.error('Error applying filters:', error);
    showMessage('Error displaying orders. Please try again.', 'error');
  }
}

// Display orders in the table
function displayOrders() {
  if (!filteredOrders || !filteredOrders.length) {
    console.log('No filtered orders to display');
    ordersTable.innerHTML = '<tr><td colspan="5" class="no-orders">No orders found</td></tr>';
    updatePagination();
    return;
  }

  const startIndex = (currentPage - 1) * ordersPerPage;
  const endIndex = startIndex + ordersPerPage;
  const ordersToShow = filteredOrders.slice(startIndex, endIndex);
  
  console.log('Displaying orders', startIndex + 1, 'to', Math.min(endIndex, filteredOrders.length), 'of', filteredOrders.length);

  ordersTable.innerHTML = '';

  ordersToShow.forEach(order => {
    if (order && order.id) {
      const row = createOrderRow(order);
      if (row) ordersTable.appendChild(row);
    }
  });

  updatePagination();
}

// Create order row for the table
function createOrderRow(order) {
  if (!order) return null;
  
  // Get billing information or use defaults
  const billing = order.billing || {
    paymentStatus: 'Pending',
    paymentMethod: 'Not specified',
    totalAmount: order.total || 0,
    billingDate: order.createdAt
  };

  const row = document.createElement('tr');
  row.className = 'order-row';
  
  // Format the order ID to be shorter and more readable
  const shortOrderId = order.id ? `#ORD-${order.id.substring(0, 8)}` : 'Unknown';
  
  // Format the items count
  const itemsCount = order.items ? `${order.items.length} items` : '0 items';
  
  // Format the total amount with the peso sign
  const totalAmount = billing.totalAmount ? `₱${billing.totalAmount.toFixed(2)}` : '₱0.00';
  
  // Format the time
  const orderTime = formatTime(order.createdAt);
  
  row.innerHTML = `
    <td>${shortOrderId}</td>
    <td>
      <div class="customer-info">
        <img src="${order.userPhotoURL || 'https://cdn.builder.io/api/v1/image/assets/TEMP/dec1599325cd21f0edd723788d87abf77cad5fb4'}" 
             alt="Customer" class="customer-avatar">
        <div class="customer-details">
          <p class="customer-name">${order.userName || 'Unknown'}</p>
          <p class="customer-type">${order.userType || 'Customer'}</p>
        </div>
      </div>
    </td>
    <td>
      <div class="order-items">
        <span class="item-count">${itemsCount}</span>
        <button class="view-items-btn" onclick="event.stopPropagation(); showOrderDetails('${order.id}')">View Details</button>
      </div>
    </td>
    <td>${totalAmount}</td>
    <td>
      <span class="status-badge ${order.status ? order.status.toLowerCase() : 'pending'}">${order.status || 'Pending'}</span>
    </td>
    <td>${orderTime}</td>
    <td>
      <div class="action-buttons">
        <button class="action-btn view-btn" onclick="event.stopPropagation(); showOrderDetails('${order.id}')">
          <i class="fas fa-eye"></i>
        </button>
        ${order.status === 'Pending' ? `
          <button class="action-btn cancel-btn" onclick="event.stopPropagation(); cancelOrder('${order.id}')">
            <i class="fas fa-times"></i>
          </button>
        ` : ''}
      </div>
    </td>
  `;
  
  return row;
}

// Update pagination
function updatePagination() {
  if (!filteredOrders || !pageInfo) return;
  
  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / ordersPerPage));
  pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
  
  console.log('Pagination updated - Current page:', currentPage, 'Total pages:', totalPages);
  
  // Update pagination buttons
  if (paginationButtons && paginationButtons.length >= 2) {
    paginationButtons[0].disabled = currentPage <= 1;
    paginationButtons[1].disabled = currentPage >= totalPages || totalPages <= 1;
  }
}

// Show order details
async function showOrderDetails(orderId) {
  const order = allOrders.find(o => o.id === orderId);
  if (!order) return;

  // Get billing information or use defaults
  const billing = order.billing || {
    paymentStatus: 'Pending',
    paymentMethod: 'Not specified',
    totalAmount: order.total || 0,
    billingDate: order.createdAt
  };

  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `
    <div class="modal-content">
      <span class="close-btn" onclick="this.closest('.modal').remove()">&times;</span>
      <h2>Order #${order.id.substring(0, 8)}</h2>
      <div class="order-details">
        <div class="detail-row">
          <span class="detail-label">Customer:</span>
          <span class="detail-value">${order.customerName || 'N/A'}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Order Date:</span>
          <span class="detail-value">${formatTime(order.createdAt)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Billing Date:</span>
          <span class="detail-value">${formatTime(billing.billingDate)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Status:</span>
          <span class="status-badge ${order.status.toLowerCase()}">${order.status}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Payment Status:</span>
          <span class="payment-status ${billing.paymentStatus.toLowerCase()}">
            ${billing.paymentStatus}
          </span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Payment Method:</span>
          <span class="detail-value">${billing.paymentMethod}</span>
        </div>
        <div class="order-items">
          <h3>Items (${order.items ? order.items.length : 0})</h3>
          <div class="items-list">
            ${order.items ? order.items.map(item => `
              <div class="order-item">
                <span class="item-name">${item.name} x${item.quantity}</span>
                <span class="item-price">₱${(item.price * item.quantity).toFixed(2)}</span>
              </div>
            `).join('') : 'No items found'}
          </div>
        </div>
        <div class="order-total">
          <span>Subtotal:</span>
          <span>₱${order.total ? order.total.toFixed(2) : '0.00'}</span>
        </div>
        <div class="order-total">
          <span>Total Amount:</span>
          <span class="total-amount">₱${billing.totalAmount ? billing.totalAmount.toFixed(2) : (order.total ? order.total.toFixed(2) : '0.00')}</span>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  
  // Close modal when clicking outside
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.remove();
    }
  });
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
if (filterButton) {
  filterButton.addEventListener('click', applyFilters);
}

// Initialize pagination buttons
if (paginationButtons && paginationButtons.length >= 2) {
  // Previous page button
  paginationButtons[0].addEventListener('click', () => {
    if (currentPage > 1) {
      currentPage--;
      displayOrders();
    }
  });

  // Next page button
  paginationButtons[1].addEventListener('click', () => {
    const totalPages = Math.ceil(filteredOrders.length / ordersPerPage);
    if (currentPage < totalPages) {
      currentPage++;
      displayOrders();
    }
  });
}

// Toggle sidebar menu
if (menuToggle) {
  menuToggle.addEventListener('click', () => {
    document.body.classList.toggle('sidebar-collapsed');
  });
}

// Close order details modal
if (closeModal) {
  closeModal.addEventListener('click', () => {
    orderDetailsModal.style.display = 'none';
  });
}

// Close modal when clicking outside
window.addEventListener('click', (event) => {
  if (event.target === orderDetailsModal) {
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
