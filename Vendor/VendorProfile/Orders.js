document.addEventListener("DOMContentLoaded", async () => {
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
    console.log("Firebase initialized successfully in Order.js")

    // Initialize the order page functionality
    initializeOrderPage()
  } catch (error) {
    console.error("Error initializing Firebase:", error)
  }
})

// Function to initialize order page functionality
function initializeOrderPage() {
  console.log("Initializing vendor order page functionality")

  if (!window.firebase || !window.firebase.auth) {
    console.error("Firebase not available")
    return
  }

  // Initialize hamburger menu functionality
  const hamburger = document.getElementById("hamburger")
  const body = document.body
  const container = document.querySelector(".container")
  const sideMenu = document.querySelector(".side-menu")

  // Toggle side menu visibility
  function toggleSideMenu() {
    // Toggle the drawer-open class on the body
    body.classList.toggle("drawer-open")

    // Update hamburger icon
    const hamburgerIcon = hamburger.querySelector("i")
    if (hamburgerIcon) {
      if (body.classList.contains("drawer-open")) {
        hamburgerIcon.classList.remove("fa-bars")
        hamburgerIcon.classList.add("fa-times")
      } else {
        hamburgerIcon.classList.remove("fa-times")
        hamburgerIcon.classList.add("fa-bars")
      }
    }

    // Store the menu state in localStorage
    localStorage.setItem("menuOpen", body.classList.contains("drawer-open"))
  }

  // Add click event to hamburger
  if (hamburger) {
    hamburger.addEventListener("click", (e) => {
      e.stopPropagation() // Prevent event from bubbling
      toggleSideMenu()
    })
  }

  // Restore menu state from localStorage on page load
  const menuOpen = localStorage.getItem("menuOpen") === "true"
  if (menuOpen) {
    body.classList.add("drawer-open")
    const hamburgerIcon = hamburger.querySelector("i")
    if (hamburgerIcon) {
      hamburgerIcon.classList.remove("fa-bars")
      hamburgerIcon.classList.add("fa-times")
    }
  }

  // Close menu when clicking outside
  document.addEventListener("click", (e) => {
    if (body.classList.contains("drawer-open") && !sideMenu.contains(e.target) && !hamburger.contains(e.target)) {
      body.classList.remove("drawer-open")
      localStorage.setItem("menuOpen", "false")
      const hamburgerIcon = hamburger.querySelector("i")
      if (hamburgerIcon) {
        hamburgerIcon.classList.remove("fa-times")
        hamburgerIcon.classList.add("fa-bars")
      }
    }
  })

  // Prevent clicks inside side menu from closing it
  sideMenu.addEventListener("click", (e) => {
    e.stopPropagation()
  })

  const auth = window.firebase.auth()
  const db = window.firebase.firestore()

  // Fix for orders link
  const ordersLink = document.querySelector(".dashboard-item[data-page='orders']")
  if (ordersLink) {
    const newOrdersLink = ordersLink.cloneNode(true)
    ordersLink.parentNode.replaceChild(newOrdersLink, ordersLink)
    newOrdersLink.addEventListener("click", (e) => {
      e.preventDefault()
      e.stopPropagation()
      console.log("Already on Orders page - preventing navigation")
    })
  }

  // Tab and content elements
  const tabButtons = document.querySelectorAll(".sidebar-button")
  const tabContents = document.querySelectorAll(".tab-content")
  const tabHeader = document.querySelector(".tab-header h2")

  // Function to switch tabs
  function switchTab(tabId) {
    // Update active tab button
    tabButtons.forEach((btn) => btn.classList.remove("active"))
    const activeButton = document.querySelector(`.sidebar-button[data-tab="${tabId}"]`)
    if (activeButton) {
      activeButton.classList.add("active")
    }

    // Update active tab content
    tabContents.forEach((content) => content.classList.remove("active"))
    const activeContent = document.getElementById(`${tabId}-content`)
    if (activeContent) {
      activeContent.classList.add("active")
    }

    // Update the tab header text
    if (tabHeader && activeButton) {
      tabHeader.textContent = activeButton.textContent
    }

    // Load orders for the selected tab
    loadOrders(tabId)
  }

  // Update the tab button click handlers
  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const tabId = button.getAttribute("data-tab")
      switchTab(tabId)
    })
  })

  // Check authentication status and load vendor orders
  auth.onAuthStateChanged(async (user) => {
    if (user) {
      console.log("Vendor is authenticated:", user.uid)
      // Update vendor profile in side menu
      updateVendorProfile(user)
      // Load orders for the initial active tab
      loadOrders("pending")
    } else {
      console.log("Vendor is not authenticated")
      // Redirect to login page
      window.location.href = "/CustomerLogin/UserLogin/UserLogin.html"
    }
  })

  // Function to update vendor profile in side menu
  async function updateVendorProfile(user) {
    try {
      const vendorDoc = await db.collection("vendors").doc(user.uid).get()

      if (vendorDoc.exists) {
        const vendorData = vendorDoc.data()

        // Update vendor name
        const userName = document.querySelector(".user-name")
        if (userName) {
          userName.textContent = vendorData.businessName || "Vendor"
        }

        // Update vendor email
        const userEmail = document.querySelector(".user-email")
        if (userEmail) {
          userEmail.textContent = vendorData.email || user.email || "No email"
        }

        // Update profile image if available
        const userAvatar = document.querySelector(".user-avatar")
        const profileImg = document.querySelector(".profile-img")
        if (vendorData.profilePicture) {
          if (userAvatar) userAvatar.src = vendorData.profilePicture
          if (profileImg) profileImg.src = vendorData.profilePicture
        }
      }
    } catch (error) {
      console.error("Error fetching vendor data:", error)
    }
  }

  // Function to load orders based on status
  async function loadOrders(status) {
    if (!auth.currentUser) return

    const vendorId = auth.currentUser.uid
    const statusMap = {
      pending: "pending",
      preparing: "preparing",
      ready: "ready",
      completed: "completed",
      cancelled: "cancelled",
    }

    const contentDiv = document.getElementById(`${status}-content`)
    contentDiv.innerHTML = '<div class="loader-container"><div class="loader"></div></div>'

    try {
      let ordersQuery
      try {
        ordersQuery = await db
          .collection("orders")
          .where("vendorId", "==", vendorId)
          .where("status", "==", statusMap[status])
          .orderBy("createdAt", "desc")
          .get()
      } catch (indexError) {
        console.log("Index error, falling back to unordered query:", indexError)
        ordersQuery = await db
          .collection("orders")
          .where("vendorId", "==", vendorId)
          .where("status", "==", statusMap[status])
          .get()
      }

      contentDiv.innerHTML = "" // Clear loading indicator

      if (ordersQuery.empty) {
        contentDiv.innerHTML = `
          <div class="empty-orders-message" style="text-align: center; padding: 30px 0;">
            <p>No ${status.replace(/-/g, " ")} orders found</p>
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
          <p>Error loading orders. Please try again later.</p>
          <p class="error-details">${error.message}</p>
        </div>
      `
    }
  }

  // Function to create an order card
  function createOrderCard(orderId, orderData) {
    const template = document.getElementById("order-template")
    const orderCard = template.content.cloneNode(true)

    // Set order details
    orderCard.querySelector(".order-number").textContent = `Order #${orderId.slice(-6)}`
    orderCard.querySelector(".order-date").textContent = formatDate(orderData.createdAt)

    // Set customer info
    const customerName = orderCard.querySelector(".customer-name")
    const customerType = orderCard.querySelector(".customer-type")
    if (customerName) customerName.textContent = orderData.customerName || "Customer"
    if (customerType) customerType.textContent = orderData.customerType || "Student"

    // Add order items
    const orderItems = orderCard.querySelector(".order-items")
    orderData.items.forEach((item) => {
      const itemElement = createOrderItem(item)
      orderItems.appendChild(itemElement)
    })

    // Set total amount
    const totalAmount = orderCard.querySelector(".total-amount")
    if (totalAmount) {
      totalAmount.textContent = `₱${orderData.total.toFixed(2)}`
    }

    // Set up action buttons based on order status
    const actionsDiv = orderCard.querySelector(".order-actions")
    setupOrderActions(actionsDiv, orderId, orderData.status)

    return orderCard
  }

  // Function to create an order item element
  function createOrderItem(item) {
    const template = document.getElementById("item-template")
    const itemElement = template.content.cloneNode(true)

    itemElement.querySelector(".item-name").textContent = item.name
    itemElement.querySelector(".item-quantity").textContent = `x${item.quantity}`
    itemElement.querySelector(".item-price").textContent = `₱${(item.price * item.quantity).toFixed(2)}`

    if (item.notes) {
      itemElement.querySelector(".item-notes").textContent = item.notes
    }

    return itemElement
  }

  // Function to set up order action buttons
  function setupOrderActions(actionsDiv, orderId, currentStatus) {
    // Clear existing buttons
    actionsDiv.innerHTML = ""

    // Add buttons based on current status
    switch (currentStatus) {
      case "pending":
        addActionButton(actionsDiv, "Accept Order", "order-accept-btn", () => {
          if (confirm("Are you sure you want to accept this order?")) {
            updateOrderStatus(orderId, "preparing")
          }
        })
        addActionButton(actionsDiv, "Cancel Order", "order-cancel-btn", () => {
          if (confirm("Are you sure you want to cancel this order?")) {
            updateOrderStatus(orderId, "cancelled")
          }
        })
        break

      case "preparing":
        addActionButton(actionsDiv, "Mark as Ready", "order-ready-btn", () => {
          if (confirm("Mark this order as ready for pickup?")) {
            updateOrderStatus(orderId, "ready")
          }
        })
        addActionButton(actionsDiv, "Cancel Order", "order-cancel-btn", () => {
          if (confirm("Are you sure you want to cancel this order? This action cannot be undone.")) {
            updateOrderStatus(orderId, "cancelled")
          }
        })
        break

      case "ready":
        addActionButton(actionsDiv, "Complete Order", "order-complete-btn", () => {
          if (confirm("Mark this order as completed?")) {
            updateOrderStatus(orderId, "completed")
          }
        })
        addActionButton(actionsDiv, "Back to Preparing", "order-preparing-btn", () => {
          if (confirm("Move this order back to preparing status?")) {
            updateOrderStatus(orderId, "preparing")
          }
        })
        break

      case "completed":
        addActionButton(actionsDiv, "View Details", "order-details-btn", () => {
          const orderCard = actionsDiv.closest(".order-card")
          const orderItems = orderCard.querySelector(".order-items")
          orderItems.style.display = orderItems.style.display === "none" ? "block" : "none"
        })
        break

      case "cancelled":
        addActionButton(actionsDiv, "View Details", "order-details-btn", () => {
          const orderCard = actionsDiv.closest(".order-card")
          const orderItems = orderCard.querySelector(".order-items")
          orderItems.style.display = orderItems.style.display === "none" ? "block" : "none"
        })
        break
    }
  }

  // Function to add an action button
  function addActionButton(container, text, className, onClick) {
    const button = document.createElement("button")
    button.textContent = text
    button.className = className
    button.addEventListener("click", onClick)
    container.appendChild(button)
  }

  // Function to update order status
  async function updateOrderStatus(orderId, newStatus) {
    try {
      const db = window.firebase.firestore()
      const orderRef = db.collection("orders").doc(orderId)
      
      // Get current timestamp
      const timestamp = window.firebase.firestore.FieldValue.serverTimestamp()
      
      // Update order status and add status history
      await orderRef.update({
        status: newStatus,
        updatedAt: timestamp,
        statusHistory: window.firebase.firestore.FieldValue.arrayUnion({
          status: newStatus,
          timestamp: timestamp,
          updatedBy: "vendor"
        })
      })

      // Show success message
      const statusMessages = {
        preparing: "Order is now being prepared",
        ready: "Order is ready for pickup",
        completed: "Order has been completed",
        cancelled: "Order has been cancelled"
      }
      
      if (statusMessages[newStatus]) {
        alert(statusMessages[newStatus])
      }

      // Switch to the appropriate tab based on new status
      switchTab(newStatus)

    } catch (error) {
      console.error("Error updating order status:", error)
      alert("Failed to update order status. Please try again.")
    }
  }

  // Function to format date
  function formatDate(timestamp) {
    if (!timestamp) return "N/A"

    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp)
    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  // Set up sign out functionality
  const signOutIcon = document.getElementById("side-menu-signout")
  const signOutModal = document.getElementById("signout-modal")
  const cancelSignOut = document.getElementById("cancel-signout")
  const confirmSignOut = document.getElementById("confirm-signout")

  if (signOutIcon && signOutModal) {
    signOutIcon.addEventListener("click", () => {
      signOutModal.style.display = "flex"
    })

    cancelSignOut.addEventListener("click", () => {
      signOutModal.style.display = "none"
    })

    confirmSignOut.addEventListener("click", async () => {
      try {
        await auth.signOut()
        window.location.href = "/CustomerLogin/UserLogin/UserLogin.html"
      } catch (error) {
        console.error("Error signing out:", error)
      }
    })

    // Close modal when clicking outside
    window.addEventListener("click", (e) => {
      if (e.target === signOutModal) {
        signOutModal.style.display = "none"
      }
    })
  }
}
