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
    // Check if Firebase is already initialized
    if (!window.firebase || !window.firebase.apps || !window.firebase.apps.length) {
      window.firebase.initializeApp(firebaseConfig)
    }

    const auth = window.firebase.auth()
    const db = window.firebase.firestore()
    console.log("Firebase initialized successfully in MenuList.js")

    // Initialize the menu page functionality
    initializeMenuPage()
  } catch (error) {
    console.error("Error initializing Firebase:", error)
  }
})

// Function to initialize menu page functionality
function initializeMenuPage() {
  console.log("Initializing menu page functionality")

  if (!window.firebase || !window.firebase.auth) {
    console.error("Firebase not available")
    return
  }

  const auth = window.firebase.auth()
  const db = window.firebase.firestore()

  // Set active class on the Menu item in the side menu
  document.querySelectorAll(".dashboard-item").forEach((item) => {
    if (item.getAttribute("data-page") === "menu") {
      item.classList.add("active")
    } else {
      item.classList.remove("active")
    }
  })

  // Category buttons
  const categoryButtons = document.querySelectorAll(".category-btn")

  // Handle category switching
  categoryButtons.forEach((button) => {
    button.addEventListener("click", () => {
      // Update active category button
      categoryButtons.forEach((btn) => btn.classList.remove("active"))
      button.classList.add("active")

      // Get selected category
      const category = button.getAttribute("data-category")

      // Load menu items for the selected category
      loadMenuItems(category)
    })
  })

  // Check authentication status and load menu items
  auth.onAuthStateChanged(async (user) => {
    if (user) {
      console.log("User is authenticated:", user.uid)
      // Update user profile in side menu
      updateUserProfile(user)
      // Load all menu items initially
      loadMenuItems("all")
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

  // Function to load menu items based on category
  async function loadMenuItems(category) {
    const menuGrid = document.querySelector(".menu-grid")
    menuGrid.innerHTML = '<div class="loader-container"><div class="loader"></div></div>'

    try {
      // Try to fetch menu items from Firestore
      let menuQuery

      if (category === "all") {
        menuQuery = await db.collection("menuItems").get()
      } else {
        menuQuery = await db.collection("menuItems").where("category", "==", category).get()
      }

      menuGrid.innerHTML = "" // Clear loading indicator

      if (menuQuery.empty) {
        // Display empty state
        menuGrid.innerHTML = `
          <div class="empty-menu-message" style="text-align: center; padding: 30px 0; grid-column: 1 / -1;">
            <p>No menu items found for this category</p>
          </div>
        `
        return
      }

      // Create menu item cards for each item
      menuQuery.forEach((doc) => {
        const menuData = doc.data()
        const menuCard = createMenuCard(doc.id, menuData)
        menuGrid.appendChild(menuCard)
      })
    } catch (error) {
      console.error("Error loading menu items:", error)
      menuGrid.innerHTML = `
        <div class="error-message" style="text-align: center; padding: 30px 0; grid-column: 1 / -1;">
          <p>Error loading menu items. Please try again later.</p>
          <p class="error-details">${error.message}</p>
        </div>
      `

      // For demonstration purposes, show dummy data
      createDummyMenuItems(menuGrid, category)
    }
  }

  // Function to create dummy menu items for demonstration
  function createDummyMenuItems(container, category) {
    // Clear previous content
    container.innerHTML = ""

    // Create dummy menu items based on category
    const dummyItems = []

    if (category === "all" || category === "rice-meals") {
      dummyItems.push(
        {
          id: "item1",
          name: "Glutinang Kalay Cup of Rice",
          price: 40.0,
          description: "Delicious cup of rice",
          image: "https://via.placeholder.com/150",
          category: "rice-meals",
        },
        {
          id: "item2",
          name: "Chicken Adobo with Rice",
          price: 85.0,
          description: "Classic Filipino dish with rice",
          image: "https://via.placeholder.com/150",
          category: "rice-meals",
        },
      )
    }

    if (category === "all" || category === "drinks") {
      dummyItems.push(
        {
          id: "item3",
          name: "Iced Tea",
          price: 30.0,
          description: "Refreshing iced tea",
          image: "https://via.placeholder.com/150",
          category: "drinks",
        },
        {
          id: "item4",
          name: "Water",
          price: 18.0,
          description: "Bottled water",
          image: "https://via.placeholder.com/150",
          category: "drinks",
        },
      )
    }

    if (category === "all" || category === "snacks") {
      dummyItems.push(
        {
          id: "item5",
          name: "Turon",
          price: 25.0,
          description: "Sweet banana spring roll",
          image: "https://via.placeholder.com/150",
          category: "snacks",
        },
        {
          id: "item6",
          name: "Siomai",
          price: 35.0,
          description: "Steamed dumplings",
          image: "https://via.placeholder.com/150",
          category: "snacks",
        },
      )
    }

    // Add the dummy items to the container
    dummyItems.forEach((item) => {
      const menuCard = createMenuCard(item.id, item)
      container.appendChild(menuCard)
    })
  }

  // Function to create a menu item card
  function createMenuCard(itemId, itemData) {
    const menuCard = document.createElement("div")
    menuCard.className = "menu-item"
    menuCard.setAttribute("data-id", itemId)

    const image = itemData.image || "https://via.placeholder.com/150"
    const name = itemData.name || "Menu Item"
    const price = itemData.price || 0
    const description = itemData.description || "No description available"

    menuCard.innerHTML = `
      <div class="menu-item-image">
        <img src="${image}" alt="${name}">
      </div>
      <div class="menu-item-details">
        <h3>${name}</h3>
        <p class="menu-item-description">${description}</p>
        <div class="menu-item-footer">
          <span class="menu-item-price">₱${price.toFixed(2)}</span>
          <button class="add-to-cart-btn">
            <i class="fas fa-plus"></i> Add to Cart
          </button>
        </div>
      </div>
    `

    // Add event listener to add to cart button
    const addToCartBtn = menuCard.querySelector(".add-to-cart-btn")
    if (addToCartBtn) {
      addToCartBtn.addEventListener("click", () => {
        addToCart(itemId, itemData)
      })
    }

    return menuCard
  }

  // Function to add item to cart
  function addToCart(itemId, itemData) {
    // Get current cart from localStorage or initialize empty array
    const cart = JSON.parse(localStorage.getItem("cart") || "[]")

    // Check if item already exists in cart
    const existingItemIndex = cart.findIndex((item) => item.id === itemId)

    if (existingItemIndex >= 0) {
      // Item exists, increment quantity
      cart[existingItemIndex].quantity += 1
    } else {
      // Item doesn't exist, add to cart with quantity 1
      cart.push({
        id: itemId,
        name: itemData.name,
        price: itemData.price,
        image: itemData.image,
        quantity: 1,
      })
    }

    // Save updated cart to localStorage
    localStorage.setItem("cart", JSON.stringify(cart))

    // Update cart count
    updateCartCount()

    // Show success message
    showMessage(`Added ${itemData.name} to cart!`)
  }

  // Function to update cart count
  function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem("cart") || "[]")
    const cartCount = document.getElementById("cart-count")

    if (cartCount) {
      const totalItems = cart.reduce((total, item) => total + item.quantity, 0)
      cartCount.textContent = totalItems.toString()

      if (totalItems > 0) {
        cartCount.classList.add("visible")
      } else {
        cartCount.classList.remove("visible")
      }
    }
  }

  // Function to show message
  function showMessage(text, type = "success") {
    // Remove any existing messages
    const existingMessages = document.querySelectorAll(".message-toast")
    existingMessages.forEach((msg) => msg.remove())

    // Create message element
    const message = document.createElement("div")
    message.className = `message-toast ${type}-toast`
    message.textContent = text

    // Add to document
    document.body.appendChild(message)

    // Show message
    setTimeout(() => {
      message.classList.add("show")
    }, 10)

    // Hide and remove after delay
    setTimeout(() => {
      message.classList.remove("show")
      setTimeout(() => {
        message.remove()
      }, 300)
    }, 3000)
  }

  // Initialize cart count on page load
  updateCartCount()

  // Set up hamburger menu toggle
  const hamburger = document.getElementById("hamburger")
  if (hamburger) {
    hamburger.addEventListener("click", () => {
      document.body.classList.toggle("drawer-open")
      // Store the state in localStorage
      localStorage.setItem("sideMenuOpen", document.body.classList.contains("drawer-open"))
    })
  }

  // Set up sign out functionality
  const signoutModal = document.getElementById("signout-modal")
  const cancelSignoutBtn = document.getElementById("cancel-signout")
  const confirmSignoutBtn = document.getElementById("confirm-signout")
  const sideMenuSignoutBtn = document.getElementById("side-menu-signout")

  if (sideMenuSignoutBtn) {
    sideMenuSignoutBtn.addEventListener("click", (e) => {
      e.preventDefault()
      signoutModal.style.display = "flex"
    })
  }

  if (cancelSignoutBtn) {
    cancelSignoutBtn.addEventListener("click", () => {
      signoutModal.style.display = "none"
    })
  }

  if (confirmSignoutBtn) {
    confirmSignoutBtn.addEventListener("click", async () => {
      try {
        await auth.signOut()
        window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
      } catch (error) {
        console.error("Error signing out:", error)
      }
    })
  }

  window.addEventListener("click", (e) => {
    if (e.target === signoutModal) {
      signoutModal.style.display = "none"
    }
  })
}
