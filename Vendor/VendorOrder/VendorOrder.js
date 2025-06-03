// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.appspot.com",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a",
}

// Initialize Firebase ONLY if not already initialized
let app, auth, db

if (!firebase.apps.length) {
  app = firebase.initializeApp(firebaseConfig)

  // Initialize Firestore with settings BEFORE any other operations
  db = firebase.firestore()

  // Configure settings immediately after initialization
  db.settings({
    cacheSizeBytes: firebase.firestore.CACHE_SIZE_UNLIMITED,
  })

  // Enable offline persistence (this must come after settings)
  db.enablePersistence({ synchronizeTabs: true }).catch((err) => {
    if (err.code === "failed-precondition") {
      console.log("Persistence failed: Multiple tabs open")
    } else if (err.code === "unimplemented") {
      console.log("Persistence not supported by browser")
    } else {
      console.log("Persistence failed:", err.code)
    }
  })

  auth = firebase.auth()
} else {
  // Use existing app
  app = firebase.apps[0]
  auth = firebase.auth()
  db = firebase.firestore()
}

// In-memory cache for customer data to avoid repeated fetches
const customerCache = new Map()
const CACHE_EXPIRY = 5 * 60 * 1000 // 5 minutes

// Batch size for processing orders
const BATCH_SIZE = 10

// DOM Elements
const loadingScreen = document.getElementById("loadingScreen")
const tabButtons = document.querySelectorAll(".sidebar-button")
const tabContents = document.querySelectorAll(".tab-content")
const orderFilter = document.getElementById("order-filter")
const orderTemplate = document.getElementById("order-template")
const orderDetailsModal = document.getElementById("order-details-modal")
const closeModal = document.querySelector(".close-modal")
const messageContainer = document.getElementById("message-container")

// State
let currentTab = "pending"
let currentFilter = "all"
let orders = []
let currentVendorId = null
let unsubscribeOrders = null

// Initialize the page
document.addEventListener("DOMContentLoaded", () => {
  checkAuthState()
  setupEventListeners()
  setupProfileLink()
  monitorConnection()
})

// Optimized customer cache with expiry
function getCachedCustomer(userId) {
  const cached = customerCache.get(userId)
  if (cached && Date.now() - cached.timestamp < CACHE_EXPIRY) {
    return cached.data
  }
  return null
}

function setCachedCustomer(userId, data) {
  customerCache.set(userId, {
    data,
    timestamp: Date.now(),
  })
}

// Optimized batch customer fetching
async function fetchCustomersBatch(userIds) {
  if (!userIds || userIds.length === 0) return []

  const uncachedIds = userIds.filter((id) => !getCachedCustomer(id))

  if (uncachedIds.length === 0) {
    return userIds.map((id) => ({ userId: id, ...getCachedCustomer(id) }))
  }

  const customerPromises = []

  // Process in smaller batches to avoid overwhelming Firestore
  for (let i = 0; i < uncachedIds.length; i += BATCH_SIZE) {
    const batch = uncachedIds.slice(i, i + BATCH_SIZE)

    if (batch.length === 0) continue

    try {
      // Parallel fetch from both collections
      const studentPromise = db
        .collection("students")
        .where(firebase.firestore.FieldPath.documentId(), "in", batch)
        .get()
        .catch((err) => {
          console.warn("Error fetching students:", err)
          return { docs: [] }
        })

      const facultyPromise = db
        .collection("faculty")
        .where(firebase.firestore.FieldPath.documentId(), "in", batch)
        .get()
        .catch((err) => {
          console.warn("Error fetching faculty:", err)
          return { docs: [] }
        })

      customerPromises.push(
        Promise.all([studentPromise, facultyPromise]).then(([studentSnap, facultySnap]) => {
          const results = new Map()

          if (studentSnap && studentSnap.docs) {
            studentSnap.docs.forEach((doc) => {
              const data = doc.data()
              const customerInfo = {
                customerName: formatCustomerName(data, "student"),
                userType: "student",
                studentId: data.studentId || data.id || "",
              }
              setCachedCustomer(doc.id, customerInfo)
              results.set(doc.id, customerInfo)
            })
          }

          if (facultySnap && facultySnap.docs) {
            facultySnap.docs.forEach((doc) => {
              const data = doc.data()
              const customerInfo = {
                customerName: formatCustomerName(data, "faculty"),
                userType: "faculty",
                facultyId: data.facultyId || data.id || "",
              }
              setCachedCustomer(doc.id, customerInfo)
              results.set(doc.id, customerInfo)
            })
          }

          return results
        }),
      )
    } catch (error) {
      console.error("Error in batch processing:", error)
    }
  }

  try {
    const batchResults = await Promise.all(customerPromises)
    const allResults = new Map()

    batchResults.forEach((resultMap) => {
      if (resultMap && typeof resultMap.forEach === "function") {
        resultMap.forEach((value, key) => {
          allResults.set(key, value)
        })
      }
    })

    // Return results for all requested IDs
    return userIds.map((id) => {
      const cached = getCachedCustomer(id)
      const fetched = allResults.get(id)
      return {
        userId: id,
        ...(fetched ||
          cached || {
            customerName: "Unknown Customer",
            userType: "unknown",
          }),
      }
    })
  } catch (error) {
    console.error("Error processing customer batches:", error)
    // Return default data for all IDs
    return userIds.map((id) => ({
      userId: id,
      customerName: "Unknown Customer",
      userType: "unknown",
    }))
  }
}

function formatCustomerName(data, userType) {
  if (!data) return userType === "student" ? "Student" : "Faculty"

  const firstName = data.personal?.givenName || data.firstName || ""
  const lastName = data.personal?.familyName || data.lastName || ""
  const middleInitial = data.personal?.middleInitial ? data.personal.middleInitial + "." : ""

  const fullName = [firstName, middleInitial, lastName].filter(Boolean).join(" ")
  return fullName || (userType === "student" ? "Student" : "Faculty")
}

// Check authentication state
function checkAuthState() {
  auth.onAuthStateChanged((user) => {
    if (user) {
      // User is signed in
      currentVendorId = user.uid
      loadVendorData(user.uid)
      loadOrders()
      updateUserProfile(user)
    } else {
      // No user is signed in, redirect to login
      if (unsubscribeOrders) {
        unsubscribeOrders()
        unsubscribeOrders = null
      }
      window.location.href = "../../Vendor/VendorLogin/VendorLogin.html"
    }
  })
}

// Load vendor data
async function loadVendorData(vendorId) {
  try {
    const vendorDoc = await db.collection("vendors").doc(vendorId).get()
    if (vendorDoc.exists) {
      const vendorData = vendorDoc.data()
      updateVendorUI(vendorData)
    }
  } catch (error) {
    if (error.code === "unavailable" || error.message.includes("client is offline")) {
      showMessage("Connecting to server...", "info")
    } else {
      console.error("Error loading vendor data:", error)
      showMessage("Error loading vendor data", "error")
    }
  }
}

// Update vendor UI with data
function updateVendorUI(vendorData) {
  // Update vendor name and email
  const userNameElements = document.querySelectorAll(".user-name")
  const userEmailElements = document.querySelectorAll(".user-email")

  userNameElements.forEach((el) => {
    if (vendorData.businessName) {
      el.textContent = vendorData.businessName
    } else if (vendorData.firstName && vendorData.lastName) {
      el.textContent = `${vendorData.firstName} ${vendorData.lastName}`
    }
  })

  if (vendorData.email) {
    userEmailElements.forEach((el) => {
      el.textContent = vendorData.email
    })
  }

  // Update profile picture if available
  if (vendorData.profilePicture) {
    document.querySelectorAll(".user-avatar").forEach((img) => {
      img.src = vendorData.profilePicture
    })
  }
}

// Optimized order loading with better error handling
async function loadOrders() {
  try {
    showLoading(true)

    if (unsubscribeOrders) {
      unsubscribeOrders()
    }

    // Use compound query for better performance with error handling
    const query = db.collection("orders").orderBy("createdAt", "desc").limit(50) // Limit initial load

    unsubscribeOrders = query.onSnapshot(
      async (querySnapshot) => {
        try {
          const rawOrders = []
          const userIds = new Set()

          // First pass: collect order data and user IDs
          querySnapshot.forEach((doc) => {
            const orderData = {
              id: doc.id,
              ...doc.data(),
              createdAt: doc.data().createdAt?.toDate() || new Date(),
            }
            rawOrders.push(orderData)

            if (orderData.userId) {
              userIds.add(orderData.userId)
            }
          })

          // Batch fetch customer data
          const customerData = await fetchCustomersBatch(Array.from(userIds))
          const customerMap = new Map(customerData.map((c) => [c.userId, c]))

          // Merge order and customer data
          orders = rawOrders.map((order) => ({
            ...order,
            ...(customerMap.get(order.userId) || {
              customerName: order.userName || "Unknown Customer",
              userType: order.userType || "unknown",
            }),
          }))

          // Sort by creation date
          orders.sort((a, b) => b.createdAt - a.createdAt)

          renderOrders()
          showLoading(false)
        } catch (error) {
          console.error("Error processing orders snapshot:", error)
          showMessage("Error processing orders", "error")
          showLoading(false)
        }
      },
      (error) => {
        console.error("Error fetching orders:", error)
        handleFirestoreError(error)
        showLoading(false)
      },
    )
  } catch (error) {
    console.error("Error setting up order listener:", error)
    handleFirestoreError(error)
    showLoading(false)
  }
}

// Error handling for Firestore issues
function handleFirestoreError(error) {
  if (error.code === "unavailable" || error.message.includes("client is offline")) {
    showMessage("Connecting to server...", "info")
  } else if (error.code === "permission-denied") {
    showMessage("Access denied. Please check your permissions.", "error")
  } else if (error.code === "quota-exceeded") {
    showMessage("Daily quota exceeded. Please try again later.", "error")
  } else {
    showMessage("Connection error. Retrying...", "warning")
  }
}

// Render orders based on current tab and filter
function renderOrders() {
  // Filter orders by status
  let filteredOrders = orders.filter((order) => {
    if (currentTab === "pending") return order.status === "pending"
    if (currentTab === "preparing") return order.status === "preparing"
    if (currentTab === "ready") return order.status === "ready"
    if (currentTab === "completed") return order.status === "completed"
    if (currentTab === "cancelled") return order.status === "cancelled"
    return true
  })

  // Filter by order type if filter is set
  if (currentFilter !== "all") {
    filteredOrders = filteredOrders.filter((order) => order.userType === currentFilter)
  }

  // Get the current tab content element
  const tabContent = document.getElementById(`${currentTab}-content`)
  if (!tabContent) return

  // Get table, loader, and empty state elements
  const tableContainer = tabContent.querySelector(".table-container")
  const tableBody = tabContent.querySelector("tbody")
  const loaderContainer = tabContent.querySelector(".loader-container")
  const emptyState = tabContent.querySelector(".empty-state")

  // Clear current table content
  if (tableBody) {
    tableBody.innerHTML = ""
  }

  // Show loader, hide table and empty state
  if (loaderContainer) loaderContainer.style.display = "flex"
  if (tableContainer) tableContainer.style.display = "none"
  if (emptyState) emptyState.style.display = "none"

  // Show empty state if no orders
  if (filteredOrders.length === 0) {
    if (loaderContainer) loaderContainer.style.display = "none"
    if (tableContainer) tableContainer.style.display = "none"
    if (emptyState) {
      emptyState.style.display = "flex"
      // Update empty state message based on current tab
      const emptyStateTitle = emptyState.querySelector("h3")
      const emptyStateText = emptyState.querySelector("p")
      if (emptyStateTitle) emptyStateTitle.textContent = `No ${currentTab} orders`
      if (emptyStateText) emptyStateText.textContent = `There are no ${currentTab} orders to display.`
    }
    return
  }

  // Use DocumentFragment for efficient DOM manipulation
  const fragment = document.createDocumentFragment()

  // Render orders in batches to avoid blocking UI
  const renderBatch = (startIndex = 0) => {
    const endIndex = Math.min(startIndex + BATCH_SIZE, filteredOrders.length)

    for (let i = startIndex; i < endIndex; i++) {
      const orderElement = createOrderElement(filteredOrders[i])
      if (orderElement) {
        fragment.appendChild(orderElement)
      }
    }

    if (endIndex < filteredOrders.length) {
      // Use requestAnimationFrame for non-blocking rendering
      requestAnimationFrame(() => renderBatch(endIndex))
    } else {
      // All orders rendered, update DOM
      if (tableBody) {
        tableBody.appendChild(fragment)
      }
      // Hide loader, show table
      if (loaderContainer) loaderContainer.style.display = "none"
      if (tableContainer) tableContainer.style.display = "block"
    }
  }

  renderBatch()
}

// Create order element from template
function createOrderElement(order) {
  if (!orderTemplate || !orderTemplate.content) {
    console.error("Order template not found")
    return null
  }

  const orderElement = orderTemplate.content.cloneNode(true)
  const orderRow = orderElement.querySelector(".order-row")

  // Set order ID
  const orderIdElement = orderElement.querySelector(".order-id")
  if (orderIdElement) {
    orderIdElement.textContent = order.id.substring(0, 8).toUpperCase()
  }

  // Set customer info
  const customerName = orderElement.querySelector(".customer-name")
  if (customerName) {
    customerName.textContent = order.customerName || "Unknown Customer"
  }

  // Set order type (student/faculty)
  const orderType = orderElement.querySelector(".order-type")
  if (orderType) {
    const userTypeText = order.userType === "student" ? "Student" : order.userType === "faculty" ? "Faculty" : "User"
    orderType.textContent = userTypeText
  }

  // Set status
  const statusBadge = orderElement.querySelector(".status-badge")
  if (statusBadge) {
    statusBadge.textContent = order.status.charAt(0).toUpperCase() + order.status.slice(1)
    statusBadge.className = "status-badge"
    statusBadge.classList.add(`status-${order.status}`)
  }

  // Set order items
  const orderItemsContainer = orderElement.querySelector(".order-items")
  const itemQuantitiesContainer = orderElement.querySelector(".item-quantities")

  if (orderItemsContainer && itemQuantitiesContainer && order.items) {
    // Clear existing content
    orderItemsContainer.innerHTML = ""
    itemQuantitiesContainer.innerHTML = ""

    // Add each item and its quantity
    order.items.forEach((item) => {
      // Create item name element
      const itemElement = document.createElement("div")
      itemElement.className = "order-item"
      itemElement.textContent = item.name || "Unknown Item"
      orderItemsContainer.appendChild(itemElement)

      // Create quantity element
      const quantityElement = document.createElement("div")
      quantityElement.className = "item-quantity"
      quantityElement.textContent = item.quantity || 0
      itemQuantitiesContainer.appendChild(quantityElement)
    })
  }

  // Set up action buttons
  const actionsCell = orderElement.querySelector(".order-actions")
  if (actionsCell) {
    actionsCell.innerHTML = "" // Clear existing buttons

    // Create buttons based on order status
    if (order.status === "pending") {
      // Accept button
      const acceptBtn = document.createElement("button")
      acceptBtn.className = "btn btn-accept"
      acceptBtn.textContent = "Accept"
      acceptBtn.title = "Accept Order"
      acceptBtn.addEventListener("click", () => updateOrderStatus(order.id, "preparing"))
      actionsCell.appendChild(acceptBtn)

      // Reject button
      const rejectBtn = document.createElement("button")
      rejectBtn.className = "btn btn-reject"
      rejectBtn.textContent = "Reject"
      rejectBtn.title = "Reject Order"
      rejectBtn.addEventListener("click", () => updateOrderStatus(order.id, "cancelled"))
      actionsCell.appendChild(rejectBtn)
    } else if (order.status === "preparing") {
      // Ready button
      const readyBtn = document.createElement("button")
      readyBtn.className = "btn btn-ready"
      readyBtn.textContent = "Ready"
      readyBtn.title = "Mark as Ready for Pickup"
      readyBtn.addEventListener("click", () => updateOrderStatus(order.id, "ready"))
      actionsCell.appendChild(readyBtn)
    } else if (order.status === "ready") {
      // Complete button
      const completeBtn = document.createElement("button")
      completeBtn.className = "btn btn-complete"
      completeBtn.textContent = "Complete"
      completeBtn.title = "Complete Order"
      completeBtn.addEventListener("click", () => updateOrderStatus(order.id, "completed"))
      actionsCell.appendChild(completeBtn)
    }

    // Always add details button
    const detailsBtn = document.createElement("button")
    detailsBtn.className = "btn btn-details"
    detailsBtn.textContent = "Details"
    detailsBtn.title = "View Order Details"
    detailsBtn.addEventListener("click", () => showOrderDetails(order))
    actionsCell.appendChild(detailsBtn)
  }

  return orderElement
}

// Update order status with transaction
async function updateOrderStatus(orderId, newStatus) {
  try {
    showLoading(true)

    // Use transaction for consistency
    await db.runTransaction(async (transaction) => {
      const orderRef = db.collection("orders").doc(orderId)
      const orderDoc = await transaction.get(orderRef)

      if (!orderDoc.exists) {
        throw new Error("Order not found")
      }

      const orderData = orderDoc.data()

      // Update order status
      transaction.update(orderRef, {
        status: newStatus,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      })

      // Create notification if needed
      if (orderData.userId && (newStatus === "preparing" || newStatus === "ready")) {
        const notificationRef = db.collection("notifications").doc()
        transaction.set(notificationRef, {
          userId: orderData.userId,
          orderId: orderId,
          type: "status_update",
          status: newStatus,
          read: false,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          vendorId: currentVendorId,
          vendorName: orderData.vendorName || "Vendor",
          title: newStatus === "preparing" ? "Your order is being prepared" : "Your order is ready for pickup!",
          message:
            newStatus === "preparing"
              ? `Your order #${orderData.orderNumber || orderId} is now being prepared.`
              : `Your order #${orderData.orderNumber || orderId} is ready for pickup. Please collect it from the counter.`,
        })
      }
    })

    // Update local state
    const orderIndex = orders.findIndex((o) => o.id === orderId)
    if (orderIndex !== -1) {
      orders[orderIndex].status = newStatus
    }

    renderOrders()
    showMessage(`Order marked as ${newStatus}`, "success")

    // Close modal if open
    if (orderDetailsModal && orderDetailsModal.classList.contains("active")) {
      orderDetailsModal.classList.remove("active")
    }
  } catch (error) {
    console.error("Error updating order status:", error)
    showMessage("Error updating order status", "error")
  } finally {
    showLoading(false)
  }
}

// Show order details in modal
function showOrderDetails(order) {
  if (!orderDetailsModal) return

  const modalBody = orderDetailsModal.querySelector(".modal-body .order-details")
  if (!modalBody) return

  // Create order details HTML
  let itemsHtml = ""
  const total = order.items ? order.items.reduce((sum, item) => sum + (item.price || 0) * (item.quantity || 0), 0) : 0

  if (order.items) {
    order.items.forEach((item) => {
      itemsHtml += `
        <div class="order-item">
          <div class="item-name">${item.name || "Unknown Item"}</div>
          <div class="item-quantity">x${item.quantity || 0}</div>
          <div class="item-price">₱${((item.price || 0) * (item.quantity || 0)).toFixed(2)}</div>
        </div>
      `
    })
  }

  modalBody.innerHTML = `
    <div class="order-detail-section">
      <h4>Order #${order.id.substring(0, 8).toUpperCase()}</h4>
      <p><strong>Status:</strong> <span class="status-badge status-${order.status}">
        ${order.status.charAt(0).toUpperCase() + order.status.slice(1)}
      </span></p>
      <p><strong>Customer:</strong> ${order.customerName || "Unknown"}</p>
      <p><strong>Type:</strong> ${order.userType === "student" ? "Student" : "Faculty"}</p>
      <p><strong>Order Time:</strong> ${formatOrderDate(order.createdAt)}</p>
    </div>
    
    <div class="order-detail-section">
      <h4>Order Items</h4>
      <div class="order-items">
        ${itemsHtml}
      </div>
      <div class="order-total">
        <strong>Total: ₱${total.toFixed(2)}</strong>
      </div>
    </div>
  `

  // Show modal
  orderDetailsModal.classList.add("active")
}

// Helper function to format order date
function formatOrderDate(dateValue) {
  if (!dateValue) return "N/A"

  try {
    // Check if it's a Firestore Timestamp (has toDate method)
    if (typeof dateValue.toDate === "function") {
      return dateValue.toDate().toLocaleString()
    }

    // Check if it's already a Date object
    if (dateValue instanceof Date) {
      return dateValue.toLocaleString()
    }

    // If it's a timestamp number
    if (typeof dateValue === "number") {
      return new Date(dateValue).toLocaleString()
    }

    // If it's an ISO string
    if (typeof dateValue === "string") {
      return new Date(dateValue).toLocaleString()
    }

    // Fallback
    return "Invalid Date"
  } catch (error) {
    console.error("Error formatting date:", error)
    return "Error formatting date"
  }
}

// Setup event listeners
function setupEventListeners() {
  // Tab switching
  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const tab = button.getAttribute("data-tab")
      switchTab(tab)
    })
  })

  // Order filter
  if (orderFilter) {
    orderFilter.addEventListener("change", (e) => {
      currentFilter = e.target.value
      renderOrders()
    })
  }

  // Close modal
  if (closeModal) {
    closeModal.addEventListener("click", () => {
      orderDetailsModal.classList.remove("active")
    })
  }

  // Close modal when clicking outside
  window.addEventListener("click", (e) => {
    if (e.target === orderDetailsModal) {
      orderDetailsModal.classList.remove("active")
    }
  })

  // Add hamburger menu toggle functionality
  const hamburger = document.getElementById("hamburger")
  if (hamburger) {
    hamburger.addEventListener("click", () => {
      document.body.classList.toggle("drawer-open")
    })
  }

  // Close side menu when clicking on overlay
  const overlay = document.querySelector(".overlay")
  if (overlay) {
    overlay.addEventListener("click", () => {
      document.body.classList.remove("drawer-open")
    })
  }

  // Navigation and Sign out
  document.addEventListener("click", (e) => {
    // Handle dashboard item clicks
    const dashboardItem = e.target.closest(".dashboard-item")
    if (dashboardItem) {
      e.preventDefault()
      const target = dashboardItem.getAttribute("data-page")
      if (target === "menu") {
        window.location.href = "/MenuListVendor.html"
      } else if (target === "orders") {
        window.location.href = "/Vendor/VendorOrder/VendorOrder.html"
      }
    }

    // Handle sign out
    if (e.target.closest("#side-menu-signout, .signout-button")) {
      e.preventDefault()
      handleSignOut()
    }
  })
}

// Switch between tabs
function switchTab(tab) {
  // Update active tab button
  tabButtons.forEach((btn) => {
    if (btn.getAttribute("data-tab") === tab) {
      btn.classList.add("active")
    } else {
      btn.classList.remove("active")
    }
  })

  // Update tab content
  tabContents.forEach((content) => {
    content.classList.remove("active")
    if (content.id === `${tab}-content`) {
      content.classList.add("active")
    }
  })

  // Update current tab and re-render
  currentTab = tab
  const tabHeader = document.querySelector(".tab-header h2")
  if (tabHeader) {
    tabHeader.textContent = `${tab.charAt(0).toUpperCase() + tab.slice(1).replace("-", " ")} Orders`
  }

  renderOrders()
}

// Show loading screen
function showLoading(show) {
  if (loadingScreen) {
    if (show) {
      loadingScreen.style.display = "flex"
    } else {
      loadingScreen.style.display = "none"
    }
  }
}

// Show message to user
function showMessage(message, type = "info") {
  if (!messageContainer) return

  const messageElement = document.createElement("div")
  messageElement.className = `message ${type}`
  messageElement.textContent = message

  messageContainer.appendChild(messageElement)

  // Remove message after 3 seconds
  setTimeout(() => {
    messageElement.classList.add("fade-out")
    setTimeout(() => {
      if (messageElement.parentNode) {
        messageElement.remove()
      }
    }, 300)
  }, 3000)
}

// Update user profile in the UI
async function updateUserProfile(user) {
  try {
    // Show loading state
    document.querySelectorAll(".user-avatar").forEach((el) => el.classList.add("loading"))
    document.querySelectorAll(".user-name").forEach((el) => (el.textContent = "Loading..."))
    document.querySelectorAll(".user-email").forEach((el) => (el.textContent = ""))

    // Set default values immediately in case we're offline
    const defaultName = user.displayName || "Vendor"
    const defaultEmail = user.email || ""

    // Function to update UI with user data
    const updateUI = (userData) => {
      // Update name
      const displayName =
        userData?.businessName ||
        userData?.companyName ||
        (userData?.firstName && userData?.lastName ? `${userData.firstName} ${userData.lastName}` : null) ||
        userData?.name ||
        defaultName

      document.querySelectorAll(".user-name").forEach((el) => {
        el.textContent = displayName
      })

      // Update email
      const email = userData?.email || defaultEmail
      document.querySelectorAll(".user-email").forEach((el) => {
        el.textContent = email
      })

      // Update avatar
      const profilePicture = userData?.profilePictureUrl || userData?.profilePicture || userData?.photoURL || null

      document.querySelectorAll(".user-avatar").forEach((avatarContainer) => {
        if (profilePicture) {
          if (avatarContainer.tagName === "DIV") {
            avatarContainer.innerHTML = `<img src="${profilePicture}" alt="Vendor Profile" onerror="this.onerror=null; this.src='../../FinalAssets/default-avatar.png';">`
          } else if (avatarContainer.tagName === "IMG") {
            avatarContainer.src = profilePicture
            avatarContainer.onerror = function () {
              this.onerror = null
              this.src = "../../FinalAssets/default-avatar.png"
            }
          }
        } else {
          // No profile picture - show default icon
          if (avatarContainer.tagName === "DIV") {
            avatarContainer.innerHTML = '<i class="fas fa-user"></i>'
          }
        }
        avatarContainer.classList.remove("loading")
      })
    }

    // Set initial default values
    updateUI({})

    // Function to attempt fetching vendor data with retries
    const fetchVendorData = async (retries = 3, delay = 1000) => {
      for (let i = 0; i < retries; i++) {
        try {
          // First try to get vendor data
          const vendorDoc = await db.collection("vendors").doc(user.uid).get()
          if (vendorDoc.exists) {
            console.log("Found vendor data in vendors collection")
            return vendorDoc.data()
          }

          // Fallback to faculty collection for vendors
          const facultyDoc = await db.collection("faculty").doc(user.uid).get()
          if (facultyDoc.exists && facultyDoc.data().isVendor === true) {
            console.log("Found vendor data in faculty collection")
            return facultyDoc.data()
          }

          // If we get here, no data was found
          return null
        } catch (error) {
          if (error.code === "unavailable" || error.message.includes("client is offline")) {
            if (i < retries - 1) {
              console.log(`Retrying vendor data fetch (attempt ${i + 1}/${retries})...`)
              await new Promise((resolve) => setTimeout(resolve, delay))
              continue
            }
          }
          throw error
        }
      }
      return null
    }

    // Attempt to fetch vendor data
    const userData = await fetchVendorData()
    if (userData) {
      updateUI(userData)
    } else {
      console.log("No vendor data found, using defaults")
      updateUI({})
    }
  } catch (error) {
    console.error("Error updating user profile:", error)
    // Set defaults on error
    document.querySelectorAll(".user-name").forEach((el) => {
      el.textContent = user.displayName || "Vendor"
    })
    document.querySelectorAll(".user-email").forEach((el) => {
      el.textContent = user.email || ""
    })
    document.querySelectorAll(".user-avatar").forEach((el) => {
      el.innerHTML = '<i class="fas fa-user"></i>'
      el.classList.remove("loading")
    })
  }
}

// Handle user sign out
function handleSignOut() {
  // Show the sign-out confirmation modal
  const signoutModal = document.getElementById("signout-modal")
  if (signoutModal) {
    signoutModal.classList.add("active")
    document.body.style.overflow = "hidden" // Prevent scrolling when modal is open

    // Add event listeners for the modal buttons
    const cancelBtn = document.getElementById("cancel-signout")
    const confirmBtn = document.getElementById("confirm-signout")
    const closeBtn = document.getElementById("close-signout-modal")

    // Function to close the modal
    const closeModal = () => {
      signoutModal.classList.remove("active")
      document.body.style.overflow = "" // Re-enable scrolling
    }

    // Event listeners for the modal
    if (cancelBtn) {
      cancelBtn.onclick = closeModal
    }

    if (closeBtn) {
      closeBtn.onclick = closeModal
    }

    if (confirmBtn) {
      confirmBtn.onclick = () => {
        auth
          .signOut()
          .then(() => {
            // Sign-out successful.
            window.location.href = "../../Vendor/VendorLogin/VendorLogin.html"
          })
          .catch((error) => {
            // An error happened.
            console.error("Error signing out:", error)
            showMessage("Error signing out. Please try again.", "error")
            closeModal()
          })
      }
    }

    // Close modal when clicking outside of it
    window.onclick = (event) => {
      if (event.target === signoutModal) {
        closeModal()
      }
    }
  } else {
    // Fallback if modal doesn't exist
    auth.signOut().then(() => {
      window.location.href = "../../Vendor/VendorLogin/VendorLogin.html"
    })
  }
}

// Set up profile link navigation
function setupProfileLink() {
  const profileLink = document.querySelector(".user-profile .profile-link")
  if (profileLink) {
    // Clear any existing click handlers
    profileLink.onclick = null
    // Set the correct href
    profileLink.href = "/Vendor/VendorProfile/VendorProfile.html"
    // Add a new click handler to ensure navigation works
    profileLink.addEventListener("click", (e) => {
      e.preventDefault()
      window.location.href = "/Vendor/VendorProfile/VendorProfile.html"
      return false
    })
  }
}

// Add monitorConnection function
function monitorConnection() {
  // Simple connection monitoring without using .info/connected
  let isOnline = navigator.onLine

  window.addEventListener("online", () => {
    isOnline = true
    showMessage("Connected to server", "success")
  })

  window.addEventListener("offline", () => {
    isOnline = false
    showMessage("Connection lost. Working offline...", "warning")
  })

  // Initial connection check
  if (isOnline) {
    showMessage("Connected to server", "success")
  } else {
    showMessage("Working offline...", "info")
  }
}

// Cleanup function for better memory management
function cleanup() {
  if (unsubscribeOrders) {
    unsubscribeOrders()
    unsubscribeOrders = null
  }
  customerCache.clear()
}

// Handle page unload
window.addEventListener("beforeunload", cleanup)
