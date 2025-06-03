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
  let cartItems = []
  let favoriteItems = []
  let isCartOpen = false
  let currentItem = null
  
  // Clear cart from localStorage when page loads
  localStorage.removeItem("cartItems")
  
  // Load favorites from localStorage if available
  const storedFavorites = localStorage.getItem("favoriteItems")
  if (storedFavorites) {
    try {
      favoriteItems = JSON.parse(storedFavorites)
    } catch (e) {
      console.error("Error parsing favorites from localStorage:", e)
      favoriteItems = []
    }
  }

  // Check authentication status
  auth.onAuthStateChanged(async (user) => {
    if (user) {
      console.log("User is authenticated:", user.uid)
      // Clear any existing cart items
      cartItems = []
      // Update cart display
      updateCartCount()
      updateCartDisplay()
      // Update user profile in side menu
      await updateUserProfile(user)
      // Load menu items from Firebase
      await loadMenuItemsFromFirebase()
      // Initialize UI interactions
      initializeUIInteractions()
    } else {
      console.log("User is not authenticated")
      // Clear cart before redirecting
      localStorage.removeItem("cartItems")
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

      // Store user type in a data attribute for later use
      const ordersLink = document.getElementById("orders-link")
      if (ordersLink) {
        ordersLink.dataset.userType = userType
        console.log("User type set to:", userType) // Debug log

        // Add this line to store userType in localStorage
        localStorage.setItem("userType", userType)
      }

      if (userDoc.exists) {
        const userData = userDoc.data()

        // Update user name based on collection type
        const userName = document.querySelector(".user-name")
        if (userName) {
          if (userType === "faculty") {
            // Faculty name format (no middle initial)
            userName.textContent =
              `${userData.personal?.givenName || ""} ${userData.personal?.familyName || ""}`.trim() || "Faculty"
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
        
        // Handle profile picture based on user type
        if (userType === "faculty") {
          // For faculty, check both profilePicture and profilePictureUrl
          const profilePic = userData.profilePicture || userData.profilePictureUrl || 
                            (userData.personal && userData.personal.profilePicture) ||
                            (userData.personal && userData.personal.profilePictureUrl)
          
          if (profilePic) {
            const picSrc = typeof profilePic === 'string' && profilePic.startsWith('data:image/')
              ? profilePic
              : `data:image/jpeg;base64,${profilePic}`
              
            if (userAvatar) userAvatar.src = picSrc
            if (profileImg) profileImg.src = picSrc
          } else if (userData.profilePictureBase64) {
            // Handle base64 encoded images
            const picSrc = `data:image/jpeg;base64,${userData.profilePictureBase64}`
            if (userAvatar) userAvatar.src = picSrc
            if (profileImg) profileImg.src = picSrc
          }
        } else if (userType === "student") {
          // For students, check both profilePicture and profilePictureUrl
          const profilePic = userData.profilePicture || userData.profilePictureUrl || 
                            (userData.personal && userData.personal.profilePicture) ||
                            (userData.personal && userData.personal.profilePictureUrl)
          
          if (profilePic) {
            const picSrc = typeof profilePic === 'string' && profilePic.startsWith('data:image/')
              ? profilePic
              : `data:image/jpeg;base64,${profilePic}`
              
            if (userAvatar) userAvatar.src = picSrc
            if (profileImg) profileImg.src = picSrc
          } else if (userData.profilePictureBase64) {
            // Handle base64 encoded images
            const picSrc = `data:image/jpeg;base64,${userData.profilePictureBase64}`
            if (userAvatar) userAvatar.src = picSrc
            if (profileImg) profileImg.src = picSrc
          }
        }

        const profileURL =
          userType === "faculty"
            ? "Faculty/FacultyProfile/FacultyProfile.html"
            : "Student/StudentProfile/StudentProfile.html"
        const profileText = userType === "faculty" ? "Faculty Profile" : "Profile"
        const ordersLink =
          userType === "faculty" ? "Faculty/FacultyOrder/FacultyOrder.html" : "Student/StudentOrder/StudentOrder.html"

        console.log("sdasdas", userType)
        console.log(ordersLink)
        // Update side menu links based on user type
        const sideMenuLinks = document.querySelector(".side-menu-links")
        if (sideMenuLinks) {
          const menuContent = `
            <a href="${profileURL}" class="menu-link">
              <i class="fas fa-user-circle"></i>
              <span>${profileText}</span>
            </a>
            <a href="${ordersLink}" class="menu-link" id="orders-link">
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

          // Prevent reload if already on the orders page
          const ordersLink = document.getElementById("orders-link")
          if (ordersLink && window.location.pathname.includes("StudentOrder/StudentOrder.html")) {
            ordersLink.addEventListener("click", (e) => {
              e.preventDefault()
            })
          }
        }

        // Update profile card link based on userType
        const profileCardLink = document.querySelector(".profile-card-link")
        if (profileCardLink) {
          if (userType === "faculty") {
            profileCardLink.href = "Faculty/FacultyProfile/FacultyProfile.html"
          } else {
            profileCardLink.href = "Student/StudentProfile/StudentProfile.html"
          }
        }
      }
    } catch (error) {
      console.error("Error fetching user data:", error)
    }
  }

  // Function to load menu items from Firebase
  async function loadMenuItemsFromFirebase() {
    console.log("Loading menu items from Firebase...")
    // Show loading screen when starting to load data
    if (typeof window.showLoadingScreen === "function") {
      window.showLoadingScreen()
    }

    try {
      // Try to get menu items from Firestore
      const menuItemsRef = db.collection("menuItems")
      const snapshot = await menuItemsRef.get()

      // Initialize all categories with empty arrays
      const menuItemsByCategory = {
        dishes: [],
        beverages: [],
        desserts: [],
        salads: [],
      }

      if (snapshot.empty) {
        console.log("No menu items found in Firestore. Loading fallback data.")
        loadFallbackMenuItems()
        return
      }

      // Process items from Firebase
      snapshot.forEach((doc) => {
        const item = { id: doc.id, ...doc.data() }
        const category = item.category.toLowerCase()
        if (menuItemsByCategory[category]) {
          menuItemsByCategory[category].push(item)
        }
      })

      // Update the UI with the menu items
      updateMenuUI(menuItemsByCategory)
      console.log("Menu items loaded successfully from Firebase")
    } catch (error) {
      console.error("Error loading menu items from Firebase:", error)
      // Load fallback data if there's an error
      loadFallbackMenuItems()
    } finally {
      // Hide loading screen when data is loaded or if there's an error
      if (typeof window.hideLoadingScreen === "function") {
        // Add a small delay to ensure smooth transition
        setTimeout(window.hideLoadingScreen, 500)
      }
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
      ],
      salads: [], // Empty salads category
    }

    updateMenuUI(fallbackItems)
  }

  // Function to update the menu UI with items
  function updateMenuUI(menuItemsByCategory) {
    // Define all possible categories
    const allCategories = ["dishes", "beverages", "desserts", "salads"]

    // Process each category
    allCategories.forEach((category) => {
      const containerID = `${category}-list`
      const container = document.getElementById(containerID)

      if (!container) {
        console.log(`Container not found: ${containerID}`)
        return
      }

      // Clear existing content including loading spinner
      container.innerHTML = ""

      // Get items for this category (default to empty array if category doesn't exist)
      const items = menuItemsByCategory[category] || []

      if (items.length === 0) {
        container.innerHTML = `
          <div class="empty-category-message">
            <i class="fas fa-utensils"></i>
            <p>No items available in this category</p>
          </div>
        `
        return
      }

      // Add items to the container
      items.forEach((item) => {
        const menuItem = createMenuItem(item)
        container.appendChild(menuItem)
      })
    })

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
    menuItem.setAttribute("data-category", item.category);
    if (item.vendorId) {
      menuItem.setAttribute("data-vendor-id", item.vendorId);
    }

    if (item.description) {
      menuItem.setAttribute("data-description", item.description)
    }

    // Determine image source - check both image and imageUrl properties
    const imageSrc = item.image || item.imageUrl || "FinalAssets/MainDish.png"
    
    // Create the HTML structure with heart icon directly in the HTML
    menuItem.innerHTML = `
      <div class="menu-item-image-container">
        <img src="${imageSrc}" alt="${item.name}" class="menu-item-image"
             onerror="this.onerror=null; this.src='FinalAssets/MainDish.png';">
        <div class="favorite-icon"><i class="fas fa-heart"></i></div>
        <div class="cart-hover"><i class="fas fa-cart-plus"></i></div>
        <div class="cart-overlay"><i class="fas fa-check-circle"></i></div>
      </div>
      <div class="menu-item-details">
        <p class="menu-item-name">${item.name}</p>
        <p class="menu-item-price">₱${parseFloat(item.price).toFixed(2)}</p>
      </div>
    `

    return menuItem
  }

  // Function to initialize UI interactions
  function initializeUIInteractions() {
    // Initialize drag-to-scroll functionality
    initializeDragToScroll()
    // Initialize menu item click handlers
    initializeMenuItems()
    // Initialize category toggles
    initializeCategoryToggles()
    // Initialize cart
    initializeCart()
    // Initialize favorites
    initializeFavorites()
    // Initialize modals
    initializeModals()
    // Initialize hamburger menu
    initializeHamburgerMenu()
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
        // Don't do anything if cart is open
        if (isCartOpen) return;
        
        // Only handle click if we're not dragging and the click wasn't on the heart icon
        if (item.getAttribute("data-dragging") !== "true" && 
            !e.target.closest('.favorite-icon') && 
            !e.target.closest('.cart-hover')) {
          const itemData = {
            id: item.dataset.id,
            name: item.dataset.name,
            price: Number.parseFloat(item.dataset.price),
            category: item.dataset.category,
            image: item.querySelector(".menu-item-image").src,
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

  // Function to initialize favorites
  async function initializeFavorites() {
    // Add event listener to favorites link in side menu
    const favoritesLink = document.getElementById("StudentFavorites");
    if (favoritesLink) {
      favoritesLink.addEventListener("click", async (e) => {
        e.preventDefault();
        
        // Get current user
        const user = auth.currentUser;
        if (!user) {
          window.location.href = 'login.html';
          return;
        }
        
        try {
          // Check user type with a timeout to prevent hanging
          const userType = await Promise.race([
            checkUserType(user.uid),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 5000))
          ]);
          
          // Redirect based on user type
          if (userType === 'student') {
            window.location.href = 'StudentFavorites.html';
          } else if (userType === 'faculty') {
            window.location.href = 'FacultyFavorites.html';
          } else {
            // Default to student if user type not found
            window.location.href = 'StudentFavorites.html';
          }
        } catch (error) {
          console.error('Error checking user type:', error);
          // Show error message
          showMessage('Failed to load favorites. Please try again.', 'error');
        }
      });
    }
    
    // Initialize heart icons for each menu item
    document.querySelectorAll(".menu-item").forEach(item => {
      const itemId = item.getAttribute("data-id");
      const itemName = item.getAttribute("data-name");
      const itemPrice = item.getAttribute("data-price");
      const itemCategory = item.getAttribute("data-category");
      const itemImage = item.querySelector(".menu-item-image").src;
      const vendorId = item.getAttribute("data-vendor-id") || "default_vendor_id";
      
      // Find the heart icon that's already in the HTML
      const heartIcon = item.querySelector(".favorite-icon");
      
      if (!heartIcon) return; // Skip if no heart icon found
      
      // Check if this item is already in favorites in Firestore
      checkIfItemIsFavorite(itemId).then(isFavorite => {
        if (isFavorite) {
          heartIcon.classList.add("active");
        } else {
          heartIcon.classList.remove("active");
        }
      });
      
      // Add click event to heart icon
      heartIcon.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation(); // Prevent menu item click event
        
        const itemData = {
          id: itemId,
          name: itemName,
          price: parseFloat(itemPrice),
          category: itemCategory,
          image: itemImage,
          vendorId: vendorId,
          timestamp: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        // Toggle the active class immediately for instant feedback
        heartIcon.classList.toggle("active");
        
        // Then update the database
        try {
          await toggleFavorite(itemData, heartIcon);
        } catch (error) {
          // If there's an error, revert the UI change
          heartIcon.classList.toggle("active");
          console.error("Error toggling favorite:", error);
          showMessage("Error updating favorites. Please try again.", "error");
        }
      });
    });
  }
  
  // Function to check if an item is in user's favorites
  async function checkIfItemIsFavorite(itemId) {
    try {
      const user = auth.currentUser
      if (!user) return false
      
      const faveRef = db.collection("fave")
        .where("userId", "==", user.uid)
        .where("itemId", "==", itemId)
        .limit(1)
      
      const snapshot = await faveRef.get()
      return !snapshot.empty
    } catch (error) {
      console.error("Error checking favorite status:", error)
      return false
    }
  }
  
  // Function to update or create user's favorite history
  async function updateUserFaveHistory(user, item, action) {
    try {
      const userFaveRef = db.collection('usersfave').doc(user.uid)
      const userDoc = await userFaveRef.get()
      const timestamp = firebase.firestore.FieldValue.serverTimestamp()
      const faveItem = {
        itemId: item.id,
        name: item.name,
        price: item.price,
        category: item.category,
        image: item.image,
        vendorId: item.vendorId,
        timestamp: timestamp
      }

      // Get user type (student or faculty)
      const userType = await checkUserType(user.uid)
      
      if (!userDoc.exists) {
        // Create new user fave document
        await userFaveRef.set({
          email: user.email,
          name: user.displayName || 'User',
          createdAt: timestamp,
          lastUpdated: timestamp,
          faveHistory: action === 'add' ? [faveItem] : [],
          userType: userType,
          totalFavorites: action === 'add' ? 1 : 0
        })
      } else {
        // Update existing user fave document
        const updateData = {
          lastUpdated: timestamp,
          userType: userType // Ensure userType is always updated
        }

        if (action === 'add') {
          // Check if item already exists in faveHistory
          const existingFaves = userDoc.data().faveHistory || []
          const itemExists = existingFaves.some(fave => fave.itemId === item.id)
          
          if (!itemExists) {
            updateData.faveHistory = firebase.firestore.FieldValue.arrayUnion(faveItem)
            updateData.totalFavorites = firebase.firestore.FieldValue.increment(1)
          }
        } else {
          // When removing, we need to find the exact item in the array
          const existingFaves = userDoc.data().faveHistory || []
          const updatedFaves = existingFaves.filter(fave => fave.itemId !== item.id)
          
          updateData.faveHistory = updatedFaves
          updateData.totalFavorites = firebase.firestore.FieldValue.increment(-1)
        }

        await userFaveRef.update(updateData)
      }
    } catch (error) {
      console.error('Error updating user fave history:', error)
      // Don't throw error to the user for this background update
    }
  }

  // Function to toggle an item as favorite
  async function toggleFavorite(item, heartIcon) {
    try {
      const user = auth.currentUser
      if (!user) {
        showMessage("Please log in to save favorites", "error")
        return { success: false, isFavorite: false }
      }
      
      const faveRef = db.collection("fave")
      const query = faveRef
        .where("userId", "==", user.uid)
        .where("itemId", "==", item.id)
      
      const snapshot = await query.get()
      
      if (snapshot.empty) {
        // Item is not in favorites, add it
        await Promise.all([
          faveRef.add({
            userId: user.uid,
            itemId: item.id,
            name: item.name,
            price: item.price,
            category: item.category,
            image: item.image,
            vendorId: item.vendorId,
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
          }),
          updateUserFaveHistory(user, item, 'add')
        ])
        
        showMessage(`${item.name} added to favorites`, "success")
        return { success: true, isFavorite: true }
      } else {
        // Item is in favorites, remove it
        const docToDelete = snapshot.docs[0]
        await Promise.all([
          docToDelete.ref.delete(),
          updateUserFaveHistory(user, item, 'remove')
        ])
        
        showMessage(`${item.name} removed from favorites`, "error")
        return { success: true, isFavorite: false }
      }
    } catch (error) {
      console.error("Error toggling favorite:", error)
      showMessage("Error updating favorites. Please try again.", "error")
      return { success: false, isFavorite: heartIcon?.classList.contains("active") }
    }
  }
  
  // Function to clear the cart
  function clearCart() {
    if (cartItems.length === 0) return;
    
    // Show confirmation modal
    const confirmationModal = document.getElementById('confirmation-modal');
    confirmationModal.classList.add('active');
    
    // Handle confirm button click
    const confirmBtn = document.getElementById('confirm-clear');
    const cancelBtn = document.getElementById('cancel-clear');
    
    const confirmHandler = () => {
      cartItems = [];
      localStorage.setItem("cartItems", JSON.stringify(cartItems));
      updateCartCount();
      updateCartDisplay();
      showMessage('Cart cleared successfully', 'success');
      closeConfirmationModal();
    };
    
    const closeConfirmationModal = () => {
      confirmationModal.classList.remove('active');
      confirmBtn.removeEventListener('click', confirmHandler);
      cancelBtn.removeEventListener('click', closeConfirmationModal);
      window.removeEventListener('keydown', handleEscapeKey);
    };
    
    const handleEscapeKey = (e) => {
      if (e.key === 'Escape') {
        closeConfirmationModal();
      }
    };
    
    confirmBtn.addEventListener('click', confirmHandler);
    cancelBtn.addEventListener('click', closeConfirmationModal);
    window.addEventListener('keydown', handleEscapeKey);
    
    // Close modal when clicking outside the content
    confirmationModal.addEventListener('click', (e) => {
      if (e.target === confirmationModal) {
        closeConfirmationModal();
      }
    });
  }

  // Function to initialize cart
  function initializeCart() {
    const cartIcon = document.getElementById("cart-icon");
    const cartModal = document.getElementById("cart-modal");
    const closeCart = document.getElementById("close-cart");
    const checkoutBtn = document.getElementById("checkout-btn");
    const clearCartBtn = document.getElementById("clear-cart");

    // Update cart count
    updateCartCount();

    // Set up cart icon click handler
    if (cartIcon) {
      cartIcon.addEventListener("click", toggleCart);
    }

    // Set up close cart button
    if (closeCart) {
      closeCart.addEventListener("click", toggleCart);
    }

    // Set up checkout button
    if (checkoutBtn) {
      checkoutBtn.addEventListener("click", handleCheckout);
    }
    
    // Set up clear cart button
    if (clearCartBtn) {
      clearCartBtn.addEventListener("click", clearCart);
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
    const cartOverlay = document.getElementById("cart-overlay")
    const menuItems = document.querySelectorAll(".menu-item")

    isCartOpen = !isCartOpen

    if (isCartOpen) {
      // Show overlay and cart modal
      cartOverlay.style.display = 'block'
      cartModal.style.display = "block"
      document.body.classList.add('cart-visible')
      
      // Add disabled class to menu items
      menuItems.forEach(item => item.classList.add('cart-open'))
      
      // Trigger reflow and add active class for animation
      void cartModal.offsetWidth
      cartModal.classList.add("active")
      
      // Update cart display
      updateCartDisplay()
      
      // Close cart when clicking overlay
      cartOverlay.onclick = () => toggleCart()
    } else {
      // Remove active class for animation
      cartModal.classList.remove("active")
      document.body.classList.remove('cart-visible')
      
      // After animation completes, hide elements and remove disabled state
      setTimeout(() => {
        cartModal.style.display = "none"
        cartOverlay.style.display = 'none'
        menuItems.forEach(item => item.classList.remove('cart-open'))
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

    // Calculate total price (subtotal only, no tax)
    const totalPrice = cartItems.reduce((total, item) => total + item.price * item.quantity, 0)
  
    // Update the cart total display
    if (cartItems.length > 0) {
      cartTotalPrice.innerHTML = `
        <div class="cart-total-breakdown">
          <div class="cart-total">Total: ₱${totalPrice.toFixed(2)}</div>
        </div>
      `
    } else {
      cartTotalPrice.textContent = `₱0.00`
    }
  }

  // Function to add item to cart
  function addToCart(itemId) {
    // Find the item in the menu to get its details
    const menuItem = document.querySelector(`.menu-item[data-id="${itemId}"]`);
    if (!menuItem) return;

    const itemName = menuItem.dataset.name;
    
    // Check if item already exists in cart
    const existingItemIndex = cartItems.findIndex((item) => item.id === itemId);

    if (existingItemIndex !== -1) {
      // Check if adding one more would exceed the 5-item limit for this specific item
      if (cartItems[existingItemIndex].quantity >= 5) {
        showMessage(`Maximum of 5 ${itemName} allowed in cart`, "error");
        return;
      }
      // If within limits, increase quantity
      cartItems[existingItemIndex].quantity += 1;
    } else {
      // Add new item with quantity 1
      cartItems.push({
        id: itemId,
        name: itemName,
        price: Number.parseFloat(menuItem.dataset.price),
        image: menuItem.querySelector("img").src,
        quantity: 1,
        vendorId: menuItem.dataset.vendorId,
      });
    }

    // Save to localStorage
    localStorage.setItem("cartItems", JSON.stringify(cartItems));

    // Update UI
    updateCartCount();
    
    // Always open the cart when adding an item
    if (!isCartOpen) {
      isCartOpen = true;
      const cartModal = document.getElementById("cart-modal");
      const cartOverlay = document.getElementById("cart-overlay");
      const menuItems = document.querySelectorAll(".menu-item");
      
      if (cartModal) {
        // Show overlay and cart modal
        cartOverlay.style.display = 'block';
        cartModal.style.display = "block";
        document.body.classList.add('cart-visible');
        
        // Add disabled class to menu items
        menuItems.forEach(item => item.classList.add('cart-open'));
        
        // Trigger reflow and add active class for animation
        void cartModal.offsetWidth;
        cartModal.classList.add("active");
        
        // Update cart display
        updateCartDisplay();
        
        // Close cart when clicking overlay
        cartOverlay.onclick = () => toggleCart();
      }
    } else {
      updateCartDisplay();
    }

    // Show success message
    showMessage(`Added ${itemName} to cart!`);
    
    // Scroll to bottom of cart to show the added item
    const cartItemsContainer = document.getElementById("cart-items");
    if (cartItemsContainer) {
      cartItemsContainer.scrollTop = cartItemsContainer.scrollHeight;
    }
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

  // Function to remove an item completely from cart
  function removeItem(itemId) {
    const existingItemIndex = cartItems.findIndex((item) => item.id === itemId)
    if (existingItemIndex !== -1) {
      const itemName = cartItems[existingItemIndex].name
      cartItems.splice(existingItemIndex, 1)
      
      // Save to localStorage
      localStorage.setItem("cartItems", JSON.stringify(cartItems))
      
      // Update UI
      updateCartCount()
      updateCartDisplay()
      
      // Show success message
      showMessage(`Removed ${itemName} from cart`)
    }
  }

  // Function to validate pickup time
  function validatePickupTime(timeString) {
    if (!timeString) {
      return { isValid: false, message: "Please select a valid pickup time." }
    }

    const now = new Date()
    const [hours, minutes] = timeString.split(":").map(Number)

    // Validate hours and minutes are numbers
    if (isNaN(hours) || isNaN(minutes)) {
      return { isValid: false, message: "Invalid time format." }
    }

    // Create a date object for the selected time today
    const selectedTime = new Date()
    selectedTime.setHours(hours, minutes, 0, 0)

    // Create min and max time objects
    const minTime = new Date(now.getTime() + 3 * 60000) // 3 minutes from now
    const maxTime = new Date(now.getTime() + 8 * 60 * 60000) // 8 hours from now

    // Business hours (8:00 AM to 7:00 PM)
    const openHour = 8
    const closeHour = 19 // 7:00 PM

    // Check business hours
    if (hours < openHour || hours >= closeHour) {
      return { isValid: false, message: "Pickup time must be between 8:00 AM and 7:00 PM." }
    }

    // Check minimum time (3 minutes from now)
    if (selectedTime < minTime) {
      return { isValid: false, message: "Please select a time at least 3 minutes from now." }
    }

    // Check maximum time (8 hours from now)
    if (selectedTime > maxTime) {
      return { isValid: false, message: "Pickup time cannot be more than 8 hours from now." }
    }

    return {
      isValid: true,
      time: selectedTime, // Return the date object for later use
    }
  }

  // Function to generate time options
  function generateTimeOptions() {
    const now = new Date()
    const minTime = new Date(now.getTime() + 3 * 60000) // 3 minutes from now
    const maxTime = new Date(now.getTime() + 8 * 60 * 60000) // 8 hours from now
    const closeTime = new Date()
    closeTime.setHours(19, 0, 0, 0) // 7:00 PM

    // Ensure we don't go past closing time
    const endTime = maxTime < closeTime ? maxTime : closeTime

    const hours = []
    const current = new Date(minTime)

    // Round up to nearest minute
    const roundedMinutes = Math.ceil(current.getMinutes())
    current.setMinutes(roundedMinutes, 0, 0)

    // Generate hours (8 AM to 7 PM) using 12-hour format
    for (let h = 8; h <= 19; h++) {
      if (h === 19) break // Don't include 7:00 PM as it's the closing time
      
      // Convert to 12-hour format for display
      const hour12 = h > 12 ? h - 12 : h;
      
      hours.push({
        value: h,  // Keep 24-hour value for internal use
        display: hour12.toString(), // 12-hour format without leading zeros
        ampm: h >= 12 ? "PM" : "AM", // Keep for internal use
      })
    }

    return { hours }
  }

  // Function to format time for display
  function formatTimeForDisplay(timeString) {
    const [hours, minutes] = timeString.split(":")
    const time = new Date()
    time.setHours(Number.parseInt(hours), Number.parseInt(minutes), 0, 0)

    return time.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
  }
  

  // Function to get the next available order number from Firestore
  async function getNextOrderNumber() {
    const orderCounterRef = db.collection('system').doc('orderCounter')
    const currentYear = new Date().getFullYear()
    
    try {
      // Run a transaction to ensure atomic updates
      const result = await db.runTransaction(async (transaction) => {
        const doc = await transaction.get(orderCounterRef)
        let currentNumber = 1
        
        if (doc.exists && doc.data().year === currentYear) {
          // Increment the counter if it's the same year
          currentNumber = doc.data().lastNumber + 1
        } else {
          // Reset counter for new year
          currentNumber = 1
        }
        
        // Update the counter for next time
        transaction.set(orderCounterRef, { 
          lastNumber: currentNumber,
          year: currentYear
        }, { merge: true })
        
        return currentNumber
      })
      
      // Format as #ORD-YYYY-XXXX
      return `#ORD-${currentYear}-${result.toString().padStart(4, '0')}`
    } catch (error) {
      console.error('Error getting next order number:', error)
      // Fallback to timestamp-based number if there's an error
      const fallbackNumber = Math.floor(Math.random() * 1000 + 1)
      return `#ORD-${currentYear}-${fallbackNumber.toString().padStart(4, '0')}`
    }
  }

  // Function to handle checkout
  async function handleCheckout() {
    if (cartItems.length === 0) {
      showMessage("Your cart is empty!", "error")
      return
    }

    // Show pickup time modal
    const pickupTimeModal = document.getElementById("pickup-time-modal")
    const hourSelect = document.getElementById("pickup-hour")
    const minuteSelect = document.getElementById("pickup-minute")
    const ampmSelect = document.getElementById("pickup-ampm")
    const pickupTimeInput = document.getElementById("pickup-time")
    const pickupTimeError = document.getElementById("pickup-time-error")
    const selectedTimeDisplay = document.getElementById("selected-time-display")

    // Clear previous options
    hourSelect.innerHTML = '<option value="" disabled selected>Hour</option>'
    
    // Reset minute input field
    minuteSelect.value = ''

    // Generate time options
    const { hours } = generateTimeOptions()

    // Add hour options
    hours.forEach((hour) => {
      const option = document.createElement("option")
      option.value = hour.value
      option.textContent = hour.display
      hourSelect.appendChild(option)
    })
    
    // Add input validation for minutes
    minuteSelect.addEventListener('input', function(e) {
      // Remove any non-numeric characters
      this.value = this.value.replace(/[^0-9]/g, '')
      
      // Ensure value is between 0-59
      const minuteValue = parseInt(this.value, 10)
      if (!isNaN(minuteValue) && minuteValue > 59) {
        this.value = '59'
      }
    })

    // Function to update the selected time display and hidden input
    function updateSelectedTime() {
      const hour = hourSelect.value
      const minute = minuteSelect.value
      const ampm = ampmSelect.value

      if (hour && minute) {
        // Convert to 24-hour format for the hidden input
        let hour24 = Number.parseInt(hour)
        if (ampm === "PM" && hour24 < 12) hour24 += 12
        if (ampm === "AM" && hour24 === 12) hour24 = 0

        // Pad the minute with leading zero if needed
        const minutePadded = minute.toString().padStart(2, "0")
        
        const timeString = `${hour24.toString().padStart(2, "0")}:${minutePadded}`
        pickupTimeInput.value = timeString

        // Update the display
        const displayHour = hour.toString().length === 1 ? `0${hour}` : hour
        selectedTimeDisplay.textContent = `${displayHour}:${minutePadded} ${ampm}`
      } else {
        pickupTimeInput.value = ""
        selectedTimeDisplay.textContent = "-"
      }
    }

    // Add event listeners for time changes
    hourSelect.addEventListener("change", updateSelectedTime)
    minuteSelect.addEventListener("change", updateSelectedTime)
    ampmSelect.addEventListener("change", updateSelectedTime)

    // Reset error message and hide it
    pickupTimeError.textContent = ""
    pickupTimeError.style.display = "none"

    // Show the pickup time modal
    pickupTimeModal.classList.add("active")

    // Set focus to the hour select
    hourSelect.focus()

    // Handle confirm pickup time
    document.getElementById("confirm-pickup-time").onclick = async () => {
      const hour = hourSelect.value
      const minute = minuteSelect.value
      const ampm = ampmSelect.value

      if (!hour || !minute) {
        pickupTimeError.textContent = "Please select both hour and minute"
        pickupTimeError.style.display = "block"
        return
      }
      
      // Validate minute is a number between 0-59
      const minuteValue = parseInt(minute, 10)
      if (isNaN(minuteValue) || minuteValue < 0 || minuteValue > 59) {
        pickupTimeError.textContent = "Please enter a valid minute (0-59)"
        pickupTimeError.style.display = "block"
        return
      }

      // Convert to 24-hour format for validation
      let hour24 = Number.parseInt(hour)
      if (ampm === "PM" && hour24 < 12) hour24 += 12
      if (ampm === "AM" && hour24 === 12) hour24 = 0

      const minutePadded = minuteValue.toString().padStart(2, "0")
      const timeString = `${hour24.toString().padStart(2, "0")}:${minutePadded}`
      const validation = validatePickupTime(timeString)

      if (!validation.isValid) {
        pickupTimeError.textContent = validation.message
        pickupTimeError.style.display = "block"
        return
      }

      // Update the hidden input with the validated time
      pickupTimeInput.value = timeString

      // Close pickup time modal
      pickupTimeModal.classList.remove("active")

      // Get the validated time from the hidden input
      const selectedTime = pickupTimeInput.value
      if (!selectedTime) {
        console.error("No selected time found")
        showMessage("Error: No pickup time selected", "error")
        return
      }

      // Show loading state
      const checkoutBtn = document.getElementById("checkout-btn")
      checkoutBtn.classList.add("loading")
      checkoutBtn.disabled = true

      // Define modal elements at the outer scope
      const orderSuccessModal = document.getElementById("order-success-modal")
      const confirmOrderBtn = document.getElementById("confirm-order")

      // Set up confirm button handler first
      if (confirmOrderBtn) {
        confirmOrderBtn.onclick = () => {
          if (orderSuccessModal) {
            orderSuccessModal.classList.remove("active")
          }
        }
      }

      // Convert the callback-based code to use Promises
      const processOrder = async () => {
        try {
          const orderNumberSpan = document.getElementById("order-number")
          const pickupTimeDisplay = document.getElementById("pickup-time-display")

          // Get the next available order number from Firestore
          const orderNumber = await getNextOrderNumber()

          if (orderNumberSpan) orderNumberSpan.textContent = orderNumber

          // Format the time for display
          const [hours, minutes] = selectedTime.split(":")
          const displayTime = new Date()
          displayTime.setHours(Number.parseInt(hours, 10), Number.parseInt(minutes, 10))
          if (pickupTimeDisplay) {
            pickupTimeDisplay.textContent = displayTime.toLocaleTimeString("en-US", {
              hour: "numeric",
              minute: "2-digit",
              hour12: true,
            })
          }

          // Save order to Firestore
          await saveOrderToFirestore(orderNumber, selectedTime)

          // Clear cart
          cartItems = []
          localStorage.removeItem("cartItems")
          updateCartCount()

          // Hide loading state
          checkoutBtn.classList.remove("loading")
          checkoutBtn.disabled = false

          // Show success modal and redirect after delay
          if (orderSuccessModal) {
            orderSuccessModal.classList.add("active")

            // Redirect after 3 seconds
            setTimeout(() => {
              // Get user type from the orders link data attribute
              const ordersLink = document.getElementById("orders-link")
              const userType = ordersLink ? ordersLink.dataset.userType || "student" : "student"

              console.log("dasdadad", userType)

              if (userType === "faculty") {
                window.location.href = "Faculty/FacultyOrder/FacultyOrder.html"
              } else {
                window.location.href = "Student/StudentOrder/StudentOrder.html"
              }
            }, 3000)
          }
        } catch (error) {
          console.error("Error processing order:", error)
          showMessage("Error processing order. Please try again.", "error")
          const checkoutBtn = document.getElementById("checkout-btn")
          if (checkoutBtn) {
            checkoutBtn.classList.remove("loading")
            checkoutBtn.disabled = false
          }
        }
      }

      // Start the async operation
      processOrder().catch((error) => {
        console.error("Error in processOrder:", error)
        showMessage("An unexpected error occurred. Please try again.", "error")
        const checkoutBtn = document.getElementById("checkout-btn")
        if (checkoutBtn) {
          checkoutBtn.classList.remove("loading")
          checkoutBtn.disabled = false
        }
      })
    }

    // Handle cancel pickup time
    document.getElementById("cancel-pickup-time").onclick = () => {
      pickupTimeModal.classList.remove("active")

      // Re-enable checkout button
      const checkoutBtn = document.getElementById("checkout-btn")
      checkoutBtn.disabled = false
    }

    // Close modal when clicking the X button
    document.getElementById("close-pickup-time").onclick = () => {
      pickupTimeModal.classList.remove("active")

      // Re-enable checkout button
      const checkoutBtn = document.getElementById("checkout-btn")
      checkoutBtn.disabled = false
    }
  }

  // Function to save order to Firestore
  async function saveOrderToFirestore(orderNumber, pickupTime) {
    const user = auth.currentUser
    if (!user) {
      console.error("No user is signed in")
      showMessage("You must be logged in to place an order.", "error")
      throw new Error("User not authenticated")
    }

    // Validate pickup time
    if (!pickupTime) {
      const error = new Error("No pickup time provided")
      console.error(error)
      showMessage("Please select a valid pickup time.", "error")
      throw error
    }

    // Create a proper date object from the time string
    const [hours, minutes] = pickupTime.split(":").map(Number)
    const pickupDate = new Date()
    pickupDate.setHours(hours, minutes, 0, 0)

    // Validate the date
    if (isNaN(pickupDate.getTime())) {
      const error = new Error("Invalid pickup time")
      console.error(error)
      showMessage("Invalid pickup time selected.", "error")
      throw error
    }

    // Start a batch write to ensure both operations succeed or fail together
    const batch = db.batch()
    const orderRef = db.collection("orders").doc()
    const timestamp = firebase.firestore.FieldValue.serverTimestamp()

    try {
      // Get user data
      let userData = null
      let userType = "student"
      let userRef = null
      let userCollection = "students"

      // Try to get user data from students collection
      let studentRef = db.collection("students").doc(user.uid)
      let studentDoc = await studentRef.get()

      if (studentDoc.exists) {
        userData = studentDoc.data()
        userType = "student"
        userRef = studentRef
        userCollection = "students"
      } else {
        // If not a student, try faculty
        studentRef = db.collection("faculty").doc(user.uid)
        studentDoc = await studentRef.get()

        if (studentDoc.exists) {
          userData = studentDoc.data()
          userType = "faculty"
          userRef = studentRef
          userCollection = "faculty"
        } else {
          // If not in either, try users collection as fallback
          studentRef = db.collection("users").doc(user.uid)
          studentDoc = await studentRef.get()

          if (studentDoc.exists) {
            userData = studentDoc.data()
            userType = "user"
            userRef = studentRef
            userCollection = "users"
          }
        }
      }

      if (!userData || !userRef) {
        throw new Error("User data not found")
      }

      // Validate cart items
      if (!Array.isArray(cartItems) || cartItems.length === 0) {
        throw new Error("No items in cart")
      }

      // Calculate total
      const orderTotal = cartItems.reduce((total, item) => {
        if (!item || !item.id || !item.name) {
          console.error("Invalid cart item:", item)
          throw new Error("Invalid item in cart")
        }
        return total + (Number(item.price) || 0) * (Number(item.quantity) || 1)
      }, 0)

      // Format user's full name
      const userName =
        [
          userData.personal?.givenName || userData.name?.split(" ")[0] || "",
          userData.personal?.middleInitial ? userData.personal.middleInitial + "." : null,
          userData.personal?.familyName || userData.name?.split(" ").slice(1).join(" ") || "",
        ]
          .filter(Boolean)
          .join(" ")
          .trim() || "Customer"

      // Prepare order data with required fields
      const orderData = {
        orderId: orderRef.id,
        orderNumber: orderNumber,
        userId: user.uid,
        userName: userName,
        userEmail: user.email || userData.email || "",
        userType: userType,
        items: cartItems.map((item) => ({
          id: item.id,
          name: item.name,
          price: Number(item.price) || 0,
          quantity: Number(item.quantity) || 1,
          image: item.image || "",
          total: (Number(item.price) || 0) * (Number(item.quantity) || 1),
        })),
        subtotal: orderTotal,
        tax: 0, // No tax applied
        total: orderTotal, // Total is the same as subtotal
        status: "pending",
        pickupTime: firebase.firestore.Timestamp.fromDate(pickupDate),
        orderTime: timestamp,
        vendorId: cartItems[0]?.vendorId || "unknown_vendor", // Use vendorId from the first cart item
        paymentStatus: "unpaid",
        notes: "",
        createdAt: timestamp,
        updatedAt: timestamp,
      }

      // Add order to orders collection
      batch.set(orderRef, orderData)

      // Prepare order history item for user document
      const orderHistoryItem = {
        orderId: orderNumber,
        orderDate: new Date().toISOString(),
        paymentStatus: "unpaid",
        totalAmount: orderData.total,
        status: "pending",
      }

      // Ensure we have the correct user document reference
      const userDocRef = db.collection("users").doc(user.uid)

      // First, get the current user document to check if it exists
      const userDoc = await userDocRef.get()

      // Prepare the update data
      const userUpdateData = {
        lastUpdated: timestamp,
        email: user.email || userData.email || "",
        name: userData.personal?.givenName
          ? `${userData.personal.givenName} ${userData.personal.familyName || ""}`.trim()
          : userData.name || "Customer",
        orderHistory: firebase.firestore.FieldValue.arrayUnion(orderHistoryItem),
        "stats.orderCount": firebase.firestore.FieldValue.increment(1),
        "stats.totalSpent": firebase.firestore.FieldValue.increment(orderData.total),
        userType: userType,
        updatedAt: timestamp,
      }

      console.log("Updating users collection with:", userUpdateData)

      // Use set with merge: true to create or update the document
      if (userDoc.exists) {
        // Document exists, update it
        batch.update(userDocRef, userUpdateData)
      } else {
        // Document doesn't exist, create it with additional fields
        batch.set(userDocRef, {
          ...userUpdateData,
          createdAt: timestamp,
          email: user.email || userData.email || "",
          name: userData.personal?.givenName
            ? `${userData.personal.givenName} ${userData.personal.familyName || ""}`.trim()
            : userData.name || "Customer",
          userType: userType,
        })
      }

      // Create or update user's orders subcollection
      const userOrderRef = userDocRef.collection("orders").doc(orderRef.id)
      batch.set(userOrderRef, {
        orderId: orderRef.id,
        orderNumber: orderNumber,
        status: "pending",
        total: orderData.total,
        itemCount: cartItems.reduce((count, item) => count + (Number(item.quantity) || 0), 0),
        pickupTime: orderData.pickupTime,
        orderTime: timestamp,
        paymentStatus: "unpaid",
        createdAt: timestamp,
        items: orderData.items,
      })

      // Commit the batch
      console.log("Committing batch operation...")
      try {
        await batch.commit()
        console.log("Batch commit successful")

        // Verify user document was updated
        const updatedUserDoc = await userDocRef.get()
        console.log("Updated user document data:", updatedUserDoc.data())

        // Verify order was added to user's orders subcollection
        const userOrderDoc = await userOrderRef.get()
        console.log("User order document exists:", userOrderDoc.exists)

        console.log("Order saved successfully:", orderNumber)

        // Clear the cart after successful order
        cartItems = []
        localStorage.setItem("cartItems", JSON.stringify(cartItems))
        updateCartCount()
        updateCartDisplay()
      } catch (batchError) {
        console.error("Batch commit failed:", batchError)
        if (batchError.details) {
          console.error("Batch error details:", batchError.details)
        }
        throw batchError
      }

      // Return order data for any additional processing
      return {
        orderId: orderRef.id,
        orderNumber: orderNumber,
        userId: user.uid,
        total: orderData.total,
        status: "pending",
        paymentStatus: "unpaid",
      }
    } catch (error) {
      console.error("Error saving order:", error)
      showMessage("Error saving order: " + (error.message || "Please try again."), "error")
      throw error // Re-throw to allow caller to handle if needed
    }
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
    if (decreaseQuantity && itemQuantityInput) {
      decreaseQuantity.addEventListener("click", () => {
        const currentValue = Number.parseInt(itemQuantityInput.value) || 1
        if (currentValue > 1) {
          itemQuantityInput.value = currentValue - 1
        }
      })
    }

    if (increaseQuantity && itemQuantityInput) {
      increaseQuantity.addEventListener("click", () => {
        const currentValue = Number.parseInt(itemQuantityInput.value) || 1
        if (currentValue < 5) {
          itemQuantityInput.value = currentValue + 1
        } else {
          showMessage("Maximum of 5 of the same item allowed", "error")
        }
      })
    }
    
    // Prevent manual input above max
    if (itemQuantityInput) {
      itemQuantityInput.addEventListener("input", (e) => {
        const value = Number.parseInt(e.target.value) || 1
        if (value > 5) {
          itemQuantityInput.value = 5
          showMessage("Maximum of 5 of the same item allowed", "error")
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
        if (!currentItem || !currentItem.id || !currentItem.name) {
          console.error("Invalid current item:", currentItem)
          showMessage("Error: Invalid menu item", "error")
          return
        }

        const quantity = Number.parseInt(itemQuantityInput?.value) || 1
        const existingItemIndex = cartItems.findIndex((item) => item && item.id === currentItem.id)
        const maxQuantity = 5
        
        // Check if adding this quantity would exceed the max
        const currentQuantity = existingItemIndex !== -1 ? cartItems[existingItemIndex].quantity : 0
        const newQuantity = currentQuantity + quantity
        
        if (newQuantity > maxQuantity) {
          showMessage(`Maximum of ${maxQuantity} ${currentItem.name} allowed in cart`, "error")
          return
        }

        if (existingItemIndex !== -1) {
          // If item already exists, increase quantity
          cartItems[existingItemIndex].quantity = newQuantity
        } else {
          // Otherwise add new item with specified quantity
          cartItems.push({
            id: currentItem.id,
            name: currentItem.name || "Unknown Item",
            price: Number(currentItem.price) || 0,
            image: currentItem.image || "FinalAssets/MainDish.png",
            quantity: quantity,
          })
        }

        // Save cart to localStorage
        localStorage.setItem("cartItems", JSON.stringify(cartItems))
        updateCartCount()

        // Hide modal
        hideItemDetailsModal()

        // Show success message with null check
        showMessage(`Added ${currentItem?.name || 'item'} to cart!`)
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
    message.style.left = "20px"
    message.style.bottom = "20px"
    message.style.width = "calc(25% - 25px)" // 1/4 of screen width minus padding
    message.style.minWidth = "250px" // Minimum width to prevent getting too narrow
    message.style.maxWidth = "400px" // Maximum width to prevent getting too wide
    message.style.padding = "16px 20px"
    message.style.borderRadius = "8px"
    message.style.backgroundColor = type === "success" ? "#4caf50" : "#f44336"
    message.style.color = "white"
    message.style.boxShadow = "0 4px 12px rgba(0, 0, 0, 0.15)"
    message.style.zIndex = "2000" // Higher than cart z-index (1001)
    message.style.opacity = "0"
    message.style.transform = "translateY(20px)"
    message.style.transition = "opacity 0.3s ease, transform 0.3s ease"
    message.style.wordBreak = "break-word"
    message.style.fontSize = "14px"
    message.style.fontWeight = "500"
    message.style.lineHeight = "1.5"
    message.style.boxSizing = "border-box"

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
        if (message.parentNode) {
          message.remove()
        }
      }, 300)
    }, 5000) // Increased display time to 5 seconds
  }

  // Function to initialize orders link based on user type
  function initializeOrdersLink() {
    const ordersLink = document.getElementById("orders-link")
    if (ordersLink) {
      // Remove any existing event listeners by cloning and replacing
      const newOrdersLink = ordersLink.cloneNode(true)
      ordersLink.parentNode.replaceChild(newOrdersLink, ordersLink)

      newOrdersLink.addEventListener("click", (e) => {
        e.preventDefault()
        e.stopPropagation()

        // Get user type from localStorage or data attribute
        const userType = localStorage.getItem("userType") || newOrdersLink.dataset.userType || "student"
        console.log("Navigating with user type:", userType)

        // Navigate to the appropriate page based on user type
        if (userType === "faculty") {
          window.location.href = "Faculty/FacultyOrder/FacultyOrder.html"
        } else {
          window.location.href = "Student/StudentOrder/StudentOrder.html"
        }
      })

      console.log("Orders link handler initialized with userType:", localStorage.getItem("userType"))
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
