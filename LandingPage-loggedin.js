// Import Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
  getAuth, 
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { 
  getFirestore,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.firebasestorage.app",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

document.addEventListener("DOMContentLoaded", () => {
  // Check authentication state and fetch student data
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      try {
        // Get student data from Firestore
        const studentRef = doc(db, "students", user.uid);
        const studentSnap = await getDoc(studentRef);

        if (studentSnap.exists()) {
          const studentData = studentSnap.data();
          
          // Update profile button with student name if available
          const profileButtonText = document.querySelector(".profile-button span");
          if (profileButtonText && studentData.name) {
            profileButtonText.textContent = studentData.name;
          }

          // Store student data in sessionStorage for other pages
          sessionStorage.setItem('studentData', JSON.stringify(studentData));
        } else {
          console.log("No student data found!");
        }
      } catch (error) {
        console.error("Error fetching student data:", error);
      }
    } else {
      // If not authenticated, redirect to login page
      window.location.href = "CustomerLogin/UserLogin/UserLogin.html";
    }
  });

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

  // Get modal elements
  const signoutModal = document.getElementById('signout-modal');
  const cancelSignoutBtn = document.getElementById('cancel-signout');
  const confirmSignoutBtn = document.getElementById('confirm-signout');
  const signoutBtn = document.querySelector('.sign-out-button');

  // Show modal when sign out button is clicked
  signoutBtn.addEventListener('click', (e) => {
    e.preventDefault();
    signoutModal.style.display = 'flex';
  });

  // Hide modal when cancel is clicked
  cancelSignoutBtn.addEventListener('click', () => {
    signoutModal.style.display = 'none';
  });

  // Handle sign out when confirm is clicked
  confirmSignoutBtn.addEventListener('click', async () => {
    try {
      await signOut(auth);
      window.location.href = 'CustomerLogin/UserLogin/UserLogin.html';
    } catch (error) {
      console.error('Error signing out:', error);
    }
  });

  // Close modal when clicking outside
  window.addEventListener('click', (e) => {
    if (e.target === signoutModal) {
      signoutModal.style.display = 'none';
    }
  });

  // Transform profile button into dropdown
  const profileButton = document.querySelector(".profile-button")
  if (profileButton) {
    // Clone the profile button to preserve its exact styling and dimensions
    const clonedButton = profileButton.cloneNode(true)

    // Create dropdown container
    const dropdownContainer = document.createElement("div")
    dropdownContainer.className = "profile-dropdown-container"
    dropdownContainer.style.display = "inline-block"

    // Create dropdown content
    const dropdownContent = document.createElement("div")
    dropdownContent.className = "profile-dropdown-content"
    dropdownContent.style.boxSizing = "border-box"

    // Create dropdown options
    const viewProfileOption = document.createElement("a")
    viewProfileOption.href = "javascript:void(0)"
    viewProfileOption.textContent = "View Profile"
    viewProfileOption.addEventListener("click", () => {
      window.location.href = "student/studentprofile/studentprofile.html"
    })

    const ordersOption = document.createElement("a")
    ordersOption.href = "javascript:void(0)"
    ordersOption.textContent = "My Orders"
    ordersOption.addEventListener("click", () => {
      window.location.href = "OrderHistory.html"
    })

    const accountOption = document.createElement("a")
    accountOption.href = "javascript:void(0)"
    accountOption.textContent = "Account Settings"
    accountOption.addEventListener("click", () => {
      window.location.href = "student/studentedit/studentedit.html"
    })

    // Add options to dropdown content
    dropdownContent.appendChild(viewProfileOption)
    dropdownContent.appendChild(ordersOption)
    dropdownContent.appendChild(accountOption)

    // Add cloned button and content to container
    dropdownContainer.appendChild(clonedButton)
    dropdownContainer.appendChild(dropdownContent)

    // Replace original profile button with dropdown
    profileButton.parentNode.replaceChild(dropdownContainer, profileButton)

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

  if (orderNowBtn) {
    orderNowBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = 'MenuList.html';
    });
  }

  if (learnMoreBtn) {
    learnMoreBtn.addEventListener('click', (e) => {
      e.preventDefault();
      document.querySelector('.how-it-works').scrollIntoView({ behavior: 'smooth' });
    });
  }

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
        window.location.href = 'MenuList.html';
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
