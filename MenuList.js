document.addEventListener("DOMContentLoaded", () => {
  // Firebase configuration
  const firebaseConfig = {
    apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
    authDomain: "login-3350f.firebaseapp.com",
    projectId: "login-3350f",
    storageBucket: "login-3350f.firebasestorage.app",
    messagingSenderId: "39316395839",
    appId: "1:39316395839:web:d685f27adbe81961d1658a",
  }

  // Initialize Firebase if not already initialized
  if (!window.firebase || !window.firebase.apps || !window.firebase.apps.length) {
    try {
      window.firebase.initializeApp(firebaseConfig)
      console.log("Firebase initialized successfully")
    } catch (error) {
      console.error("Error initializing Firebase:", error)
    }
  }

  // Check if side menu should be open (persistent state) immediately
  if (localStorage.getItem("sideMenuOpen") === "true") {
    document.body.classList.add("drawer-open")
  }

  // Get Firebase services
  const auth = window.firebase.auth()
  const db = window.firebase.firestore()

  // Global variables
  let cartItems = JSON.parse(localStorage.getItem("cartItems") || "[]")
  let isCartOpen = false
  let currentItem = null

  // Check authentication status
  auth.onAuthStateChanged(async (user) => {
    if (user) {
      console.log("User is authenticated:", user.uid)
      // Update user profile in side menu
      await updateUserProfile(user)
      // Load menu items from Firebase
      await loadMenuItemsFromFirebase()
      // Initialize UI interactions
      initializeUIInteractions()
    } else {
      console.log("User is not authenticated")
      // Redirect to login page
      window.location.href = "CustomerLogin/UserLogin/UserLogin.html"
    }
  })

  // Function to update user profile in side menu
  async function updateUserProfile(user) {
    try {
      // Try to get user data from faculty collection first
      let userDoc = await db.collection("faculty").doc(user.uid).get()
      let userType = "faculty"

      // If not found in faculty, try students collection
      if (!userDoc.exists) {
        userDoc = await db.collection("students").doc(user.uid).get()
        userType = "student"
      }

      // If not found in students, try users collection
      if (!userDoc.exists) {
        userDoc = await db.collection("users").doc(user.uid).get()
        userType = "user"
      }

      // Update the orders link based on user type
      const ordersLink = document.getElementById("orders-link")
      if (ordersLink) {
        ordersLink.addEventListener("click", () => {
          if (userType === "faculty") {
            window.location.href = "Faculty/FacultyOrder/FacultyOrder.html"
          } else {
            window.location.href = "Student/StudentOrder/StudentOrder.html"
          }
        })
      }

      if (userDoc.exists) {
        const userData = userDoc.data()

        // Update user name based on collection type
        const userName = document.querySelector(".user-name")
        if (userName) {
          if (userType === "faculty") {
            // Faculty name format
            userName.textContent =
              `${userData.personal?.givenName || ""} ${userData.personal?.middleInitial || ""} ${userData.personal?.familyName || ""}`.trim() ||
              "Faculty"
          } else if (userType === "student") {
            // Student name format
            userName.textContent =
              `${userData.personal?.givenName || ""} ${userData.personal?.familyName || ""}`.trim() || "Student"
          } else {
            // Default user format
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

        // Update side menu links based on user type
        const sideMenuLinks = document.querySelector(".side-menu-links")
        if (sideMenuLinks) {
          const menuContent =
            userType === "faculty"
              ? `
              <a href="FacultyProfile/FacultyProfile.html" class="menu-link">
                <i class="fas fa-user-circle"></i>
                <span>Faculty Profile</span>
              </a>
              <a href="FacultyOrder/FacultyOrder.html" class="menu-link">
                <i class="fas fa-clipboard-list"></i>
                <span>Orders</span>
              </a>
              <a href="#" class="menu-link" id="side-menu-signout">
                <i class="fas fa-sign-out-alt"></i>
                <span>Sign Out</span>
              </a>
            `
              : `
              <a href="StudentProfile/StudentProfile.html" class="menu-link">
                <i class="fas fa-user-circle"></i>
                <span>Profile</span>
              </a>
              <a href="Orders/Orders.html" class="menu-link">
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
              signoutModal.style.display = "flex"
            })
          }
        }
      }
    } catch (error) {
      console.error("Error fetching user data:", error)
    }
  }

  // Function to load menu items from Firebase
  async function loadMenuItemsFromFirebase() {
    try {
      // Get menu items from Firestore
      const menuItemsSnapshot = await db.collection("menuItems").get()

      if (menuItemsSnapshot.empty) {
        console.log("No menu items found in Firebase")
        // Load fallback data if no items in Firebase
        loadFallbackMenuItems()
        return
      }

      // Group menu items by category
      const menuItemsByCategory = {
        dishes: [],
        beverages: [],
        desserts: [],
        salads: [],
      }

      menuItemsSnapshot.forEach((doc) => {
        const item = { ...doc.data(), id: doc.id }

        // Map Firebase categories to our UI categories
        const category = (item.category || "").toLowerCase()

        if (
          category.includes("dish") ||
          category.includes("meal") ||
          category.includes("food") ||
          category === "main"
        ) {
          menuItemsByCategory.dishes.push(item)
        } else if (category.includes("beverage") || category.includes("drink")) {
          menuItemsByCategory.beverages.push(item)
        } else if (category.includes("dessert") || category.includes("sweet")) {
          menuItemsByCategory.desserts.push(item)
        } else if (category.includes("salad")) {
          menuItemsByCategory.salads.push(item)
        } else {
          // Default to dishes for uncategorized items
          menuItemsByCategory.dishes.push(item)
        }
      })

      // Update the UI with the menu items
      updateMenuUI(menuItemsByCategory)

      console.log("Menu items loaded successfully from Firebase")
    } catch (error) {
      console.error("Error loading menu items from Firebase:", error)
      // Load fallback data if there's an error
      loadFallbackMenuItems()
    }
  }

  // Function to load fallback menu items if Firebase fails
  function loadFallbackMenuItems() {
    console.log("Loading fallback menu items")

    const fallbackItems = {
      dishes: [
        { id: "d1", name: "Adobo", price: 150, image: "FinalAssets/Adobo.jpg", category: "dishes" },
        { id: "d2", name: "Sinigang", price: 180, image: "FinalAssets/Sinigang.jpg", category: "dishes" },
        { id: "d3", name: "Kare-Kare", price: 200, image: "FinalAssets/Kare-kare.jpg", category: "dishes" },
        { id: "d4", name: "Lechon Kawali", price: 220, image: "FinalAssets/Lechon Kawali.jpg", category: "dishes" },
        { id: "d5", name: "Pancit Canton", price: 150, image: "FinalAssets/Pancit Canton.jpg", category: "dishes" },
      ],
      beverages: [
        { id: "b1", name: "Iced Tea", price: 50, image: "FinalAssets/iced Tea.jpg", category: "beverages" },
        {
          id: "b2",
          name: "Calamansi Juice",
          price: 60,
          image: "FinalAssets/Calamansi Juice.jpg",
          category: "beverages",
        },
        { id: "b3", name: "Sago't Gulaman", price: 70, image: "FinalAssets/Sago't Gulaman.jpg", category: "beverages" },
        { id: "b4", name: "Buko Juice", price: 80, image: "FinalAssets/Buko Juice.jpg", category: "beverages" },
        { id: "b5", name: "Coffee", price: 90, image: "FinalAssets/Coffee.jpg", category: "beverages" },
      ],
      desserts: [
        { id: "ds1", name: "Leche Flan", price: 100, image: "FinalAssets/Leche Flan.jpg", category: "desserts" },
        { id: "ds2", name: "Halo-Halo", price: 120, image: "FinalAssets/Halo-halo.jpg", category: "desserts" },
        { id: "ds3", name: "Biko", price: 80, image: "FinalAssets/biko.jpg", category: "desserts" },
        { id: "ds4", name: "Bibingka", price: 90, image: "FinalAssets/Bibingka.jpg", category: "desserts" },
        { id: "ds5", name: "Puto", price: 60, image: "FinalAssets/puto.jpg", category: "desserts" },
      ],
      salads: [
        { id: "s1", name: "Fruit Salad", price: 120, image: "FinalAssets/fruit salad.jpg", category: "salads" },
        {
          id: "s2",
          name: "Ensaladang Talong",
          price: 100,
          image: "FinalAssets/Ensaladang talong.jpg",
          category: "salads",
        },
        {
          id: "s3",
          name: "Green Mango Salad",
          price: 110,
          image: "FinalAssets/Green mango salad.jpg",
          category: "salads",
        },
        { id: "s4", name: "Cucumber Salad", price: 90, image: "FinalAssets/Cucumber Salad.jpg", category: "salads" },
        { id: "s5", name: "Macaroni Salad", price: 130, image: "FinalAssets/Macaroni Salad.jpg", category: "salads" },
      ],
    }

    updateMenuUI(fallbackItems)
  }

  // Function to update the menu UI with items
  function updateMenuUI(menuItemsByCategory) {
    // Process each category
    for (const [category, items] of Object.entries(menuItemsByCategory)) {
      const containerID = `${category}-list`
      const container = document.getElementById(containerID)

      if (!container) {
        console.log(`Container not found: ${containerID}`)
        continue
      }

      // Clear existing placeholder items
      container.innerHTML = ""

      if (items.length === 0) {
        container.innerHTML = `
          <div style="width: 100%; text-align: center; padding: 20px; color: #666;">
            No items available in this category
          </div>
        `
        continue
      }

      // Add items to the container
      items.forEach((item) => {
        const menuItem = createMenuItem(item)
        container.appendChild(menuItem)
      })
    }

    // Make sure all categories are open by default
    document.querySelectorAll(".category-box").forEach((box) => {
      box.classList.add("open")
      const expandBtn = box.querySelector(".expand-btn i")
      if (expandBtn) {
        expandBtn.style.transform = "rotate(180deg)"
      }
    })

    // Initialize drag-to-scroll for all menu item containers
    initializeDragToScroll()
  }

  // Function to create a menu item element
  function createMenuItem(item) {
    const menuItem = document.createElement("div")
    menuItem.className = "menu-item"
    menuItem.setAttribute("data-id", item.id)
    menuItem.setAttribute("data-name", item.name)
    menuItem.setAttribute("data-price", item.price)
    menuItem.setAttribute("data-category", item.category)

    if (item.description) {
      menuItem.setAttribute("data-description", item.description)
    }

    // Create the HTML structure
    menuItem.innerHTML = `
      <img src="${item.image || "FinalAssets/MainDish.png"}" alt="${item.name}" 
           onerror="this.onerror=null; this.src='FinalAssets/MainDish.png';">
      <div class="cart-hover"><i class="fas fa-cart-plus"></i></div>
      <div class="cart-overlay"><i class="fas fa-check-circle"></i></div>
      <p>${item.name}</p>
    `

    return menuItem
  }

  // Function to initialize UI interactions
  function initializeUIInteractions() {
    // Initialize menu item click handlers
    initializeMenuItems()

    // Initialize category toggles
    initializeCategoryToggles()

    // Initialize cart
    initializeCart()

    // Initialize modals
    initializeModals()

    // Initialize hamburger menu
    initializeHamburgerMenu()

    // Initialize drag-to-scroll for all menu item containers
    initializeDragToScroll()

    // Initialize orders link
    initializeOrdersLink()
  }

  // Function to initialize drag-to-scroll functionality
  function initializeDragToScroll() {
    const menuContainers = document.querySelectorAll(".menu-items")

    menuContainers.forEach((container) => {
      let isDown = false
      let startX
      let scrollLeft

      // Mouse events
      container.addEventListener("mousedown", (e) => {
        // Prevent click events on menu items when starting to drag
        if (e.target.closest(".menu-item")) {
          e.target.closest(".menu-item").setAttribute("data-dragging", "true")
        }

        isDown = true
        container.style.cursor = "grabbing"
        startX = e.pageX - container.offsetLeft
        scrollLeft = container.scrollLeft

        // Prevent text selection during drag
        e.preventDefault()
      })

      container.addEventListener("mouseleave", () => {
        isDown = false
        container.style.cursor = "grab"
      })

      container.addEventListener("mouseup", (e) => {
        isDown = false
        container.style.cursor = "grab"

        // Handle click events on menu items
        const menuItem = e.target.closest(".menu-item")
        if (menuItem && menuItem.getAttribute("data-dragging") === "true") {
          // If we've dragged more than a few pixels, prevent the click
          const dragDistance = Math.abs(container.scrollLeft - scrollLeft)
          if (dragDistance < 5) {
            // This was more of a click than a drag, so trigger the item click
            const itemData = {
              id: menuItem.dataset.id,
              name: menuItem.dataset.name,
              price: Number.parseFloat(menuItem.dataset.price),
              category: menuItem.dataset.category,
              image: menuItem.querySelector("img").src,
              description: menuItem.dataset.description || null,
            }
            showItemDetailsModal(itemData)
          }
          menuItem.removeAttribute("data-dragging")
        }
      })

      container.addEventListener("mousemove", (e) => {
        if (!isDown) return
        e.preventDefault()
        const x = e.pageX - container.offsetLeft
        const walk = (x - startX) * 2 // Scroll speed multiplier
        container.scrollLeft = scrollLeft - walk
      })

      // Touch events for mobile
      container.addEventListener(
        "touchstart",
        (e) => {
          if (e.target.closest(".menu-item")) {
            e.target.closest(".menu-item").setAttribute("data-dragging", "true")
          }

          isDown = true
          startX = e.touches[0].pageX - container.offsetLeft
          scrollLeft = container.scrollLeft
        },
        { passive: true },
      )

      container.addEventListener("touchend", (e) => {
        isDown = false

        // Handle tap events on menu items
        const menuItem = e.target.closest(".menu-item")
        if (menuItem && menuItem.getAttribute("data-dragging") === "true") {
          const dragDistance = Math.abs(container.scrollLeft - scrollLeft)
          if (dragDistance < 5) {
            const itemData = {
              id: menuItem.dataset.id,
              name: menuItem.dataset.name,
              price: Number.parseFloat(menuItem.dataset.price),
              category: menuItem.dataset.category,
              image: menuItem.querySelector("img").src,
              description: menuItem.dataset.description || null,
            }
            showItemDetailsModal(itemData)
          }
          menuItem.removeAttribute("data-dragging")
        }
      })

      container.addEventListener(
        "touchmove",
        (e) => {
          if (!isDown) return
          const x = e.touches[0].pageX - container.offsetLeft
          const walk = (x - startX) * 2
          container.scrollLeft = scrollLeft - walk
        },
        { passive: true },
      )

      // Set initial cursor style
      container.style.cursor = "grab"
    })
  }

  // Function to initialize menu item click handlers
  function initializeMenuItems() {
    const menuItems = document.querySelectorAll(".menu-item")
    menuItems.forEach((item) => {
      item.addEventListener("click", (e) => {
        // Only handle click if we're not dragging
        if (item.getAttribute("data-dragging") !== "true") {
          const itemData = {
            id: item.dataset.id,
            name: item.dataset.name,
            price: Number.parseFloat(item.dataset.price),
            category: item.dataset.category,
            image: item.querySelector("img").src,
            description: item.dataset.description || null,
          }

          showItemDetailsModal(itemData)
        }
      })
    })
  }

  // Function to initialize category toggles
  function initializeCategoryToggles() {
    const categoryToggles = document.querySelectorAll(".category-header h2")
    const expandButtons = document.querySelectorAll(".expand-btn")

    categoryToggles.forEach((toggle) => {
      toggle.addEventListener("click", (e) => {
        e.stopPropagation()
        const categoryId = toggle.id.split("-")[0]
        toggleCategory(categoryId)
      })
    })

    expandButtons.forEach((button) => {
      button.addEventListener("click", (e) => {
        e.stopPropagation()
        const categoryHeader = button.closest(".category-header")
        const categoryId = categoryHeader.querySelector("h2").id.split("-")[0]
        toggleCategory(categoryId)
      })
    })

    // Open all categories by default
    document.querySelectorAll(".category-box").forEach((box) => {
      box.classList.add("open")
      const expandBtn = box.querySelector(".expand-btn i")
      if (expandBtn) {
        expandBtn.style.transform = "rotate(180deg)"
      }
    })
  }

  // Function to toggle category display
  function toggleCategory(category) {
    const categoryList = document.getElementById(`${category}-list`)
    const categoryBox = categoryList.closest(".category-box")
    const expandBtn = categoryBox.querySelector(".expand-btn i")

    if (categoryBox.classList.contains("open")) {
      // Close the category
      categoryBox.classList.remove("open")
      expandBtn.style.transform = "rotate(0deg)"
    } else {
      // Open the category
      categoryBox.classList.add("open")
      expandBtn.style.transform = "rotate(180deg)"
    }
  }

  // Function to initialize cart
  function initializeCart() {
    const cartIcon = document.getElementById("cart-icon")
    const cartModal = document.getElementById("cart-modal")
    const closeCart = document.getElementById("close-cart")
    const checkoutBtn = document.getElementById("checkout-btn")

    // Update cart count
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
  }

  // Function to update cart count
  function updateCartCount() {
    const cartCount = document.getElementById("cart-count")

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
    const cartModal = document.getElementById("cart-modal")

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
    const checkoutBtn = document.getElementById("checkout-btn")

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
          <img src="${item.image || "FinalAssets/MainDish.png"}" alt="${item.name}" onerror="this.onerror=null; this.src='FinalAssets/MainDish.png';">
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
    } else {
      // Find the item in the menu
      const menuItem = document.querySelector(`.menu-item[data-id="${itemId}"]`)
      if (menuItem) {
        // Add new item with quantity 1
        cartItems.push({
          id: itemId,
          name: menuItem.dataset.name,
          price: Number.parseFloat(menuItem.dataset.price),
          image: menuItem.querySelector("img").src,
          quantity: 1,
        })
      }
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

    // Show loading state
    const checkoutBtn = document.getElementById("checkout-btn")
    checkoutBtn.classList.add("loading")
    checkoutBtn.disabled = true

    // Simulate processing (would be replaced with actual API call)
    setTimeout(() => {
      // Show success modal with order number
      const orderSuccessModal = document.getElementById("order-success-modal")
      const orderNumberSpan = document.getElementById("order-number")
      const randomOrderNumber =
        "PUP-CDO-" +
        new Date().toISOString().slice(0, 10).replace(/-/g, "") +
        "-" +
        Math.floor(1000 + Math.random() * 9000)
      orderNumberSpan.textContent = randomOrderNumber

      // Clear cart
      cartItems = []
      localStorage.setItem("cartItems", JSON.stringify(cartItems))
      updateCartCount()

      // Reset checkout button
      checkoutBtn.classList.remove("loading")
      checkoutBtn.disabled = false

      // Close cart modal
      toggleCart()

      // Show success modal
      orderSuccessModal.classList.add("active")

      // Set up confirm button handler
      const confirmOrderBtn = document.getElementById("confirm-order")
      confirmOrderBtn.addEventListener(
        "click",
        () => {
          orderSuccessModal.classList.remove("active")
        },
        { once: true },
      )
    }, 1500)
  }

  // Function to initialize modals
  function initializeModals() {
    // Item details modal
    const itemDetailsModal = document.getElementById("item-details-modal")
    const closeItemDetails = document.getElementById("close-item-details")
    const decreaseQuantity = document.getElementById("decrease-quantity")
    const increaseQuantity = document.getElementById("increase-quantity")
    const itemQuantityInput = document.getElementById("item-quantity")
    const cancelAddToCart = document.getElementById("cancel-add-to-cart")
    const confirmAddToCart = document.getElementById("confirm-add-to-cart")

    // Close item details modal
    if (closeItemDetails) {
      closeItemDetails.addEventListener("click", hideItemDetailsModal)
    }

    // Quantity controls
    if (decreaseQuantity) {
      decreaseQuantity.addEventListener("click", () => {
        const currentValue = Number.parseInt(itemQuantityInput.value)
        if (currentValue > 1) {
          itemQuantityInput.value = currentValue - 1
        }
      })
    }

    if (increaseQuantity) {
      increaseQuantity.addEventListener("click", () => {
        const currentValue = Number.parseInt(itemQuantityInput.value)
        if (currentValue < 99) {
          itemQuantityInput.value = currentValue + 1
        }
      })
    }

    // Cancel add to cart
    if (cancelAddToCart) {
      cancelAddToCart.addEventListener("click", hideItemDetailsModal)
    }

    // Confirm add to cart
    if (confirmAddToCart) {
      confirmAddToCart.addEventListener("click", () => {
        if (currentItem) {
          const quantity = Number.parseInt(itemQuantityInput.value)
          const existingItemIndex = cartItems.findIndex((item) => item.id === currentItem.id)

          if (existingItemIndex !== -1) {
            // If item already exists, increase quantity
            cartItems[existingItemIndex].quantity += quantity
          } else {
            // Otherwise add new item with specified quantity
            cartItems.push({
              ...currentItem,
              quantity: quantity,
            })
          }

          // Save cart to localStorage
          localStorage.setItem("cartItems", JSON.stringify(cartItems))
          updateCartCount()

          // Hide modal
          hideItemDetailsModal()

          // Show success message
          showMessage(`Added ${currentItem.name} to cart!`)
        }
      })
    }

    // Sign out modal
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
          window.location.href = "CustomerLogin/UserLogin/UserLogin.html"
        } catch (error) {
          console.error("Error signing out:", error)
        }
      })
    }

    // Close modals when clicking outside
    window.addEventListener("click", (e) => {
      if (e.target === signoutModal) {
        signoutModal.style.display = "none"
      }
      if (e.target === itemDetailsModal) {
        hideItemDetailsModal()
      }
    })
  }

  // Function to show item details modal
  function showItemDetailsModal(itemData) {
    const itemDetailsModal = document.getElementById("item-details-modal")
    const modalItemImage = document.getElementById("modal-item-image")
    const modalItemName = document.getElementById("modal-item-name")
    const modalItemPrice = document.getElementById("modal-item-price")
    const modalItemDescription = document.getElementById("modal-item-description")
    const itemQuantityInput = document.getElementById("item-quantity")

    // Set current item for the modal
    currentItem = itemData

    // Set modal content
    modalItemImage.src = itemData.image || "FinalAssets/MainDish.png"
    modalItemImage.onerror = function () {
      this.onerror = null
      this.src = "FinalAssets/MainDish.png"
    }
    modalItemName.textContent = itemData.name
    modalItemPrice.textContent = itemData.price.toFixed(2)

    // Set description from item data or fetch from Firebase
    if (itemData.description) {
      modalItemDescription.textContent = itemData.description
    } else {
      modalItemDescription.textContent = "Loading description..."
      getItemDescription(itemData.id).then((description) => {
        modalItemDescription.textContent = description || "A delicious addition to our menu."
      })
    }

    itemQuantityInput.value = "1"

    // Show modal
    itemDetailsModal.classList.add("active")
  }

  // Function to hide item details modal
  function hideItemDetailsModal() {
    const itemDetailsModal = document.getElementById("item-details-modal")
    itemDetailsModal.classList.remove("active")
    currentItem = null
  }

  // Function to get item description from Firebase
  async function getItemDescription(itemId) {
    try {
      const itemDoc = await db.collection("menuItems").doc(itemId).get()
      if (itemDoc.exists) {
        const itemData = itemDoc.data()
        return itemData.description || null
      }
      return null
    } catch (error) {
      console.error("Error getting item description:", error)
      return null
    }
  }

  // Function to initialize hamburger menu
  function initializeHamburgerMenu() {
    const hamburger = document.getElementById("hamburger")

    if (hamburger) {
      hamburger.addEventListener("click", () => {
        document.body.classList.toggle("drawer-open")
        // Store the state in localStorage
        localStorage.setItem("sideMenuOpen", document.body.classList.contains("drawer-open"))
      })
    }

    // Check if side menu should be open (persistent state)
    if (localStorage.getItem("sideMenuOpen") === "true") {
      document.body.classList.add("drawer-open")
    }
  }

  // Function to show message toast
  function showMessage(text, type = "success") {
    // Remove any existing messages
    const existingMessages = document.querySelectorAll(".message-toast")
    existingMessages.forEach((msg) => msg.remove())

    // Create message element
    const message = document.createElement("div")
    message.className = `message-toast ${type}-toast`
    message.textContent = text

    // Add styles if not already in CSS
    message.style.position = "fixed"
    message.style.bottom = "20px"
    message.style.right = "20px"
    message.style.padding = "12px 20px"
    message.style.borderRadius = "4px"
    message.style.backgroundColor = type === "success" ? "#4caf50" : "#f44336"
    message.style.color = "white"
    message.style.boxShadow = "0 2px 10px rgba(0, 0, 0, 0.2)"
    message.style.zIndex = "1000"
    message.style.opacity = "0"
    message.style.transform = "translateY(20px)"
    message.style.transition = "opacity 0.3s ease, transform 0.3s ease"

    // Add to document
    document.body.appendChild(message)

    // Show message
    setTimeout(() => {
      message.style.opacity = "1"
      message.style.transform = "translateY(0)"
    }, 10)

    // Hide and remove after delay
    setTimeout(() => {
      message.style.opacity = "0"
      message.style.transform = "translateY(20px)"
      setTimeout(() => {
        message.remove()
      }, 300)
    }, 3000)
  }

  // Function to initialize orders link based on user type
  function initializeOrdersLink() {
    const ordersLink = document.getElementById("orders-link")
    if (ordersLink) {
      ordersLink.addEventListener("click", () => {
        // Get the current user
        const user = auth.currentUser
        if (!user) return

        // Check user type
        checkUserType(user.uid).then((userType) => {
          if (userType === "faculty") {
            window.location.href = "Faculty/FacultyOrder/FacultyOrder.html"
          } else {
            window.location.href = "Student/StudentOrder/StudentOrder.html"
          }
        })
      })
    }
  }

  // Function to check user type
  async function checkUserType(userId) {
    try {
      // Check if user is faculty
      const facultyDoc = await db.collection("faculty").doc(userId).get()
      if (facultyDoc.exists) {
        return "faculty"
      }

      // Check if user is student
      const studentDoc = await db.collection("students").doc(userId).get()
      if (studentDoc.exists) {
        return "student"
      }

      // Default to student if not found in either collection
      return "student"
    } catch (error) {
      console.error("Error checking user type:", error)
      return "student" // Default to student on error
    }
  }
})
