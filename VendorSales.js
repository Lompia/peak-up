const firebaseConfig = {
    apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
    authDomain: "login-3350f.firebaseapp.com",
    projectId: "login-3350f",
    storageBucket: "login-3350f.appspot.com",
    messagingSenderId: "39316395839",
    appId: "1:39316395839:web:d685f27adbe81961d1658a"
  };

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
  
  // Load sales data from Firestore billing collection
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
      
      console.log('Fetching all billing data from the collection');
      
      // Query all billing collection data without filtering by vendor
      const billingSnapshot = await db.collection('billing')
        .get();
      
      // Process billing data
      ordersData = [];
      monthlyData = {};
      customersData = new Set();
      
      console.log('Processing billing records...');
      
      console.log('Found billing records:', billingSnapshot.size);
      
      billingSnapshot.forEach(doc => {
        const billing = { id: doc.id, ...doc.data() };
      
        const dateField = billing.billingDate || billing.createdAt;
        if (dateField && typeof dateField.toDate === 'function') {
          billing.processedDate = dateField.toDate();
        } else if (dateField && !(dateField instanceof Date)) {
          billing.processedDate = new Date(dateField);
        } else {
          billing.processedDate = new Date(); // Fallback to current date
        }
        
        // Add to orders array
        ordersData.push(billing);
        
        // Add customer to unique customers set if we have customer info
        if (billing.customerId) {
          customersData.add(billing.customerId);
        }
        
        // Track customer name for reporting if available
        const customerName = billing.customerName || 'Unknown Customer';
        
        // Get month name and year for this billing record
        const billingMonth = billing.processedDate.toLocaleString('default', { month: 'short' });
        const billingYear = billing.processedDate.getFullYear();
        const monthYearKey = `${billingMonth} ${billingYear}`;
        
        // Initialize this month's data if it doesn't exist yet
        if (!monthlyData[monthYearKey]) {
          monthlyData[monthYearKey] = {
            month: billingMonth,
            year: billingYear,
            sales: 0,
            orders: 0,
            customers: new Set(),
            studentSales: 0,
            facultySales: 0,
            pendingOrders: 0,
            completedOrders: 0,
            cancelledOrders: 0,
            paymentMethods: {},
            popularItems: {},
            notes: [],
            monthIndex: billing.processedDate.getMonth(),
            fullDate: billing.processedDate
          };
        }
        
        // Update monthly data
        // Calculate the order total - ensure it's a number
        const orderTotal = parseFloat(billing.total || 0);
        
        // Only count revenue for paid or completed orders
        if (billing.isPaid || billing.status === 'completed') {
          monthlyData[monthYearKey].sales += orderTotal;
          
          // Track payment method if available
          const paymentMethod = billing.paymentMethod || 'cash';
          if (!monthlyData[monthYearKey].paymentMethods) {
            monthlyData[monthYearKey].paymentMethods = {};
          }
          monthlyData[monthYearKey].paymentMethods[paymentMethod] = 
            (monthlyData[monthYearKey].paymentMethods[paymentMethod] || 0) + orderTotal;
        }
        
        monthlyData[monthYearKey].orders += 1;
        
        // Track customer information
        if (billing.customerId) {
          monthlyData[monthYearKey].customers.add(billing.customerId);
        }
          
        // Track item details if available
        if (billing.items && Array.isArray(billing.items)) {
          if (!monthlyData[monthYearKey].popularItems) {
            monthlyData[monthYearKey].popularItems = {};
          }
          
          billing.items.forEach(item => {
            const itemName = item.name || 'Unknown Item';
            monthlyData[monthYearKey].popularItems[itemName] = 
              (monthlyData[monthYearKey].popularItems[itemName] || 0) + (item.quantity || 1);
          });
        }
        
        // Track sales by user type
        if (billing.isPaid || billing.status === 'completed') {
          if (billing.userType === 'student') {
            monthlyData[monthYearKey].studentSales += orderTotal;
          } else if (billing.userType === 'faculty') {
            monthlyData[monthYearKey].facultySales += orderTotal;
          }
        }
        
        // Track order status
        if (billing.status === 'pending' || billing.status === 'preparing') {
          monthlyData[monthYearKey].pendingOrders += 1;
        } else if (billing.status === 'completed' || billing.status === 'ready') {
          monthlyData[monthYearKey].completedOrders += 1;
        } else if (billing.status === 'cancelled') {
          monthlyData[monthYearKey].cancelledOrders += 1;
        }
        
        // Track additional billing-specific data
        if (!monthlyData[monthYearKey].lastBillingDate || 
            billing.processedDate > monthlyData[monthYearKey].lastBillingDate) {
          monthlyData[monthYearKey].lastBillingDate = billing.processedDate;
        }
        
        // Track notes if available
        if (billing.notes) {
          if (!monthlyData[monthYearKey].notes) {
            monthlyData[monthYearKey].notes = [];
          }
          monthlyData[monthYearKey].notes.push({
            orderId: billing.orderId,
            note: billing.notes
          });
        }
      });
      
      // If no billing records found, try to get data from orders collection as fallback
      if (billingSnapshot.size === 0) {
        console.log('No billing records found, falling back to orders collection');
        await loadSalesDataFromOrders(quarterStartDate, quarterEndDate);
        return;
      }
      
      // Sort monthly data by date (year and month)
      const sortedMonthlyData = {};
      
      // Convert the object to an array for sorting
      const monthDataArray = Object.entries(monthlyData).map(([key, data]) => {
        return { key, data };
      });
      
      // Sort by year and month
      monthDataArray.sort((a, b) => {
        // First sort by year
        if (a.data.year !== b.data.year) {
          return a.data.year - b.data.year;
        }
        // Then by month
        return a.data.monthIndex - b.data.monthIndex;
      });
      
      // Convert back to object
      monthDataArray.forEach(item => {
        sortedMonthlyData[item.key] = item.data;
      });
      
      // Replace the original data with sorted data
      monthlyData = sortedMonthlyData;
      
      console.log('Processed billing data for months:', Object.keys(monthlyData));
      
      // Update UI with the processed data
      updateDashboard();
      
    } catch (error) {
      console.error('Error loading sales data from billing collection:', error);
      // Try to load from orders as fallback
      console.log('Attempting to load from orders collection as fallback');
      await loadSalesDataFromOrders();
    } finally {
      showLoading(false);
    }
  }
  
  // Fallback function to load sales data from orders collection
  async function loadSalesDataFromOrders(startDate, endDate) {
    try {
      showLoading(true);
      
      // Get current date info for quarter calculations if not provided
      if (!startDate || !endDate) {
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth();
        const currentQuarter = Math.floor(currentMonth / 3);
        
        // Calculate quarter start and end dates
        const quarterStartMonth = currentQuarter * 3;
        startDate = new Date(currentYear, quarterStartMonth, 1);
        endDate = new Date(currentYear, quarterStartMonth + 3, 0);
      }
      
      // Query all orders without filtering by vendor
      const ordersSnapshot = await db.collection('orders')
        .get();
      
      console.log('Found orders as fallback:', ordersSnapshot.size);
      
      // Process orders data
      ordersData = [];
      monthlyData = {};
      customersData = new Set();
      
      // Initialize monthly data structure for the quarter
      for (let i = 0; i < 3; i++) {
        const monthIndex = startDate.getMonth() + i;
        const year = startDate.getFullYear();
        const monthName = new Date(year, monthIndex, 1).toLocaleString('default', { month: 'short' });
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
      console.error('Error loading sales data from orders:', error);
    } finally {
      showLoading(false);
    }
  }
  
  // Update dashboard with sales data
  async function updateDashboard() {
    try {
      // Calculate total revenue from all orders
      const ordersSnapshot = await db.collection('orders').get();
      let totalRevenue = 0;
      let totalOrders = 0;
      const uniqueCustomers = new Set();
      
      // Process all orders
      ordersSnapshot.forEach(doc => {
        const order = doc.data();
        // Sum up order totals
        const amount = parseFloat(order.total || order.totalAmount || 0);
        totalRevenue += amount;
        
        // Count all orders
        totalOrders++;
        
        // Track unique customers
        if (order.userId) {
          uniqueCustomers.add(order.userId);
        }
      });
      
      // Calculate average monthly sales
      const monthCount = Object.keys(monthlyData).length || 1; // Prevent division by zero
      const averageMonthlySales = totalRevenue / monthCount;
      
      // Update UI elements with formatted values
      averageMonthlySalesElement.textContent = formatCurrency(averageMonthlySales);
      newCustomersCountElement.textContent = uniqueCustomers.size;
      totalRevenueElement.textContent = formatCurrency(totalRevenue);
      totalOrdersElement.textContent = totalOrders;
    
      // Update vendor name in the dashboard title if available
      if (vendorName) {
        if (vendorNameElement) {
          vendorNameElement.textContent = vendorName;
        }
      }
      
      // Create/update charts with the latest data
      createMonthlySalesChart();
      createSalesBreakdownChart();
      createCustomerTypeChart();
      
      // Generate next steps recommendations based on the data
      generateNextSteps(totalRevenue, totalOrders);
      
      return { totalRevenue, totalOrders, uniqueCustomerCount: uniqueCustomers.size };
    } catch (error) {
      console.error('Error updating dashboard:', error);
      return { totalRevenue: 0, totalOrders: 0, uniqueCustomerCount: 0 };
    }
  }
  
  // Create monthly sales chart
  function createMonthlySalesChart() {
    const ctx = document.getElementById('monthly-sales-chart').getContext('2d');
    
    // Prepare data - use only the month name for display, but keep the sort order
    const labels = Object.keys(monthlyData).map(key => {
      // Extract just the month name for display
      const monthName = monthlyData[key].month;
      // Add the year for clarity if we have data from multiple years
      const hasMultipleYears = new Set(Object.values(monthlyData).map(m => m.year)).size > 1;
      return hasMultipleYears ? `${monthName} ${monthlyData[key].year}` : monthName;
    });
    
    const salesData = Object.values(monthlyData).map(month => month.sales);
    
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
    
    // Calculate total and percentages
    const totalOrders = pendingTotal + completedTotal + cancelledTotal;
    const pendingPercentage = totalOrders > 0 ? Math.round((pendingTotal / totalOrders) * 100) : 0;
    const completedPercentage = totalOrders > 0 ? Math.round((completedTotal / totalOrders) * 100) : 0;
    const cancelledPercentage = totalOrders > 0 ? Math.round((cancelledTotal / totalOrders) * 100) : 0;
    
    // Destroy existing chart if it exists
    if (salesBreakdownChart) {
      salesBreakdownChart.destroy();
    }
    
    // Only create chart if we have data
    if (pendingTotal === 0 && completedTotal === 0 && cancelledTotal === 0) {
      // No data to display
      const noDataMessage = document.createElement('div');
      noDataMessage.className = 'no-data-message';
      noDataMessage.textContent = 'No order status data available';
      
      const chartContainer = document.getElementById('sales-breakdown-chart').parentNode;
      chartContainer.innerHTML = '';
      chartContainer.appendChild(noDataMessage);
      return;
    }
    
    // Create new chart with percentage labels (removed from pending)
    salesBreakdownChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: [
          '', // Removed percentage from pending
          `Completed: ${completedPercentage}%`, 
          `Cancelled: ${cancelledPercentage}%`
        ],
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
              boxWidth: 0,
              padding: 10,
              font: {
                weight: 'bold',
                size: 14
              },
              generateLabels: function(chart) {
                const data = chart.data;
                if (data.labels.length && data.datasets.length) {
                  return data.labels.map((label, i) => {
                    if (!label) return null;
                    
                    let labelText = '';
                    let labelColor = '#000';
                    
                    if (label.includes('Completed')) {
                      labelText = label;
                      labelColor = '#28a745'; // Green for Completed
                    } else if (label.includes('Cancelled')) {
                      labelText = label;
                      labelColor = '#dc3545'; // Red for Cancelled
                    }
                    
                    if (!labelText) return null;
                    
                    return {
                      text: labelText,
                      fillStyle: 'transparent',
                      strokeStyle: 'transparent',
                      lineWidth: 0,
                      fontColor: labelColor,
                      hidden: false,
                      lineCap: 'butt',
                      lineDash: [],
                      lineDashOffset: 0,
                      lineJoin: 'miter',
                      pointStyle: 'circle',
                      rotation: 0
                    };
                  }).filter(label => label !== null);
                }
                return [];
              }
            }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                const value = context.raw;
                const percentage = context.dataIndex === 0 ? pendingPercentage : 
                                 context.dataIndex === 1 ? completedPercentage : 
                                 cancelledPercentage;
                const label = context.label.includes('%') ? context.label.split(' ')[0] : context.label.split(':')[0];
              return `${label}: ${value} orders (${percentage}%)`;
              }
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
    const ctx = document.getElementById('customer-type-chart');
    if (!ctx) {
      console.error('Customer type chart canvas not found');
      return;
    }
    
    const context = ctx.getContext('2d');
    
    // Calculate totals for each customer type
    const studentTotal = Object.values(monthlyData).reduce((sum, month) => sum + month.studentSales, 0);
    const facultyTotal = Object.values(monthlyData).reduce((sum, month) => sum + month.facultySales, 0);
    
    // Destroy existing chart if it exists
    if (customerTypeChart) {
      customerTypeChart.destroy();
    }
    
    // Only create chart if we have data
    if (studentTotal === 0 && facultyTotal === 0) {
      // No data to display
      const noDataMessage = document.createElement('div');
      noDataMessage.className = 'no-data-message';
      noDataMessage.textContent = 'No customer type data available';
      
      const chartContainer = ctx.parentNode;
      chartContainer.innerHTML = '';
      chartContainer.appendChild(noDataMessage);
      return;
    }
    
    // Calculate percentages and average sales for display
    const total = studentTotal + facultyTotal;
    const studentPercentage = total > 0 ? Math.round((studentTotal / total) * 100) : 0;
    const facultyPercentage = total > 0 ? Math.round((facultyTotal / total) * 100) : 0;
    
    // Calculate average sales per customer type
    const studentCount = Array.from(customersData.values()).filter(c => c.type === 'student').length;
    const facultyCount = Array.from(customersData.values()).filter(c => c.type === 'faculty').length;
    
    const avgStudentSales = studentCount > 0 ? studentTotal / studentCount : 0;
    const avgFacultySales = facultyCount > 0 ? facultyTotal / facultyCount : 0;
    
    // Create new chart with percentage labels
    customerTypeChart = new Chart(context, {
      type: 'bar',
      data: {
        labels: [
          `Student: ${studentPercentage}%`, 
          `Faculty: ${facultyPercentage}%`
        ],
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
        indexAxis: 'y',  // Horizontal bar chart for better label display
        scales: {
          x: {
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
          y: {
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
              title: function(context) {
                return context[0].label.split(':')[0];
              },
              label: function(context) {
                const value = context.raw;
                const percentage = context.dataIndex === 0 ? studentPercentage : facultyPercentage;
                const avgSale = context.dataIndex === 0 ? avgStudentSales : avgFacultySales;
                const customerCount = context.dataIndex === 0 ? studentCount : facultyCount;
                
                return [
                  `Total Sales: ${formatCurrency(value)}`,
                  `Percentage: ${percentage}%`,
                  `Customer Count: ${customerCount}`,
                  `Avg. Sale: ${formatCurrency(avgSale)}`
                ];
              }
            }
          }
        }
      }
    });
  }

// Generate next steps recommendations
function generateNextSteps(totalRevenue, totalOrders) {
  const recommendations = [];

  // Clear existing recommendations
  if (nextStepsListElement) {
    nextStepsListElement.innerHTML = '';
  }
  
  // Add recommendations based on data
  if (Object.keys(monthlyData).length > 0) {
    const lastMonth = Object.keys(monthlyData)[Object.keys(monthlyData).length - 1];
    const lastMonthData = monthlyData[lastMonth];
    
    if (lastMonthData && lastMonthData.cancelledOrders > lastMonthData.completedOrders * 0.2) {
      recommendations.push('High cancellation rate detected. Review order fulfillment process.');
    }
    
    // Analyze customer type distribution
    if (lastMonthData && lastMonthData.studentSales > lastMonthData.facultySales * 2) {
      recommendations.push('Student sales significantly higher than faculty. Consider faculty-targeted promotions.');
    } else if (lastMonthData && lastMonthData.facultySales > lastMonthData.studentSales * 2) {
      recommendations.push('Faculty sales significantly higher than student. Consider student-targeted promotions.');
    }
    
    // Analyze popular items
    if (lastMonthData && lastMonthData.popularItems && lastMonthData.popularItems.length > 0) {
      recommendations.push(`Most popular item: ${lastMonthData.popularItems[0].name}. Consider promotions featuring this item.`);
    }
    
    // Analyze payment methods
    const cashPayments = Object.values(monthlyData).reduce((sum, month) => sum + (month.paymentMethods?.cash || 0), 0);
    const gcashPayments = Object.values(monthlyData).reduce((sum, month) => sum + (month.paymentMethods?.gcash || 0), 0);
    
    if (cashPayments > gcashPayments * 3) {
      recommendations.push('Cash payments significantly higher than GCash. Consider promoting digital payment options.');
    } else if (gcashPayments > cashPayments * 3) {
      recommendations.push('GCash payments significantly higher than cash. Your digital payment adoption is excellent.');
    }
  }
  
  // Add default recommendations if none were generated
  if (recommendations.length === 0) {
    recommendations.push('Continue current sales strategy which is working well.');
    recommendations.push('Consider expanding menu offerings to attract new customers.');
    recommendations.push('Analyze customer feedback to identify areas for improvement.');
  }
  
  // Add recommendations to the UI
  if (nextStepsListElement) {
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