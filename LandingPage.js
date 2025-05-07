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
  })
  