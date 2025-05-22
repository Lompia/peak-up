// Function to show loading screen
function showLoadingScreen() {
  const loadingScreen = document.querySelector('.loading-screen');
  if (loadingScreen) {
    loadingScreen.style.display = 'flex';
    loadingScreen.style.opacity = '1';
  }
}

// Function to hide loading screen
function hideLoadingScreen() {
  const loadingScreen = document.querySelector('.loading-screen');
  if (loadingScreen) {
    loadingScreen.style.opacity = '0';
    setTimeout(() => {
      loadingScreen.style.display = 'none';
    }, 300);
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  // Show loading screen when starting to load
  showLoadingScreen();
  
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
    const firebase = window.firebase;

    // Check if Firebase is already initialized
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }

    const auth = firebase.auth();
    const db = firebase.firestore();
    console.log("Firebase initialized successfully in FacultyOrder.js");

    // Initialize the order page functionality
    await initializeOrderPage();
  } catch (error) {
    console.error("Error initializing Firebase:", error);
  } finally {
    // Hide loading screen when done initializing
    setTimeout(hideLoadingScreen, 500);
  }
});

// Function to initialize order page functionality
async function initializeOrderPage() {
  console.log("Initializing order page functionality");

  if (!window.firebase || !window.firebase.auth) {
    console.error("Firebase not available");
    return;
  }

  // Initialize hamburger menu functionality
  const hamburger = document.getElementById("hamburger");
  const body = document.body;
  const container = document.querySelector(".container");
  const sideMenu = document.querySelector(".side-menu");

  if (hamburger) {
    hamburger.addEventListener("click", () => {
      body.classList.toggle("drawer-open");
      // Store the menu state in localStorage
      localStorage.setItem("menuOpen", body.classList.contains("drawer-open"));
    });
  }

  // Restore menu state from localStorage on page load
  const menuOpen = localStorage.getItem("menuOpen") === "true";
  if (menuOpen) {
    body.classList.add("drawer-open");
  }

  // Close menu when clicking outside
  if (container && sideMenu && hamburger) {
    container.addEventListener("click", (e) => {
      if (body.classList.contains("drawer-open") && 
          !sideMenu.contains(e.target) && 
          !hamburger.contains(e.target)) {
        body.classList.remove("drawer-open");
        localStorage.setItem("menuOpen", "false");
      }
    });
  }

  const auth = window.firebase.auth();
  const db = window.firebase.firestore();

  // Check if user is signed in
  const user = auth.currentUser;
  if (!user) {
    console.error("No user signed in");
    window.location.href = "/LandingPage.html";
    return;
  }

  // Initialize tab functionality
  const tabButtons = document.querySelectorAll(".sidebar-button");
  const tabContents = document.querySelectorAll(".tab-content");
  const tabHeader = document.querySelector(".tab-header h2");

  // Handle tab switching
  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      // Update active tab button
      tabButtons.forEach((btn) => btn.classList.remove("active"));
      button.classList.add("active");

      const tabId = button.getAttribute("data-tab");
      tabContents.forEach((content) => content.classList.remove("active"));
      document.getElementById(`${tabId}-content`).classList.add("active");
      
      // Update tab header text
      if (tabHeader) {
        tabHeader.textContent = tabId
          .split("-")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(" ");
      }
      
      // Load orders for the selected tab
      loadOrders(tabId);
    });
  });
  
  // Load initial tab (To Pick Up by default)
  const initialTabButton = document.querySelector('.sidebar-button[data-tab="to-pick-up"]');
  if (initialTabButton) {
    initialTabButton.click();
  }

  // Initialize sign out functionality
  const signOutBtn = document.getElementById("side-menu-signout");
  if (signOutBtn) {
    signOutBtn.addEventListener("click", async (e) => {
      e.preventDefault();
      try {
        await auth.signOut();
        window.location.href = "/LandingPage.html";
      } catch (error) {
        console.error("Error signing out:", error);
      }
    });
  }

  // Check authentication status and load user orders
  auth.onAuthStateChanged(async (user) => {
    if (user) {
      console.log("User is authenticated:", user.uid);
      // Update user profile in side menu
      await updateUserProfile(user);
      // Load orders for the initial active tab
      loadOrders("to-pick-up");
    } else {
      console.log("User is not authenticated");
      // Redirect to login page
      window.location.href = "/CustomerLogin/UserLogin/UserLogin.html";
    }
  });

  // Function to update user profile in side menu
  async function updateUserProfile(user) {
    try {
      // Try to get faculty data first
      let userDoc = await db.collection("faculty").doc(user.uid).get()

      if (!userDoc.exists) {
        // If not found in faculty collection, try users collection
        userDoc = await db.collection("users").doc(user.uid).get()
      }

      if (userDoc.exists) {
        const userData = userDoc.data()

        // Update user name
        const userName = document.querySelector(".user-name")
        if (userName) {
          if (userData.personal) {
            // Faculty collection format
            userName.textContent =
              `${userData.personal?.givenName || ""} ${userData.personal?.familyName || ""}`.trim() || "Faculty"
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
        // Display empty state
        contentDiv.innerHTML = `
          <div class="empty-orders-message" style="text-align: center; padding: 30px 0;">
            <p>No ${status.replace(/-/g, " ")} orders found</p>
          </div>
        `

        // For the initial load, show some dummy data for demonstration
        if (status === "to-pick-up" && auth.currentUser) {
          createDummyOrders(contentDiv)
        }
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

      // For demonstration purposes, show dummy data
      if (status === "to-pick-up") {
        createDummyOrders(contentDiv)
      }
    }
  }

  // Function to create dummy orders for demonstration
  function createDummyOrders(container) {
    // Clear previous content
    container.innerHTML = ""

    // Create dummy order 1
    const dummyOrder1 = {
      id: "F0011",
      createdAt: new Date(),
      status: "pending",
      items: [
        { name: "Glutinang Kalay Cup of Rice", price: 40.0, quantity: 1 },
        { name: "Iced Tea", price: 30.0, quantity: 1 },
        { name: "Water", price: 18.0, quantity: 1 },
      ],
    }

    // Create dummy order 2
    const dummyOrder2 = {
      id: "F0012",
      createdAt: new Date(Date.now() - 3600000), // 1 hour ago
      status: "pending",
      items: [
        { name: "Glutinang Kalay Cup of Rice", price: 40.0, quantity: 1 },
        { name: "Water", price: 18.0, quantity: 1 },
      ],
    }

    // Create dummy order 3
    const dummyOrder3 = {
      id: "F0013",
      createdAt: new Date(Date.now() - 7200000), // 2 hours ago
      status: "pending",
      items: [
        { name: "Salad", price: 75.0, quantity: 1 },
        { name: "Water", price: 18.0, quantity: 2 },
      ],
    }

    // Add the dummy orders to the container
    ;[dummyOrder1, dummyOrder2, dummyOrder3].forEach((order) => {
      const orderCard = createDummyOrderCard(order)
      container.appendChild(orderCard)
    })
  }

  // Function to create a dummy order card
  function createDummyOrderCard(orderData) {
    const template = document.getElementById("order-template")
    const orderCard = template.content.cloneNode(true)

    // Set order ID and date
    orderCard.querySelector(".order-title").textContent = `Order #${orderData.id}`

    // Format date
    const orderDate = orderData.createdAt
    const formattedDate = formatDate(orderDate)
    orderCard.querySelector(".order-date").textContent = formattedDate

    // Add items to the order
    const itemsContainer = orderCard.querySelector(".order-items")
    const itemTemplate = document.getElementById("item-template")
    let total = 0

    orderData.items.forEach((item) => {
      const itemCard = itemTemplate.content.cloneNode(true)
      itemCard.querySelector(".item-name").textContent = `${item.name} ${item.quantity > 1 ? `x${item.quantity}` : ""}`
      itemCard.querySelector(".item-price").textContent = `₱${item.price.toFixed(2)}`
      itemsContainer.appendChild(itemCard)
      total += item.price * item.quantity
    })

    // Set total price
    orderCard.querySelector(".total-amount").textContent = `₱${total.toFixed(2)}`

    // Show appropriate buttons for order status
    const readyButton = orderCard.querySelector(".order-ready-btn")
    const pickedButton = orderCard.querySelector(".order-picked-btn")

    readyButton.addEventListener("click", () => {
      alert("This is a demo order. In a real application, this would update the order status.")
    })

    pickedButton.addEventListener("click", () => {
      alert("This is a demo order. In a real application, this would mark the order as picked up.")
    })

    return orderCard.firstElementChild
  }

  // Function to create an order card from Firestore data
  function createOrderCard(orderId, orderData) {
    const template = document.getElementById("order-template")
    const orderCard = template.content.cloneNode(true)

    // Set order ID and date
    orderCard.querySelector(".order-title").textContent = `Order #${orderId.substring(0, 6)}`

    // Format date
    const orderDate = orderData.createdAt ? orderData.createdAt.toDate() : new Date()
    const formattedDate = formatDate(orderDate)
    orderCard.querySelector(".order-date").textContent = formattedDate

    // Add items to order
    const itemsContainer = orderCard.querySelector(".order-items")
    const itemTemplate = document.getElementById("item-template")

    let totalAmount = 0
    if (orderData.items && Array.isArray(orderData.items)) {
      orderData.items.forEach((item) => {
        const itemElement = itemTemplate.content.cloneNode(true)
        itemElement.querySelector(".item-name").textContent =
          `${item.name} ${item.quantity > 1 ? `x${item.quantity}` : ""}`
        itemElement.querySelector(".item-price").textContent = "₱" + item.price.toFixed(2)
        itemsContainer.appendChild(itemElement)

        totalAmount += item.price * (item.quantity || 1)
      })
    }

    orderCard.querySelector(".total-amount").textContent = "₱" + totalAmount.toFixed(2)

    // Show/hide action buttons based on status
    const readyButton = orderCard.querySelector(".order-ready-btn")
    const pickedButton = orderCard.querySelector(".order-picked-btn")

    if (orderData.status === "pending") {
      readyButton.style.display = "inline-block"
      pickedButton.style.display = "inline-block"

      readyButton.addEventListener("click", async () => {
        try {
          await db.collection("orders").doc(orderId).update({
            status: "completed",
          })
          alert("Order marked as ready!")
          loadOrders("to-pick-up")
          loadOrders("completed")
        } catch (error) {
          console.error("Error updating order:", error)
          alert("Failed to update order status. Please try again.")
        }
      })

      pickedButton.addEventListener("click", async () => {
        try {
          await db.collection("orders").doc(orderId).update({
            status: "completed",
          })
          alert("Order marked as picked up!")
          loadOrders("to-pick-up")
          loadOrders("completed")
        } catch (error) {
          console.error("Error updating order:", error)
          alert("Failed to update order status. Please try again.")
        }
      })
    } else {
      readyButton.style.display = "none"
      pickedButton.style.display = "none"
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
    // Simulate a click on the target button
    targetButton.click()
  } else {
    console.warn(`No tab found with id: ${status}`)
  }
}
