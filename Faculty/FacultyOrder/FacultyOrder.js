document.addEventListener("DOMContentLoaded", () => {
    // Get modal elements
    const signoutModal = document.getElementById("signout-modal")
    const cancelSignoutBtn = document.getElementById("cancel-signout")
    const confirmSignoutBtn = document.getElementById("confirm-signout")
    const signoutBtn = document.querySelector(".sign-out-button")
  
    // Show modal when sign out button is clicked
    signoutBtn.addEventListener("click", (e) => {
      e.preventDefault()
      signoutModal.style.display = "flex"
    })
  
    // Hide modal when cancel is clicked
    cancelSignoutBtn.addEventListener("click", () => {
      signoutModal.style.display = "none"
    })
  
    // Handle sign out when confirm is clicked
    confirmSignoutBtn.addEventListener("click", async () => {
      try {
        // Clear any stored data
        sessionStorage.clear()
        localStorage.clear()
  
        // Redirect to login page
        window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
      } catch (error) {
        console.error("Error signing out:", error)
      }
    })
  
    // Close modal when clicking outside
    window.addEventListener("click", (e) => {
      if (e.target === signoutModal) {
        signoutModal.style.display = "none"
      }
    })
  
    // Order action buttons functionality
    const readyButtons = document.querySelectorAll(".btn-outline")
    const pickedUpButtons = document.querySelectorAll(".btn-filled")
  
    readyButtons.forEach((button) => {
      button.addEventListener("click", function () {
        // In a real application, this would send a request to the server
        // For now, just show an alert
        if (this.textContent === "Order Again") {
          alert("Order has been added to your cart!")
        } else {
          alert("Order status updated to Ready for Pickup!")
        }
      })
    })
  
    pickedUpButtons.forEach((button) => {
      button.addEventListener("click", function () {
        // In a real application, this would send a request to the server
        // For now, just hide the order card
        const orderCard = this.closest(".info-section")
        orderCard.style.opacity = "0"
        setTimeout(() => {
          orderCard.style.display = "none"
        }, 300)
        alert("Order marked as picked up!")
      })
    })
  })
  