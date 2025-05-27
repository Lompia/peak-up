document.addEventListener('DOMContentLoaded', () => {
  const menuLinks = document.querySelectorAll('.menu-items .dashboard-item');
  
  menuLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      const pageType = link.getAttribute('data-page');
      
      let targetUrl = '';
      
      switch(pageType) {
        case 'orders':
          targetUrl = '/Vendor/VendorOrder/VendorOrder.html';
          break;
        case 'menu':
          targetUrl = '/MenuListVendor.html';
          break;
        case 'billing':
          targetUrl = '/Billing.html';
          break;
        case 'sales':
          targetUrl = '/VendorSales.html';
          break;
        default:
          console.error('Unknown page type:', pageType);
          return;
      }
      
      console.log('Navigating to:', targetUrl);
      
      try {
        window.location = targetUrl;
      } catch (error) {
        console.error('Navigation failed with window.location:', error);
        try {
          window.location.href = targetUrl;
        } catch (error2) {
          console.error('Navigation failed with window.location.href:', error2);
          try {
            window.location.assign(targetUrl);
          } catch (error3) {
            console.error('Navigation failed with window.location.assign:', error3);
            alert('Navigation failed. Please try clicking the link again or refresh the page.');
          }
        }
      }
    });
  });
});
