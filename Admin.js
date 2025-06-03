// Wait for Firebase to be ready
document.addEventListener('DOMContentLoaded', function() {
  console.log('DOM fully loaded');
  
  // Firebase configuration
  const firebaseConfig = {
    apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
    authDomain: "login-3350f.firebaseapp.com",
    projectId: "login-3350f",
    storageBucket: "login-3350f.appspot.com",
    messagingSenderId: "39316395839",
    appId: "1:39316395839:web:d685f27adbe81961d1658a"
  };
  
  // Initialize Firebase
  const app = firebase.initializeApp(firebaseConfig);
  const auth = firebase.auth();
  const db = firebase.firestore();
  
  console.log('Firebase initialized');
  
  // Initialize UI elements
  const menuToggle = document.querySelector('.menu-toggle');
  const sidebar = document.querySelector('.sidebar');
  const adminProfile = document.querySelector('.admin-profile');
  const signoutModal = document.getElementById('signout-modal');
  const cancelButton = document.querySelector('.cancel-button');
  const signoutButton = document.querySelector('.signout-button');
  const notificationBtn = document.querySelector('.notification-btn');
  const actionCards = document.querySelectorAll('.action-card');
  const sidebarSignout = document.getElementById('sidebar-signout');
  
  // Function to calculate total revenue from all orders
  async function calculateTotalRevenue() {
    try {
      console.log('Calculating total revenue...');
      
      // Get all orders and sum their totals
      const ordersSnapshot = await db.collection('orders').get();
      let totalRevenue = 0;
      
      console.log(`Found ${ordersSnapshot.size} orders`);
      
      // Sum up all order totals
      ordersSnapshot.forEach(doc => {
        const order = doc.data();
        // Use total or totalAmount field, whichever exists
        const amount = parseFloat(order.total || order.totalAmount || 0);
        console.log(`Order ${doc.id} - Amount: ${amount}`);
        totalRevenue += amount;
      });
      
      console.log('Total revenue:', totalRevenue);
      
      // Update the UI with the total revenue
      const totalRevenueElement = document.querySelector('.stat-card:nth-child(4) .stat-value');
      if (totalRevenueElement) {
        totalRevenueElement.textContent = `₱${totalRevenue.toFixed(2)}`;
        console.log('Updated total revenue in UI');
      } else {
        console.error('Could not find total revenue element');
      }
      
      return totalRevenue;
    } catch (error) {
      console.error('Error calculating total revenue:', error);
      return 0;
    }
  }
  
  // Function to count total orders (includes all statuses)
  async function countTotalOrders() {
    try {
      const ordersRef = db.collection('orders');
      const statuses = ['pending', 'preparing', 'ready', 'completed', 'cancelled'];
      let totalOrders = 0;

      // Count all orders regardless of status
      for (const status of statuses) {
        const querySnapshot = await ordersRef.where('status', '==', status).get();
        totalOrders += querySnapshot.size;
      }

      // Update the total orders display
      const totalOrdersElement = document.querySelector('.stat-card:nth-child(1) .stat-value');
      if (totalOrdersElement) {
        totalOrdersElement.textContent = totalOrders;
      }

      // Hide the change indicator
      const changeElement = document.querySelector('.stat-card:nth-child(1) .stat-change');
      if (changeElement) {
        changeElement.style.display = 'none';
      }
      
      return totalOrders;
    } catch (error) {
      console.error('Error counting orders:', error);
      return 0;
    }
  }
  
  // Function to count active users (students + faculty)
  async function countActiveUsers() {
    try {
      console.log('Counting active users...');
      
      // Get total students
      const studentsSnapshot = await db.collection('students').get();
      const totalStudents = studentsSnapshot.size;
      console.log(`Found ${totalStudents} students`);
      
      // Get total faculty
      const facultySnapshot = await db.collection('faculty').get();
      const totalFaculty = facultySnapshot.size;
      console.log(`Found ${totalFaculty} faculty`);
      
      // Calculate total active users
      const totalActiveUsers = totalStudents + totalFaculty;
      
      // Update the UI with the total active users count
      const activeUsersElement = document.querySelector('.stat-card:nth-child(2) .stat-value');
      if (activeUsersElement) {
        activeUsersElement.textContent = totalActiveUsers;
        console.log('Updated active users in UI');
      } else {
        console.error('Could not find active users element');
      }
      
      return totalActiveUsers;
    } catch (error) {
      console.error('Error counting active users:', error);
      return 0;
    }
  }
  
  // Initialize auth state
  auth.onAuthStateChanged((user) => {
    if (user) {
      console.log('User is signed in');
      // User is signed in, calculate all metrics
      calculateTotalRevenue();
      countTotalOrders();
      countActiveUsers();
    } else {
      console.log('No user signed in');
      // Redirect to login page if not authenticated
      window.location.href = 'index.html';
    }
  });
  
  // Set up sign out functionality
  function handleSignOut(e) {
    if (e) e.preventDefault();
    auth.signOut().then(() => {
      window.location.href = 'index.html';
    }).catch((error) => {
      console.error('Error signing out:', error);
    });
  }
  
  if (signoutButton && sidebarSignout) {
    signoutButton.addEventListener('click', handleSignOut);
    sidebarSignout.addEventListener('click', handleSignOut);
  }
  
  // Toggle sidebar
  if (menuToggle && sidebar) {
    menuToggle.addEventListener('click', () => {
      sidebar.classList.toggle('active');
    });
  }
  
  // Show signout modal
  if (adminProfile && signoutModal) {
    adminProfile.addEventListener('click', () => {
      signoutModal.style.display = 'flex';
      setTimeout(() => signoutModal.classList.add('show'), 10);
    });
  }
  
  // Hide signout modal when clicking cancel
  if (cancelButton && signoutModal) {
    cancelButton.addEventListener('click', () => {
      signoutModal.classList.remove('show');
      setTimeout(() => signoutModal.style.display = 'none', 300);
    });
  }
  
  // Close modal when clicking outside
  window.addEventListener('click', (e) => {
    if (e.target === signoutModal) {
      signoutModal.classList.remove('show');
      setTimeout(() => signoutModal.style.display = 'none', 300);
    }
  });
  
  // Handle notification click
  if (notificationBtn) {
    notificationBtn.addEventListener('click', () => {
      console.log('Show notifications');
    });
  }
  
  // Handle quick actions
  if (actionCards.length > 0) {
    actionCards.forEach(card => {
      card.addEventListener('click', () => {
        const action = card.getAttribute('data-action');
        if (action) {
          const pages = {
            'orders': 'AdminManageOrders.html',
            'vendor': 'AdminVendorManagement.html',
            'users': 'AdminUserManagement.html',
            'menu': 'AdminMenuInventory.html'
          };
          if (pages[action]) {
            window.location.href = pages[action];
          }
        }
      });
    });
  }
});

// Call the functions when the page loads
document.addEventListener('DOMContentLoaded', async () => {
  // This event listener is now redundant since we have the main one
  // The main initialization is handled by the outer DOMContentLoaded listener
});