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

document.addEventListener("DOMContentLoaded", () => {
  // Function to update profile UI with student data
  function updateProfileUI(studentData) {
    // Update profile button with student name
    const profileButtonText = document.querySelector(".profile-button span")
    if (profileButtonText && studentData.personal) {
      const fullName = `${studentData.personal.givenName} ${studentData.personal.familyName}`
      profileButtonText.textContent = fullName
    }
  }

  // Function to load cached data and update UI immediately
  function loadCachedData() {
    // Try to get data from sessionStorage first (current session)
    let cachedData = sessionStorage.getItem("studentData")

    // If not in sessionStorage, try localStorage (persists across sessions)
    if (!cachedData) {
      cachedData = localStorage.getItem("studentData")
    }

    if (cachedData) {
      try {
        const studentData = JSON.parse(cachedData)
        // Update UI immediately with cached data
        updateProfileUI(studentData)
        return true
      } catch (error) {
        console.error("Error parsing cached data:", error)
        return false
      }
    }
    return false
  }

  // Check authentication state and fetch student data
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      // First try to load and display cached data for immediate response
      const hasCachedData = loadCachedData()

      try {
        // Get student data from Firestore (in background)
        const studentRef = doc(db, "students", user.uid)
        const studentSnap = await getDoc(studentRef)

        if (studentSnap.exists()) {
          const studentData = studentSnap.data()

          // Only update UI if we didn't have cached data or if data has changed
          if (!hasCachedData) {
            updateProfileUI(studentData)
          }

          // Store student data in both sessionStorage and localStorage
          const dataToStore = JSON.stringify(studentData)
          sessionStorage.setItem("studentData", dataToStore)
          localStorage.setItem("studentData", dataToStore)
        } else {
          console.log("No student data found!")
        }
      } catch (error) {
        console.error("Error fetching student data:", error)
        // If we have cached data, at least the UI is already updated
        // If not, we can't do much here except log the error
      }
    } else {
      // If not authenticated, redirect to login page
      window.location.href = "CustomerLogin/UserLogin/UserLogin.html"
    }
  })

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

  // Transform profile button into dropdown
  const profileButton = document.querySelector(".profile-button")
  if (profileButton) {
    const dropdownContainer = document.createElement("div")
    dropdownContainer.className = "profile-dropdown-container"
    dropdownContainer.style.position = "relative"
    dropdownContainer.style.display = "inline-block"

    // Create dropdown content
    const dropdownContent = document.createElement("div")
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

    // Create dropdown options
    const options = [
      { text: "View Profile", href: "Student/StudentProfile/StudentProfile.html" },
      { text: "My Orders", href: "OrderHistory.html" },
      { text: "Account Settings", href: "Student/StudentEdit/StudentEdit.html" },
    ]

    options.forEach((option) => {
      const link = document.createElement("a")
      link.href = option.href
      link.textContent = option.text
      link.style.padding = "12px 16px"
      link.style.display = "block"
      link.style.textDecoration = "none"
      link.style.color = "#333"
      link.style.transition = "background-color 0.2s"

      link.addEventListener("mouseover", () => {
        link.style.backgroundColor = "#f5f5f5"
      })

      link.addEventListener("mouseout", () => {
        link.style.backgroundColor = "transparent"
      })

      dropdownContent.appendChild(link)
    })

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
  mainFoodImg.style.transition = "opacity 0.3s ease-in-out"

  // Start the rotation
  setInterval(rotateDishes, 3000)
})
