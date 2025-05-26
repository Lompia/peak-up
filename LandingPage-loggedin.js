// Import Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js"

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.firebasestorage.app",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a",
}

// Initialize Firebase
const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = getFirestore(app)

// User type constants
const USER_TYPES = {
  STUDENT: "student",
  FACULTY: "faculty",
  VENDOR: "vendor",
}

// Profile paths for different user types
const PROFILE_PATHS = {
  [USER_TYPES.STUDENT]: {
    profile: "Student/StudentProfile/StudentProfile.html",
    orders: "Student/StudentOrder/StudentOrder.html",
    settings: "Student/StudentProfile/AccountSettings.html",
  },
  [USER_TYPES.FACULTY]: {
    profile: "Faculty/FacultyProfile/FacultyProfile.html",
    orders: "Faculty/FacultyOrder/FacultyOrder.html",
    settings: "Faculty/FacultyProfile/AccountSettingsFaculty.html", // Updated path for faculty account settings
  },
  [USER_TYPES.VENDOR]: {
    profile: "Vendor/VendorProfile/VendorProfile.html",
    orders: "Vendor/VendorOrder/VendorOrder.html",
    settings: "Vendor/VendorEdit/VendorEdit.html",
  },
}

// Create a loading spinner element
function createSpinner() {
  const spinner = document.createElement('div');
  spinner.className = 'auth-spinner';
  spinner.innerHTML = `
    <div class="spinner-border" role="status" style="width: 1rem; height: 1rem; border-width: 0.15em;">
      <span class="visually-hidden">Loading...</span>
    </div>
  `;
  return spinner;
}

// Show loading spinner in profile button
function showProfileSpinner() {
  const profileButton = document.querySelector('.profile-button');
  if (profileButton) {
    // Create and add spinner if it doesn't exist
    if (!profileButton.querySelector('.auth-spinner')) {
      const spinner = createSpinner();
      profileButton.appendChild(spinner);
    }
  }
}

// Hide loading spinner in profile button
function hideProfileSpinner() {
  const spinner = document.querySelector('.profile-button .auth-spinner');
  if (spinner) {
    spinner.remove();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  // Show loading spinner immediately when page loads
  showProfileSpinner();
  
  // Check authentication state and determine user type
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      try {
        // Determine user type by checking different collections
        const userType = await determineUserType(user.uid)
        console.log("Detected user type:", userType)

        // Log data structure to help debug
        if (userType) {
          await logUserDataStructure(user.uid, userType)
        }

        if (userType) {
          // Store user type in session storage for other pages
          sessionStorage.setItem("userType", userType)

          // Fetch user data based on user type
          const userData = await fetchUserData(user.uid, userType)

          if (userData) {
            console.log(`${userType} data loaded:`, userData)

            // Update profile button with user name
            updateProfileButton(userData, userType)
            
            // Hide loading spinner after data is loaded
            hideProfileSpinner()

            // Store user data in sessionStorage for other pages
            sessionStorage.setItem(`${userType}Data`, JSON.stringify(userData))

            // Set up profile dropdown with correct paths
            setupProfileDropdown(userType)
          } else {
            console.log(`No ${userType} data found!`)
          }
        } else {
          console.log("User type could not be determined!")
          // Redirect to login as fallback
          window.location.href = "CustomerLogin/UserLogin/UserLogin.html"
        }
      } catch (error) {
        console.error("Error fetching user data:", error)
      }
    } else {
      // If not authenticated, redirect to login page
      window.location.href = "CustomerLogin/UserLogin/UserLogin.html"
    }
  })

  // Determine user type by checking collections
  async function determineUserType(uid) {
    try {
      console.log("Determining user type for UID:", uid)

      // Check faculty collection first (changed order to prioritize faculty)
      const facultyRef = doc(db, "faculty", uid)
      const facultySnap = await getDoc(facultyRef)
      console.log("Faculty check result:", facultySnap.exists())
      if (facultySnap.exists()) {
        return USER_TYPES.FACULTY
      }

      // Check student collection
      const studentRef = doc(db, "students", uid)
      const studentSnap = await getDoc(studentRef)
      console.log("Student check result:", studentSnap.exists())
      if (studentSnap.exists()) {
        return USER_TYPES.STUDENT
      }

      // Check vendor collection
      const vendorRef = doc(db, "vendors", uid)
      const vendorSnap = await getDoc(vendorRef)
      console.log("Vendor check result:", vendorSnap.exists())
      if (vendorSnap.exists()) {
        return USER_TYPES.VENDOR
      }

      // No matching user type found
      return null
    } catch (error) {
      console.error("Error determining user type:", error)
      return null
    }
  }

  // Fetch user data based on user type
  async function fetchUserData(uid, userType) {
    try {
      console.log(`Fetching ${userType} data for UID:`, uid)

      // Handle collection name correctly (faculty doesn't need 's' at the end)
      const collectionName = userType === USER_TYPES.FACULTY ? "faculty" : `${userType}s`
      const userRef = doc(db, collectionName, uid)
      const userSnap = await getDoc(userRef)

      if (userSnap.exists()) {
        const userData = userSnap.data()

        // Normalize data structure for all user types
        if (!userData.personal) {
          userData.personal = {}

          // Copy name fields to personal object for consistency
          if (userData.givenName) userData.personal.givenName = userData.givenName
          if (userData.familyName) userData.personal.familyName = userData.familyName
          if (userData.name) userData.personal.name = userData.name

          // Also handle firstName/lastName fields for backward compatibility
          if (userData.firstName) userData.personal.firstName = userData.firstName
          if (userData.lastName) userData.personal.lastName = userData.lastName
        }

        return userData
      }
      return null
    } catch (error) {
      console.error(`Error fetching ${userType} data:`, error)
      return null
    }
  }

  // Log user data structure to help debug
  async function logUserDataStructure(uid, userType) {
    try {
      // Handle collection name correctly
      const collectionName = userType === USER_TYPES.FACULTY ? "faculty" : `${userType}s`
      const userRef = doc(db, collectionName, uid)
      const userSnap = await getDoc(userRef)

      if (userSnap.exists()) {
        const data = userSnap.data()
        console.log(`${userType} data structure:`, JSON.stringify(data, null, 2))

        // Log all possible name fields to help identify the correct one
        console.log("Possible name fields:")
        console.log("- name:", data.name)
        console.log("- firstName:", data.firstName)
        console.log("- lastName:", data.lastName)
        console.log("- givenName:", data.givenName)
        console.log("- familyName:", data.familyName)
        console.log("- personal.name:", data.personal?.name)
        console.log("- personal.firstName:", data.personal?.firstName)
        console.log("- personal.lastName:", data.personal?.lastName)
        console.log("- personal.givenName:", data.personal?.givenName)
        console.log("- personal.familyName:", data.personal?.familyName)
      }
    } catch (error) {
      console.error(`Error logging ${userType} data structure:`, error)
    }
  }

  // Get first name from user data with consistent field handling
  function getFirstName(userData) {
    // Check all possible first name fields in order of preference
    return (
      userData.personal?.givenName ||
      userData.givenName ||
      userData.personal?.firstName ||
      userData.firstName ||
      (userData.personal?.name ? userData.personal.name.split(" ")[0] : null) ||
      (userData.name ? userData.name.split(" ")[0] : null) ||
      null
    )
  }

  // Update profile button with user name
  function updateProfileButton(userData, userType) {
    const profileButtonText = document.querySelector(".profile-button span")
    if (profileButtonText) {
      // Get first name using the common function
      let firstName = getFirstName(userData)

      // If no name was found, use a default based on user type
      if (!firstName) {
        if (userType === USER_TYPES.FACULTY) {
          firstName = "Faculty"
        } else if (userType === USER_TYPES.STUDENT) {
          firstName = "Student"
        } else if (userType === USER_TYPES.VENDOR) {
          // For vendors, try business name first
          firstName = userData.businessName || "Vendor"
        }
      }

      console.log("Setting profile button text to:", firstName)
      profileButtonText.textContent = firstName
    }
  }

  // Set up profile dropdown with correct paths
  function setupProfileDropdown(userType) {
    const profileButton = document.querySelector(".profile-button")
    if (!profileButton) return

    // Clear existing dropdown if any
    const existingDropdown = document.querySelector(".profile-dropdown-content")
    if (existingDropdown) {
      existingDropdown.innerHTML = ""
    }

    // Get paths for the user type
    const paths = PROFILE_PATHS[userType]
    console.log(`Setting up dropdown for ${userType} with paths:`, paths)

    // Create dropdown options
    const options = [
      { text: "View Profile", href: paths.profile },
      { text: "My Orders", href: paths.orders },
      // Account Settings option removed as requested
    ]

    // Create or get dropdown content
    let dropdownContent = existingDropdown
    if (!dropdownContent) {
      // Create dropdown container if it doesn't exist
      const dropdownContainer = document.createElement("div")
      dropdownContainer.className = "profile-dropdown-container"
      dropdownContainer.style.position = "relative"
      dropdownContainer.style.display = "inline-block"

      // Create dropdown content
      dropdownContent = document.createElement("div")
      dropdownContent.className = "profile-dropdown-content"
      dropdownContent.style.display = "none"
      dropdownContent.style.position = "absolute"
      dropdownContent.style.backgroundColor = "#fff"
      dropdownContent.style.minWidth = "200px"
      dropdownContent.style.boxShadow = "0 2px 5px rgba(0,0,0,0.2)"
      dropdownContent.style.zIndex = "1000"
      dropdownContent.style.borderRadius = "8px"
      dropdownContent.style.top = "calc(100% + 5px)"
      dropdownContent.style.right = "0"

      // Wrap the profile button in the dropdown container
      profileButton.parentNode.insertBefore(dropdownContainer, profileButton)
      dropdownContainer.appendChild(profileButton)
      dropdownContainer.appendChild(dropdownContent)

      // Toggle dropdown on profile button click
      profileButton.addEventListener("click", (e) => {
        e.stopPropagation()
        const isDisplayed = dropdownContent.style.display === "block"
        dropdownContent.style.display = isDisplayed ? "none" : "block"
      })

      // Close dropdown when clicking outside
      document.addEventListener("click", () => {
        dropdownContent.style.display = "none"
      })
    }

    // Add options to dropdown
    options.forEach((option) => {
      const link = document.createElement("a")
      link.href = option.href
      link.textContent = option.text
      link.style.padding = "12px 16px"
      link.style.display = "block"
      link.style.textDecoration = "none"
      link.style.color = "#333"
      link.style.transition = "background-color 0.2s"

      // Account Settings option has been removed

      link.addEventListener("mouseover", () => {
        link.style.backgroundColor = "#f5f5f5"
      })

      link.addEventListener("mouseout", () => {
        link.style.backgroundColor = "transparent"
      })

      dropdownContent.appendChild(link)
    })
  }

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
  const signoutModal = document.getElementById("signout-modal")
  const cancelSignoutBtn = document.getElementById("cancel-signout")
  const confirmSignoutBtn = document.getElementById("confirm-signout")
  const signoutBtn = document.querySelector(".signout-button")

  // Show modal when sign out button is clicked
  if (signoutBtn) {
    signoutBtn.addEventListener("click", (e) => {
      e.preventDefault()
      signoutModal.style.display = "flex"
    })
  }

  // Hide modal when cancel is clicked
  if (cancelSignoutBtn) {
    cancelSignoutBtn.addEventListener("click", () => {
      signoutModal.style.display = "none"
    })
  }

  // Handle sign out when confirm is clicked
  if (confirmSignoutBtn) {
    confirmSignoutBtn.addEventListener("click", async () => {
      try {
        await signOut(auth)
        // Clear any stored data
        sessionStorage.clear()
        localStorage.clear()
        window.location.href = "CustomerLogin/UserLogin/UserLogin.html"
      } catch (error) {
        console.error("Error signing out:", error)
      }
    })
  }

  // Close modal when clicking outside
  if (signoutModal) {
    window.addEventListener("click", (e) => {
      if (e.target === signoutModal) {
        signoutModal.style.display = "none"
      }
    })
  }

  // Navigation links
  const aboutUsLinks = document.querySelectorAll('a[href="#"]')
  const orderNowBtn = document.querySelector(".primary-button")
  const learnMoreBtn = document.querySelector(".secondary-button")

  // Event Listeners
  aboutUsLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault()
      const href = link.textContent.toLowerCase()
      if (href.includes("about")) {
        window.location.href = "#about-peak-up"
        document.querySelector(".about-peak-up").scrollIntoView({ behavior: "smooth" })
      } else if (href.includes("contact")) {
        window.location.href = "#footer"
        document.querySelector(".footer").scrollIntoView({ behavior: "smooth" })
      }
    })
  })

  if (orderNowBtn) {
    orderNowBtn.addEventListener("click", (e) => {
      e.preventDefault()
      window.location.href = "MenuList.html"
    })
  }

  if (learnMoreBtn) {
    learnMoreBtn.addEventListener("click", (e) => {
      e.preventDefault()
      document.querySelector(".how-it-works").scrollIntoView({ behavior: "smooth" })
    })
  }

  // Footer links functionality
  const footerLinks = document.querySelectorAll(".footer-column a")
  footerLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      const linkText = link.textContent.toLowerCase()

      if (linkText === "contact us") {
        e.preventDefault()
        document.querySelector(".footer").scrollIntoView({ behavior: "smooth" })
      } else if (linkText === "our menu") {
        e.preventDefault()
        window.location.href = "MenuList.html"
      } else if (linkText === "about us") {
        e.preventDefault()
        document.querySelector(".about-peak-up").scrollIntoView({ behavior: "smooth" })
      }
    })
  })

  // Dish Animation
  const mainFoodImg = document.querySelector(".main-food-img")
  const smallDishes = document.querySelectorAll(".food-row .food-img")
  const dishImages = Array.from(smallDishes).map((img) => img.src)
  let currentIndex = 0

  function rotateDishes() {
    currentIndex = (currentIndex + 1) % dishImages.length

    // Fade out
    mainFoodImg.style.opacity = "0"

    setTimeout(() => {
      // Change image
      mainFoodImg.src = dishImages[currentIndex]
      // Fade in
      mainFoodImg.style.opacity = "1"
    }, 300)
  }

  // Add transition style to main food image
  if (mainFoodImg) {
    mainFoodImg.style.transition = "opacity 0.3s ease-in-out"

    // Start the rotation
    setInterval(rotateDishes, 3000)
  }

  // Direct override for faculty account settings link
  // This will find any existing "Account Settings" links and update them
  setTimeout(() => {
    const userType = sessionStorage.getItem("userType")
    if (userType === USER_TYPES.FACULTY) {
      console.log("Applying direct override for faculty account settings links")
      document.querySelectorAll("a").forEach((link) => {
        if (link.textContent.trim() === "Account Settings") {
          console.log("Found Account Settings link, updating href")
          link.href = "Faculty/FacultyProfile/AccountSettingsFaculty.html"

          // Add click event listener to ensure correct navigation
          link.addEventListener("click", (e) => {
            e.preventDefault()
            console.log("Faculty account settings clicked - using direct navigation")
            window.location.href = "Faculty/FacultyProfile/AccountSettingsFaculty.html"
          })
        }
      })
    }
  }, 1000) // Delay to ensure DOM is fully loaded
})
