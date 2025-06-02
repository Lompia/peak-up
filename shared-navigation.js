/**
 * This script handles navigation between pages and prevents navigation to the current page
 * Add this script to all pages that use the side menu navigation
 */

document.addEventListener("DOMContentLoaded", () => {
    // Check if we're on the FacultyOrder page
    if (window.location.pathname.includes("/Faculty/FacultyOrder/")) {
      // Find the orders link and prevent it from navigating
      const ordersLink = document.querySelector(".dashboard-item[data-page='orders']")
      if (ordersLink) {
        // Remove any existing click handlers by cloning and replacing the element
        const newOrdersLink = ordersLink.cloneNode(true)
        ordersLink.parentNode.replaceChild(newOrdersLink, ordersLink)
  
        // Add our new click handler that prevents navigation
        newOrdersLink.addEventListener("click", (e) => {
          e.preventDefault()
          e.stopPropagation()
          console.log("Already on Orders page - preventing navigation")
        })
      }
    }
  
    // Fix navigation paths for menu items
    fixNavigationPaths()
    fixProfilePictureNavigation()
  
    const isVendorOrderPage = window.location.pathname.includes("/Vendor/VendorOrder/");

    if (isVendorOrderPage) {
      // Ensure side menu is closed on VendorOrder page
      document.body.classList.remove("drawer-open");
      localStorage.removeItem("sideMenuOpen");
    } else {
      // Check if side menu should be open (persistent state) immediately
      if (localStorage.getItem("sideMenuOpen") === "true") {
        document.body.classList.add("drawer-open");
      }
    
      // Set up event listeners for the hamburger menu
      const hamburger = document.getElementById("hamburger");
      const menuOverlay = document.querySelector(".menu-overlay"); // VendorOrder.html uses .overlay
    
      if (hamburger) {
        hamburger.addEventListener("click", () => {
          // Toggle the drawer-open class on the body with animation
          document.body.classList.toggle("drawer-open");
    
          // Store the current state in localStorage
          const isOpen = document.body.classList.contains("drawer-open");
          localStorage.setItem("sideMenuOpen", isOpen.toString());
    
          console.log("Menu toggled:", isOpen ? "opened" : "closed");
        });
      }
    
      // Add click event listener to the overlay to close the menu when clicked
      if (menuOverlay) {
        menuOverlay.addEventListener("click", () => {
          document.body.classList.remove("drawer-open");
          localStorage.setItem("sideMenuOpen", "false");
        });
      }
    } // End of !isVendorOrderPage check
  
    // Set up event listeners for the sign out button
    const signOutBtn = document.getElementById("side-menu-signout")
    if (signOutBtn) {
      signOutBtn.addEventListener("click", (e) => {
        e.preventDefault()
        const signoutModal = document.getElementById("signout-modal")
        if (signoutModal) {
          signoutModal.style.display = "flex"
        }
      })
    }

    // Add event listener for the modal's close button (x)
    const closeSignoutModalBtn = document.getElementById("close-signout-modal");
    if (closeSignoutModalBtn) {
      closeSignoutModalBtn.addEventListener("click", () => {
        const signoutModal = document.getElementById("signout-modal");
        if (signoutModal) {
          signoutModal.style.display = "none";
        }
      });
    }
  
    // Set up event listeners for the cancel and confirm sign out buttons
    const cancelSignoutBtn = document.getElementById("cancel-signout")
    if (cancelSignoutBtn) {
      cancelSignoutBtn.addEventListener("click", () => {
        const signoutModal = document.getElementById("signout-modal")
        if (signoutModal) {
          signoutModal.style.display = "none"
        }
      })
    }
  
    const confirmSignoutBtn = document.getElementById("confirm-signout")
    if (confirmSignoutBtn) {
      confirmSignoutBtn.addEventListener("click", async () => {
        try {
          // Get Firebase auth if available
          const auth = window.firebase?.auth?.()
          if (auth) {
            await auth.signOut()
          }
          // Redirect to login page
          window.location.href = getPathToRoot() + "CustomerLogin/UserLogin/UserLogin.html"
        } catch (error) {
          console.error("Error signing out:", error)
        }
      })
    }
  
    if (!isVendorOrderPage) {
      // Add swipe gesture support for mobile
      let touchStartX = 0;
      let touchEndX = 0;
    
      document.addEventListener(
        "touchstart",
        (e) => {
          touchStartX = e.changedTouches[0].screenX;
        },
        false,
      );
    
      document.addEventListener(
        "touchend",
        (e) => {
          touchEndX = e.changedTouches[0].screenX;
          handleSwipe();
        },
        false,
      );
    
      function handleSwipe() {
        const swipeThreshold = 100; // Minimum distance for swipe
        const isOpen = document.body.classList.contains("drawer-open");
    
        // Right to left swipe (close menu)
        if (touchEndX < touchStartX - swipeThreshold && isOpen) {
          document.body.classList.remove("drawer-open");
          localStorage.setItem("sideMenuOpen", "false");
        }
    
        // Left to right swipe (open menu)
        if (touchEndX > touchStartX + swipeThreshold && !isOpen) {
          document.body.classList.add("drawer-open");
          localStorage.setItem("sideMenuOpen", "true");
        }
      }
    } // End of !isVendorOrderPage check
  })
  
  /**
   * Fixes navigation paths for menu items based on the current page
   */
  function fixNavigationPaths() {
    const currentPath = window.location.pathname.toLowerCase()
    const isInStudentOrder = currentPath.includes("studentorder")
    const isInStudentProfile = currentPath.includes("studentprofile")
    const isInFacultyOrder = currentPath.includes("facultyorder")
    const isInVendorOrder = currentPath.includes("vendororder")
    const isInMenuList = currentPath.includes("menulist") || currentPath.endsWith("/") || currentPath.endsWith("index.html")
    const isInFavorites = currentPath.includes("studentfavorites") || currentPath.includes("facultyfavorites")
  
    // Get all dashboard items
    const dashboardItems = document.querySelectorAll(".dashboard-item")
  
    dashboardItems.forEach((item) => {
      // Get the page type from data attribute
      const pageType = item.getAttribute("data-page")
  
      // Remove existing onclick attribute
      item.removeAttribute("onclick")
  
      // Add click event listener
      item.addEventListener("click", (e) => {
        e.preventDefault() // Always prevent default to handle navigation manually
  
        // If we're already on this page, do nothing
        if (
          (pageType === "orders" && (isInStudentOrder || isInFacultyOrder || isInVendorOrder)) ||
          (pageType === "menu" && isInMenuList) ||
          (pageType === "profile" && isInStudentProfile) ||
          (pageType === "studentfavorites" && isInFavorites) ||
          (pageType === "billing" && currentPath.includes("billing")) ||
          (pageType === "sales" && currentPath.includes("vendorsales"))
        ) {
          console.log("Already on this page, preventing navigation")
          return false
        }
  
        // Otherwise, navigate to the correct page
        let targetUrl = ""
        const rootPath = getPathToRoot()
  
        // Check if we're in the Vendor section
        if (currentPath.includes("vendor")) {
          if (pageType === "orders") {
            targetUrl = "../../VendorOrder/VendorOrder.html"
          } else if (pageType === "menu") {
            targetUrl = "../../MenuListVendor.html"
          } else if (pageType === "billing") {
            targetUrl = "../../Billing.html"
          } else if (pageType === "sales") {
            targetUrl = "../../VendorSales.html"
          }
        }
        // Check if we're in the Faculty section
        else if (currentPath.includes("faculty")) {
          if (pageType === "orders") {
            // Navigate to faculty orders page
            targetUrl = isInStudentProfile
              ? "../FacultyOrder/FacultyOrder.html"
              : isInMenuList
                ? rootPath + "Faculty/FacultyOrder/FacultyOrder.html"
                : "FacultyOrder.html"
          } else if (pageType === "menu") {
            // Navigate to menu page
            targetUrl =
              isInStudentOrder || isInStudentProfile || isInFavorites ? rootPath + "MenuList.html" : "MenuList.html"
          } else if (pageType === "profile") {
            // Navigate to faculty profile page
            targetUrl = isInFacultyOrder
              ? "../FacultyProfile/FacultyProfile.html"
              : isInMenuList
                ? rootPath + "Faculty/FacultyProfile/FacultyProfile.html"
                : "FacultyProfile.html"
          }
        } else {
          // Student section (default)
          if (pageType === "orders") {
            // Navigate to student orders page
            targetUrl = isInStudentProfile
              ? "../StudentOrder/StudentOrder.html"
              : isInMenuList
                ? rootPath + "Student/StudentOrder/StudentOrder.html"
                : "StudentOrder.html"
          } else if (pageType === "menu") {
            // Navigate to menu page
            targetUrl = isInStudentOrder || isInStudentProfile || isInFavorites ? rootPath + "MenuList.html" : "MenuList.html"
          } else if (pageType === "profile") {
            // Navigate to student profile page
            targetUrl = isInStudentOrder
              ? "../StudentProfile/StudentProfile.html"
              : isInMenuList || isInFavorites
                ? rootPath + "Student/StudentProfile/StudentProfile.html"
                : "StudentProfile.html"
          } else if (pageType === "studentfavorites") {
            // Navigate to student favorites page
            targetUrl = isInStudentOrder || isInStudentProfile || isInMenuList
              ? rootPath + "StudentFavorites.html"
              : "StudentFavorites.html"
          }
        }
  
        // Store menu state before navigation
        localStorage.setItem("sideMenuOpen", document.body.classList.contains("drawer-open"))
  
        // Navigate to the target URL
        if (targetUrl) {
          console.log("Navigating to:", targetUrl)
          window.location.href = targetUrl
        }
      })
  
      // Set active class based on current page
      if (
        (pageType === "orders" && (isInStudentOrder || isInFacultyOrder || isInVendorOrder)) ||
        (pageType === "menu" && isInMenuList) ||
        (pageType === "profile" && isInStudentProfile) ||
        (pageType === "studentfavorites" && isInFavorites) ||
        (pageType === "billing" && currentPath.includes("billing")) ||
        (pageType === "sales" && currentPath.includes("vendorsales"))
      ) {
        item.classList.add("active")
      } else {
        item.classList.remove("active")
      }
    })
  }
  
  /**
   * Fixes profile picture navigation links in the side menu
   */
  function fixProfilePictureNavigation() {
    const currentPath = window.location.pathname.toLowerCase();
    const rootPath = getPathToRoot();
    
    // Get user type from session storage
    const userType = sessionStorage.getItem("userType");
    const isVendor = userType === "vendor";
    const isFaculty = userType === "faculty";
  
    // Find all profile picture links in the side menu
    const profileLinks = document.querySelectorAll(".user-profile .profile-link");
    profileLinks.forEach(link => {
      // For vendors, ensure the link goes to the vendor profile
      if (isVendor) {
        // Always set the vendor profile link
        link.href = '/Vendor/VendorProfile/VendorProfile.html';
        // Clear any existing click handlers
        link.onclick = null;
        // Add a new click handler that prevents default and navigates directly
        link.addEventListener('click', function(e) {
          e.preventDefault();
          window.location.href = '/Vendor/VendorProfile/VendorProfile.html';
          return false;
        });
        return; // Skip the rest of the function for vendors
      }
      
      // For non-vendors, handle as before
      link.removeAttribute("href")
  
      // Add click event listener
      link.addEventListener("click", (e) => {
        e.preventDefault()
  
        let targetUrl = ""
        if (isFaculty) {
          // If user is faculty, navigate to faculty profile
          targetUrl = currentPath.includes("facultyorder")
            ? "../FacultyProfile/FacultyProfile.html"
            : currentPath.includes("menulist")
              ? rootPath + "Faculty/FacultyProfile/FacultyProfile.html"
              : "FacultyProfile.html"
        } else {
          // If user is student, navigate to student profile
          targetUrl = currentPath.includes("studentorder")
            ? "../StudentProfile/StudentProfile.html"
            : currentPath.includes("menulist")
              ? rootPath + "Student/StudentProfile/StudentProfile.html"
              : "StudentProfile.html"
        }
  
        if (targetUrl) {
          console.log("Navigating to profile:", targetUrl, "for user type:", userType)
          window.location.href = targetUrl
        }
      })
    })
  }
  
  /**
   * Gets the path to the root directory based on the current page
   * @returns {string} The path to the root directory
   */
  function getPathToRoot() {
    const currentPath = window.location.pathname.toLowerCase()
  
    // Count the number of directory levels from the root
    const pathParts = currentPath.split("/").filter((part) => part.length > 0)
  
    // If we're in the root directory or MenuList.html is in the root
    if (pathParts.length <= 1 || (pathParts.length === 1 && pathParts[0].includes("menulist"))) {
      return ""
    }
  
    // If we're in Student/StudentOrder or Student/StudentProfile or Faculty/FacultyOrder
    if (pathParts.length >= 2) {
      // For each directory level, go up one level
      return "../".repeat(pathParts.length - 1)
    }
  
    return ""
  }
  