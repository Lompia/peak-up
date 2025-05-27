// Vendor Navigation Handler
document.addEventListener('DOMContentLoaded', function() {
  // Handle dashboard item clicks
  document.addEventListener('click', function(e) {
    const dashboardItem = e.target.closest('.dashboard-item');
    if (dashboardItem) {
      e.preventDefault();
      const targetPage = dashboardItem.getAttribute('data-page');
      
      // Update active state
      document.querySelectorAll('.dashboard-item').forEach(item => {
        item.classList.remove('active');
      });
      dashboardItem.classList.add('active');
      
      // Navigate to the appropriate page
      if (targetPage === 'orders') {
        window.location.href = 'Vendor/VendorOrder/VendorOrder.html';
      } else if (targetPage === 'menu') {
        window.location.href = 'MenuListVendor.html';
      } else if (targetPage === 'billing') {
        window.location.href = 'Billing.html';
      } else if (targetPage === 'sales') {
        window.location.href = 'VendorSales.html';
      }
    }
    
    // Handle sign out
    if (e.target.closest('#side-menu-signout, .signout-button')) {
      e.preventDefault();
      // If handleSignOut is defined in the current page, use it
      if (typeof handleSignOut === 'function') {
        handleSignOut();
      } else if (typeof auth !== 'undefined') {
        // Fallback sign out logic
        auth.signOut().then(() => {
          window.location.href = '/index.html'; // Adjust if your login page is different
        });
      }
    }
  });
  
  // Set active state based on current page
  const currentPath = window.location.pathname;
  if (currentPath.includes('VendorOrder.html')) {
    setActiveNavItem('orders');
  } else if (currentPath.includes('MenuListVendor.html')) {
    setActiveNavItem('menu');
  } else if (currentPath.includes('Billing.html')) {
    setActiveNavItem('billing');
  } else if (currentPath.includes('VendorSales.html')) {
    setActiveNavItem('sales');
  }
});

function setActiveNavItem(page) {
  document.querySelectorAll('.dashboard-item').forEach(item => {
    if (item.getAttribute('data-page') === page) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });
}
