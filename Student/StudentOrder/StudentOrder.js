// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.appspot.com",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

// Global variables for Firebase services
let auth;
let db;

document.addEventListener('DOMContentLoaded', async () => {
  // Initialize Firebase
  try {
    firebase.initializeApp(firebaseConfig);
    auth = firebase.auth();
    db = firebase.firestore();
    console.log('Firebase initialized successfully');
  } catch (error) {
    console.error('Error initializing Firebase:', error);
  }

  // Get modal elements
  const signoutModal = document.getElementById('signout-modal');
  const cancelSignoutBtn = document.getElementById('cancel-signout');
  const confirmSignoutBtn = document.getElementById('confirm-signout');
  const signoutBtn = document.querySelector('.sign-out-button');

  // Tab and content elements
  const tabButtons = document.querySelectorAll('.sidebar-button');
  const tabContents = document.querySelectorAll('.tab-content');
  const tabHeader = document.querySelector('.tab-header h2');

  // Handle tab switching
  tabButtons.forEach(button => {
    button.addEventListener('click', () => {
      // Update active tab button
      tabButtons.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');
      
      // Update active tab content
      const tabId = button.getAttribute('data-tab');
      tabContents.forEach(content => content.classList.remove('active'));
      document.getElementById(`${tabId}-content`).classList.add('active');
      
      // Update the tab header text
      tabHeader.textContent = tabId.split('-').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
      ).join(' ');
      
      // Load orders for the selected tab
      loadOrders(tabId);
    });
  });

  // Show modal when sign out button is clicked
  if (signoutBtn) {
    signoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      signoutModal.style.display = 'flex';
    });
  }

  // Hide modal when cancel is clicked
  if (cancelSignoutBtn) {
    cancelSignoutBtn.addEventListener('click', () => {
      signoutModal.style.display = 'none';
    });
  }

  // Handle sign out when confirm is clicked
  if (confirmSignoutBtn) {
    confirmSignoutBtn.addEventListener('click', async () => {
      try {
        await auth.signOut();
        window.location.href = '../../CustomerLogin/UserLogin/UserLogin.html';
      } catch (error) {
        console.error('Error signing out:', error);
      }
    });
  }

  // Close modal when clicking outside
  window.addEventListener('click', (e) => {
    if (e.target === signoutModal) {
      signoutModal.style.display = 'none';
    }
  });

  // Check authentication status and load user orders
  auth.onAuthStateChanged(async (user) => {
    if (user) {
      console.log('User is authenticated:', user.uid);
      // Load orders for the initial active tab
      loadOrders('to-pick-up');
    } else {
      console.log('User is not authenticated');
      // Redirect to login page
      window.location.href = '../../CustomerLogin/UserLogin/UserLogin.html';
    }
  });

  // Function to load orders based on status
  async function loadOrders(status) {
    if (!auth.currentUser) return;
    
    const userId = auth.currentUser.uid;
    const statusMap = {
      'to-pick-up': 'pending',
      'completed': 'completed',
      'cancelled': 'cancelled'
    };
    
    const contentDiv = document.getElementById(`${status}-content`);
    contentDiv.innerHTML = '<div class="loader-container"><div class="loader"></div></div>';
    
    try {
      // First try to get orders without ordering to avoid index error
      let ordersQuery;
      try {
        ordersQuery = await db.collection('orders')
          .where('userId', '==', userId)
          .where('status', '==', statusMap[status])
          .orderBy('createdAt', 'desc')
          .get();
      } catch (indexError) {
        console.log('Index error, falling back to unordered query:', indexError);
        // If there's an index error, fall back to just filtering without sorting
        ordersQuery = await db.collection('orders')
          .where('userId', '==', userId)
          .where('status', '==', statusMap[status])
          .get();
      }
      
      contentDiv.innerHTML = ''; // Clear loading indicator
      
      if (ordersQuery.empty) {
        // Display empty state
        contentDiv.innerHTML = `
          <div class="empty-orders-message" style="text-align: center; padding: 30px 0;">
            <p>No ${status.replace(/-/g, ' ')} orders found</p>
          </div>
        `;
        
        // For the initial load, show some dummy data for demonstration
        if (status === 'to-pick-up' && auth.currentUser) {
          createDummyOrders(contentDiv);
        }
        return;
      }
      
      // Create order cards for each order
      ordersQuery.forEach(doc => {
        const orderData = doc.data();
        const orderCard = createOrderCard(doc.id, orderData);
        contentDiv.appendChild(orderCard);
      });
      
    } catch (error) {
      console.error('Error loading orders:', error);
      contentDiv.innerHTML = `
        <div class="error-message">
          <p>Error loading orders. Please try again later.</p>
          <p class="error-details">${error.message}</p>
        </div>
      `;
      
      // For demonstration purposes, show dummy data
      if (status === 'to-pick-up') {
        createDummyOrders(contentDiv);
      }
    }
  }

  // Function to create dummy orders for demonstration
  function createDummyOrders(container) {
    // Clear previous content
    container.innerHTML = '';
    
    // Create dummy order 1
    const dummyOrder1 = {
      id: 'O0011',
      createdAt: new Date(),
      status: 'pending',
      items: [
        { name: 'Glutinang Kalay Cup of Rice', price: 40.00, quantity: 1 },
        { name: 'Iced Tea', price: 30.00, quantity: 1 },
        { name: 'Water', price: 18.00, quantity: 1 }
      ]
    };
    
    // Create dummy order 2
    const dummyOrder2 = {
      id: 'O0012',
      createdAt: new Date(Date.now() - 3600000), // 1 hour ago
      status: 'pending',
      items: [
        { name: 'Glutinang Kalay Cup of Rice', price: 40.00, quantity: 1 },
        { name: 'Water', price: 18.00, quantity: 1 }
      ]
    };
    
    // Create dummy order 3
    const dummyOrder3 = {
      id: 'O0013',
      createdAt: new Date(Date.now() - 7200000), // 2 hours ago
      status: 'pending',
      items: [
        { name: 'Salad', price: 75.00, quantity: 1 },
        { name: 'Water', price: 18.00, quantity: 2 }
      ]
    };
    
    // Add the dummy orders to the container
    [dummyOrder1, dummyOrder2, dummyOrder3].forEach(order => {
      const orderCard = createDummyOrderCard(order);
      container.appendChild(orderCard);
    });
  }

  // Function to create a dummy order card
  function createDummyOrderCard(orderData) {
    const template = document.getElementById('order-template');
    const orderCard = template.content.cloneNode(true);
    
    // Set order ID and date
    orderCard.querySelector('.order-title').textContent = `Order #${orderData.id}`;
    
    // Format date
    const orderDate = orderData.createdAt;
    const formattedDate = formatDate(orderDate);
    orderCard.querySelector('.order-date').textContent = formattedDate;
    
    // Add items to the order
    const itemsContainer = orderCard.querySelector('.order-items');
    const itemTemplate = document.getElementById('item-template');
    let total = 0;
    
    orderData.items.forEach(item => {
      const itemCard = itemTemplate.content.cloneNode(true);
      itemCard.querySelector('.item-name').textContent = `${item.name} ${item.quantity > 1 ? `x${item.quantity}` : ''}`;
      itemCard.querySelector('.item-price').textContent = `₱${item.price.toFixed(2)}`;
      itemsContainer.appendChild(itemCard);
      total += item.price * item.quantity;
    });
    
    // Set total price
    orderCard.querySelector('.total-amount').textContent = `₱${total.toFixed(2)}`;
    
    // Show appropriate buttons for order status
    const readyButton = orderCard.querySelector('.order-ready-btn');
    const pickedButton = orderCard.querySelector('.order-picked-btn');
    
    readyButton.addEventListener('click', () => {
      alert('This is a demo order. In a real application, this would update the order status.');
    });
    
    pickedButton.addEventListener('click', () => {
      alert('This is a demo order. In a real application, this would mark the order as picked up.');
    });
    
    return orderCard.firstElementChild;
  }

  // Function to create an order card from Firestore data
  function createOrderCard(orderId, orderData) {
    const template = document.getElementById('order-template');
    const orderCard = template.content.cloneNode(true);
    
    // Set order ID and date
    orderCard.querySelector('.order-title').textContent = `Order #${orderId.substring(0, 6)}`;
    
    // Format date
    const orderDate = orderData.createdAt ? new Date(orderData.createdAt.toDate()) : new Date();
    const formattedDate = formatDate(orderDate);
    orderCard.querySelector('.order-date').textContent = formattedDate;
    
    // Add items to order
    const itemsContainer = orderCard.querySelector('.order-items');
    const itemTemplate = document.getElementById('item-template');
    
    let totalAmount = 0;
    if (orderData.items && Array.isArray(orderData.items)) {
      orderData.items.forEach(item => {
        const itemElement = itemTemplate.content.cloneNode(true);
        itemElement.querySelector('.item-name').textContent = `${item.name} ${item.quantity > 1 ? `x${item.quantity}` : ''}`;
        itemElement.querySelector('.item-price').textContent = '₱' + item.price.toFixed(2);
        itemsContainer.appendChild(itemElement);
        
        totalAmount += item.price * (item.quantity || 1);
      });
    }
    
    orderCard.querySelector('.total-amount').textContent = '₱' + totalAmount.toFixed(2);
    
    // Show/hide action buttons based on status
    const readyButton = orderCard.querySelector('.order-ready-btn');
    const pickedButton = orderCard.querySelector('.order-picked-btn');
    
    if (orderData.status === 'pending') {
      readyButton.style.display = 'inline-block';
      pickedButton.style.display = 'inline-block';
      
      readyButton.addEventListener('click', async () => {
        try {
          await db.collection('orders').doc(orderId).update({
            status: 'completed'
          });
          alert('Order marked as ready!');
          loadOrders('to-pick-up');
          loadOrders('completed');
        } catch (error) {
          console.error('Error updating order:', error);
          alert('Failed to update order status. Please try again.');
        }
      });
      
      pickedButton.addEventListener('click', async () => {
        try {
          await db.collection('orders').doc(orderId).update({
            status: 'completed'
          });
          alert('Order marked as picked up!');
          loadOrders('to-pick-up');
          loadOrders('completed');
        } catch (error) {
          console.error('Error updating order:', error);
          alert('Failed to update order status. Please try again.');
        }
      });
    } else {
      readyButton.style.display = 'none';
      pickedButton.style.display = 'none';
    }
    
    return orderCard.firstElementChild;
  }

  // Helper function to format dates
  function formatDate(date) {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
});
