// This script should be added to the MenuList.html page to integrate with the shared navigation

document.addEventListener("DOMContentLoaded", () => {
    // Check if side menu should be open (persistent state)
    if (localStorage.getItem("sideMenuOpen") === "true") {
      // For MenuList, directly add the drawer-open class to the body
      document.body.classList.add("drawer-open")
    }
  
    // Add direct navigation to links that go to StudentOrder or StudentProfile
    const links = document.querySelectorAll(
      'a[href*="StudentOrder"], a[href*="studentorder"], a[href*="StudentProfile"], a[href*="FacultyOrder"], a[href*="facultyorder"], a[href*="FacultyProfile"]',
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
  
        // Navigate to the page directly for instant transition
        window.location.href = targetUrl
      })
    })
  
    // Add event listener to hamburger button to toggle the side menu
    const hamburgerBtn = document.getElementById("hamburger")
    if (hamburgerBtn) {
      hamburgerBtn.addEventListener("click", () => {
        // Toggle the drawer-open class on the body
        document.body.classList.toggle("drawer-open")
  
        // Store the menu state in localStorage
        const isMenuOpen = document.body.classList.contains("drawer-open")
        localStorage.setItem("sideMenuOpen", isMenuOpen ? "true" : "false")
  
        console.log("Menu state toggled:", isMenuOpen ? "open" : "closed")
      })
    }
  
    // Determine if the user is a faculty or student based on URL or localStorage
    const isFaculty =
      localStorage.getItem("userType") === "faculty" || document.referrer.toLowerCase().includes("faculty")
  
    // Update the Orders link to point to the correct location based on user type
    const ordersLinks = document.querySelectorAll(
      'a[href*="StudentOrder"], a[href*="FacultyOrder"], a[onclick*="StudentOrder"], a[onclick*="FacultyOrder"]',
    )
    ordersLinks.forEach((link) => {
      if (isFaculty) {
        // Faculty user - point to FacultyOrder
        if (link.getAttribute("href")) {
          link.setAttribute("href", "../Faculty/FacultyOrder/FacultyOrder.html")
        }
  
        if (link.getAttribute("onclick")) {
          const onclick = link.getAttribute("onclick")
          const newOnclick = onclick
            .replace(/StudentOrder\/StudentOrder\.html/g, "Faculty/FacultyOrder/FacultyOrder.html")
            .replace(/FacultyOrder\/StudentOrder\.html/g, "Faculty/FacultyOrder/FacultyOrder.html")
          link.setAttribute("onclick", newOnclick)
        }
      } else {
        // Student user - point to StudentOrder
        if (link.getAttribute("href")) {
          link.setAttribute("href", "../Student/StudentOrder/StudentOrder.html")
        }
  
        if (link.getAttribute("onclick")) {
          const onclick = link.getAttribute("onclick")
          const newOnclick = onclick
            .replace(/StudentOrder\/StudentOrder\.html/g, "Student/StudentOrder/StudentOrder.html")
            .replace(/FacultyOrder\/FacultyOrder\.html/g, "Student/StudentOrder/StudentOrder.html")
          link.setAttribute("onclick", newOnclick)
        }
      }
    })
  
    // Store the user type for future reference
    if (isFaculty) {
      localStorage.setItem("userType", "faculty")
    } else {
      localStorage.setItem("userType", "student")
    }
  })
  