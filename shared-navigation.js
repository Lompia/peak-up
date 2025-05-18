// shared-navigation.js - Include this file in all pages that need the persistent side menu

document.addEventListener("DOMContentLoaded", () => {
    // Firebase configuration
    const firebaseConfig = {
      apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
      authDomain: "login-3350f.firebaseapp.com",
      projectId: "login-3350f",
      storageBucket: "login-3350f.appspot.com",
      messagingSenderId: "39316395839",
      appId: "1:39316395839:web:d685f27adbe81961d1658a",
    }
  
    // Initialize Firebase if it's not already initialized
    if (!window.firebase || !window.firebase.apps || !window.firebase.apps.length) {
      try {
        window.firebase.initializeApp(firebaseConfig)
        console.log("Firebase initialized in shared navigation")
      } catch (error) {
        console.error("Error initializing Firebase:", error)
      }
    }
  
    // Check if side menu should be open (persistent state)
    if (localStorage.getItem("sideMenuOpen") === "true") {
      document.body.classList.add("drawer-open")
  
      // If we're on the MenuList page, we need to handle it differently
      if (window.location.href.includes("MenuList")) {
        // The MenuList page has a different structure, so we need to adjust
        const hamburgerBtn = document.querySelector(".hamburger-btn")
        if (hamburgerBtn) {
          // Simulate a click on the hamburger button to open the menu
          setTimeout(() => {
            hamburgerBtn.click()
          }, 100)
        }
      }
    }
  
    // Modify the hamburger event listener to store the state
    const hamburger = document.getElementById("hamburger")
    if (hamburger) {
      hamburger.addEventListener("click", () => {
        document.body.classList.toggle("drawer-open")
        // Store the state in localStorage
        localStorage.setItem("sideMenuOpen", document.body.classList.contains("drawer-open"))
      })
    }
  
    // Set up AJAX navigation for links between our pages
    setupAjaxNavigation()
  
    // Set up sign out functionality
    setupSignOut()
  
    // Update active menu item based on current URL
    updateActiveMenuItem()
  })
  
  // Function to set up AJAX navigation
  function setupAjaxNavigation() {
    // Get all links that should use AJAX navigation
    const links = document.querySelectorAll(
      'a[href*="StudentOrder"], a[href*="studentorder"], a[href*="MenuList"], a[href*="StudentProfile"]',
    )
  
    links.forEach((link) => {
      link.addEventListener("click", function (e) {
        const targetUrl = this.getAttribute("href")
  
        // Skip if it's an external link or has target="_blank"
        if (this.getAttribute("target") === "_blank" || targetUrl.startsWith("http")) {
          return
        }
  
        e.preventDefault()
  
        // Ensure menu stays open when navigating
        localStorage.setItem("sideMenuOpen", "true")
  
        // For instant navigation, use direct location change instead of AJAX
        window.location.href = targetUrl
      })
    })
  
    // Handle browser back/forward buttons
    window.addEventListener("popstate", (event) => {
      if (event.state && event.state.url) {
        // For instant navigation on back/forward, use direct location change
        window.location.href = event.state.url
      } else {
        // If no state, reload current page
        window.location.reload()
      }
    })
  
    // Store initial state
    history.replaceState({ url: window.location.href }, "", window.location.href)
  }
  
  // Function to update active menu item based on current URL
  function updateActiveMenuItem() {
    const currentPath = window.location.pathname
  
    document.querySelectorAll(".dashboard-item").forEach((item) => {
      item.classList.remove("active")
  
      // Get the target URL from the onclick attribute
      if (item.getAttribute("onclick")) {
        const onclickAttr = item.getAttribute("onclick")
        const match = onclickAttr.match(/location\.href=['"]([^'"]+)['"]/)
        if (match && match[1]) {
          const itemUrl = match[1]
          // Check if current path includes this URL
          if (
            currentPath.includes(itemUrl) ||
            (itemUrl.includes("StudentOrder") && currentPath.includes("StudentOrder")) ||
            (itemUrl.includes("studentorder") && currentPath.includes("studentorder")) ||
            (itemUrl.includes("MenuList") && currentPath.includes("MenuList")) ||
            (itemUrl.includes("StudentProfile") && currentPath.includes("StudentProfile"))
          ) {
            item.classList.add("active")
          }
        }
      }
    })
  }
  
  // Function to set up sign out functionality
  function setupSignOut() {
    // Get modal elements
    const signoutModal = document.getElementById("signout-modal")
    const cancelSignoutBtn = document.getElementById("cancel-signout")
    const confirmSignoutBtn = document.getElementById("confirm-signout")
    const signoutBtn = document.querySelector(".sign-out-button")
    const sideMenuSignoutBtn = document.getElementById("side-menu-signout")
  
    // Show modal when sign out button is clicked
    if (signoutBtn) {
      signoutBtn.addEventListener("click", (e) => {
        e.preventDefault()
        signoutModal.style.display = "flex"
      })
    }
  
    // Show modal when side menu sign out button is clicked
    if (sideMenuSignoutBtn) {
      sideMenuSignoutBtn.addEventListener("click", (e) => {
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
          if (window.firebase && window.firebase.auth) {
            await window.firebase.auth().signOut()
          }
          window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
        } catch (error) {
          console.error("Error signing out:", error)
        }
      })
    }
  
    // Close modal when clicking outside
    window.addEventListener("click", (e) => {
      if (e.target === signoutModal) {
        signoutModal.style.display = "none"
      }
    })
  }
  
  // Function to load page content via AJAX
  async function loadPageContent(url) {
    try {
      // Show loading indicator immediately
      const loadingIndicator = document.createElement("div")
      loadingIndicator.className = "ajax-loading-indicator"
      loadingIndicator.innerHTML = '<div class="spinner"></div>'
      loadingIndicator.style.position = "fixed"
      loadingIndicator.style.top = "0"
      loadingIndicator.style.left = "0"
      loadingIndicator.style.width = "100%"
      loadingIndicator.style.height = "100%"
      loadingIndicator.style.backgroundColor = "rgba(255,255,255,0.7)"
      loadingIndicator.style.display = "flex"
      loadingIndicator.style.justifyContent = "center"
      loadingIndicator.style.alignItems = "center"
      loadingIndicator.style.zIndex = "9999"
  
      const spinner = document.createElement("div")
      spinner.style.width = "40px"
      spinner.style.height = "40px"
      spinner.style.border = "4px solid #f3f3f3"
      spinner.style.borderTop = "4px solid #376c03"
      spinner.style.borderRadius = "50%"
      spinner.style.animation = "spin 0.5s linear infinite"
  
      // Add keyframes for spinner animation
      const style = document.createElement("style")
      style.textContent = `
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `
      document.head.appendChild(style)
  
      loadingIndicator.appendChild(spinner)
      document.body.appendChild(loadingIndicator)
  
      // Fetch the target page - use cache if available for faster loading
      const response = await fetch(url, { cache: "force-cache" })
      if (!response.ok) {
        throw new Error(`Failed to load page: ${response.status} ${response.statusText}`)
      }
  
      const html = await response.text()
  
      // Create a temporary element to parse the HTML
      const parser = new DOMParser()
      const doc = parser.parseFromString(html, "text/html")
  
      // Determine what content to replace based on the current page and target page
      let currentContent, newContent
  
      // If we're navigating to MenuList
      if (url.includes("MenuList")) {
        // Direct navigation for MenuList is faster
        window.location.href = url
        return
      }
      // If we're navigating from MenuList to StudentOrder or StudentProfile
      else if (
        document.querySelector(".menu-list-container") &&
        (url.includes("StudentOrder") || url.includes("studentorder") || url.includes("StudentProfile"))
      ) {
        // Direct navigation is faster
        window.location.href = url
        return
      }
      // If we're navigating between StudentOrder and StudentProfile
      else {
        // Find the main content containers
        currentContent =
          document.querySelector(".order-container") ||
          document.querySelector(".dashboard-content") ||
          document.querySelector("main")
  
        newContent =
          doc.querySelector(".order-container") || doc.querySelector(".dashboard-content") || doc.querySelector("main")
  
        if (currentContent && newContent) {
          // Replace only the content, keeping the side menu
          currentContent.innerHTML = newContent.innerHTML
        } else {
          // If we can't find the content containers, direct navigation is faster
          window.location.href = url
          return
        }
      }
  
      // Update page title if available
      const newTitle = doc.querySelector("title")
      if (newTitle) {
        document.title = newTitle.textContent
      }
  
      // Remove loading indicator immediately
      loadingIndicator.remove()
  
      // Ensure side menu stays open
      if (localStorage.getItem("sideMenuOpen") === "true") {
        document.body.classList.add("drawer-open")
      }
  
      // Re-initialize page-specific functionality immediately
      if (
        (url.includes("StudentOrder") || url.includes("studentorder")) &&
        typeof window.initializeOrderPage === "function"
      ) {
        window.initializeOrderPage()
      } else if (url.includes("MenuList")) {
        // MenuList might have its own initialization
        const menuListScripts = Array.from(doc.querySelectorAll("script:not([src])"))
        menuListScripts.forEach((script) => {
          try {
            eval(script.textContent)
          } catch (e) {
            console.error("Error executing MenuList script:", e)
          }
        })
      } else if (url.includes("StudentProfile") && typeof window.initializeProfilePage === "function") {
        window.initializeProfilePage()
      }
    } catch (error) {
      console.error("Error loading page content:", error)
  
      // Remove loading indicator if it exists
      const loadingIndicator = document.querySelector(".ajax-loading-indicator")
      if (loadingIndicator) {
        loadingIndicator.remove()
      }
  
      // Direct navigation on error is faster
      window.location.href = url
    }
  }
  
  // Add this to StudentOrder.js to make the function available globally
  window.initializeOrderPage = () => {
    // This function will be defined in StudentOrder.js
    console.log("Order page initialization called")
  
    // Re-initialize tab buttons
    const tabButtons = document.querySelectorAll(".sidebar-button")
    if (tabButtons.length > 0) {
      tabButtons.forEach((button) => {
        button.addEventListener("click", () => {
          // Update active tab button
          tabButtons.forEach((btn) => btn.classList.remove("active"))
          button.classList.add("active")
  
          // Update active tab content
          const tabId = button.getAttribute("data-tab")
          const tabContents = document.querySelectorAll(".tab-content")
          tabContents.forEach((content) => content.classList.remove("active"))
          document.getElementById(`${tabId}-content`).classList.add("active")
  
          // Update the tab header text
          const tabHeader = document.querySelector(".tab-header h2")
          if (tabHeader) {
            tabHeader.textContent = tabId
              .split("-")
              .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
              .join(" ")
          }
        })
      })
    }
  }
  