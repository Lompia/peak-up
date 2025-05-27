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
  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }
  
  const auth = firebase.auth();
  const db = firebase.firestore();
  
  // DOM Elements
  const vendorNameElement = document.getElementById('vendor-name');
  const currentDateElement = document.getElementById('current-date');
  const averageMonthlySalesElement = document.getElementById('average-monthly-sales');
  const progressPercentageElement = document.getElementById('progress-percentage');
  const newCustomersCountElement = document.getElementById('new-customers-count');
  const totalRevenueElement = document.getElementById('total-revenue');
  const totalOrdersElement = document.getElementById('total-orders');
  const nextStepsListElement = document.getElementById('next-steps-list');
  const signOutBtn = document.getElementById('sign-out-btn');
  const signoutModal = document.getElementById('signout-modal');
  const cancelSignoutBtn = document.getElementById('cancel-signout');
  const confirmSignoutBtn = document.getElementById('confirm-signout');
  const loader = document.getElementById('loader');
  
  // Side Menu Elements
  const hamburger = document.getElementById('hamburger');
  const sideMenu = document.querySelector('.side-menu');
  const overlay = document.querySelector('.overlay');
  const dashboardContainer = document.querySelector('.dashboard-container');
  const userNameElement = document.querySelector('.user-name');
  const userEmailElement = document.querySelector('.user-email');
  const userAvatar = document.querySelector('.user-avatar img');
  const dashboardItems = document.querySelectorAll('.dashboard-item');
  
  // Chart instances
  let monthlySalesChart;
  let progressCircleChart;
  let salesBreakdownChart;
  let salesProjectionChart;
  let customerTypeChart;
  
  // State
  let currentVendorId = null;
  let vendorName = '';
  let vendorGivenName = ''; // Added to store the given name separately
  let vendorEmail = '';
  let vendorProfilePic = '';
  let ordersData = [];
  let customersData = new Set();
  let monthlyData = {};
  let quarterlyTarget = 100000; // Default target, can be customized per vendor
  let isSideMenuOpen = false;
  
  // Initialize the page
  document.addEventListener('DOMContentLoaded', () => {
    checkAuthState();
    setupEventListeners();
    displayCurrentDate();
    
    // Initialize side menu state
    if (sideMenu) {
      sideMenu.style.left = '-290px';
    }
  });
  
  // Toggle side menu
  function toggleSideMenu() {
    isSideMenuOpen = !isSideMenuOpen;
    
    if (isSideMenuOpen) {
      document.body.classList.add('drawer-open');
      if (sideMenu) sideMenu.style.left = '0';
      if (overlay) {
        overlay.style.display = 'block';
        setTimeout(() => overlay.style.opacity = '1', 10);
      }
    } else {
      closeSideMenu();
    }
  }
  
  // Close side menu
  function closeSideMenu() {
    isSideMenuOpen = false;
    document.body.classList.remove('drawer-open');
    if (sideMenu) sideMenu.style.left = '-290px';
    if (overlay) {
      overlay.style.opacity = '0';
      setTimeout(() => overlay.style.display = 'none', 300);
    }
  }
  
  // Handle navigation
  function handleNavigation(e) {
    e.preventDefault();
    const target = this.getAttribute('data-target');
    
    if (target) {
      closeSideMenu();
      window.location.href = target;
    }
  }
  
  // Show sign out confirmation modal
  function showSignoutModal() {
    if (signoutModal) {
      signoutModal.style.display = 'block';
      document.body.style.overflow = 'hidden';
    }
  }
  
  // Hide sign out confirmation modal
  function hideSignoutModal() {
    if (signoutModal) {
      signoutModal.style.display = 'none';
      document.body.style.overflow = 'auto';
    }
  }
  
  // Sign out user
  async function signOut() {
    try {
      await auth.signOut();
      window.location.href = 'Vendor/VendorLogin/VendorLogin.html';
    } catch (error) {
      console.error('Error signing out:', error);
      alert('Error signing out. Please try again.');
    } finally {
      hideSignoutModal();
    }
  }
  
  // Display current date
  function displayCurrentDate() {
    const now = new Date();
    const quarter = Math.floor(now.getMonth() / 3) + 1;
    const year = now.getFullYear();
    currentDateElement.textContent = `Q${quarter} ${year} • Prepared by: ${vendorGivenName || 'Vendor'}`;
  }
  
  // Check authentication state
  function checkAuthState() {
    showLoading(true);
    auth.onAuthStateChanged((user) => {
      if (user) {
        // User is signed in
        currentVendorId = user.uid;
        loadVendorData();
        loadSalesData();
      } else {
        // No user is signed in, redirect to login
        window.location.href = 'Vendor/VendorLogin/VendorLogin.html';
      }
    });
  }
  
  // Load vendor data
  async function loadVendorData() {
    try {
      const vendorDoc = await db.collection('vendors').doc(currentVendorId).get();
      if (vendorDoc.exists) {
        const vendorData = vendorDoc.data();
        
        // Extract vendor name from profile data structure
        // First try to get the store name from the store object
        if (vendorData.store && vendorData.store.name) {
          vendorName = vendorData.store.name;
        } 
        // Then try to get the personal name from the personal object
        else if (vendorData.personal && (vendorData.personal.givenName || vendorData.personal.familyName)) {
          vendorName = `${vendorData.personal.givenName || ''} ${vendorData.personal.familyName || ''}`.trim();
        }
        // Then try the storeName field directly
        else if (vendorData.storeName) {
          vendorName = vendorData.storeName;
        }
        // Then try the name field directly
        else if (vendorData.name) {
          vendorName = vendorData.name;
        }
        // Fallback to a default
        else {
          vendorName = 'Vendor';
        }
        
        // Extract the vendor's given name specifically for the date display
        if (vendorData.personal && vendorData.personal.givenName) {
          vendorGivenName = vendorData.personal.givenName;
        } else if (vendorData.givenName) {
          vendorGivenName = vendorData.givenName;
        } else {
          // If no given name is found, use the first part of the vendor name
          const nameParts = vendorName.split(' ');
          vendorGivenName = nameParts[0] || 'Vendor';
        }
        
        // Get vendor email
        vendorEmail = vendorData.email || '';
        
        // Get profile picture (prioritize base64, then URL)
        if (vendorData.profilePictureBase64) {
          vendorProfilePic = `data:image/jpeg;base64,${vendorData.profilePictureBase64}`;
        } else if (vendorData.profilePicture) {
          vendorProfilePic = vendorData.profilePicture;
        } else {
          // Default avatar if no picture is set
          vendorProfilePic = 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y';
        }
        
        // Update the UI with vendor name
        vendorNameElement.textContent = vendorName;
        
        // Update the side menu with user info
        updateSideMenuUserInfo();
        
        // Update the date display with vendor's given name
        displayCurrentDate();
        
        console.log('Vendor data loaded successfully:', vendorName, 'Given name:', vendorGivenName);
      } else {
        console.error('Vendor document not found for ID:', currentVendorId);
        vendorNameElement.textContent = 'Unknown Vendor';
        vendorGivenName = 'Unknown';
        updateSideMenuUserInfo();
        displayCurrentDate();
      }
    } catch (error) {
      console.error('Error loading vendor data:', error);
      vendorNameElement.textContent = 'Error Loading Vendor';
      vendorGivenName = 'Error';
      updateSideMenuUserInfo();
      displayCurrentDate();
    }
  }
  
  // Update side menu with user information
  function updateSideMenuUserInfo() {
    if (userNameElement) {
      // Display only the given name in the side menu
      userNameElement.textContent = vendorGivenName || vendorName.split(' ')[0] || 'User';
    }
    
    if (userEmailElement) {
      userEmailElement.textContent = vendorEmail || 'No email provided';
    }
    
    if (userAvatar) {
      userAvatar.src = vendorProfilePic;
      userAvatar.alt = `${vendorGivenName || 'User'}'s profile picture`;
      userAvatar.onerror = function() {
        // If image fails to load, use a default avatar
        this.src = 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y';
      };
    }
  }
  
  // Setup event listeners
  function setupEventListeners() {
    // Hamburger menu toggle
    if (hamburger) {
      hamburger.addEventListener('click', toggleSideMenu);
    }
    
    // Close side menu when clicking overlay
    if (overlay) {
      overlay.addEventListener('click', closeSideMenu);
    }
    
    // Close side menu when clicking outside
    document.addEventListener('click', (e) => {
      if (!sideMenu.contains(e.target) && !hamburger.contains(e.target)) {
        closeSideMenu();
      }
    });
    
    // Prevent closing when clicking inside the side menu
    if (sideMenu) {
      sideMenu.addEventListener('click', (e) => {
        e.stopPropagation();
      });
    }
    
    // Sign out button
    if (signOutBtn) {
      signOutBtn.addEventListener('click', showSignoutModal);
    }
    
    if (cancelSignoutBtn) {
      cancelSignoutBtn.addEventListener('click', hideSignoutModal);
    }
    
    if (confirmSignoutBtn) {
      confirmSignoutBtn.addEventListener('click', signOut);
    }
    
    // Navigation items
    dashboardItems.forEach(item => {
      item.addEventListener('click', handleNavigation);
    });
  }
  
  // Load sales data from Firestore
  async function loadSalesData() {
    try {
      showLoading(true);
      
      // Get current date info for quarter calculations
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      const currentQuarter = Math.floor(currentMonth / 3);
      
      // Calculate quarter start and end dates
      const quarterStartMonth = currentQuarter * 3;
      const quarterStartDate = new Date(currentYear, quarterStartMonth, 1);
      const quarterEndDate = new Date(currentYear, quarterStartMonth + 3, 0);
      
      // Query orders for the current vendor within the current quarter
      const ordersSnapshot = await db.collection('orders')
        .where('vendorId', '==', currentVendorId)
        .where('createdAt', '>=', quarterStartDate)
        .where('createdAt', '<=', quarterEndDate)
        .get();
      
      // Process orders data
      ordersData = [];
      monthlyData = {};
      customersData = new Set();
      
      // Initialize monthly data structure for the quarter
      for (let i = 0; i < 3; i++) {
        const monthIndex = quarterStartMonth + i;
        const monthName = new Date(currentYear, monthIndex, 1).toLocaleString('default', { month: 'short' });
        monthlyData[monthName] = {
          sales: 0,
          orders: 0,
          customers: new Set(),
          studentSales: 0,
          facultySales: 0,
          pendingOrders: 0,
          completedOrders: 0,
          cancelledOrders: 0
        };
      }
      
      // Process each order
      ordersSnapshot.forEach(doc => {
        const order = { id: doc.id, ...doc.data() };
        
        // Convert Firestore timestamp to Date if needed
        if (order.createdAt && typeof order.createdAt.toDate === 'function') {
          order.createdAt = order.createdAt.toDate();
        } else if (!(order.createdAt instanceof Date)) {
          order.createdAt = new Date(order.createdAt);
        }
        
        // Add to orders array
        ordersData.push(order);
        
        // Add customer to unique customers set
        if (order.customerId) {
          customersData.add(order.customerId);
        }
        
        // Get month name for this order
        const orderMonth = order.createdAt.toLocaleString('default', { month: 'short' });
        
        // Update monthly data if this month is in our quarter
        if (monthlyData[orderMonth]) {
          monthlyData[orderMonth].sales += (order.total || 0);
          monthlyData[orderMonth].orders += 1;
          
          if (order.customerId) {
            monthlyData[orderMonth].customers.add(order.customerId);
          }
          
          // Track sales by user type
          if (order.userType === 'student') {
            monthlyData[orderMonth].studentSales += (order.total || 0);
          } else if (order.userType === 'faculty') {
            monthlyData[orderMonth].facultySales += (order.total || 0);
          }
          
          // Track order status
          if (order.status === 'pending' || order.status === 'preparing') {
            monthlyData[orderMonth].pendingOrders += 1;
          } else if (order.status === 'completed' || order.status === 'ready') {
            monthlyData[orderMonth].completedOrders += 1;
          } else if (order.status === 'cancelled') {
            monthlyData[orderMonth].cancelledOrders += 1;
          }
        }
      });
      
      // Update UI with the processed data
      updateDashboard();
      
    } catch (error) {
      console.error('Error loading sales data:', error);
    } finally {
      showLoading(false);
    }
  }
  
  // Update dashboard with sales data
  function updateDashboard() {
    // Calculate total revenue for the quarter
    const totalRevenue = Object.values(monthlyData).reduce((sum, month) => sum + month.sales, 0);
    
    // Calculate average monthly sales
    const monthCount = Object.keys(monthlyData).length;
    const averageMonthlySales = monthCount > 0 ? totalRevenue / monthCount : 0;
    
    // Calculate total orders
    const totalOrders = Object.values(monthlyData).reduce((sum, month) => sum + month.orders, 0);
    
    // Calculate progress towards quarterly target
    const progressPercentage = Math.min(Math.round((totalRevenue / quarterlyTarget) * 100), 100);
    
    // Update UI elements
    averageMonthlySalesElement.textContent = formatCurrency(averageMonthlySales);
    progressPercentageElement.textContent = `${progressPercentage}%`;
    newCustomersCountElement.textContent = customersData.size;
    totalRevenueElement.textContent = formatCurrency(totalRevenue);
    totalOrdersElement.textContent = totalOrders;
    
    // Create/update charts
    createMonthlySalesChart();
    createProgressCircleChart(progressPercentage);
    createSalesBreakdownChart();
    createSalesProjectionChart();
    createCustomerTypeChart();
    
    // Generate next steps recommendations
    generateNextSteps(totalRevenue, totalOrders, progressPercentage);
  }
  
  // Create monthly sales chart
  function createMonthlySalesChart() {
    const ctx = document.getElementById('monthly-sales-chart').getContext('2d');
    
    // Prepare data
    const labels = Object.keys(monthlyData);
    const salesData = labels.map(month => monthlyData[month].sales);
    
    // Destroy existing chart if it exists
    if (monthlySalesChart) {
      monthlySalesChart.destroy();
    }
    
    // Create new chart
    monthlySalesChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Monthly Sales',
          data: salesData,
          backgroundColor: '#3498db',
          borderColor: '#2980b9',
          borderWidth: 1,
          borderRadius: 5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: 5
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              display: true,
              color: 'rgba(0, 0, 0, 0.05)'
            },
            ticks: {
              callback: function(value) {
                return '₱' + value.toLocaleString();
              }
            }
          },
          x: {
            grid: {
              display: false
            }
          }
        },
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                return 'Sales: ' + formatCurrency(context.raw);
              }
            }
          }
        }
      }
    });
  }
  
  // Create progress circle chart
  function createProgressCircleChart(percentage) {
    const ctx = document.getElementById('progress-circle').getContext('2d');
    
    // Destroy existing chart if it exists
    if (progressCircleChart) {
      progressCircleChart.destroy();
    }
    
    // Create new chart
    progressCircleChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        datasets: [{
          data: [percentage, 100 - percentage],
          backgroundColor: ['#3498db', '#ecf0f1'],
          borderWidth: 0,
          cutout: '80%'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            enabled: false
          }
        }
      }
    });
  }
  
  // Create sales breakdown chart
  function createSalesBreakdownChart() {
    const ctx = document.getElementById('sales-breakdown-chart').getContext('2d');
    
    // Calculate totals for each category
    const pendingTotal = Object.values(monthlyData).reduce((sum, month) => sum + month.pendingOrders, 0);
    const completedTotal = Object.values(monthlyData).reduce((sum, month) => sum + month.completedOrders, 0);
    const cancelledTotal = Object.values(monthlyData).reduce((sum, month) => sum + month.cancelledOrders, 0);
    
    // Destroy existing chart if it exists
    if (salesBreakdownChart) {
      salesBreakdownChart.destroy();
    }
    
    // Create new chart
    salesBreakdownChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Pending', 'Completed', 'Cancelled'],
        datasets: [{
          data: [pendingTotal, completedTotal, cancelledTotal],
          backgroundColor: ['#f1c40f', '#2ecc71', '#e74c3c'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: 5
        },
        plugins: {
          legend: {
            position: 'right',
            labels: {
              boxWidth: 15,
              padding: 15
            }
          }
        }
      }
    });
  }
  
  // Create sales projection chart
  function createSalesProjectionChart() {
    const ctx = document.getElementById('sales-projection-chart').getContext('2d');
    
    // Prepare data
    const labels = Object.keys(monthlyData);
    const salesData = labels.map(month => monthlyData[month].sales);
    
    // Calculate projection for next 3 months
    const avgGrowth = salesData.length > 1 ? 
      (salesData[salesData.length - 1] - salesData[0]) / (salesData.length - 1) : 0;
    
    const projectionLabels = [];
    const projectionData = [];
    
    // Add actual data
    for (let i = 0; i < labels.length; i++) {
      projectionLabels.push(labels[i]);
      projectionData.push(salesData[i]);
    }
    
    // Add projected data
    const lastSales = salesData[salesData.length - 1] || 0;
    for (let i = 1; i <= 3; i++) {
      const nextMonthIndex = (new Date().getMonth() + i) % 12;
      const nextMonthName = new Date(0, nextMonthIndex).toLocaleString('default', { month: 'short' });
      projectionLabels.push(nextMonthName);
      projectionData.push(lastSales + (avgGrowth * i));
    }
    
    // Destroy existing chart if it exists
    if (salesProjectionChart) {
      salesProjectionChart.destroy();
    }
    
    // Create new chart
    salesProjectionChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: projectionLabels,
        datasets: [{
          label: 'Actual',
          data: salesData.concat(Array(3).fill(null)),
          borderColor: '#3498db',
          backgroundColor: 'rgba(52, 152, 219, 0.1)',
          borderWidth: 2,
          pointBackgroundColor: '#3498db',
          fill: true,
          tension: 0.4
        },
        {
          label: 'Projected',
          data: Array(labels.length).fill(null).concat(projectionData.slice(-3)),
          borderColor: '#9b59b6',
          borderDash: [5, 5],
          borderWidth: 2,
          pointBackgroundColor: '#9b59b6',
          fill: false,
          tension: 0.4
        },
        {
          label: 'Target',
          data: Array(projectionLabels.length).fill(quarterlyTarget / 3),
          borderColor: '#e74c3c',
          borderWidth: 1,
          pointRadius: 0,
          fill: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: 5
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              display: true,
              color: 'rgba(0, 0, 0, 0.05)'
            },
            ticks: {
              callback: function(value) {
                return '₱' + value.toLocaleString();
              }
            }
          },
          x: {
            grid: {
              display: false
            }
          }
        }
      }
    });
  }
  
  // Create customer type chart
  function createCustomerTypeChart() {
    const ctx = document.getElementById('customer-type-chart').getContext('2d');
    
    // Calculate totals by customer type
    const studentTotal = Object.values(monthlyData).reduce((sum, month) => sum + month.studentSales, 0);
    const facultyTotal = Object.values(monthlyData).reduce((sum, month) => sum + month.facultySales, 0);
    
    // Destroy existing chart if it exists
    if (customerTypeChart) {
      customerTypeChart.destroy();
    }
    
    // Create new chart
    customerTypeChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Student', 'Faculty'],
        datasets: [{
          label: 'Sales by Customer Type',
          data: [studentTotal, facultyTotal],
          backgroundColor: ['#3498db', '#2ecc71'],
          borderColor: ['#2980b9', '#27ae60'],
          borderWidth: 1,
          borderRadius: 5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: 5
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              display: true,
              color: 'rgba(0, 0, 0, 0.05)'
            },
            ticks: {
              callback: function(value) {
                return '₱' + value.toLocaleString();
              }
            }
          },
          x: {
            grid: {
              display: false
            }
          }
        }
      }
    });
  }
  
  // Generate next steps recommendations
  function generateNextSteps(totalRevenue, totalOrders, progressPercentage) {
    const recommendations = [];
    
    // Clear existing recommendations
    if (nextStepsListElement) {
      nextStepsListElement.innerHTML = '';
    }
    
    // Add recommendations based on data
    if (progressPercentage < 50) {
      recommendations.push('Sales target is only at ' + progressPercentage + '%. Consider running promotions to boost sales.');
    }
    
    if (totalOrders < 10) {
      recommendations.push('Low order volume. Try marketing your menu items to increase visibility.');
    }
    
    // Check if there are more student sales than faculty or vice versa
    const studentTotal = Object.values(monthlyData).reduce((sum, month) => sum + month.studentSales, 0);
    const facultyTotal = Object.values(monthlyData).reduce((sum, month) => sum + month.facultySales, 0);
    
    if (studentTotal > facultyTotal * 2) {
      recommendations.push('Student sales are significantly higher than faculty. Consider creating special offers for faculty members.');
    } else if (facultyTotal > studentTotal * 2) {
      recommendations.push('Faculty sales are significantly higher than student. Consider creating special offers for students.');
    }
    
    // Check for cancelled orders
    const cancelledTotal = Object.values(monthlyData).reduce((sum, month) => sum + month.cancelledOrders, 0);
    const totalOrdersAll = Object.values(monthlyData).reduce((sum, month) => sum + month.orders, 0);
    
    if (cancelledTotal > 0 && totalOrdersAll > 0 && (cancelledTotal / totalOrdersAll) > 0.1) {
      recommendations.push('High cancellation rate (' + Math.round((cancelledTotal / totalOrdersAll) * 100) + '%). Review order process to identify issues.');
    }
    
    // Add default recommendations if none were generated
    if (recommendations.length === 0) {
      recommendations.push('Continue monitoring sales performance and adjust strategies as needed.');
      recommendations.push('Consider adding new menu items to attract more customers.');
    }
    
    // Add recommendations to the UI
    if (nextStepsListElement) {
      // Clear previous recommendations
      nextStepsListElement.innerHTML = '';
      
      // Add new recommendations
      recommendations.forEach(recommendation => {
        const li = document.createElement('li');
        li.textContent = recommendation;
        nextStepsListElement.appendChild(li);
      });
    } else {
      console.warn('Next steps list element not found in the DOM');
    }
  }
  
  // Format currency with PHP symbol
  function formatCurrency(amount) {
    return `₱${parseFloat(amount).toFixed(2)}`;
  }
  
  // Show/hide loading state
  function showLoading(show) {
    if (!loader) return;
    
    if (show) {
      loader.style.display = 'flex';
    } else {
      loader.style.display = 'none';
    }
  }