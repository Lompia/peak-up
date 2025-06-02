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
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig)
}

const db = firebase.firestore()

// DOM Elements
const dishesListElement = document.getElementById('dishes-list')
const beveragesListElement = document.getElementById('beverages-list')
const dessertsListElement = document.getElementById('desserts-list')
const saladsListElement = document.getElementById('salads-list')
const modal = document.getElementById('item-details-modal')
const closeModalButton = document.getElementById('close-item-details')
const modalItemImage = document.getElementById('modal-item-image')
const modalItemName = document.getElementById('modal-item-name')
const modalItemPrice = document.getElementById('modal-item-price')
const modalItemDescription = document.getElementById('modal-item-description')

// Category toggle functionality
document.querySelectorAll('.category-header').forEach(header => {
  const button = header.querySelector('.expand-btn')
  const itemsList = header.nextElementSibling
  let isExpanded = true

  header.addEventListener('click', (e) => {
    if (!e.target.closest('.expand-btn')) return
    isExpanded = !isExpanded
    itemsList.style.display = isExpanded ? 'grid' : 'none'
    button.querySelector('i').className = isExpanded ? 'fas fa-chevron-down' : 'fas fa-chevron-right'
  })
})

// Function to create a menu item element
function createMenuItem(item) {
  const menuItem = document.createElement('div')
  menuItem.className = 'menu-item'
  menuItem.innerHTML = `
    <img src="${item.imageUrl || 'https://via.placeholder.com/300x200'}" alt="${item.name}" class="item-image">
    <div class="item-details">
      <h3 class="item-name">${item.name}</h3>
      <p class="item-price">₱${item.price.toFixed(2)}</p>
    </div>
  `

  menuItem.addEventListener('click', () => {
    showItemDetails(item)
  })

  return menuItem
}

// Function to show item details in modal
function showItemDetails(item) {
  modalItemImage.src = item.imageUrl || 'https://via.placeholder.com/300x200'
  modalItemName.textContent = item.name
  modalItemPrice.textContent = item.price.toFixed(2)
  modalItemDescription.textContent = item.description || 'No description available'
  modal.style.display = 'block'
}

// Close modal when clicking the close button
closeModalButton.addEventListener('click', () => {
  modal.style.display = 'none'
})

// Close modal when clicking outside
window.addEventListener('click', (event) => {
  if (event.target === modal) {
    modal.style.display = 'none'
  }
})

// Function to load menu items by category
async function loadMenuItems(category, element) {
  try {
    const snapshot = await db.collection('menu')
      .where('category', '==', category)
      .where('isAvailable', '==', true)
      .orderBy('name')
      .get()

    element.innerHTML = '' // Clear loading spinner

    if (snapshot.empty) {
      element.innerHTML = `
        <div class="empty-category-message">
          <i class="fas fa-utensils"></i>
          <p>No items available in this category</p>
        </div>
      `
      return
    }

    const items = []
    snapshot.forEach(doc => {
      const item = { id: doc.id, ...doc.data() }
      items.push(item)
    })

    // Sort items by name
    items.sort((a, b) => a.name.localeCompare(b.name))

    items.forEach(item => {
      element.appendChild(createMenuItem(item))
    })
  } catch (error) {
    console.error('Error loading menu items:', error)
    element.innerHTML = `
      <div class="empty-category-message">
        <i class="fas fa-exclamation-circle"></i>
        <p>Error loading menu items</p>
      </div>
    `
  }
}

// Load all menu categories
loadMenuItems('dishes', dishesListElement)
loadMenuItems('beverages', beveragesListElement)
loadMenuItems('desserts', dessertsListElement)
loadMenuItems('salads', saladsListElement)

// Show message toast
function showToast(message, type = 'success') {
  const toast = document.createElement('div')
  toast.className = `message-toast ${type}-toast`
  toast.textContent = message
  document.body.appendChild(toast)

  // Trigger reflow to enable animation
  toast.offsetHeight

  // Show toast
  toast.classList.add('show')

  // Remove toast after 3 seconds
  setTimeout(() => {
    toast.classList.remove('show')
    setTimeout(() => {
      document.body.removeChild(toast)
    }, 300)
  }, 3000)
} 