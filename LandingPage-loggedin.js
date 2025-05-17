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
  getDoc,
  collection,
  query,
  where,
  getDocs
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
  // Initialize dropdown functionality
  const initDropdown = () => {
    const profileBtn = document.querySelector('.profile-button');
    const dropdownContent = document.querySelector('.profile-dropdown-content');
    
    if (profileBtn && dropdownContent) {
      // Toggle dropdown on button click
      profileBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdownContent.classList.toggle('show');
      });
      
      // Close dropdown when clicking outside
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.profile-dropdown-container')) {
          dropdownContent.classList.remove('show');
        }
      });
      
      // Close dropdown when clicking on a link
      dropdownContent.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
          dropdownContent.classList.remove('show');
        });
      });
    }
  };
  
  // Initialize the dropdown
  initDropdown();
  
  // Check authentication state and fetch user data
  onAuthStateChanged(auth, async (user) => {
    const profileButton = document.querySelector('.profile-button');
    const profileText = document.querySelector('.profile-text');
    
    if (user) {
      try {
        // Show loading state
        if (profileButton) {
          profileButton.classList.add('loading');
        }
        
        // Check all user collections to determine user type
        let userData = null;
        let userType = null;
        
        // Check if user is a student
        const studentRef = doc(db, "students", user.uid);
        const studentSnap = await getDoc(studentRef);
        
        if (studentSnap.exists()) {
          userData = studentSnap.data();
          userType = "student";
          // Store student data in sessionStorage
          sessionStorage.setItem('studentData', JSON.stringify(userData));
          sessionStorage.setItem('userType', userType);
        } else {
          // Check if user is faculty
          const facultyRef = doc(db, "faculty", user.uid);
          const facultySnap = await getDoc(facultyRef);
          
          if (facultySnap.exists()) {
            userData = facultySnap.data();
            userType = "faculty";
            // Store faculty data in sessionStorage
            sessionStorage.setItem('facultyData', JSON.stringify(userData));
            sessionStorage.setItem('userType', userType);
          } else {
            // Check if user is vendor
            const vendorRef = doc(db, "vendors", user.uid);
            const vendorSnap = await getDoc(vendorRef);
            
            if (vendorSnap.exists()) {
              userData = vendorSnap.data();
              userType = "vendor";
              // Store vendor data in sessionStorage
              sessionStorage.setItem('vendorData', JSON.stringify(userData));
              sessionStorage.setItem('userType', userType);
            } else {
              console.log("No user data found in any collection!");
              // Redirect to login if no data found
              window.location.href = "CustomerLogin/UserLogin/UserLogin.html";
              return;
            }
          }
        }
        
        // Update profile button with user's surname only
        if (profileText && userData.personal && userData.personal.familyName) {
          // Only show the surname
          profileText.textContent = userData.personal.familyName;
          
          // Set title attribute for full name on hover
          const fullName = userData.personal.givenName 
            ? `${userData.personal.givenName} ${userData.personal.familyName}`
            : userData.personal.familyName;
          profileText.setAttribute('title', fullName);
        }
        
        // Function to update dropdown options based on user type
        function updateProfileDropdownOptions(userType) {
          const profileButton = document.querySelector('.profile-button');
          if (!profileButton) return;

          // Create dropdown container
          const dropdownContainer = document.createElement('div');
          dropdownContainer.className = 'dropdown';
          
          // Create dropdown content
          const dropdownContent = document.createElement('div');
          dropdownContent.className = 'dropdown-content';
          
          // Add profile link
          const profileLink = document.createElement('a');
          profileLink.href = '#';
          profileLink.innerHTML = '<img src="finalassets/profile-icon.svg" alt="Profile"> View Profile';
          profileLink.addEventListener('click', (e) => {
            e.preventDefault();
            window.location.href = 'CustomerProfile/CustomerProfile.html';
          });
          dropdownContent.appendChild(profileLink);
          
          // Add orders link
          const ordersLink = document.createElement('a');
          ordersLink.href = '#';
          ordersLink.innerHTML = '<img src="finalassets/orders-icon.svg" alt="Orders"> My Orders';
          ordersLink.addEventListener('click', (e) => {
            e.preventDefault();
            window.location.href = 'OrderHistory/OrderHistory.html';
          });
          dropdownContent.appendChild(ordersLink);
          
          // Add settings link
          const settingsLink = document.createElement('a');
          settingsLink.href = '#';
          settingsLink.innerHTML = '<img src="finalassets/settings-icon.svg" alt="Settings"> Account Settings';
          settingsLink.addEventListener('click', (e) => {
            e.preventDefault();
            window.location.href = 'AccountSettings/AccountSettings.html';
          });
          dropdownContent.appendChild(settingsLink);
          
          // Insert dropdown content before the button
          dropdownContainer.appendChild(dropdownContent);
          
          // Wrap the button in the dropdown container
          profileButton.parentNode.insertBefore(dropdownContainer, profileButton);
          dropdownContainer.appendChild(profileButton);
          
          // Toggle dropdown on button click
          profileButton.addEventListener('click', (e) => {
            e.stopPropagation();
            dropdownContent.classList.toggle('show');
          });
          
          // Close dropdown when clicking outside
          document.addEventListener('click', (e) => {
            if (!dropdownContainer.contains(e.target)) {
              dropdownContent.classList.remove('show');
            }
          });
        };
        
        updateProfileDropdownOptions(userType);
        
        // Remove loading state
        if (profileButton) {
          profileButton.classList.remove('loading');
        }
        
      } catch (error) {
        console.error("Error fetching user data:", error);
        // Remove loading state on error
        if (profileButton) {
          profileButton.classList.remove('loading');
        }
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
  const signoutBtn = document.querySelector('.signout-button');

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
        await signOut(auth);
        // Clear any stored data
        sessionStorage.clear();
        localStorage.clear();
        window.location.href = 'CustomerLogin/UserLogin/UserLogin.html';
      } catch (error) {
        console.error('Error signing out:', error);
      }
    });
  }

  // Close modal when clicking outside
  if (signoutModal) {
    window.addEventListener('click', (e) => {
      if (e.target === signoutModal) {
        signoutModal.style.display = 'none';
      }
    });
  }

  // Transform profile button into dropdown
  const profileButton = document.querySelector(".profile-button");
  if (profileButton) {
    const dropdownContainer = document.createElement("div");
    dropdownContainer.className = "profile-dropdown-container";
    dropdownContainer.style.position = "relative";
    dropdownContainer.style.display = "inline-block";

    // Create dropdown content
    const dropdownContent = document.createElement("div");
    dropdownContent.className = "profile-dropdown-content";
    dropdownContent.style.display = "none";
    dropdownContent.style.position = "absolute";
    dropdownContent.style.backgroundColor = "#fff";
    dropdownContent.style.minWidth = "200px";
    dropdownContent.style.boxShadow = "0 2px 5px rgba(0,0,0,0.2)";
    dropdownContent.style.zIndex = "1000";
    dropdownContent.style.borderRadius = "8px";
    dropdownContent.style.top = "calc(100% + 5px)";
    dropdownContent.style.right = "0";
    
    // Function to update dropdown options based on user type
    window.updateProfileDropdownOptions = function(userType) {
      // Clear existing options
      dropdownContent.innerHTML = '';
      
      // Create dropdown options based on user type
      let options;
      
      switch(userType) {
        case "faculty":
          options = [
            { text: "View Profile", href: "Faculty/FacultyProfile/FacultyProfile.html" },
            { text: "My Orders", href: "OrderHistory.html" },
            { text: "Account Settings", href: "Faculty/FacultyEdit/FacultyEdit.html" }
          ];
          break;
        case "vendor":
          options = [
            { text: "View Profile", href: "Vendor/VendorProfile/VendorProfile.html" },
            { text: "Manage Store", href: "Vendor/ManageStore/ManageStore.html" },
            { text: "Account Settings", href: "Vendor/VendorEdit/VendorEdit.html" }
          ];
          break;
        case "student":
        default:
          options = [
            { text: "View Profile", href: "Student/StudentProfile/StudentProfile.html" },
            { text: "My Orders", href: "OrderHistory.html" },
            { text: "Account Settings", href: "Student/StudentEdit/StudentEdit.html" }
          ];
      }
      
      options.forEach(option => {
        const link = document.createElement("a");
        link.href = option.href;
        link.textContent = option.text;
        link.style.padding = "12px 16px";
        link.style.display = "block";
        link.style.textDecoration = "none";
        link.style.color = "#333";
        link.style.transition = "background-color 0.2s";
        
        link.addEventListener("mouseover", () => {
          link.style.backgroundColor = "#f5f5f5";
        });
        
        link.addEventListener("mouseout", () => {
          link.style.backgroundColor = "transparent";
        });
        
        dropdownContent.appendChild(link);
      });
    };

    // Add dropdown to the DOM
    dropdownContainer.appendChild(dropdownContent);
    profileButton.parentNode.replaceChild(dropdownContainer, profileButton);
    dropdownContainer.appendChild(profileButton);
    
    // Initialize dropdown options with default (will be updated when user type is determined)
    updateProfileDropdownOptions("student");
    
    // Toggle dropdown on profile button click
    profileButton.addEventListener("click", (e) => {
      e.stopPropagation();
      const isDisplayed = dropdownContent.style.display === "block";
      dropdownContent.style.display = isDisplayed ? "none" : "block";
    });
    
    // Close dropdown when clicking outside
    document.addEventListener("click", () => {
      dropdownContent.style.display = "none";
    });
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
});
