// Function to format date as 'Month Day, Year'
function formatDate(date) {
  if (!(date instanceof Date)) {
    date = date.toDate();
  }
  const options = { year: 'numeric', month: 'long', day: 'numeric' };
  return date.toLocaleDateString('en-US', options);
}

// Function to format time as 'HH:MM AM/PM'
function formatTime(date) {
  if (!(date instanceof Date)) {
    date = date.toDate();
  }
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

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

  // Import Firebase modules
  const firebase = window.firebase

  // Initialize Firebase
  try {
    // Check if Firebase is already initialized
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig)
    }

    const auth = firebase.auth()
    const db = firebase.firestore()
    console.log("Firebase initialized successfully in FacultyOrder.js")

    // Initialize the order page functionality
    await initializeOrderPage(auth, db)
  } catch (error) {
    console.error("Error initializing Firebase:", error)
  } finally {
    // Hide loading screen when done initializing
    setTimeout(hideLoadingScreen, 500)
  }
})

// Function to initialize order page functionality
function initializeOrderPage(auth, db) {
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

  if (hamburger) {
    hamburger.addEventListener("click", () => {
      body.classList.toggle("drawer-open")
      // Store the menu state in localStorage
      localStorage.setItem("menuOpen", body.classList.contains("drawer-open"))
    })
  }

  // Restore menu state from localStorage on page load
  const menuOpen = localStorage.getItem("menuOpen") === "true"
  if (menuOpen) {
    body.classList.add("drawer-open")
  }

  // Close menu when clicking outside
  if (container && sideMenu && hamburger) {
    container.addEventListener("click", (e) => {
      if (body.classList.contains("drawer-open") && !sideMenu.contains(e.target) && !hamburger.contains(e.target)) {
        body.classList.remove("drawer-open")
        localStorage.setItem("menuOpen", "false")
      }
    })
  }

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
      const contentId = `${tabId}-content`
      
      // Hide all tab contents first
      tabContents.forEach((content) => {
        content.classList.remove("active")
      })
      
      // Show the selected tab content
      const activeContent = document.getElementById(contentId)
      if (activeContent) {
        activeContent.classList.add("active")
      }

      // Update the tab header text
      if (tabHeader) {
        const displayText = tabId === 'to-pick-up' ? 'To Pick Up' : 
                         tabId === 'receipts' ? 'Receipts' :
                         tabId.charAt(0).toUpperCase() + tabId.slice(1)
        tabHeader.textContent = displayText
      }

      // Load orders for the selected tab
      loadOrders(tabId, auth, db)
    })
  })

  // Check authentication status and load user orders
  auth.onAuthStateChanged(async (user) => {
    if (user) {
      console.log("User is authenticated:", user.uid)
      // Update user profile in side menu
      await updateUserProfile(user, db)

      // Initialize cart service with the current user
      if (window.cartService) {
        await window.cartService.initialize(user)
        updateCartCount()

        // Add listener for cart changes
        window.cartService.addListener(() => {
          updateCartCount()
        })
      }

      // Load orders for the initial active tab
      loadOrders("to-pick-up", auth, db)
    } else {
      console.log("User is not authenticated")
      // Redirect to login page
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
    }
  })

  // Function to update user profile in side menu
  async function updateUserProfile(user, db) {
    try {
      // Try to get faculty data first
      let userDoc = await db.collection("faculty").doc(user.uid).get()
      let isFaculty = true;

      if (!userDoc.exists) {
        // If not found in faculty collection, try users collection
        userDoc = await db.collection("users").doc(user.uid).get()
        isFaculty = false;
      }

      if (userDoc.exists) {
        const userData = userDoc.data()
        console.log("User data loaded:", userData);

        // Update user name
        const userName = document.querySelector(".user-name")
        if (userName) {
          if (isFaculty && userData.personal) {
            // Faculty collection format
            const name = `${userData.personal.givenName || ""} ${userData.personal.middleInitial ? userData.personal.middleInitial + "." : ""} ${userData.personal.familyName || ""}`.replace(/\s+/g, ' ').trim();
            userName.textContent = name || "Faculty";
            console.log("Set faculty name:", name);
          } else {
            // Users collection format
            userName.textContent = userData.name || "User"
            console.log("Set user name:", userData.name || "User");
          }
        }


        // Update user email
        const userEmail = document.querySelector(".user-email")
        if (userEmail) {
          const email = isFaculty ? 
            (userData.account?.email || userData.email || user.email) : 
            (userData.email || user.email);
          userEmail.textContent = email || "No email"
          console.log("Set email:", email);
        }

        // Update profile image if available
        const userAvatar = document.querySelector(".user-avatar")
        const profileImg = document.querySelector(".profile-img")
        
        // Check for Base64 encoded image in the faculty profile
        if (userData.profilePictureBase64 && userData.profilePictureMimeType) {
          const dataUrl = `data:${userData.profilePictureMimeType};base64,${userData.profilePictureBase64}`;
          if (userAvatar) userAvatar.src = dataUrl;
          if (profileImg) profileImg.src = dataUrl;
          console.log("Profile picture loaded from Base64 data");
        } 
        // Fallback to profilePicture URL if Base64 is not available
        else if (userData.profilePicture) {
          if (userAvatar) userAvatar.src = userData.profilePicture;
          if (profileImg) profileImg.src = userData.profilePicture;
          console.log("Profile picture loaded from URL");
        } else {
          console.log("No profile picture found in user data");
        }
      }
    } catch (error) {
      console.error("Error fetching user data:", error)
    }
  }

  // Function to load orders based on status
  async function loadOrders(status, auth, db) {
    if (!auth.currentUser) return

    const userId = auth.currentUser.uid
    const statusMap = {
      "to-pick-up": ["pending", "preparing", "ready"],
      completed: "completed",
      cancelled: "cancelled",
      receipts: "completed" // For receipts tab, we'll show completed orders
    }

    const contentDiv = document.getElementById(`${status}-content`)
    if (!contentDiv) {
      console.error(`Content div for ${status} not found`)
      return
    }

    contentDiv.innerHTML = '<div class="loader-container"><div class="loader"></div></div>'

    try {
      let ordersQuery;
      
      if (status === 'receipts') {
        // For receipts tab, get all completed orders
        try {
          ordersQuery = await db
            .collection("orders")
            .where("userId", "==", userId)
            .where("status", "==", statusMap[status])
            .orderBy("createdAt", "desc")
            .get();
            
          displayReceipts(ordersQuery.docs, contentDiv, db);
          return;
        } catch (error) {
          console.error("Error loading receipts:", error);
          contentDiv.innerHTML = `
            <div class="error-message">
              <i class="fas fa-exclamation-circle"></i>
              <p>Error loading receipts. Please try again later.</p>
            </div>
          `;
          return;
        }
      }
      
      // For 'to-pick-up', show pending, preparing, and ready orders
      if (status === 'to-pick-up') {
        try {
          ordersQuery = await db
            .collection("orders")
            .where("userId", "==", userId)
            .where("status", "in", statusMap[status])
            .orderBy("createdAt", "desc")
            .get();
        } catch (indexError) {
          console.log("Index error, falling back to unordered query:", indexError);
          ordersQuery = await db
            .collection("orders")
            .where("userId", "==", userId)
            .where("status", "in", statusMap[status])
            .get();
        }
      } else {
        // For other tabs, load orders as before
        try {
          ordersQuery = await db
            .collection("orders")
            .where("userId", "==", userId)
            .where("status", "==", statusMap[status])
            .orderBy("createdAt", "desc")
            .get();
        } catch (indexError) {
          console.log("Index error, falling back to unordered query:", indexError);
          // If there's an index error, fall back to just filtering without sorting
          ordersQuery = await db
            .collection("orders")
            .where("userId", "==", userId)
            .where("status", "==", statusMap[status])
            .get();
        }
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
        // Pass auth to createOrderCard
        const orderCard = createOrderCard(doc.id, orderData, auth, db)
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
  function createOrderCard(orderId, orderData, auth, db) {
    const template = document.getElementById("order-template")
    const orderCard = template.content.cloneNode(true)

    // Set order number from orderData or fallback to document ID
    const displayOrderNumber = orderData.orderNumber || orderId.substring(0, 6).toUpperCase()
    orderCard.querySelector(".order-number").textContent = `Order #${displayOrderNumber}`

    // Format dates
    const orderDate = orderData.createdAt ? orderData.createdAt.toDate() : new Date()
    const formattedDate = formatDate(orderDate)
    
    // Format pickup time if available
    if (orderData.pickupTime) {
      const pickupTime = orderData.pickupTime.toDate ? orderData.pickupTime.toDate() : new Date(orderData.pickupTime);
      const formattedPickupTime = formatTime(pickupTime);
      const pickupTimeElement = orderCard.querySelector(".pickup-time");
      if (pickupTimeElement) {
        pickupTimeElement.textContent = formattedPickupTime;
      }
    } else {
      // Hide pickup time container if no pickup time is available
      const pickupTimeContainer = orderCard.querySelector(".pickup-time-container");
      if (pickupTimeContainer) {
        pickupTimeContainer.style.display = 'none';
      }
    }
    
    // Add status badge for cancelled orders
    // Add status badge to footer for pending, preparing, ready, and cancelled statuses
    if (['pending', 'preparing', 'ready', 'cancelled'].includes(orderData.status)) {
      const footer = orderCard.querySelector('.order-card-footer');
      if (footer) {
        const statusBadge = document.createElement('div');
        statusBadge.className = `status-badge ${orderData.status}`;
        statusBadge.textContent = orderData.status.toLowerCase();
        statusBadge.style.textTransform = 'lowercase';
        
        // Create a container for the left side of the footer
        const footerLeft = document.createElement('div');
        footerLeft.className = 'order-footer-left';
        
        // Insert the status badge at the beginning of the footer
        footer.insertBefore(footerLeft, footer.firstChild);
        footerLeft.appendChild(statusBadge);
      }
    }
    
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
    const readyButton = orderCard.querySelector(".order-ready-btn");
    const pickedButton = orderCard.querySelector(".order-picked-btn");
    const cancelOrderBtn = orderCard.querySelector(".cancel-order-btn");
    
    // Show action buttons based on order status
    if (orderData.status === 'pending' || orderData.status === 'preparing' || orderData.status === 'ready') {
      const orderFooter = orderCard.querySelector(".order-card-footer");
      if (orderFooter) {
        // Create actions container if it doesn't exist
        let actionsContainer = orderFooter.querySelector('.order-actions');
        if (!actionsContainer) {
          actionsContainer = document.createElement('div');
          actionsContainer.className = 'order-actions';
          orderFooter.appendChild(actionsContainer);
        }
        
        // Show cancel button for pending and preparing status
        if (orderData.status === 'pending' || orderData.status === 'preparing') {
          if (cancelOrderBtn) {
            cancelOrderBtn.style.display = 'inline-flex';
            actionsContainer.appendChild(cancelOrderBtn);
          }
        }
        
        // Show picked up button for ready status
        if (orderData.status === 'ready' && pickedButton) {
          pickedButton.style.display = 'inline-flex';
          actionsContainer.appendChild(pickedButton);
        }
      }
    }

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
          openCancelOrderModal(orderData, auth, db)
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
            showMessageToast("Order marked as ready!", "success")
            loadOrders("to-pick-up", auth, db)
            loadOrders("completed", auth, db)
          } catch (error) {
            console.error("Error updating order:", error)
            showMessageToast("Failed to update order status. Please try again.", "error")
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
              pickedAt: window.firebase.firestore.FieldValue.serverTimestamp(),
              updatedAt: window.firebase.firestore.FieldValue.serverTimestamp(),
            })
            showMessageToast("Order marked as picked up!", "success")
            loadOrders("to-pick-up", auth, db)
            loadOrders("completed", auth, db)
          } catch (error) {
            console.error("Error updating order:", error)
            showMessageToast("Failed to update order status. Please try again.", "error")
          }
        })
      }
    } else if (orderData.status === "completed") {
      // For completed orders, show the Order Again button
      const orderFooter = orderCard.querySelector(".order-card-footer")
      if (orderFooter) {
        orderFooter.innerHTML = `
          <div class="completed-badge">COMPLETED</div>
          <div class="order-actions">
            <button class="order-again-btn">
              <i class="fas fa-redo"></i> Order Again
            </button>
          </div>
        `

        // Add event listener for Order Again button
        const orderAgainBtn = orderFooter.querySelector(".order-again-btn")
        if (orderAgainBtn) {
          orderAgainBtn.addEventListener("click", (e) => {
            e.stopPropagation()
            // Redirect to menu page to place a new order
            window.location.href = "../../MenuList.html"
          })
        }
      }
    } else if (orderData.status === "cancelled") {
      // For cancelled orders, show only the status badge in the footer
      const orderFooter = orderCard.querySelector(".order-card-footer");
      if (orderFooter) {
        orderFooter.innerHTML = `
          <div class="order-footer-left">
            <div class="status-badge cancelled">cancelled</div>
          </div>
        `;
      }
    }

    return orderCard.firstElementChild
  }

  // Function to open the cancel order modal (adapted from StudentOrder.js)
  function openCancelOrderModal(order, auth, db) {
    const modal = document.getElementById("cancel-order-modal");
    const closeModalButton = modal.querySelector(".close-modal");
    const cancelButton = modal.querySelector("#cancel-cancellation");
    const confirmButton = modal.querySelector("#confirm-cancellation");
    const otherReasonInput = document.getElementById("other-reason");
    const reasonOptions = document.querySelectorAll('input[name="cancellationReason"]');

    // Reset form
    reasonOptions.forEach((option) => (option.checked = false));
    otherReasonInput.value = "";
    otherReasonInput.style.display = "none";

    modal.classList.add("active");
    document.body.style.overflow = "hidden";

    const closeModalHandler = () => {
      modal.classList.remove("active");
      document.body.style.overflow = "";
      // Clean up event listeners to prevent multiple executions
      closeModalButton.onclick = null;
      cancelButton.onclick = null;
      confirmButton.onclick = null;
      window.onclick = null;
      reasonOptions.forEach(option => {
        const newOption = option.cloneNode(true);
        option.parentNode.replaceChild(newOption, option);
      });
    };

    closeModalButton.onclick = closeModalHandler;
    cancelButton.onclick = closeModalHandler;

    window.onclick = (event) => {
      if (event.target === modal) {
        closeModalHandler();
      }
    };

    reasonOptions.forEach((option) => {
      option.addEventListener("change", () => {
        otherReasonInput.style.display = option.value === "Other" ? "block" : "none";
      });
    });

    confirmButton.onclick = async () => {
      const selectedReason = document.querySelector('input[name="cancellationReason"]:checked');
      if (!selectedReason) {
        showMessage("Please select a reason for cancellation.", "error");
        return;
      }
      let reason = selectedReason.value;
      if (reason === "Other") {
        reason = otherReasonInput.value.trim();
        if (!reason) {
          showMessage("Please specify the reason for cancellation.", "error");
          return;
        }
      }

      try {
        confirmButton.disabled = true;
        confirmButton.textContent = "Cancelling...";

        await db.collection("orders").doc(order.id).update({
          status: "cancelled",
          cancelledAt: window.firebase.firestore.FieldValue.serverTimestamp(),
          cancellationReason: reason,
          updatedAt: window.firebase.firestore.FieldValue.serverTimestamp(),
        });
        
        // Attempt to update in faculty's orders subcollection if it exists (similar to student logic)
        try {
          const userDoc = await db.collection("faculty").doc(auth.currentUser.uid).get();
          if (userDoc.exists && userDoc.data().orders) { // Check if orders subcollection might exist
            await db.collection("faculty").doc(auth.currentUser.uid).collection("orders").doc(order.id).update({
              status: "cancelled",
              cancelledAt: window.firebase.firestore.FieldValue.serverTimestamp(),
              cancellationReason: reason,
            });
          }
        } catch (userOrderError) {
          console.warn("Could not update order in faculty subcollection:", userOrderError);
        }

        closeModalHandler();
        showMessage("Order has been cancelled successfully.", "success");
        loadOrders("to-pick-up", auth, db);
        loadOrders("cancelled", auth, db);
      } catch (error) {
        console.error("Error cancelling order:", error);
        showMessage("Failed to cancel order. Please try again.", "error");
      } finally {
        confirmButton.disabled = false;
        confirmButton.textContent = "Confirm Cancellation";
      }
    };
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

  // Function to show a message to the user (from StudentOrder.js)
  function showMessage(message, type = "info") {
    // Check if message already exists to prevent duplicates
    const existingMessages = document.querySelectorAll(`.message.${type}`);
    if (existingMessages.length > 0) {
      // Update existing message if found
      existingMessages[0].textContent = message;
      return;
    }

    const messageDiv = document.createElement("div");
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    messageDiv.style.position = 'fixed';
    messageDiv.style.top = '20px';
    messageDiv.style.left = '50%';
    messageDiv.style.transform = 'translateX(-50%)';
    messageDiv.style.padding = '12px 24px';
    messageDiv.style.borderRadius = '4px';
    messageDiv.style.backgroundColor = type === 'error' ? '#f44336' : type === 'success' ? '#4CAF50' : '#2196F3';
    messageDiv.style.color = 'white';
    messageDiv.style.boxShadow = '0 2px 10px rgba(0,0,0,0.2)';
    messageDiv.style.zIndex = '1000';
    messageDiv.style.opacity = '0';
    messageDiv.style.transition = 'opacity 0.3s';

    document.body.appendChild(messageDiv);
    
    // Trigger reflow
    void messageDiv.offsetWidth;
    
    // Fade in
    messageDiv.style.opacity = '1';

    setTimeout(() => {
      // Fade out
      messageDiv.style.opacity = '0';
      // Remove after fade out
      setTimeout(() => messageDiv.remove(), 300);
    }, 5000);
  }

  // Function to display all receipts in a single grid
  function displayReceipts(docs, container, db) {
    container.innerHTML = '' // Clear loading indicator

    if (!docs || docs.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-receipt"></i>
          <p>No receipts found</p>
          <p class="empty-state-subtext">Your completed orders will appear here</p>
        </div>
      `
      return
    }

    // Create a container for all receipts
    const receiptsContainer = document.createElement('div')
    receiptsContainer.className = 'receipts-container'
    
    // Create a single grid for all receipts
    const receiptsGrid = document.createElement('div')
    receiptsGrid.className = 'receipts-grid'
    
    // Sort all receipts by date (newest first)
    const sortedReceipts = [...docs]
      .map(doc => ({
        id: doc.id,
        ...doc.data(),
        _sortDate: doc.data().createdAt ? doc.data().createdAt.toDate() : new Date()
      }))
      .sort((a, b) => b._sortDate - a._sortDate)
    
    // Create and append all receipt cards to the grid
    sortedReceipts.forEach(order => {
      const receiptCard = createReceiptCard(order)
      if (receiptCard) {
        receiptsGrid.appendChild(receiptCard)
      }
    })
    
    // Add the grid to the container
    receiptsContainer.appendChild(receiptsGrid)
    container.appendChild(receiptsContainer)
  }

  // Function to create a receipt card
  function createReceiptCard(order) {
    // Create receipt container
    const container = document.createElement('div')
    container.className = 'receipt-container'
    
    // Format order date for display
    const orderDate = order.createdAt ? order.createdAt.toDate() : new Date()
    const formattedDate = orderDate.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
    
    // Create date header
    const dateHeader = document.createElement('div')
    dateHeader.className = 'receipt-date-header'
    dateHeader.textContent = formattedDate
    container.appendChild(dateHeader)
    
    // Create receipt card
    const card = document.createElement('div')
    card.className = 'receipt-card'
    
    // Format order date and time for display in card
    const formattedDateTime = orderDate.toLocaleString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
    
    // Calculate total amount and prepare items HTML
    let totalAmount = 0
    let totalItems = 0
    let itemsHtml = ''
    
    if (order.items && order.items.length > 0) {
      totalItems = order.items.reduce((sum, item) => sum + (item.quantity || 0), 0)
      
      itemsHtml = order.items.map(item => {
        const itemTotal = (item.price || 0) * (item.quantity || 0)
        totalAmount += itemTotal
        return `
          <div class="receipt-item-row">
            <div class="receipt-item-name">${item.quantity}x ${item.name}</div>
            <div class="receipt-item-price">₱${itemTotal.toFixed(2)}</div>
          </div>
        `
      }).join('')
    }
    
    // Format total amount with 2 decimal places
    const formattedTotal = totalAmount.toFixed(2)
    
    // Get display order number
    const displayOrderNumber = order.orderNumber || order.id.substring(0, 6).toUpperCase()
    
    // Set the card HTML
    card.innerHTML = `
      <div class="receipt-card-content">
        <div class="receipt-header">
          <div class="receipt-title">Order #${displayOrderNumber}</div>
          <div class="receipt-status">
            <span class="status-badge">Completed</span>
          </div>
        </div>
        <div class="receipt-body">
          <div class="receipt-divider"></div>
          <div class="receipt-info-row">
            <span>Date & Time</span>
            <span>${formattedDateTime}</span>
          </div>
          <div class="receipt-info-row">
            <span>Item${totalItems !== 1 ? 's' : ''}</span>
            <span>${totalItems}</span>
          </div>
          <div class="receipt-items">
            ${itemsHtml}
          </div>
          <div class="receipt-divider"></div>
          <div class="receipt-total-row">
            <span>Total</span>
            <span>₱${formattedTotal}</span>
          </div>
        </div>
      </div>
    `
    
    // Add card to container
    container.appendChild(card)
    
    return container
  }

  // Function to show message toast
  function showMessageToast(message, type = "success") {
    // Remove any existing messages
    const existingMessages = document.querySelectorAll(".message-toast")
    existingMessages.forEach((msg) => msg.remove())

    // Create message element
    const messageDiv = document.createElement("div")
    messageDiv.className = `message-toast ${type}-toast`
    messageDiv.textContent = message

    // Add styles if not already in CSS
    messageDiv.style.position = "fixed"
    messageDiv.style.bottom = "20px"
    messageDiv.style.right = "20px"
    messageDiv.style.padding = "12px 20px"
    messageDiv.style.borderRadius = "4px"
    messageDiv.style.backgroundColor = type === "success" ? "#4caf50" : "#f44336"
    messageDiv.style.color = "white"
    messageDiv.style.boxShadow = "0 2px 10px rgba(0, 0, 0, 0.2)"
    messageDiv.style.zIndex = "1000"
    messageDiv.style.opacity = "0"
    messageDiv.style.transform = "translateY(20px)"
    messageDiv.style.transition = "opacity 0.3s ease, transform 0.3s ease"

    // Add to document
    document.body.appendChild(messageDiv)

    // Show message
    setTimeout(() => {
      messageDiv.style.opacity = "1"
      messageDiv.style.transform = "translateY(0)"
    }, 10)

    // Hide and remove after delay
    setTimeout(() => {
      messageDiv.style.opacity = "0"
      messageDiv.style.transform = "translateY(20px)"
      setTimeout(() => {
        messageDiv.remove()
      }, 300)
    }, 3000)
  }

  // Initialize sign out functionality
  function setupSignOut() {
    console.log('Setting up sign out functionality...');
    
    // Get references to all required elements
    const signOutBtn = document.getElementById("side-menu-signout");
    const signoutModal = document.getElementById("signout-modal");
    const cancelSignoutBtn = document.getElementById("cancel-signout");
    const confirmSignoutBtn = document.getElementById("confirm-signout");
    
    // Log element status for debugging
    console.log('Sign out elements:', { 
      signOutBtn: !!signOutBtn, 
      signoutModal: !!signoutModal,
      cancelSignoutBtn: !!cancelSignoutBtn,
      confirmSignoutBtn: !!confirmSignoutBtn
    });
    
    // Set up sign out button click handler
    if (signOutBtn) {
      signOutBtn.addEventListener("click", (e) => {
        console.log('Sign out button clicked');
        e.preventDefault();
        e.stopPropagation();
        if (signoutModal) {
          console.log('Showing sign out modal');
          signoutModal.style.display = "flex";
        } else {
          console.error('Sign out modal not found');
        }
      });
    } else {
      console.error('Sign out button not found');
    }
    
    // Set up cancel button in modal
    if (cancelSignoutBtn) {
      cancelSignoutBtn.addEventListener("click", () => {
        console.log('Cancel sign out clicked');
        if (signoutModal) {
          signoutModal.style.display = "none";
        }
      });
    }
    
    // Set up confirm sign out button
    if (confirmSignoutBtn) {
      confirmSignoutBtn.addEventListener("click", async () => {
        console.log('Confirm sign out clicked');
        try {
          console.log('Attempting to sign out...');
          await auth.signOut();
          console.log('Sign out successful, redirecting...');
          // Use absolute path to ensure it works from any page
          window.location.href = new URL("../../FacultyLogin/FacultyLogin.html", window.location.origin).href;
        } catch (error) {
          console.error("Sign out error:", error);
          showMessageToast("Error signing out. Please try again.", "error");
        } finally {
          if (signoutModal) {
            signoutModal.style.display = "none";
          }
        }
      });
    }
    
    // Close modal when clicking outside
    if (signoutModal) {
      window.addEventListener("click", (e) => {
        if (e.target === signoutModal) {
          signoutModal.style.display = "none";
        }
      });
    }
  }
  
  // Call the setup function when the DOM is fully loaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupSignOut);
  } else {
    setupSignOut();
  }

  // Avatar click handler
  const userAvatar = document.querySelector('.user-avatar')
  const profileLink = document.querySelector('.profile-link')
  if (userAvatar && profileLink) {
    profileLink.addEventListener('click', (e) => {
      e.preventDefault()
      // Use the same path structure as other navigation links
      window.location.href = '../../Faculty/FacultyProfile/FacultyProfile.html'
    })
  }

  // Shopping cart functionality - redirect to MenuList
  const cartIcon = document.getElementById("cart-icon")
  const cartCount = document.getElementById("cart-count")

  // Update cart count on page load
  updateCartCount()

  // Set up cart icon click handler to redirect to MenuList
  if (cartIcon) {
    cartIcon.addEventListener("click", () => {
      window.location.href = "../../MenuList.html"
    })
  }

  // Function to update cart count
  function updateCartCount() {
    if (cartCount) {
      let totalItems = 0

      // If cart service is available and initialized, use it
      if (window.cartService && window.cartService.isInitialized) {
        totalItems = window.cartService.getTotalItems()
      } else {
        // Fallback to localStorage
        const cartItems = JSON.parse(localStorage.getItem("cartItems") || "[]")
        totalItems = cartItems.reduce((total, item) => total + item.quantity, 0)
      }

      cartCount.textContent = totalItems.toString()

      if (totalItems > 0) {
        cartCount.classList.add("visible")
      } else {
        cartCount.classList.remove("visible")
      }
    }
  }

  // Make loadOrders available globally for the shared navigation
  window.loadOrders = (status) => {
    const tabButtons = document.querySelectorAll(".sidebar-button")
    let targetButton = null
    tabButtons.forEach((button) => {
      if (button.getAttribute("data-tab") === status) {
        targetButton = button
      }
    })

    if (targetButton) {
      // Show loading screen
      showLoadingScreen()

      // Simulate a click on the target button
      targetButton.click()

      // Hide loading screen after 1 second
      setTimeout(hideLoadingScreen, 1000)
    } else {
      console.warn(`No tab found with id: ${status}`)
    }
  }
}
