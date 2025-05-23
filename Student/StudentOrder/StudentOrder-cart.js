// Function to show loading screen
function showLoadingScreen() {
  const loadingScreen = document.querySelector(".loading-screen")
  if (loadingScreen) {
    loadingScreen.style.display = "flex"
    loadingScreen.style.opacity = "1"
  }
}

// Function to hide loading screen
function hideLoadingScreen() {
  const loadingScreen = document.querySelector(".loading-screen")
  if (loadingScreen) {
    loadingScreen.style.opacity = "0"
    setTimeout(() => {
      loadingScreen.style.display = "none"
    }, 300)
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  // Show loading screen when starting to load
  showLoadingScreen()

  // Firebase configuration
  const firebaseConfig = {
    apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
    authDomain: "login-3350f.firebaseapp.com",
    projectId: "login-3350f",
    storageBucket: "login-3350f.appspot.com",
    messagingSenderId: "39316395839",
    appId: "1:39316395839:web:d685f27adbe81961d1658a",
  }

  // Initialize Firebase
  try {
    // Import Firebase modules
    const firebase = window.firebase

    // Check if Firebase is already initialized
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig)
    }

    const auth = firebase.auth()
    const db = firebase.firestore()
    console.log("Firebase initialized successfully in StudentOrder.js")

    // Initialize the order page functionality
    await initializeOrderPage()
  } catch (error) {
    console.error("Error initializing Firebase:", error)
  } finally {
    // Hide loading screen when done initializing
    setTimeout(hideLoadingScreen, 500)
  }
})

// Function to initialize order page functionality
function initializeOrderPage() {
  console.log("Initializing order page functionality")

  if (!window.firebase || !window.firebase.auth) {
    console.error("Firebase not available")
    return
  }

  // Initialize hamburger menu functionality
  const hamburger = document.getElementById("hamburger")
  const body = document.body
  const container = document.querySelector(".container")
  const sideMenu = document.querySelector(".side-menu")

  hamburger.addEventListener("click", () => {
    body.classList.toggle("drawer-open")
    // Store the menu state in localStorage
    localStorage.setItem("menuOpen", body.classList.contains("drawer-open"))
  })

  // Restore menu state from localStorage on page load
  const menuOpen = localStorage.getItem("menuOpen") === "true"
  if (menuOpen) {
    body.classList.add("drawer-open")
  }

  // Close menu when clicking outside
  container.addEventListener("click", (e) => {
    if (body.classList.contains("drawer-open") && !sideMenu.contains(e.target) && !hamburger.contains(e.target)) {
      body.classList.remove("drawer-open")
      localStorage.setItem("menuOpen", "false")
    }
  })

  const auth = window.firebase.auth()
  const db = window.firebase.firestore()

  // Tab and content elements
  const tabButtons = document.querySelectorAll(".sidebar-button")
  const tabContents = document.querySelectorAll(".tab-content")
  const tabHeader = document.querySelector(".tab-header h2")

  // Handle tab switching
  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      // Update active tab button
      tabButtons.forEach((btn) => btn.classList.remove("active"))
      button.classList.add("active")

      // Update active tab content
      const tabId = button.getAttribute("data-tab")
      tabContents.forEach((content) => content.classList.remove("active"))
      document.getElementById(`${tabId}-content`).classList.add("active")

      // Update the tab header text
      tabHeader.textContent = tabId
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ")

      // Load orders for the selected tab
      loadOrders(tabId)
    })
  })

  // Check authentication status and load user orders
  auth.onAuthStateChanged(async (user) => {
    if (user) {
      console.log("User is authenticated:", user.uid)
      // Update user profile in side menu
      updateUserProfile(user)
      // Load orders for the initial active tab
      loadOrders("to-pick-up")
    } else {
      console.log("User is not authenticated")
      // Redirect to login page
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
    }
  })

  // Function to update user profile in side menu
  async function updateUserProfile(user) {
    try {
      let userDoc = await db.collection("students").doc(user.uid).get()

      if (!userDoc.exists) {
        userDoc = await db.collection("users").doc(user.uid).get()
      }

      if (userDoc.exists) {
        const userData = userDoc.data()

        // Update user name
        const userName = document.querySelector(".user-name")
        if (userName) {
          if (userData.personal) {
            // Student collection format
            userName.textContent =
              `${userData.personal?.givenName || ""} ${userData.personal?.familyName || ""}`.trim() || "Student"
          } else {
            // Users collection format
            userName.textContent = userData.name || "User"
          }
        }

        // Update user email
        const userEmail = document.querySelector(".user-email")
        if (userEmail) {
          userEmail.textContent = userData.account?.email || userData.email || user.email || "No email"
        }

        // Update profile image if available
        const userAvatar = document.querySelector(".user-avatar")
        const profileImg = document.querySelector(".profile-img")
        if (userData.profilePicture) {
          if (userAvatar) userAvatar.src = userData.profilePicture
          if (profileImg) profileImg.src = userData.profilePicture
        }
      }
    } catch (error) {
      console.error("Error fetching user data:", error)
    }
  }

  // Function to load orders based on status
  async function loadOrders(status) {
    if (!auth.currentUser) return

    const userId = auth.currentUser.uid
    const statusMap = {
      "to-pick-up": "pending",
      completed: "completed",
      cancelled: "cancelled",
    }

    const contentDiv = document.getElementById(`${status}-content`)
    contentDiv.innerHTML = '<div class="loader-container"><div class="loader"></div></div>'

    try {
      // First try to get orders without ordering to avoid index error
      let ordersQuery
      try {
        ordersQuery = await db
          .collection("orders")
          .where("userId", "==", userId)
          .where("status", "==", statusMap[status])
          .orderBy("createdAt", "desc")
          .get()
      } catch (indexError) {
        console.log("Index error, falling back to unordered query:", indexError)
        // If there's an index error, fall back to just filtering without sorting
        ordersQuery = await db
          .collection("orders")
          .where("userId", "==", userId)
          .where("status", "==", statusMap[status])
          .get()
      }

      contentDiv.innerHTML = "" // Clear loading indicator

      if (ordersQuery.empty) {
        // Display empty state with icon and message
        contentDiv.innerHTML = `
          <div class="empty-orders-message">
            <i class="fas fa-clipboard-list"></i>
            <p>No ${status.replace(/-/g, " ")} orders found</p>
            ${status === "to-pick-up" ? '<a href="../../MenuList.html" class="browse-menu-btn">Browse Menu</a>' : ""}
          </div>
        `
        return
      }

      // Create order cards for each order
      ordersQuery.forEach((doc) => {
        const orderData = doc.data()
        const orderCard = createOrderCard(doc.id, orderData)
        contentDiv.appendChild(orderCard)
      })
    } catch (error) {
      console.error("Error loading orders:", error)
      contentDiv.innerHTML = `
        <div class="error-message">
          <i class="fas fa-exclamation-circle"></i>
          <p>Error loading orders. Please try again later.</p>
          <p class="error-details">${error.message}</p>
        </div>
      `
    }
  }

  // Function to create an order card from Firestore data
  function createOrderCard(orderId, orderData) {
    const template = document.getElementById("order-template")
    const orderCard = template.content.cloneNode(true)

    // Set order ID and date
    orderCard.querySelector(".order-number").textContent = `Order #${orderId.substring(0, 6)}`

    // Format date
    const orderDate = orderData.createdAt ? orderData.createdAt.toDate() : new Date()
    const formattedDate = formatDate(orderDate)
    orderCard.querySelector(".order-date").textContent = `Ordered on ${formattedDate}`

    // Add items to order
    const itemsContainer = orderCard.querySelector(".order-items")
    const itemTemplate = document.getElementById("item-template")

    let totalAmount = 0
    if (orderData.items && Array.isArray(orderData.items)) {
      orderData.items.forEach((item) => {
        const itemElement = itemTemplate.content.cloneNode(true)
        itemElement.querySelector(".item-name").textContent = `${item.name} x${item.quantity}`
        itemElement.querySelector(".item-price").textContent = `₱${(item.price * (item.quantity || 1)).toFixed(2)}`
        itemsContainer.appendChild(itemElement)

        totalAmount += item.price * (item.quantity || 1)
      })
    }

    orderCard.querySelector(".total-amount").textContent = `₱${totalAmount.toFixed(2)}`

    // Set up action buttons
    const readyButton = orderCard.querySelector(".order-ready-btn")
    const pickedButton = orderCard.querySelector(".order-picked-btn")
    const cancelOrderBtn = orderCard.querySelector(".cancel-order-btn")

    // Store the order data as a data attribute
    const order = {
      id: orderId,
      ...orderData,
      orderDate: orderDate,
      total: totalAmount,
    }

    if (orderData.status === "pending") {
      // Show all action buttons for pending orders
      if (readyButton) readyButton.style.display = "inline-block"
      if (pickedButton) pickedButton.style.display = "inline-block"

      // Set up cancel order button
      if (cancelOrderBtn) {
        cancelOrderBtn.style.display = "inline-block"
        // Store the order data as a JSON string in a data attribute
        cancelOrderBtn.setAttribute("data-order", JSON.stringify(order))
        // Add click event listener for the cancel button
        cancelOrderBtn.addEventListener("click", (e) => {
          e.stopPropagation()
          const orderData = JSON.parse(cancelOrderBtn.getAttribute("data-order"))
          openCancelOrderModal(orderData)
        })
      }

      // Set up ready button
      if (readyButton) {
        readyButton.addEventListener("click", async (e) => {
          e.stopPropagation()
          try {
            await db.collection("orders").doc(orderId).update({
              status: "completed",
              updatedAt: window.firebase.firestore.FieldValue.serverTimestamp(),
            })
            showMessage("Order marked as ready!", "success")
            loadOrders("to-pick-up")
            loadOrders("completed")
          } catch (error) {
            console.error("Error updating order:", error)
            showMessage("Failed to update order status. Please try again.", "error")
          }
        })
      }

      // Set up picked up button
      if (pickedButton) {
        pickedButton.addEventListener("click", async (e) => {
          e.stopPropagation()
          try {
            await db.collection("orders").doc(orderId).update({
              status: "completed",
              pickedUpAt: window.firebase.firestore.FieldValue.serverTimestamp(),
              updatedAt: window.firebase.firestore.FieldValue.serverTimestamp(),
            })
            showMessage("Order marked as picked up!", "success")
            loadOrders("to-pick-up")
            loadOrders("completed")
          } catch (error) {
            console.error("Error updating order:", error)
            showMessage("Failed to update order status. Please try again.", "error")
          }
        })
      }
    } else {
      // Hide action buttons for non-pending orders
      if (readyButton) readyButton.style.display = "none"
      if (pickedButton) pickedButton.style.display = "none"
      if (cancelOrderBtn) cancelOrderBtn.style.display = "none"
    }

    return orderCard.firstElementChild
  }

  // Helper function to format dates
  function formatDate(date) {
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  // Function to open the cancel order modal
  function openCancelOrderModal(order) {
    const modal = document.getElementById("cancel-order-modal")
    const closeModal = modal.querySelector(".close-modal")
    const cancelButton = modal.querySelector("#cancel-cancellation")
    const confirmButton = modal.querySelector("#confirm-cancellation")
    const otherReasonInput = document.getElementById("other-reason")
    const reasonOptions = document.querySelectorAll('input[name="cancellationReason"]')

    // Reset form
    reasonOptions.forEach((option) => (option.checked = false))
    otherReasonInput.value = ""
    otherReasonInput.style.display = "none"

    // Show the modal with animation
    modal.classList.add("active")
    document.body.style.overflow = "hidden"

    // Handle close events
    const closeModalHandler = () => {
      modal.classList.remove("active")
      document.body.style.overflow = ""
    }

    closeModal.onclick = closeModalHandler
    cancelButton.onclick = closeModalHandler

    // Handle outside click
    window.onclick = (event) => {
      if (event.target === modal) {
        closeModalHandler()
      }
    }

    // Toggle other reason input
    reasonOptions.forEach((option) => {
      option.addEventListener("change", () => {
        otherReasonInput.style.display = option.value === "Other" ? "block" : "none"
      })
    })

    // Handle confirm cancellation
    confirmButton.onclick = async () => {
      const selectedReason = document.querySelector('input[name="cancellationReason"]:checked')

      if (!selectedReason) {
        alert("Please select a reason for cancellation")
        return
      }

      let reason = selectedReason.value
      if (reason === "Other") {
        reason = otherReasonInput.value.trim() || "No reason provided"
      }

      try {
        // Show loading state
        confirmButton.disabled = true
        confirmButton.textContent = "Cancelling..."

        // Update order status in Firestore
        await db.collection("orders").doc(order.id).update({
          status: "cancelled",
          cancelledAt: window.firebase.firestore.FieldValue.serverTimestamp(),
          cancellationReason: reason,
          updatedAt: window.firebase.firestore.FieldValue.serverTimestamp(),
        })

        // Also update in user's orders subcollection if it exists
        try {
          const userDoc = await db.collection("students").doc(auth.currentUser.uid).get()
          if (userDoc.exists) {
            await db.collection("students").doc(auth.currentUser.uid).collection("orders").doc(order.id).update({
              status: "cancelled",
              cancelledAt: window.firebase.firestore.FieldValue.serverTimestamp(),
              cancellationReason: reason,
            })
          }
        } catch (userOrderError) {
          console.error("Error updating user order:", userOrderError)
          // Continue even if user order update fails
        }

        // Close modal and show success message
        closeModalHandler()
        showMessage("Order has been cancelled successfully", "success")

        // Reload orders
        loadOrders("to-pick-up")
        loadOrders("cancelled")
      } catch (error) {
        console.error("Error cancelling order:", error)
        alert("Failed to cancel order. Please try again.")
      } finally {
        confirmButton.disabled = false
        confirmButton.textContent = "Confirm Cancellation"
      }
    }
  }

  // Function to show a message to the user
  function showMessage(message, type = "info") {
    const messageDiv = document.createElement("div")
    messageDiv.className = `message ${type}`
    messageDiv.textContent = message

    // Add to the page
    document.body.appendChild(messageDiv)

    // Remove after 5 seconds
    setTimeout(() => {
      messageDiv.classList.add("fade-out")
      setTimeout(() => messageDiv.remove(), 300)
    }, 5000)
  }

  // Set up dynamic profile link in side menu
  const sideMenuLinks = document.querySelector(".side-menu-links")
  if (sideMenuLinks) {
    const userType = "student" // Assuming userType is defined somewhere
    const menuContent = `
      <a href="${userType === "faculty" ? "Faculty/FacultyProfile/FacultyProfile.html" : "Student/StudentProfile/StudentProfile.html"}" class="menu-link">
        <i class="fas fa-user-circle"></i>
        <span>${userType === "faculty" ? "Faculty Profile" : "Profile"}</span>
      </a>
      <a href="Student/StudentOrder/StudentOrder.html" class="menu-link" id="orders-link">
        <i class="fas fa-clipboard-list"></i>
        <span>Orders</span>
      </a>
      <a href="#" class="menu-link" id="side-menu-signout">
        <i class="fas fa-sign-out-alt"></i>
        <span>Sign Out</span>
      </a>
    `

    sideMenuLinks.innerHTML = menuContent

    // Reinitialize sign out button event listener
    const sideMenuSignoutBtn = document.getElementById("side-menu-signout")
    if (sideMenuSignoutBtn) {
      sideMenuSignoutBtn.addEventListener("click", (e) => {
        e.preventDefault()
        const signoutModal = document.getElementById("signout-modal")
        if (signoutModal) signoutModal.style.display = "flex"
      })
    }
  }

  // Make loadOrders available globally for the shared navigation
  window.loadOrders = (status) => {
    initializeOrderPage()
    const tabButtons = document.querySelectorAll(".sidebar-button")
    let targetButton = null
    tabButtons.forEach((button) => {
      if (button.getAttribute("data-tab") === status) {
        targetButton = button
      }
    })

    if (targetButton) {
      // Show loading screen
      const loadingScreen = document.getElementById("loading-screen")
      loadingScreen.style.display = "block"

      // Simulate a click on the target button
      targetButton.click()

      // Hide loading screen after 1 second
      setTimeout(() => {
        loadingScreen.style.display = "none"
      }, 1000)
    } else {
      console.warn(`No tab found with id: ${status}`)
    }
  }

  // Shopping cart modal logic
  const cartItems = JSON.parse(localStorage.getItem("cartItems") || "[]")
  let isCartOpen = false

  // Get cart elements
  const cartIcon = document.getElementById("cart-icon")
  const cartModal = document.getElementById("cart-modal")
  const closeCart = document.getElementById("close-cart")
  const cartCount = document.getElementById("cart-count")
  const checkoutBtn = document.getElementById("checkout-btn")

  // Update cart count on page load
  updateCartCount()

  // Set up cart icon click handler
  if (cartIcon) {
    cartIcon.addEventListener("click", toggleCart)
  }

  // Set up close cart button
  if (closeCart) {
    closeCart.addEventListener("click", toggleCart)
  }

  // Set up checkout button
  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", handleCheckout)
  }

  // Function to update cart count
  function updateCartCount() {
    if (cartCount) {
      const totalItems = cartItems.reduce((total, item) => total + item.quantity, 0)
      cartCount.textContent = totalItems.toString()

      if (totalItems > 0) {
        cartCount.classList.add("visible")
      } else {
        cartCount.classList.remove("visible")
      }
    }
  }

  // Function to toggle cart modal
  function toggleCart() {
    isCartOpen = !isCartOpen

    if (isCartOpen) {
      // First make it display block, then add the active class for animation
      cartModal.style.display = "block"
      // Give the browser a moment to register the display change
      setTimeout(() => {
        cartModal.classList.add("active")
        updateCartDisplay()
      }, 10)
    } else {
      // Remove the active class first (for animation)
      cartModal.classList.remove("active")
      // Then hide it after the transition completes
      setTimeout(() => {
        cartModal.style.display = "none"
      }, 300) // Match this to your CSS transition time
    }
  }

  // Function to update cart display
  function updateCartDisplay() {
    const cartItemsContainer = document.getElementById("cart-items")
    const cartTotalPrice = document.getElementById("cart-total-price")

    // Update cart items
    if (cartItems.length === 0) {
      cartItemsContainer.innerHTML = `
        <div class="cart-empty">
          <i class="fas fa-shopping-cart"></i>
          <p>Your cart is empty</p>
        </div>
      `
      checkoutBtn.disabled = true
    } else {
      cartItemsContainer.innerHTML = cartItems
        .map(
          (item) => `
        <div class="cart-item">
          <img src="${item.image || "../../FinalAssets/MainDish.png"}" alt="${item.name}" onerror="this.onerror=null; this.src='../../FinalAssets/MainDish.png';">
          <div class="cart-item-details">
            <div class="cart-item-name">${item.name}</div>
            <div class="cart-item-price">₱${item.price.toFixed(2)}</div>
          </div>
          <div class="cart-item-quantity">
            <button class="quantity-btn minus" data-item-id="${item.id}">
              <i class="fas fa-minus"></i>
            </button>
            <span>${item.quantity}</span>
            <button class="quantity-btn plus" data-item-id="${item.id}">
              <i class="fas fa-plus"></i>
            </button>
          </div>
        </div>
      `,
        )
        .join("")

      // Add event listeners to quantity buttons
      const minusButtons = cartItemsContainer.querySelectorAll(".quantity-btn.minus")
      const plusButtons = cartItemsContainer.querySelectorAll(".quantity-btn.plus")

      minusButtons.forEach((button) => {
        button.addEventListener("click", () => {
          const itemId = button.dataset.itemId
          removeFromCart(itemId)
        })
      })

      plusButtons.forEach((button) => {
        button.addEventListener("click", () => {
          const itemId = button.dataset.itemId
          addToCart(itemId)
        })
      })

      checkoutBtn.disabled = false
    }

    // Update total price
    const totalPrice = cartItems.reduce((total, item) => total + item.price * item.quantity, 0)
    cartTotalPrice.textContent = `₱${totalPrice.toFixed(2)}`
  }

  // Function to add item to cart
  function addToCart(itemId) {
    const existingItemIndex = cartItems.findIndex((item) => item.id === itemId)

    if (existingItemIndex !== -1) {
      // If item exists, increase quantity
      cartItems[existingItemIndex].quantity += 1
    }

    // Save to localStorage
    localStorage.setItem("cartItems", JSON.stringify(cartItems))

    // Update UI
    updateCartCount()
    if (isCartOpen) {
      updateCartDisplay()
    }

    // Show success message
    showMessage(`Added item to cart!`)
  }

  // Function to remove item from cart
  function removeFromCart(itemId) {
    const existingItemIndex = cartItems.findIndex((item) => item.id === itemId)

    if (existingItemIndex !== -1) {
      if (cartItems[existingItemIndex].quantity > 1) {
        // If quantity > 1, decrease quantity
        cartItems[existingItemIndex].quantity -= 1
      } else {
        // Otherwise remove item completely
        cartItems.splice(existingItemIndex, 1)
      }

      // Save to localStorage
      localStorage.setItem("cartItems", JSON.stringify(cartItems))

      // Update UI
      updateCartCount()
      updateCartDisplay()
    }
  }

  // Function to handle checkout
  function handleCheckout() {
    if (cartItems.length === 0) {
      showMessage("Your cart is empty!", "error")
      return
    }

    // Redirect to MenuList page for checkout
    window.location.href = "../../MenuList.html"
  }
  \
}
)
