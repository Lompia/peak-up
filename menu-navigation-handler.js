/**
 * This script handles navigation between pages while preserving the side menu state
 * Add this script to all pages that use the side menu navigation
 */

document.addEventListener("DOMContentLoaded", () => {
    // Check if side menu should be open (persistent state) immediately
    if (localStorage.getItem("sideMenuOpen") === "true") {
      document.body.classList.add("drawer-open")
      console.log("Side menu opened on page load based on localStorage state")
    }
  
    // Update active menu item based on current page
    updateActiveMenuItem()
  
    // Add event listeners to all navigation links
    const navigationLinks = document.querySelectorAll(
      ".dashboard-item, a[href*='MenuList'], a[href*='StudentOrder'], a[href*='StudentProfile'], a[href*='FacultyOrder'], a[href*='FacultyProfile']",
    )
  
    navigationLinks.forEach((link) => {
      link.addEventListener("click", function (e) {
        // For elements with onclick attribute
        if (this.getAttribute("onclick") && this.getAttribute("onclick").includes("location.href")) {
          // Don't prevent default - let the onclick handler work
          // Just ensure the menu state is preserved
          localStorage.setItem("sideMenuOpen", "true")
          console.log("Menu state preserved for onclick navigation")
        }
        // For regular links
        else if (this.getAttribute("href")) {
          // Only handle internal links
          const href = this.getAttribute("href")
          if (!href.startsWith("http") && !href.startsWith("#") && !this.getAttribute("target")) {
            e.preventDefault()
  
            // Store menu state
            localStorage.setItem("sideMenuOpen", "true")
            console.log("Menu state preserved for href navigation")
  
            // Navigate to the page
            window.location.href = href
          }
        }
      })
    })
  
    // Handle hamburger menu toggle
    const hamburger = document.getElementById("hamburger")
    if (hamburger) {
      hamburger.addEventListener("click", () => {
        const isOpen = document.body.classList.toggle("drawer-open")
        localStorage.setItem("sideMenuOpen", isOpen)
        console.log("Menu state toggled:", isOpen)
      })
    }
  })
  
  // Add this function to prevent navigation when clicking on the current page's menu item
  function updateActiveMenuItem() {
    const currentPath = window.location.pathname.toLowerCase()
  
    // Remove active class from all dashboard items
    document.querySelectorAll(".dashboard-item").forEach((item) => {
      item.classList.remove("active")
  
      // Get the onclick attribute if it exists
      const onclickAttr = item.getAttribute("onclick")
  
      // If this is a navigation link, update it to handle current page
      if (onclickAttr && onclickAttr.includes("location.href")) {
        // Extract the URL from the onclick attribute
        const urlMatch = onclickAttr.match(/location\.href\s*=\s*['"]([^'"]+)['"]/)
        if (urlMatch && urlMatch[1]) {
          const targetUrl = urlMatch[1]
  
          // Check if we're already on this page
          if (
            (currentPath.includes("studentorder") && targetUrl.toLowerCase().includes("studentorder")) ||
            (currentPath.includes("facultyorder") && targetUrl.toLowerCase().includes("studentorder")) ||
            (currentPath.includes("facultyorder") && targetUrl.toLowerCase().includes("facultyorder")) ||
            (currentPath.includes("menulist") && targetUrl.toLowerCase().includes("menulist")) ||
            (currentPath.includes("studentprofile") && targetUrl.toLowerCase().includes("studentprofile")) ||
            (currentPath.includes("facultyprofile") && targetUrl.toLowerCase().includes("facultyprofile"))
          ) {
            // Update onclick to prevent navigation if already on this page
            item.setAttribute("onclick", "event.preventDefault(); return false;")
          }
        }
      }
    })
  
    // Determine which menu item should be active
    if (
      currentPath.includes("studentorder") ||
      currentPath.includes("student/studentorder") ||
      currentPath.includes("facultyorder") ||
      currentPath.includes("faculty/facultyorder")
    ) {
      // Activate Orders menu item
      document.querySelectorAll(".dashboard-item").forEach((item) => {
        if (item.textContent.trim().includes("Orders") || item.getAttribute("data-page") === "orders") {
          item.classList.add("active")
        }
      })
    } else if (currentPath.includes("menulist")) {
      // Activate Menu menu item
      document.querySelectorAll(".dashboard-item").forEach((item) => {
        if (item.textContent.trim().includes("Menu") || item.getAttribute("data-page") === "menu") {
          item.classList.add("active")
        }
      })
    } else if (currentPath.includes("studentprofile") || currentPath.includes("facultyprofile")) {
      // Activate Profile menu item
      document.querySelectorAll(".dashboard-item").forEach((item) => {
        if (item.textContent.trim().includes("Profile") || item.getAttribute("data-page") === "profile") {
          item.classList.add("active")
        }
      })
    }
  
    console.log("Active menu item updated based on current path:", currentPath)
  }
  