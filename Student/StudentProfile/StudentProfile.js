import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-storage.js";
import { getFirestore, doc, getDoc, updateDoc, collection, query, where, orderBy, limit, getDocs } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { firebaseConfig } from "../../firebaseConfig.js";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// DOM Elements
const menuToggle = document.querySelector('.menu-toggle'); // or '#menuToggle' if using id
const sidebar = document.querySelector('.sidebar');
const mainContent = document.querySelector('.main-content');
const userName = document.getElementById('user-name');
const profileName = document.getElementById('profile-name');
const studentId = document.getElementById('student-id');
const courseYear = document.getElementById('course-year');
const email = document.getElementById('email');
const settingsSection = document.querySelector('.account-settings-section');
const accountSettingsBtn = document.querySelector('.nav-item[href="#"]');
const walletBalance = document.querySelector('.wallet-balance span');
const favoritesContainer = document.getElementById('favorites-container');
const searchInput = document.querySelector('.search-input');

// State variables
let currentUser = null;
let isEditing = false;
let originalData = {};
let userWallet = 0;

// Initialize profile data
onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentUser = user;
        await loadUserProfile();
        await loadCurrentOrders();
        await loadOrderHistory();
        await loadPopularItems();
        await loadFavoriteMeals();
        await loadAnnouncements();
    } else {
        window.location.href = '../../CustomerLogin/UserLogin/UserLogin.html';
    }
});

// Load user profile
async function loadUserProfile() {
    try {
        const docRef = doc(db, "students", currentUser.uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const data = docSnap.data();
            originalData = { ...data };

            // Update profile information
            userName.textContent = `${data.givenName} ${data.familyName}`;
            profileName.textContent = `${data.givenName} ${data.familyName}`;
            studentId.textContent = `Student ID: ${data.schoolId || '-'}`;
            courseYear.textContent = `${data.program || '-'} - Year ${data.yearLevel || '-'}`;
            email.textContent = `Email: ${data.email || '-'}`;

            // Update settings fields
            document.getElementById('settings-family-name').textContent = data.familyName || '-';
            document.getElementById('settings-given-name').textContent = data.givenName || '-';
            document.getElementById('settings-middle-initial').textContent = data.middleInitial || '-';
            document.getElementById('settings-age').textContent = data.age || '-';
            document.getElementById('settings-birth-date').textContent = data.birthDate || '-';
            document.getElementById('settings-sex').textContent = data.sex || '-';
            document.getElementById('settings-school-id').textContent = data.schoolId || '-';
            document.getElementById('settings-college').textContent = data.college || '-';
            document.getElementById('settings-program').textContent = data.program || '-';
            document.getElementById('settings-year-level').textContent = data.yearLevel || '-';
            document.getElementById('settings-email').textContent = data.email || '-';

            // Update wallet balance
            userWallet = data.walletBalance || 0;
            updateWalletDisplay();

            // Update profile pictures
            if (data.profilePicture) {
                document.querySelectorAll('.profile-picture, .profile-picture-mini, .settings-profile-picture').forEach(img => {
                    img.src = data.profilePicture;
                });
            }
        }
    } catch (error) {
        console.error("Error loading profile:", error);
        showMessage("Error loading profile", "error");
    }
}

// Update wallet display
function updateWalletDisplay() {
    walletBalance.textContent = `₱${userWallet.toFixed(2)}`;
}

// Load popular items
async function loadPopularItems() {
    try {
        const mealsRef = collection(db, "meals");
        const q = query(mealsRef, orderBy("orderCount", "desc"), limit(4));
        const querySnapshot = await getDocs(q);
        const itemsGrid = document.querySelector('.items-grid');
        itemsGrid.innerHTML = '';

        querySnapshot.forEach((doc) => {
            const meal = { id: doc.id, ...doc.data() };
            const card = createFoodCard(meal);
            itemsGrid.appendChild(card);
        });
    } catch (error) {
        console.error("Error loading popular items:", error);
        showMessage("Error loading popular items", "error");
    }
}

// Create food card
function createFoodCard(meal) {
    const card = document.createElement('div');
    card.className = 'food-card';
    
    card.innerHTML = `
        <div class="food-image">
            <img src="${meal.image}" alt="${meal.name}" onerror="this.src='https://via.placeholder.com/150'">
            ${meal.rating ? `<div class="rating"><i class="fas fa-star"></i> ${meal.rating.toFixed(1)}</div>` : ''}
        </div>
        <div class="food-info">
            <h3>${meal.name}</h3>
            <p class="price">₱${meal.price.toFixed(2)}</p>
        </div>
        <button class="add-to-cart-btn" onclick="addToCart('${meal.id}')">
            <i class="fas fa-plus"></i>
        </button>
    `;
    
    return card;
}

// Load current orders
async function loadCurrentOrders() {
    try {
        const ordersRef = collection(db, "orders");
        const q = query(
            ordersRef,
            where("userId", "==", currentUser.uid),
            where("status", "in", ["preparing", "ready"]),
            orderBy("orderDate", "desc")
        );
        
        const querySnapshot = await getDocs(q);
        const ordersGrid = document.querySelector('.orders-grid');
        ordersGrid.innerHTML = '';

        querySnapshot.forEach((doc) => {
            const order = { id: doc.id, ...doc.data() };
            const orderCard = createOrderCard(order);
            ordersGrid.appendChild(orderCard);
        });

        if (querySnapshot.empty) {
            ordersGrid.innerHTML = '<p class="no-orders">No current orders</p>';
        }
    } catch (error) {
        console.error("Error loading orders:", error);
        showMessage("Error loading orders", "error");
    }
}

// Create order card
function createOrderCard(order) {
    const card = document.createElement('div');
    card.className = `order-card ${order.status}`;
    
    const statusIcon = order.status === 'preparing' ? 'fa-clock' : 'fa-check-circle';
    const statusText = order.status === 'preparing' ? 'Preparing' : 'Ready for Pickup';
    
    card.innerHTML = `
        <div class="order-status">
            <i class="fas ${statusIcon}"></i>
            <span>${statusText}</span>
        </div>
        <h3>Order #${order.orderId}</h3>
        ${order.items.map(item => `<p>${item.quantity}x ${item.name}</p>`).join('')}
        <p class="order-total">Total: ₱${order.total.toFixed(2)}</p>
        ${order.status === 'preparing' ? 
            `<div class="order-time">Estimated Ready: ${order.estimatedTime}</div>` :
            `<button class="pickup-btn" onclick="pickupOrder('${order.id}')">Pickup Now</button>`
        }
    `;
    
    return card;
}

// Load order history
async function loadOrderHistory() {
    try {
        const ordersRef = collection(db, "orders");
        const q = query(
            ordersRef,
            where("userId", "==", currentUser.uid),
            where("status", "==", "completed"),
            orderBy("orderDate", "desc"),
            limit(5)
        );
        
        const querySnapshot = await getDocs(q);
        const historyList = document.querySelector('.history-list');
        historyList.innerHTML = '';

        querySnapshot.forEach((doc) => {
            const order = { id: doc.id, ...doc.data() };
            const historyItem = createHistoryItem(order);
            historyList.appendChild(historyItem);
        });

        if (querySnapshot.empty) {
            historyList.innerHTML = '<p class="no-history">No order history</p>';
        }
    } catch (error) {
        console.error("Error loading history:", error);
        showMessage("Error loading order history", "error");
    }
}

// Create history item
function createHistoryItem(order) {
    const item = document.createElement('div');
    item.className = 'history-item';
    
    item.innerHTML = `
        <div class="history-details">
            <h3>Order #${order.orderId}</h3>
            <p>${order.items.map(item => `${item.quantity}x ${item.name}`).join(', ')}</p>
            <p class="order-date">${formatDate(order.orderDate)}</p>
        </div>
        <div class="history-actions">
            <span class="price">₱${order.total.toFixed(2)}</span>
            <button class="reorder-btn" onclick="reorderMeal('${order.id}')">
                <i class="fas fa-redo"></i> Reorder
            </button>
            ${!order.rated ? `
                <button class="rate-btn" onclick="rateMeal('${order.id}')">
                    <i class="fas fa-star"></i> Rate
                </button>
            ` : ''}
        </div>
    `;
    
    return item;
}

// Load favorite meals
async function loadFavoriteMeals() {
    try {
        const userRef = doc(db, "students", currentUser.uid);
        const userDoc = await getDoc(userRef);
        
        if (userDoc.exists() && userDoc.data().favorites) {
            const favorites = userDoc.data().favorites;
            const favoritesGrid = document.querySelector('.favorites-grid');
            favoritesGrid.innerHTML = '';

            for (const mealId of favorites) {
                const mealRef = doc(db, "meals", mealId);
                const mealDoc = await getDoc(mealRef);
                
                if (mealDoc.exists()) {
                    const meal = { id: mealDoc.id, ...mealDoc.data() };
                    const favoriteCard = createFavoriteCard(meal);
                    favoritesGrid.appendChild(favoriteCard);
                }
            }

            if (favorites.length === 0) {
                showNoFavorites();
            }
        } else {
            showNoFavorites();
        }
    } catch (error) {
        console.error("Error loading favorites:", error);
        showNoFavorites();
    }
}

// Create favorite card
function createFavoriteCard(meal) {
    const card = document.createElement('div');
    card.className = 'favorite-card';
    
    card.innerHTML = `
        <img src="${meal.image}" alt="${meal.name}" class="meal-image" onerror="this.src='https://via.placeholder.com/150'">
        <h3>${meal.name}</h3>
        <p class="price">₱${meal.price.toFixed(2)}</p>
        <button class="order-btn" onclick="orderMeal('${meal.id}')">Order Now</button>
    `;
    
    return card;
}

// Show no favorites message
function showNoFavorites() {
    if (favoritesContainer) {
        favoritesContainer.innerHTML = `
            <div class="no-favorites">
                <p>No favorites yet</p>
                <a href="../MenuList/menulist.html" class="browse-menu-btn">
                    <i class="fas fa-utensils"></i>
                    Browse Menu
                </a>
            </div>
        `;
    }
}

// Load announcements
async function loadAnnouncements() {
    try {
        const announcementsRef = collection(db, "announcements");
        const q = query(
            announcementsRef,
            where("active", "==", true),
            orderBy("date", "desc"),
            limit(5)
        );
        
        const querySnapshot = await getDocs(q);
        const announcementList = document.querySelector('.announcement-list');
        announcementList.innerHTML = '';

        querySnapshot.forEach((doc) => {
            const announcement = { id: doc.id, ...doc.data() };
            const announcementItem = createAnnouncementItem(announcement);
            announcementList.appendChild(announcementItem);
        });

        if (querySnapshot.empty) {
            announcementList.innerHTML = '<p class="no-announcements">No announcements</p>';
        }
    } catch (error) {
        console.error("Error loading announcements:", error);
        showMessage("Error loading announcements", "error");
    }
}

// Create announcement item
function createAnnouncementItem(announcement) {
    const item = document.createElement('div');
    item.className = `announcement-item ${announcement.type}`;
    
    item.innerHTML = `
        <i class="fas ${announcement.type === 'promo' ? 'fa-tag' : 'fa-bullhorn'}"></i>
        <div class="announcement-content">
            <h3>${announcement.title}</h3>
            <p>${announcement.message}</p>
            <span class="announcement-date">${formatTimeAgo(announcement.date)}</span>
        </div>
    `;
    
    return item;
}

// Utility Functions
function formatDate(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
}

function formatTimeAgo(timestamp) {
    const now = new Date();
    const date = new Date(timestamp);
    const diff = Math.floor((now - date) / 1000); // difference in seconds

    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)} minutes ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)} days ago`;
    return formatDate(timestamp);
}

// Action Functions
async function pickupOrder(orderId) {
    try {
        const orderRef = doc(db, "orders", orderId);
        await updateDoc(orderRef, {
            status: "completed",
            completedDate: new Date()
        });
        
        showMessage("Order picked up successfully!", "success");
        await loadCurrentOrders();
        await loadOrderHistory();
    } catch (error) {
        console.error("Error picking up order:", error);
        showMessage("Error picking up order", "error");
    }
}

async function reorderMeal(orderId) {
    try {
        const orderRef = doc(db, "orders", orderId);
        const orderDoc = await getDoc(orderRef);
        
        if (orderDoc.exists()) {
            const order = orderDoc.data();
            // Implement reorder logic here
            showMessage("Order placed successfully!", "success");
        }
    } catch (error) {
        console.error("Error reordering meal:", error);
        showMessage("Error reordering meal", "error");
    }
}

async function rateMeal(orderId) {
    // Implement rating modal/logic here
}

async function orderMeal(mealId) {
    window.location.href = `../MenuList/menulist.html?order=${mealId}`;
}

async function addToCart(mealId) {
    // Implement add to cart logic here
    showMessage("Item added to cart!", "success");
}

// Event Listeners
menuToggle.addEventListener('click', () => {
    sidebar.classList.toggle('active');
    mainContent.classList.toggle('sidebar-active');
});


// Close sidebar when clicking outside
document.addEventListener('click', (e) => {
    if (!sidebar.contains(e.target) && !menuToggle.contains(e.target) && sidebar.classList.contains('active')) {
        sidebar.classList.remove('active');
        mainContent.classList.remove('sidebar-active');
    }
});

// Handle profile picture upload
document.querySelector('.edit-icon').addEventListener('click', (e) => {
    e.preventDefault();
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            try {
                const imageRef = storageRef(storage, `profile-pictures/${currentUser.uid}`);
                await uploadBytes(imageRef, file);
                const downloadURL = await getDownloadURL(imageRef);
                
                // Update profile picture in Firestore
                const userRef = doc(db, "students", currentUser.uid);
                await updateDoc(userRef, {
                    profilePicture: downloadURL
                });

                // Update all profile pictures
                document.querySelectorAll('.profile-picture, .profile-picture-mini, .settings-profile-picture').forEach(img => {
                    img.src = downloadURL;
                });
                
                showMessage("Profile picture updated successfully!", "success");
            } catch (error) {
                console.error("Error uploading profile picture:", error);
                showMessage("Error uploading profile picture", "error");
            }
        }
    };
    input.click();
});

// Toggle account settings
if (accountSettingsBtn) {
    accountSettingsBtn.addEventListener('click', (e) => {
        e.preventDefault();
        settingsSection.style.display = settingsSection.style.display === 'none' ? 'block' : 'none';
    });
}

// Search functionality
if (searchInput) {
    searchInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        // Implement search logic here
        console.log('Searching for:', searchTerm);
    });
}

// Show message function
function showMessage(message, type = 'success') {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}-message`;
    messageDiv.textContent = message;
    document.body.appendChild(messageDiv);

    setTimeout(() => {
        messageDiv.remove();
    }, 3000);
}

// Export functions for global access
window.pickupOrder = pickupOrder;
window.reorderMeal = reorderMeal;
window.rateMeal = rateMeal;
window.orderMeal = orderMeal;
window.addToCart = addToCart;

document.querySelectorAll('.edit-btn').forEach(button => {
  button.addEventListener('click', () => {
      window.location.href = '../StudentEdit/StudentEdit.html';
  });
});
