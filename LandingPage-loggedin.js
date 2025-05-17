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

// Function to get user data based on account type
async function getUserData(user, collectionName) {
  try {
    const userRef = doc(db, collectionName, user.uid);
    const userSnap = await getDoc(userRef);
    
    if (userSnap.exists()) {
      return { 
        data: userSnap.data(),
        type: collectionName
      };
    }
    return null;
  } catch (error) {
    console.error(`Error fetching ${collectionName} data:`, error);
    return null;
  }
}

// Function to get vendor data by email (since vendors are stored differently)
async function getVendorDataByEmail(email) {
  try {
    const vendorsRef = collection(db, 'vendors');
    const q = query(vendorsRef, where('account.email', '==', email));
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const vendorData = { 
        id: querySnapshot.docs[0].id, 
        ...querySnapshot.docs[0].data(),
        // Add any additional vendor-specific data processing here
        displayName: querySnapshot.docs[0].data().store?.name || 'Vendor',
        photoURL: querySnapshot.docs[0].data().store?.logo || 'finalassets/user-profile.png'
      };
      
      return {
        data: vendorData,
        type: 'vendors',
        displayName: vendorData.store?.name || 'Vendor',
        photoURL: vendorData.store?.logo || 'finalassets/user-profile.png'
      };
    }
    return null;
  } catch (error) {
    console.error('Error fetching vendor data:', error);
    return null;
  }
}

// Function to handle profile button click based on user type
function setupProfileButton(userType) {
  const profileButton = document.querySelector('.profile-button');
  if (!profileButton) return;
  
  // Remove any existing click handlers to prevent duplicates
  const newButton = profileButton.cloneNode(true);
  profileButton.parentNode.replaceChild(newButton, profileButton);
  
  newButton.onclick = (e) => {
    e.preventDefault();
    if (userType === 'vendors') {
      window.location.href = 'Vendor/VendorProfile/VendorProfile.html';
    } else if (userType === 'students') {
      window.location.href = 'Student/StudentProfile/StudentProfile.html';
    } else if (userType === 'faculty') {
      window.location.href = 'Faculty/FacultyProfile/FacultyProfile.html';
    }
  };
  
  return newButton;
}

document.addEventListener("DOMContentLoaded", () => {
  // Check authentication state and fetch user data
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      const profileButton = document.querySelector(".profile-button");
      const profileButtonText = document.querySelector(".profile-button span");
      
      try {
        // Show loading spinner
        if (profileButton) {
          profileButton.classList.add('loading');
        }
        
        // Try to get user data from different collections
        let userData = null;
        let userType = '';
        
        // Check in students collection
        userData = await getUserData(user, 'students');
        
        // If not found in students, check faculty
        if (!userData) {
          userData = await getUserData(user, 'faculty');
        }
        
        // If still not found, check vendors by email
        if (!userData) {
          userData = await getVendorDataByEmail(user.email);
        }
        
        if (userData) {
          // Update profile button with user's name
          if (profileButtonText) {
            let displayName = 'Profile';
            
            if (userData.type === 'vendors') {
              // For vendors, use store name if available
              displayName = userData.data.store?.name || 'Vendor';
            } else if (userData.data.personal) {
              // For students/faculty, use personal name
              displayName = `${userData.data.personal.givenName || ''} ${userData.data.personal.familyName || ''}`.trim();
            }
            
            profileButtonText.textContent = displayName || 'Profile';
          }
          
          // Store user data in sessionStorage for other pages
          const userDataToStore = {
            ...userData.data,
            userType: userData.type,
            uid: user.uid,
            displayName: userData.type === 'vendors' ? 
              (userData.data.store?.name || 'Vendor') :
              `${userData.data.personal?.givenName || ''} ${userData.data.personal?.familyName || ''}`.trim()
          };
          
          sessionStorage.setItem('userData', JSON.stringify(userDataToStore));
          
          // Set up profile button click handler based on user type
          const profileButton = document.querySelector('.profile-button');
          if (profileButton) {
            profileButton.onclick = (e) => {
              e.preventDefault();
              if (userData.type === 'vendors') {
                window.location.href = 'Vendor/VendorProfile/VendorProfile.html';
              } else if (userData.type === 'students') {
                window.location.href = 'Student/StudentProfile/StudentProfile.html';
              } else if (userData.type === 'faculty') {
                window.location.href = 'Faculty/FacultyProfile/FacultyProfile.html';
              }
            };
          }
          
          // Update profile picture if available
          const profileIcon = document.querySelector('.profile-icon');
          if (profileIcon) {
            if (userData.type === 'vendors' && userData.data.store?.logo) {
              profileIcon.src = userData.data.store.logo;
            } else if (userData.data.photoURL) {
              profileIcon.src = userData.data.photoURL;
            }
          }
        } else {
          console.log("No user data found in any collection!");
          if (profileButtonText) {
            profileButtonText.textContent = 'Profile';
          }
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
        if (profileButtonText) {
          profileButtonText.textContent = 'Profile';
        }
      } finally {
        // Hide loading spinner regardless of success or failure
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

    // Create dropdown options
    const options = [
      { text: "View Profile", href: "Student/StudentProfile/StudentProfile.html" },
      { text: "My Orders", href: "OrderHistory.html" },
      { text: "Account Settings", href: "Student/StudentEdit/StudentEdit.html" }
    ];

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

    // Wrap the profile button in the dropdown container
    profileButton.parentNode.insertBefore(dropdownContainer, profileButton);
    dropdownContainer.appendChild(profileButton);
    dropdownContainer.appendChild(dropdownContent);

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
})
