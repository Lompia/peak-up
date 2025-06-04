document.addEventListener("DOMContentLoaded", () => {
  // Mobile menu toggle
  const createMobileMenu = () => {
    if (window.innerWidth <= 767 && !document.querySelector(".mobile-menu-button")) {
      const navContainer = document.querySelector(".nav-container")
      const mainNav = document.querySelector(".main-nav")

      // Create mobile menu button
      const mobileMenuButton = document.createElement("button")
      mobileMenuButton.className = "mobile-menu-button"
      mobileMenuButton.innerHTML = `
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        `

      // Insert before the auth buttons
      navContainer.insertBefore(mobileMenuButton, document.querySelector(".auth-buttons"))

      // Add click event
      mobileMenuButton.addEventListener("click", () => {
        if (mainNav.style.display === "flex") {
          mainNav.style.display = "none"
        } else {
          mainNav.style.display = "flex"
          mainNav.style.flexDirection = "column"
          mainNav.style.position = "absolute"
          mainNav.style.top = "64px"
          mainNav.style.left = "0"
          mainNav.style.right = "0"
          mainNav.style.backgroundColor = "white"
          mainNav.style.padding = "16px"
          mainNav.style.boxShadow = "0 4px 6px rgba(0, 0, 0, 0.1)"
        }
      })
    }
  }

  // Call on load and resize
  createMobileMenu()
  window.addEventListener("resize", createMobileMenu)

  // Smooth scrolling for anchor links
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      e.preventDefault()

      const targetId = this.getAttribute("href")
      if (targetId === "#") return

      const targetElement = document.querySelector(targetId)
      if (targetElement) {
        targetElement.scrollIntoView({
          behavior: "smooth",
        })
      }
    })
  })

  // Add click event to signup button
  const signupButton = document.querySelector(".signup-button")
  if (signupButton) {
    signupButton.addEventListener("click", (e) => {
      e.preventDefault();
      console.log("Sign Up button clicked - Would navigate to: CustomerLogin/AreYou/AreYou.html");
    })
  }

  // Transform login button into dropdown
  const loginButton = document.querySelector(".login-button")
  if (loginButton) {
    // Clone the login button to preserve its exact styling and dimensions
    const clonedButton = loginButton.cloneNode(true)

    // Create dropdown container
    const dropdownContainer = document.createElement("div")
    dropdownContainer.className = "login-dropdown-container"
    dropdownContainer.style.display = "inline-block"

    // Create dropdown content
    const dropdownContent = document.createElement("div")
    dropdownContent.className = "login-dropdown-content"
    dropdownContent.style.boxSizing = "border-box"

    // Create dropdown options with original text but smaller font
    const customerOption = document.createElement("a")
    customerOption.href = "javascript:void(0)"
    customerOption.textContent = "Customer" // Keep original text
    customerOption.style.textAlign = "center" // Center the text
    customerOption.style.fontSize = "12px" // Smaller font size
    customerOption.addEventListener("click", (e) => {
      e.preventDefault();
      console.log("Customer Login clicked - Would navigate to: CustomerLogin/UserLogin/UserLogin.html");
    })

    const vendorOption = document.createElement("a")
    vendorOption.href = "javascript:void(0)"
    vendorOption.textContent = "Vendor" // Keep as is
    vendorOption.style.textAlign = "center" // Center the text
    vendorOption.style.fontSize = "12px" // Smaller font size
    vendorOption.addEventListener("click", (e) => {
      e.preventDefault();
      console.log("Vendor Login clicked - Would navigate to: vendor/vendorlogin/vendorlogin.html");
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
          <p>Login or Create an account to start ordering from our campus cafeteria!</p>
          <div class="modal-buttons">
              <a href="CustomerLogin/UserLogin/UserLogin.html" class="modal-button">Login</a>
              <a href="customerlogin/areyou/areyou.html" class="modal-button">Sign Up</a>
          </div>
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
      console.log("Order Now button clicked - Would show modal with options:");
      console.log("- Login: CustomerLogin/UserLogin/UserLogin.html");
      console.log("- Sign Up: customerlogin/areyou/areyou.html");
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

  // Add click events to modal buttons
  const modalButtons = modal.querySelectorAll('.modal-button');
  modalButtons.forEach(button => {
    button.addEventListener('click', (e) => {
      e.preventDefault();
      const href = button.getAttribute('href');
      console.log(`Modal button clicked - Would navigate to: ${href}`);
    });
  });
})
