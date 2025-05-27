import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, doc, getDoc, updateDoc, serverTimestamp, collection, query, where, orderBy, limit, getDocs } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.appspot.com",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

let currentUserId = null;

document.addEventListener('DOMContentLoaded', () => {
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      currentUserId = user.uid;
      await loadVendorData(currentUserId);
      await loadLatestPendingOrders(currentUserId);
      initializeProfileInteractions();
    } else {
      window.location.href = '../VendorLogin/VendorLogin.html';
    }
  });
});

async function loadVendorData(userId) {
  try {
    const vendorDocRef = doc(db, 'vendors', userId);
    const vendorDocSnap = await getDoc(vendorDocRef);

    if (vendorDocSnap.exists()) {
      const vendorData = vendorDocSnap.data();
      displayVendorData(vendorData, userId);
    } else {
      console.error('Vendor document not found for UID:', userId);
      displayVendorData(null, userId);
    }
  } catch (error) {
    console.error('Error loading vendor data:', error);
    displayVendorData(null, currentUserId, error);
  }
}

function displayVendorData(vendorData, userId, error = null) {
  const profilePictureEl = document.getElementById('profilePictureDisplay'); // Corrected ID
  const profileNameEl = document.getElementById('profile-name');
  const storeNameEl = document.getElementById('store-name');
  const vendorEmailEl = document.getElementById('email'); // Corrected ID

  if (error) {
    profileNameEl.textContent = 'Error loading profile';
    vendorEmailEl.textContent = 'Please try again later.';
    return;
  }

  if (vendorData) {
    profileNameEl.textContent = `${vendorData.personal?.givenName || ''} ${vendorData.personal?.familyName || 'Vendor Name'}`.trim();
    storeNameEl.textContent = `Store Name: ${vendorData.store?.name || 'N/A'}`;
    vendorEmailEl.textContent = `Email: ${vendorData.account?.email || 'N/A'}`;
    let profilePicSrc = '../../FinalAssets/PeakUpLogo.png'; // Default image

    if (vendorData.profilePictureBase64 && vendorData.profilePictureMimeType) {
      profilePicSrc = `data:${vendorData.profilePictureMimeType};base64,${vendorData.profilePictureBase64}`;
    } else if (vendorData.profilePictureUrl) {
      profilePicSrc = vendorData.profilePictureUrl;
    }
    profilePictureEl.src = profilePicSrc;
  } else {
    profileNameEl.textContent = 'Vendor Profile';
    storeNameEl.textContent = 'Store Name: Not Available';
    vendorEmailEl.textContent = 'Email: Not Available';
    profilePictureEl.src = '../../FinalAssets/PeakUpLogo.png'; // Updated placeholder
  }
}

async function loadLatestPendingOrders(vendorId) {
  try {
    const ordersContainer = document.querySelector('.vendor-current-orders-section .list-content-placeholder');
    if (!ordersContainer) {
      console.error('Orders container not found');
      return;
    }

    // Clear any existing content
    ordersContainer.innerHTML = '<div class="loading-spinner"></div>';
    
    // Get all pending orders without filtering by vendor
    // Since all orders belong to the current vendor
    const ordersQuery = query(
      collection(db, 'orders'),
      where('status', '==', 'pending'),
      orderBy('createdAt', 'desc'),
      limit(2) // Limit to 2 latest orders
    );

    const querySnapshot = await getDocs(ordersQuery);
    console.log('Pending orders found:', querySnapshot.size);
    
    // Clear the loading spinner
    ordersContainer.innerHTML = '';

    if (querySnapshot.empty) {
      ordersContainer.innerHTML = '<div class="no-orders-message">No pending orders found.</div>';
      return;
    }
    
    // Check if there are more than 2 pending orders
    const totalPendingOrdersQuery = query(
      collection(db, 'orders'),
      where('status', '==', 'pending')
    );
    
    const totalPendingSnapshot = await getDocs(totalPendingOrdersQuery);
    const totalPendingOrders = totalPendingSnapshot.size;
    const hasMoreOrders = totalPendingOrders > 2;
    
    console.log(`Total pending orders: ${totalPendingOrders}, showing 2, has more: ${hasMoreOrders}`);

    // Create a container for the orders
    const ordersList = document.createElement('ul');
    ordersList.className = 'orders-list';

    // Add each order to the list
    querySnapshot.forEach((doc) => {
      const order = doc.data();
      console.log('Order data:', order);
      
      const orderItem = document.createElement('li');
      orderItem.className = 'order-item';

      // Format the date - handle both Firestore Timestamp and regular Date objects
      let orderDate;
      if (order.createdAt) {
        if (typeof order.createdAt.toDate === 'function') {
          // Firestore Timestamp
          orderDate = order.createdAt.toDate();
        } else if (order.createdAt instanceof Date) {
          // Regular Date object
          orderDate = order.createdAt;
        } else {
          // Fallback to current date
          orderDate = new Date();
        }
      } else {
        orderDate = new Date();
      }
      
      const formattedDate = orderDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      // Fetch customer name from user collection if not already present
      let customerName = order.customerName || 'Anonymous';
      
      // Make the entire order item clickable
      orderItem.onclick = function() {
        window.location.href = `../VendorOrder/VendorOrder.html?orderId=${doc.id}`;
      };
      
      // Create the order content
      orderItem.innerHTML = `
        <div class="order-header">
          <div class="order-id">
            <span class="label">Order:</span>
            <span class="value">${doc.id.substring(0, 8)}...</span>
          </div>
          <div class="order-date">${formattedDate}</div>
        </div>
        <div class="order-details">
          <div class="customer-name">
            <span class="label">Customer:</span>
            <span class="value">${customerName}</span>
          </div>
          <div class="order-total">
            <span class="label">Total:</span>
            <span class="value">₱${order.total ? order.total.toFixed(2) : '0.00'}</span>
          </div>
        </div>
        <div class="order-items-preview">
          ${getOrderItemsPreview(order.items)}
        </div>
      `;

      ordersList.appendChild(orderItem);
    });

    ordersContainer.appendChild(ordersList);
    
    // Add View More link if there are more than 2 orders
    if (hasMoreOrders) {
      const viewMoreLink = document.createElement('a');
      viewMoreLink.href = '../VendorOrder/VendorOrder.html';
      viewMoreLink.className = 'view-more-link';
      viewMoreLink.textContent = 'View More Orders';
      ordersContainer.appendChild(viewMoreLink);
    }

    // Add some CSS for the orders list
    addOrdersStyles();

  } catch (error) {
    console.error('Error loading pending orders:', error);
    const ordersContainer = document.querySelector('.vendor-current-orders-section .list-content-placeholder');
    if (ordersContainer) {
      ordersContainer.innerHTML = '<div class="error-message">Error loading orders. Please try again later.</div>';
    }
  }
}

// Helper function to get a preview of order items
function getOrderItemsPreview(items) {
  if (!items || items.length === 0) {
    return '<span class="no-items">No items</span>';
  }

  // Show only the first 2 items and indicate if there are more
  const itemsToShow = items.slice(0, 2);
  const remainingCount = items.length - itemsToShow.length;

  let preview = itemsToShow.map(item => 
    `<div class="item-preview">
      <span class="item-name">${item.name}</span>
      <span class="item-quantity">x${item.quantity}</span>
    </div>`
  ).join('');

  if (remainingCount > 0) {
    preview += `<div class="more-items">+${remainingCount} more item${remainingCount > 1 ? 's' : ''}</div>`;
  }

  return preview;
}

// Add CSS styles for the orders list
function addOrdersStyles() {
  // Check if styles already exist
  if (document.getElementById('orders-styles')) {
    return;
  }

  const styleSheet = document.createElement('style');
  styleSheet.id = 'orders-styles';
  styleSheet.textContent = `
    .orders-list {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    .order-item {
      background-color: #fff;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      padding: 15px;
      margin-bottom: 15px;
      cursor: pointer;
      transition: transform 0.2s, box-shadow 0.2s;
      position: relative;
    }
    .order-item:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 8px rgba(0,0,0,0.15);
    }
    .order-item:after {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0,0,0,0.02);
      opacity: 0;
      border-radius: 8px;
      transition: opacity 0.2s;
    }
    .order-item:hover:after {
      opacity: 1;
    }
    .order-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 10px;
      font-size: 14px;
    }
    .order-id .label, .customer-name .label, .order-total .label {
      font-weight: 600;
      color: #666;
      margin-right: 5px;
    }
    .order-date {
      color: #888;
    }
    .order-details {
      display: flex;
      justify-content: space-between;
      margin-bottom: 10px;
    }
    .order-items-preview {
      background-color: #f9f9f9;
      border-radius: 6px;
      padding: 10px;
      margin-bottom: 5px;
      font-size: 14px;
    }
    .item-preview {
      display: flex;
      justify-content: space-between;
      margin-bottom: 5px;
    }
    .more-items {
      color: #888;
      font-style: italic;
      text-align: center;
      margin-top: 5px;
    }
    .view-more-link {
      display: block;
      text-align: center;
      color: #376C03;
      padding: 10px;
      text-decoration: none;
      font-weight: 500;
      margin-top: 10px;
      border-top: 1px solid #eee;
      transition: color 0.2s;
    }
    .view-more-link:hover {
      color: #2a5302;
      text-decoration: underline;
    }
    .no-orders-message, .error-message {
      text-align: center;
      padding: 20px;
      color: #666;
      font-style: italic;
    }
    .error-message {
      color: #e74c3c;
    }
    .loading-spinner {
      display: flex;
      justify-content: center;
      padding: 20px;
    }
    .loading-spinner:after {
      content: '';
      width: 30px;
      height: 30px;
      border: 3px solid #f3f3f3;
      border-top: 3px solid #376C03;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `;

  document.head.appendChild(styleSheet);
}

function initializeProfileInteractions() {
  const signOutButton = document.querySelector('.header .sign-out-button');
  const signOutModal = document.getElementById('signout-modal');
  const confirmSignOutButton = document.getElementById('confirm-signout');
  const cancelSignOutButton = document.getElementById('cancel-signout');
  const closeModalButton = document.querySelector('.modal-content .close');

  if (signOutButton && signOutModal && confirmSignOutButton && cancelSignOutButton && closeModalButton) {
    signOutButton.addEventListener('click', (e) => {
      e.preventDefault();
      signOutModal.style.display = 'flex';
    });

    confirmSignOutButton.addEventListener('click', async () => {
      try {
        await signOut(auth);
        window.location.href = '../../LandingPage.html';
      } catch (error) {
        console.error('Error signing out:', error);
        alert('Error signing out. Please try again.');
      }
      signOutModal.style.display = 'none';
    });

    cancelSignOutButton.addEventListener('click', () => {
      signOutModal.style.display = 'none';
    });

    closeModalButton.addEventListener('click', () => {
      signOutModal.style.display = 'none';
    });

    window.addEventListener('click', (event) => {
      if (event.target === signOutModal) {
        signOutModal.style.display = 'none';
      }
    });
  } else {
    console.warn('Sign out modal elements not all found. Sign out functionality may be limited.');
  }

  const profilePictureEditIcon = document.getElementById('editProfilePicIcon'); 
  const profilePictureImg = document.getElementById('profilePictureDisplay'); 
  let fileInput = document.getElementById('profilePictureUpload'); 

  if (!fileInput) {
    console.error('CRITICAL: File input with ID profilePictureUpload not found in HTML!');
  }

  if (profilePictureEditIcon && profilePictureImg && fileInput) {
    profilePictureEditIcon.addEventListener('click', () => {
      fileInput.click();
    });

    fileInput.addEventListener('change', (event) => {
      const file = event.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          profilePictureImg.src = e.target.result; // Show preview immediately
          uploadAndSaveProfilePicture(file, currentUserId);
        };
        reader.readAsDataURL(file);
      }
    });
  } else {
    console.warn('Profile picture elements not all found. Upload functionality may be limited.');
  }
}

async function uploadAndSaveProfilePicture(file, userId) {
  if (!file || !userId) {
    console.error('File or User ID is missing for upload.');
    return;
  }

  // Validate file type and size (optional, but good practice like in StudentProfile)
  const allowedTypes = ["image/jpeg", "image/png", "image/gif"];
  if (!allowedTypes.includes(file.type)) {
    alert("Invalid file type. Please select a JPG, PNG, or GIF.");
    if(document.getElementById('profilePictureUpload')) document.getElementById('profilePictureUpload').value = '';
    return;
  }
  const maxSize = 1 * 1024 * 1024; // 1MB
  if (file.size > maxSize) {
    alert("File is too large. Maximum size is 1MB.");
    if(document.getElementById('profilePictureUpload')) document.getElementById('profilePictureUpload').value = '';
    return;
  }

  const profilePictureEditIcon = document.getElementById('editProfilePicIcon');
  if (profilePictureEditIcon) {
    profilePictureEditIcon.style.pointerEvents = 'none'; // Disable click during upload
  }

  const reader = new FileReader();
  reader.readAsDataURL(file);

  reader.onload = async () => {
    try {
      const base64DataWithPrefix = reader.result;
      const parts = base64DataWithPrefix.split(',');
      if (parts.length !== 2) {
          throw new Error("Invalid Base64 string format");
      }
      const mimeType = parts[0].substring(parts[0].indexOf(':') + 1, parts[0].indexOf(';'));
      const base64Data = parts[1];

      const vendorDocRef = doc(db, 'vendors', userId);
      await updateDoc(vendorDocRef, {
        profilePictureBase64: base64Data,
        profilePictureMimeType: mimeType,
        profilePictureUrl: null, // Explicitly nullify old URL if switching methods
        profilePictureLastUpdated: serverTimestamp()
      });

      showUploadSuccessMessage();
      
      // Update the displayed image immediately with base64
      const profilePictureImg = document.getElementById('profilePictureDisplay');
      if (profilePictureImg) {
        profilePictureImg.src = `data:${mimeType};base64,${base64Data}`;
      }

    } catch (error) {
      console.error('Error processing profile picture:', error);
      alert('Error processing image. Please try again.');
    } finally {
      if (profilePictureEditIcon) {
        profilePictureEditIcon.style.pointerEvents = 'auto';
      }
      if(document.getElementById('profilePictureUpload')) document.getElementById('profilePictureUpload').value = ''; // Clear file input
    }
  };

  reader.onerror = (error) => {
    console.error("Error reading file:", error);
    alert('Error reading image file.');
    if (profilePictureEditIcon) {
      profilePictureEditIcon.style.pointerEvents = 'auto';
    }
    if(document.getElementById('profilePictureUpload')) document.getElementById('profilePictureUpload').value = '';
  };
}

function showUploadSuccessMessage() {
  let messageDiv = document.getElementById('upload-success-message');
  if (!messageDiv) {
    messageDiv = document.createElement('div');
    messageDiv.id = 'upload-success-message';
    messageDiv.style.position = 'fixed';
    messageDiv.style.bottom = '20px';
    messageDiv.style.right = '20px';
    messageDiv.style.backgroundColor = 'var(--success-color, #2ecc71)'; // Use CSS var if available
    messageDiv.style.color = 'white';
    messageDiv.style.padding = '10px 20px';
    messageDiv.style.borderRadius = '5px';
    messageDiv.style.zIndex = '1002'; // Ensure it's above other elements like modals
    messageDiv.style.opacity = '0';
    messageDiv.style.transition = 'opacity 0.5s ease-in-out';
    document.body.appendChild(messageDiv);
  }

  messageDiv.textContent = 'Logo uploaded successfully.';
  messageDiv.style.opacity = '1';

  setTimeout(() => {
    messageDiv.style.opacity = '0';
    // Optional: remove the element after fade out to keep DOM clean
    // setTimeout(() => { if (messageDiv.parentNode) messageDiv.parentNode.removeChild(messageDiv); }, 500);
  }, 3000); // Message visible for 3 seconds
}
