document.addEventListener('DOMContentLoaded', () => {
  // Mobile menu toggle
  const createMobileMenu = () => {
    if (window.innerWidth <= 767 && !document.querySelector('.mobile-menu-button')) {
      const navContainer = document.querySelector('.nav-container');
      const mainNav = document.querySelector('.main-nav');
      const authButtons = document.querySelector('.auth-buttons');

      // Create mobile menu button
      const mobileMenuButton = document.createElement('button');
      mobileMenuButton.className = 'mobile-menu-button';
      mobileMenuButton.setAttribute('aria-label', 'Toggle menu');
      mobileMenuButton.innerHTML = `
        <span class="menu-icon"></span>
        <span class="menu-icon"></span>
        <span class="menu-icon"></span>
      `;

      // Create mobile menu container
      const mobileMenu = document.createElement('div');
      mobileMenu.className = 'mobile-menu';
      
      // Clone navigation and auth buttons for mobile
      const mobileNav = mainNav.cloneNode(true);
      const mobileAuth = authButtons.cloneNode(true);
      
      // Add to mobile menu
      mobileMenu.appendChild(mobileNav);
      mobileMenu.appendChild(mobileAuth);
      
      // Insert mobile elements
      navContainer.appendChild(mobileMenuButton);
      document.body.appendChild(mobileMenu);

      // Toggle mobile menu
      mobileMenuButton.addEventListener('click', (e) => {
        e.stopPropagation();
        mobileMenuButton.classList.toggle('active');
        mobileMenu.classList.toggle('active');
        document.body.classList.toggle('menu-open');
      });

      // Close menu when clicking outside
      document.addEventListener('click', (e) => {
        if (!mobileMenu.contains(e.target) && !mobileMenuButton.contains(e.target)) {
          mobileMenuButton.classList.remove('active');
          mobileMenu.classList.remove('active');
          document.body.classList.remove('menu-open');
        }
      });
    }
  };


  // Call on load and resize
  createMobileMenu();
  window.addEventListener('resize', createMobileMenu);

  // Smooth scrolling for anchor links with offset for fixed header
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      e.preventDefault();
      
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      
      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        const headerHeight = document.querySelector('.header').offsetHeight;
        const targetPosition = targetElement.getBoundingClientRect().top + window.pageYOffset - headerHeight - 20;
        
        window.scrollTo({
          top: targetPosition,
          behavior: 'smooth'
        });

        // Close mobile menu if open
        const mobileMenu = document.querySelector('.mobile-menu');
        const mobileButton = document.querySelector('.mobile-menu-button');
        if (mobileMenu && mobileMenu.classList.contains('active')) {
          mobileMenu.classList.remove('active');
          mobileButton.classList.remove('active');
          document.body.classList.remove('menu-open');
        }
      }
    });
  });

  // Add click event to signup button
  const signupButton = document.querySelector('.signup-button');
  if (signupButton) {
    signupButton.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = 'CustomerLogin/AreYou/AreYou.html';
    });
  }

  // Add animation on scroll for features and steps
  const animateOnScroll = () => {
    const elements = document.querySelectorAll('.feature-card, .step');
    
    elements.forEach(element => {
      const elementPosition = element.getBoundingClientRect().top;
      const screenPosition = window.innerHeight / 1.3;
      
      if (elementPosition < screenPosition) {
        element.style.opacity = '1';
        element.style.transform = 'translateY(0)';
      }
    });
  };

  // Set initial state for animation
  document.querySelectorAll('.feature-card, .step').forEach(element => {
    element.style.opacity = '0';
    element.style.transform = 'translateY(20px)';
    element.style.transition = 'opacity 0.6s ease-out, transform 0.6s ease-out';
  });

  // Run animation on load and scroll
  window.addEventListener('load', () => {
    animateOnScroll();
    
    // Add loaded class to body for animations
    setTimeout(() => {
      document.body.classList.add('loaded');
    }, 100);
  });
  
  window.addEventListener('scroll', animateOnScroll);

  // Add hover effect to food items
  const foodItems = document.querySelectorAll('.food-item');
  foodItems.forEach(item => {
    item.addEventListener('mouseenter', () => {
      item.style.transform = 'translateY(-10px)';
      item.style.boxShadow = '0 10px 25px rgba(0, 0, 0, 0.15)';
    });
    
    item.addEventListener('mouseleave', () => {
      item.style.transform = 'translateY(0)';
      item.style.boxShadow = '0 5px 15px rgba(0, 0, 0, 0.1)';
    });
  });

  // Add animation to main food image
  const mainFoodImage = document.querySelector('.main-food-img');
  if (mainFoodImage) {
    setInterval(() => {
      mainFoodImage.style.animation = 'none';
      void mainFoodImage.offsetWidth; // Trigger reflow
      mainFoodImage.style.animation = 'float 4s ease-in-out infinite';
    }, 4000);
  }

  // Add scroll-based header effect
  const header = document.querySelector('.header');
  let lastScroll = 0;
  
  window.addEventListener('scroll', () => {
    const currentScroll = window.pageYOffset;
    
    if (currentScroll <= 0) {
      header.classList.remove('scroll-up');
      return;
    }
    
    if (currentScroll > lastScroll && !header.classList.contains('scroll-down')) {
      // Scroll down
      header.classList.remove('scroll-up');
      header.classList.add('scroll-down');
    } else if (currentScroll < lastScroll && header.classList.contains('scroll-down')) {
      // Scroll up
      header.classList.remove('scroll-down');
      header.classList.add('scroll-up');
    }
    
    lastScroll = currentScroll;
  });

  // Initialize AOS (Animate On Scroll)
  if (typeof AOS !== 'undefined') {
    AOS.init({
      duration: 800,
      easing: 'ease-in-out',
      once: true,
      mirror: false
    });
  }

  // Transform login button into dropdown
  const loginButton = document.querySelector('.login-button');
  if (loginButton) {
    // Clone the login button to preserve its exact styling and dimensions
    const clonedButton = loginButton.cloneNode(true);

    // Create dropdown container
    const dropdownContainer = document.createElement('div');
    dropdownContainer.className = 'login-dropdown-container';
    dropdownContainer.style.display = 'inline-block';

    // Create dropdown content
    const dropdownContent = document.createElement('div');
    dropdownContent.className = 'login-dropdown-content';
    dropdownContent.style.boxSizing = 'border-box';

    // Create dropdown options with original text but smaller font
    const customerOption = document.createElement('a');
    customerOption.href = 'javascript:void(0)';
    customerOption.textContent = 'Customer';
    customerOption.style.textAlign = 'center';
    customerOption.style.fontSize = '12px';
    customerOption.addEventListener('click', () => {
      window.location.href = 'CustomerLogin/UserLogin/UserLogin.html';
    });

    const vendorOption = document.createElement('a');
    vendorOption.href = 'javascript:void(0)';
    vendorOption.textContent = 'Vendor';
    vendorOption.style.textAlign = 'center';
    vendorOption.style.fontSize = '12px';
    vendorOption.addEventListener('click', () => {
      window.location.href = "vendor/vendorlogin/vendorlogin.html"
    })

    // Add options to dropdown content
    dropdownContent.appendChild(customerOption)
    dropdownContent.appendChild(vendorOption)

    // Add cloned button and content to container
    dropdownContainer.appendChild(clonedButton)
    dropdownContainer.appendChild(dropdownContent)

    // Replace original login button with dropdown
    loginButton.parentNode.replaceChild(dropdownContainer, loginButton)

    // Toggle dropdown on click
    clonedButton.addEventListener("click", (e) => {
      e.stopPropagation()
      const isDisplayed = dropdownContent.style.display === "block"
      dropdownContent.style.display = isDisplayed ? "none" : "block"
    })

    // Close dropdown when clicking outside
    document.addEventListener("click", () => {
      dropdownContent.style.display = "none"
    })

    // Ensure the dropdown width matches exactly after everything is rendered
    setTimeout(() => {
      const buttonRect = clonedButton.getBoundingClientRect()
      dropdownContent.style.width = buttonRect.width + "px"
    }, 0)
  }

  // Navigation links
  const aboutUsLinks = document.querySelectorAll('a[href="#"]');
  const orderNowBtn = document.querySelector('.primary-button');
  const learnMoreBtn = document.querySelector('.secondary-button');

  // Create modal
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `
      <div class="modal-content">
          <span class="close-button">&times;</span>
          <h2>Sign Up Now</h2>
          <p>Create an account to start ordering from our campus cafeteria!</p>
          <a href="customerlogin/areyou/areyou.html" class="modal-button">Sign Up</a>
      </div>
  `;
  document.body.appendChild(modal);

  // Get the close button
  const closeButton = modal.querySelector('.close-button');

  // Function to show modal
  const showModal = () => {
      modal.style.display = 'flex';
  };

  // Function to hide modal
  const hideModal = () => {
      modal.style.display = 'none';
  };

  // Event Listeners
  aboutUsLinks.forEach(link => {
      link.addEventListener('click', (e) => {
          e.preventDefault();
          const href = link.textContent.toLowerCase();
          if (href.includes('about')) {
              window.location.href = '#about-peak-up';
              document.querySelector('.about-peak-up').scrollIntoView({ behavior: 'smooth' });
          } else if (href.includes('contact')) {
              window.location.href = '#footer';
              document.querySelector('.footer').scrollIntoView({ behavior: 'smooth' });
          }
      });
  });

  orderNowBtn.addEventListener('click', (e) => {
      e.preventDefault();
      showModal();
  });

  learnMoreBtn.addEventListener('click', (e) => {
      e.preventDefault();
      document.querySelector('.how-it-works').scrollIntoView({ behavior: 'smooth' });
  });

  // Close modal when clicking the close button
  closeButton.addEventListener('click', hideModal);

  // Close modal when clicking outside
  window.addEventListener('click', (e) => {
      if (e.target === modal) {
          hideModal();
      }
  });

  // Footer links functionality
  const footerLinks = document.querySelectorAll('.footer-column a');
  footerLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const linkText = link.textContent.toLowerCase();
      
      if (linkText === 'contact us') {
        e.preventDefault();
        document.querySelector('.footer').scrollIntoView({ behavior: 'smooth' });
      } else if (linkText === 'our menu') {
        e.preventDefault();
        showModal();
      } else if (linkText === 'about us') {
        e.preventDefault();
        document.querySelector('.about-peak-up').scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  // Dish Animation
  const mainFoodImg = document.querySelector('.main-food-img');
  const smallDishes = document.querySelectorAll('.food-row .food-img');
  const dishImages = Array.from(smallDishes).map(img => img.src);
  let currentIndex = 0;

  function rotateDishes() {
    currentIndex = (currentIndex + 1) % dishImages.length;
    
    // Fade out
    mainFoodImg.style.opacity = '0';
    
    setTimeout(() => {
      // Change image
      mainFoodImg.src = dishImages[currentIndex];
      // Fade in
      mainFoodImg.style.opacity = '1';
    }, 300);
  }

  // Add transition style to main food image
  mainFoodImg.style.transition = 'opacity 0.3s ease-in-out';

  // Start the rotation
  setInterval(rotateDishes, 3000);
})
