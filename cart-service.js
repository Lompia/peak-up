/**
 * Cart Service - Manages cart operations and synchronization between localStorage and Firestore
 * This service ensures cart contents are unique to each user
 */

class CartService {
  constructor() {
    this.firebase = window.firebase
    this.cartItems = []
    this.isInitialized = false
    this.listeners = []
  }

  /**
   * Initialize the cart service
   * @param {Object} user - The currently logged in user
   * @returns {Promise<void>}
   */
  async initialize(user) {
    if (this.isInitialized) return

    try {
      this.user = user

      // Load cart from localStorage first (for immediate display)
      const localCart = this.getLocalCart()
      this.cartItems = localCart

      if (user) {
        // If user is logged in, sync with Firestore
        await this.syncWithFirestore()
      }

      this.isInitialized = true
      this.notifyListeners()

      console.log("Cart service initialized successfully")
    } catch (error) {
      console.error("Error initializing cart service:", error)
    }
  }

  /**
   * Get cart from localStorage
   * @returns {Array} Cart items
   */
  getLocalCart() {
    try {
      return JSON.parse(localStorage.getItem("cartItems")) || []
    } catch (error) {
      console.error("Error parsing cart from localStorage:", error)
      return []
    }
  }

  /**
   * Save cart to localStorage
   */
  saveLocalCart() {
    localStorage.setItem("cartItems", JSON.stringify(this.cartItems))
  }

  /**
   * Sync cart between localStorage and Firestore
   * @returns {Promise<void>}
   */
  async syncWithFirestore() {
    if (!this.user) return

    try {
      const db = this.firebase.firestore()
      const userCartRef = db.collection("userCarts").doc(this.user.uid)

      // Get cart from Firestore
      const cartDoc = await userCartRef.get()

      if (cartDoc.exists) {
        const firestoreCart = cartDoc.data().items || []

        // Merge carts if both have items
        if (this.cartItems.length > 0 && firestoreCart.length > 0) {
          // Create a map of existing items by ID
          const itemMap = new Map()
          firestoreCart.forEach((item) => itemMap.set(item.id, item))

          // Add or update items from local cart
          this.cartItems.forEach((localItem) => {
            if (itemMap.has(localItem.id)) {
              // If item exists in both, take the higher quantity
              const firestoreItem = itemMap.get(localItem.id)
              firestoreItem.quantity = Math.max(firestoreItem.quantity, localItem.quantity)
            } else {
              // If item only exists locally, add it to Firestore cart
              firestoreCart.push(localItem)
            }
          })

          this.cartItems = firestoreCart
        } else if (firestoreCart.length > 0) {
          // If only Firestore has items, use those
          this.cartItems = firestoreCart
        }
        // If only local has items, keep using local (already set)
      }

      // Save merged cart back to Firestore
      await userCartRef.set({
        items: this.cartItems,
        updatedAt: this.firebase.firestore.FieldValue.serverTimestamp(),
      })

      // Update localStorage with the merged cart
      this.saveLocalCart()
      this.notifyListeners()
    } catch (error) {
      console.error("Error syncing cart with Firestore:", error)
    }
  }

  /**
   * Get all cart items
   * @returns {Array} Cart items
   */
  getCartItems() {
    return [...this.cartItems]
  }

  /**
   * Get total number of items in cart
   * @returns {number} Total items
   */
  getTotalItems() {
    return this.cartItems.reduce((total, item) => total + item.quantity, 0)
  }

  /**
   * Get total price of all items in cart
   * @returns {number} Total price
   */
  getTotalPrice() {
    return this.cartItems.reduce((total, item) => total + item.price * item.quantity, 0)
  }

  /**
   * Add item to cart
   * @param {Object} item - Item to add
   * @returns {Promise<void>}
   */
  async addItem(item) {
    const existingItemIndex = this.cartItems.findIndex((cartItem) => cartItem.id === item.id)

    if (existingItemIndex !== -1) {
      // If item exists, increase quantity
      this.cartItems[existingItemIndex].quantity += 1
    } else {
      // Otherwise add new item with quantity 1
      this.cartItems.push({
        ...item,
        quantity: 1,
      })
    }

    // Save to localStorage
    this.saveLocalCart()

    // Save to Firestore if user is logged in
    if (this.user) {
      await this.saveToFirestore()
    }

    this.notifyListeners()
  }

  /**
   * Remove item from cart
   * @param {string} itemId - ID of item to remove
   * @returns {Promise<void>}
   */
  async removeItem(itemId) {
    const existingItemIndex = this.cartItems.findIndex((item) => item.id === itemId)

    if (existingItemIndex !== -1) {
      if (this.cartItems[existingItemIndex].quantity > 1) {
        // If quantity > 1, decrease quantity
        this.cartItems[existingItemIndex].quantity -= 1
      } else {
        // Otherwise remove item completely
        this.cartItems.splice(existingItemIndex, 1)
      }

      // Save to localStorage
      this.saveLocalCart()

      // Save to Firestore if user is logged in
      if (this.user) {
        await this.saveToFirestore()
      }

      this.notifyListeners()
    }
  }

  /**
   * Clear all items from cart
   * @returns {Promise<void>}
   */
  async clearCart() {
    this.cartItems = []

    // Save to localStorage
    this.saveLocalCart()

    // Save to Firestore if user is logged in
    if (this.user) {
      await this.saveToFirestore()
    }

    this.notifyListeners()
  }

  /**
   * Save cart to Firestore
   * @returns {Promise<void>}
   */
  async saveToFirestore() {
    if (!this.user) return

    try {
      const db = this.firebase.firestore()
      await db.collection("userCarts").doc(this.user.uid).set({
        items: this.cartItems,
        updatedAt: this.firebase.firestore.FieldValue.serverTimestamp(),
      })
    } catch (error) {
      console.error("Error saving cart to Firestore:", error)
    }
  }

  /**
   * Add a listener for cart changes
   * @param {Function} listener - Callback function
   */
  addListener(listener) {
    this.listeners.push(listener)
  }

  /**
   * Remove a listener
   * @param {Function} listener - Callback function to remove
   */
  removeListener(listener) {
    this.listeners = this.listeners.filter((l) => l !== listener)
  }

  /**
   * Notify all listeners of cart changes
   */
  notifyListeners() {
    this.listeners.forEach((listener) => {
      try {
        listener(this.getCartItems())
      } catch (error) {
        console.error("Error in cart listener:", error)
      }
    })
  }
}

// Create a singleton instance
const cartService = new CartService()

// Export the singleton
window.cartService = cartService
