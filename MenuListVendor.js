document.addEventListener("DOMContentLoaded", () => {
  // Firebase configuration (ensure this is correct and secure)
  const firebaseConfig = {
    apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM", // Replace with your actual API key
    authDomain: "login-3350f.firebaseapp.com",
    projectId: "login-3350f",
    storageBucket: "login-3350f.firebasestorage.app",
    messagingSenderId: "39316395839",
    appId: "1:39316395839:web:d685f27adbe81961d1658a",
  };

  // Initialize Firebase if not already initialized
  if (!window.firebase || !window.firebase.apps || !window.firebase.apps.length) {
    try {
      window.firebase.initializeApp(firebaseConfig);
      console.log("Firebase initialized successfully for Vendor Menu");
    } catch (error) {
      console.error("Error initializing Firebase:", error);
      return; // Stop if Firebase fails to initialize
    }
  }

  const auth = window.firebase.auth();
  const db = window.firebase.firestore();
  const storage = window.firebase.storage(); // Initialize Firebase Storage

  // DOM Elements
  const ordersLinkVendor = document.getElementById("orders-link-vendor");
  // const addNewDishBtn = document.getElementById("add-new-dish-btn"); // Old button
  const addNewDishBtnHeader = document.getElementById("add-new-dish-btn-header"); // New button in header
  const hamburger = document.getElementById('hamburger');
  // DOM Elements for Add/Edit Dish Modal
  const addEditDishModal = document.getElementById("add-edit-dish-modal");
  const closeAddEditDishModalBtn = document.getElementById("close-add-edit-dish-modal");
  const cancelSaveDishBtn = document.getElementById("cancel-save-dish");
  const confirmSaveDishBtn = document.getElementById("confirm-save-dish");
  const dishForm = document.getElementById("dish-form");
  const modalTitle = document.getElementById("modal-title");
  const dishIdInput = document.getElementById("dish-id");
  const dishNameInput = document.getElementById("dish-name");
  const dishPriceInput = document.getElementById("dish-price");
  const dishDescriptionInput = document.getElementById("dish-description");
  const dishImageUrlInput = document.getElementById("dish-image-url");
  const dishCategoryInput = document.getElementById("dish-category");
  const loadingScreen = document.getElementById('loading-screen');
  const dishFormErrorMessage = document.getElementById("dish-form-error-message");

  // Image source elements for modal
  const imageSourceRadios = document.querySelectorAll('input[name="imageSource"]');
  const dishImageUrlGroup = document.getElementById("dish-image-url-group");
  const dishImageUploadGroup = document.getElementById("dish-image-upload-group");
  // const dishImageUrlInput = document.getElementById("dish-image-url"); // Already declared above with other dish form inputs
  const dishImageUploadInput = document.getElementById("dish-image-upload");
  const dishImagePreview = document.getElementById("dish-image-preview");

  // Sign out elements
  const sideMenuSignoutBtn = document.getElementById("side-menu-signout");
  const signoutModal = document.getElementById("signout-modal");
  const closeSignoutModalBtn = document.getElementById("close-signout-modal"); // Ensure this ID exists in HTML
  const cancelSignoutBtn = document.getElementById("cancel-signout");
  const confirmSignoutBtn = document.getElementById("confirm-signout");

  // DOM Elements for Remove Dish Confirmation Modal
  const removeDishConfirmModal = document.getElementById("remove-dish-confirm-modal");
  const closeRemoveDishModalBtn = document.getElementById("close-remove-dish-modal");
  const cancelRemoveDishBtn = document.getElementById("cancel-remove-dish-btn");
  const confirmRemoveDishBtn = document.getElementById("confirm-remove-dish-btn");
  const removeDishNameConfirmSpan = document.getElementById("remove-dish-name-confirm");

  let dishIdToRemove = null; // Variable to store the ID of the dish to remove

  let currentEditingDishId = null;

  // Event listener for image source radio buttons
  if (imageSourceRadios.length > 0 && dishImageUrlGroup && dishImageUploadGroup && dishImagePreview) {
    imageSourceRadios.forEach(radio => {
      radio.addEventListener('change', (event) => {
        if (event.target.value === 'upload') {
          dishImageUrlGroup.style.display = 'none';
          dishImageUploadGroup.style.display = 'block';
          dishImageUrlInput.required = false;
          dishImageUploadInput.required = (!currentEditingDishId && !dishImageUploadInput.files.length);
          dishImageUrlInput.value = ''; // Clear URL input
          // Show preview only if a file is already selected and preview has content
          dishImagePreview.style.display = (dishImagePreview.src && dishImagePreview.src !== '#' && !dishImagePreview.src.endsWith('/#')) ? 'block' : 'none';
        } else { // 'url' selected
          dishImageUrlGroup.style.display = 'block';
          dishImageUploadGroup.style.display = 'none';
          dishImageUrlInput.required = false; // URL is optional
          dishImageUploadInput.required = false;
          dishImagePreview.style.display = 'none'; // Hide preview
          // dishImageUploadInput.value = ''; // Optionally clear file input when switching away
        }
      });
    });
  }

  // Event listener for file input change (image preview)
  if (dishImageUploadInput && dishImagePreview) {
    dishImageUploadInput.addEventListener('change', function(event) {
      const file = event.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
          dishImagePreview.src = e.target.result;
          dishImagePreview.style.display = 'block';
        }
        reader.readAsDataURL(file);
        dishImageUploadInput.required = false; // File is selected
      } else {
        dishImagePreview.src = '#';
        dishImagePreview.style.display = 'none';
        // If new dish, and file selection was cancelled, it's still required
        dishImageUploadInput.required = (!currentEditingDishId && !dishImageUploadInput.files.length);
      }
    });
  }

  // --- Loading Screen Functions ---
  function showLoadingScreen() {
    if (loadingScreen) loadingScreen.style.display = 'flex';
  }
  function hideLoadingScreen() {
    if (loadingScreen) loadingScreen.style.display = 'none';
  }

  function showDishFormError(message) {
    if (dishFormErrorMessage) {
      dishFormErrorMessage.textContent = message;
      dishFormErrorMessage.style.display = "block";
    }
  }

  function clearDishFormError() {
    if (dishFormErrorMessage) {
      dishFormErrorMessage.textContent = "";
      dishFormErrorMessage.style.display = "none";
    }
  }

  // --- Authentication --- 
  auth.onAuthStateChanged(async (user) => {
    showLoadingScreen();
    if (user) {
      // Attempt to verify if the user is a vendor
      const isVendor = await checkVendorRole(user.uid);
      if (isVendor) {
        console.log("Vendor is authenticated:", user.uid);
        await updateUserProfile(user);
        await loadMenuItemsFromFirebase();
        initSideMenu(); // Initialize side menu interactions
        initializeUIInteractions();
      } else {
        console.log("User is not authorized as a vendor. Redirecting...");
        auth.signOut(); // Sign out non-vendors
        window.location.href = "CustomerLogin/UserLogin/UserLogin.html";
      }
    } else {
      console.log("Vendor is not authenticated. Redirecting to login...");
      window.location.href = "CustomerLogin/UserLogin/UserLogin.html";
    }
    hideLoadingScreen();
  });

  // --- Check Vendor Role ---
  async function checkVendorRole(userId) {
    try {
        // Check in 'vendors' collection first
        const vendorDocRef = db.collection('vendors').doc(userId);
        const vendorDoc = await vendorDocRef.get();
        if (vendorDoc.exists) {
            console.log("User confirmed as vendor from 'vendors' collection.");
            return true; // User is in the 'vendors' collection
        }

        // Fallback: Check in 'faculty' collection with a 'role' field or similar indicator
        // This part depends on how faculty who are also vendors are identified.
        // For this example, let's assume faculty who can vend have a specific field `isVendor: true`
        const facultyDocRef = db.collection('faculty').doc(userId);
        const facultyDoc = await facultyDocRef.get();
        if (facultyDoc.exists && facultyDoc.data().isVendor === true) {
            console.log("User confirmed as vendor from 'faculty' collection (isVendor flag).");
            return true; // User is in 'faculty' and marked as a vendor
        }
        
        console.log("User not found in 'vendors' or as a designated vendor in 'faculty'.");
        return false; // User is not a recognized vendor
    } catch (error) {
        console.error("Error checking vendor role:", error);
        return false; // Default to not vendor on error
    }
  }

  // --- User Profile Update ---
  async function updateUserProfile(user) {
    try {
      let userDoc;
      let userData;
      // Prioritize 'vendors' collection
      const vendorDocRef = db.collection("vendors").doc(user.uid);
      userDoc = await vendorDocRef.get();

      if (userDoc.exists) {
        userData = userDoc.data();
        console.log("Displaying profile from 'vendors' collection.");
      } else {
        // Fallback to 'faculty' if marked as vendor (logic in checkVendorRole handles authorization)
        const facultyDocRef = db.collection("faculty").doc(user.uid);
        userDoc = await facultyDocRef.get();
        if (userDoc.exists && userDoc.data().isVendor === true) {
            userData = userDoc.data();
            console.log("Displaying profile from 'faculty' collection (as vendor).");
        } else {
            console.log("User data not found for profile display.");
            // Set defaults or handle error
            document.querySelector(".user-name").textContent = "Vendor";
            document.querySelector(".user-email").textContent = user.email || "No email";
            return;
        }
      }
      
      const userNameEl = document.querySelector(".user-name");
      const userEmailEl = document.querySelector(".user-email");
      const userAvatar = document.getElementById("user-avatar-img");
      
      if (userNameEl) {
        // Try to get name from personalInfo first, then fall back to other fields
        const firstName = userData.personalInfo?.firstName || userData.firstName || '';
        const lastName = userData.personalInfo?.lastName || userData.lastName || '';
        const fullName = `${firstName} ${lastName}`.trim();
        
        // Set the vendor's name with fallbacks
        userNameEl.textContent = fullName || 
                               userData.companyName || 
                               userData.name || 
                               user.email?.split('@')[0] || 
                               'Vendor';
      }
      if (userEmailEl) {
        userEmailEl.textContent = userData.email || userData.account?.email || user.email || "vendor@example.com";
      }
      
      // Update avatar image if profile picture exists
      if (userAvatar) {
        // Create image element to handle loading
        const img = new Image();
        
        // When image loads successfully
        img.onload = function() {
          // Replace the avatar div with the loaded image
          const imgElement = document.createElement('img');
          imgElement.src = this.src;
          imgElement.alt = 'User';
          imgElement.className = 'user-avatar';
          userAvatar.parentNode.replaceChild(imgElement, userAvatar);
        };
        
        // If image fails to load, keep the default avatar
        img.onerror = function() {
          userAvatar.innerHTML = '<i class="fas fa-user"></i>';
          userAvatar.classList.remove('loading');
        };
        
        // Check for base64 encoded image first
        if (userData.profilePictureBase64 && userData.profilePictureMimeType) {
          img.src = `data:${userData.profilePictureMimeType};base64,${userData.profilePictureBase64}`;
        } 
        // Then check for direct URL
        else if (userData.profilePictureUrl) {
          img.src = userData.profilePictureUrl;
        }
        // Fallback to photoURL if available
        else if (userData.photoURL) {
          img.src = userData.photoURL;
        } else {
          // No profile picture available, keep the default avatar
          userAvatar.innerHTML = '<i class="fas fa-user"></i>';
          userAvatar.classList.remove('loading');
        }
      }
      
      if (ordersLinkVendor) {
        ordersLinkVendor.addEventListener("click", () => {
          window.location.href = "VendorOrder.html"; 
        });
      }

    } catch (error) {
      console.error("Error fetching vendor data:", error);
      document.querySelector(".user-name").textContent = "Vendor";
      document.querySelector(".user-email").textContent = user.email || "No email";
    }
  }

  // --- Menu Item Management ---
  async function loadMenuItemsFromFirebase() {
    console.log("Loading menu items for vendor...");
    showLoadingScreen();
    try {
      // Only load items belonging to the current vendor
      // Assuming menuItems have a 'vendorId' field
      const currentUser = auth.currentUser;
      if (!currentUser) {
        console.log("No current user found for loading items.");
        hideLoadingScreen();
        return;
      }

      const menuItemsRef = db.collection("menuItems").where("vendorId", "==", currentUser.uid);
      const snapshot = await menuItemsRef.orderBy("category").orderBy("name").get();

      if (snapshot.empty) {
        console.log("No menu items found for this vendor.");
        clearMenuLists(true); // Pass true to show vendor-specific empty message
        hideLoadingScreen();
        return;
      }

      const menuItemsByCategory = {};
      snapshot.forEach((doc) => {
        const item = { id: doc.id, ...doc.data() };
        if (!menuItemsByCategory[item.category]) {
          menuItemsByCategory[item.category] = [];
        }
        menuItemsByCategory[item.category].push(item);
      });

      updateMenuUI(menuItemsByCategory);
      console.log("Menu items loaded successfully for vendor.");
    } catch (error) {
      console.error("Error loading menu items:", error);
      clearMenuLists();
      // Display error message to user if appropriate
    }
    hideLoadingScreen();
  }

  function clearMenuLists(vendorSpecific = false) {
    const message = vendorSpecific 
        ? "You haven't added any items yet. Click 'Add New Dish' to start!"
        : "No items found in this category.";
    document.getElementById("dishes-list").innerHTML = `<p class='empty-category-msg'>${message}</p>`;
    document.getElementById("beverages-list").innerHTML = `<p class='empty-category-msg'>${message}</p>`;
    document.getElementById("desserts-list").innerHTML = `<p class='empty-category-msg'>${message}</p>`;
    document.getElementById("salads-list").innerHTML = `<p class='empty-category-msg'>${message}</p>`;
  }
  
  function updateMenuUI(menuItemsByCategory) {
    // Clear previous items and loaders first, respecting if categories might be empty
    document.getElementById("dishes-list").innerHTML = '';
    document.getElementById("beverages-list").innerHTML = '';
    document.getElementById("desserts-list").innerHTML = '';
    document.getElementById("salads-list").innerHTML = '';

    let hasItems = false;
    for (const category in menuItemsByCategory) {
      const listId = `${category.toLowerCase().replace(/\s+/g, '')}-list`; // Handle spaces in category names for ID
      const listElement = document.getElementById(listId);
      if (listElement) {
        if (menuItemsByCategory[category].length > 0) {
            hasItems = true;
            menuItemsByCategory[category].forEach(item => {
              const menuItemElement = createMenuItemElement(item);
              listElement.appendChild(menuItemElement);
            });
        } 
      } else {
        console.warn(`Element with ID ${listId} not found for category ${category}`);
      }
    }
    // If no items were added to any category list, show general empty message for vendor
    if (!hasItems) {
        clearMenuLists(true);
    }
    // Ensure sections without items show a message
    ['dishes', 'beverages', 'desserts', 'salads'].forEach(cat => {
        const listElement = document.getElementById(`${cat}-list`);
        if (listElement && listElement.children.length === 0) {
            listElement.innerHTML = `<p class='empty-category-msg'>No items in this category yet.</p>`;
        }
    });

    initializeMenuItemActions(); // Re-initialize actions for new items
  }

  function createMenuItemElement(item) {
    const div = document.createElement("div");
    div.classList.add("menu-item");
    div.setAttribute('data-id', item.id);

    div.innerHTML = `
      <img src="${item.imageUrl || 'FinalAssets/placeholder.png'}" alt="${item.name}" class="menu-item-image">
      <div class="menu-item-content">
        <h3 class="menu-item-name">${item.name}</h3>
        <p class="menu-item-description">${item.description || 'No description available.'}</p>
        <p class="menu-item-price">₱${parseFloat(item.price).toFixed(2)}</p>
        <div class="menu-item-actions">
          <button class="btn edit-btn" data-id="${item.id}"><i class="fas fa-edit"></i> Edit</button>
          <button class="btn remove-btn" data-id="${item.id}"><i class="fas fa-trash-alt"></i> Remove</button>
        </div>
      </div>
    `;
    return div;
  }
  
  function initializeMenuItemActions() {
    document.querySelectorAll('.edit-btn').forEach(button => {
      button.addEventListener('click', handleEditDish);
    });
    document.querySelectorAll('.remove-btn').forEach(button => {
      button.addEventListener('click', handleRemoveDish);
    });
  }
function openAddEditModal(dishData = null) {
  clearDishFormError(); // Clear previous errors
  dishForm.reset(); // Reset form fields

  // Reset image preview and file input
  if (dishImagePreview) {
    dishImagePreview.src = '#';
    dishImagePreview.style.display = 'none';
  }
  if (dishImageUploadInput) {
    dishImageUploadInput.value = ''; // Clear file input
  }
  currentEditingDishId = null;
  dishIdInput.value = '';

  // Default to 'url' source and make URL optional
  imageSourceRadios.forEach(radio => {
    radio.checked = (radio.value === 'url');
  });

  dishImageUrlGroup.style.display = 'block';
  dishImageUploadGroup.style.display = 'none';
  dishImageUrlInput.required = false; // Optional URL
  dishImageUploadInput.required = false;

  if (dishData) {
    modalTitle.textContent = "Edit Dish";
    currentEditingDishId = dishData.id;
    dishIdInput.value = dishData.id;
    dishNameInput.value = dishData.name || '';
    dishPriceInput.value = dishData.price || '';
    dishDescriptionInput.value = dishData.description || '';
    dishCategoryInput.value = dishData.category || 'Dishes';
    
    if (dishData.imageUrl && !dishData.imageUrl.startsWith('data:image')) { // Existing Firebase URL
      dishImageUrlInput.value = dishData.imageUrl;
      // Ensure 'url' is selected if there's an existing URL
      imageSourceRadios.forEach(radio => {
        radio.checked = (radio.value === 'url');
      });
      // Ensure correct groups are shown/hidden based on 'url'
      dishImageUrlGroup.style.display = 'block';
      dishImageUploadGroup.style.display = 'none';
    } else if (dishData.imageUrl && dishData.imageUrl.startsWith('data:image')) { // Existing Base64 image
      imageSourceRadios.forEach(radio => { radio.checked = (radio.value === 'upload'); });
      dishImageUrlGroup.style.display = 'none';
      dishImageUploadGroup.style.display = 'block';
      if (dishImagePreview) {
        dishImagePreview.src = dishData.imageUrl;
        dishImagePreview.style.display = 'block';
      }
      dishImageUrlInput.required = false;
      dishImageUploadInput.required = false; // Already has an image
    } else { // No image URL or new dish scenario within edit
      imageSourceRadios.forEach(radio => { radio.checked = (radio.value === 'url'); });
      dishImageUrlGroup.style.display = 'block';
      dishImageUploadGroup.style.display = 'none';
      dishImageUrlInput.value = '';
      dishImageUrlInput.required = false;
      dishImageUploadInput.required = false;
    }
  } else {
    modalTitle.textContent = "Add New Dish";
    dishImageUrlInput.value = ''; // Clear for new dish
    // For new dish, default to URL, so upload is not required initially
    dishImageUploadInput.required = false; 
  }
  addEditDishModal.style.display = "block";
}

function closeAddEditModal() {
  addEditDishModal.style.display = "none";
  currentEditingDishId = null;
  // Optional: Reset form or image previews if needed
  // dishForm.reset(); // This might be too aggressive if called by cancel
}

function handleImageSourceChange() {
  const selectedSource = document.querySelector('input[name="imageSource"]:checked').value;
  if (selectedSource === 'url') {
    dishImageUrlGroup.style.display = 'block';
    dishImageUploadGroup.style.display = 'none';
    dishImageUrlInput.required = false; // Optional URL
    dishImageUploadInput.required = false; // File input not relevant
    dishImageUploadInput.value = ''; // Clear file input if user switches back to URL
  } else if (selectedSource === 'upload') {
    dishImageUrlGroup.style.display = 'none';
    dishImageUploadGroup.style.display = 'block';
    dishImageUrlInput.required = false; // URL input not relevant
    dishImageUrlInput.value = ''; // Clear URL input
    dishImageUploadInput.required = false; // Actual file validation is in handleSaveDish
  }
}

  async function handleSaveDish(event) {
  clearDishFormError(); // Clear previous errors
  console.log("handleSaveDish called via event:", event.type); // DEBUG
  event.preventDefault();
    showLoadingScreen();
    const currentUser = auth.currentUser;
    if (!currentUser) {
      showDishFormError("Authentication error. Please sign in again.");
      hideLoadingScreen();
      return;
    }

    const name = dishNameInput.value.trim();
    const price = parseInt(dishPriceInput.value, 10);
    const description = dishDescriptionInput.value.trim();
    const category = dishCategoryInput.value;

    if (!/^[a-zA-Z\s]*$/.test(name)) {
    showDishFormError("Dish name can only contain letters and spaces.");
    hideLoadingScreen();
    return;
  }
  if (/\d/.test(description)) {
    showDishFormError("Dish description cannot contain numbers.");
    hideLoadingScreen();
    return;
  }

  if (name.length > 30) {
    showDishFormError("Dish name cannot exceed 30 characters.");
    hideLoadingScreen();
    return;
  }
  if (description.length > 150) {
    showDishFormError("Dish description cannot exceed 150 characters.");
    hideLoadingScreen();
    return;
  }

  if (!name || isNaN(price) || !Number.isInteger(price) || price < 1 || price > 200 || !description || !category) {
      showDishFormError("Please fill all fields. Price must be a whole number between 1 and 200.");
      hideLoadingScreen();
      return;
    }

    const selectedImageSource = document.querySelector('input[name="imageSource"]:checked').value;
    let finalImageUrl = '';

    // Initialize itemData without imageUrl first
  const itemData = {
      name: name,
      price: price,
      description: description,
      category: category,
      vendorId: currentUser.uid,
      updatedAt: window.firebase.firestore.FieldValue.serverTimestamp()
    };

    try {
      if (selectedImageSource === 'url') {
        finalImageUrl = dishImageUrlInput.value.trim(); // User provided a URL
      } else if (selectedImageSource === 'upload') {
        const file = dishImageUploadInput.files[0]; // Get the selected file

        if (file) { // New file selected for upload
          // Optional: Check file size before converting to base64
          if (file.size > 1 * 1024 * 1024) { // Example: 1MB limit
            showDishFormError("Image size is too large (max 1MB for direct upload).");
            hideLoadingScreen();
            return;
          }
          // Use the base64 string from the preview (already generated by FileReader)
          if (dishImagePreview && dishImagePreview.src && dishImagePreview.src.startsWith('data:image')) {
            finalImageUrl = dishImagePreview.src;
          } else {
            // This case should ideally not be reached if a file is selected and preview worked
            showDishFormError("Could not get image data from preview. Please re-select the image.");
            hideLoadingScreen();
            return;
          }
        } else if (currentEditingDishId) { // Editing, 'upload' selected, but no NEW file chosen
          // Try to retain the old image URL (could be Firebase URL or previous base64)
          const docRef = db.collection("menuItems").doc(currentEditingDishId);
          const docSnap = await docRef.get();
          if (docSnap.exists) {
            finalImageUrl = docSnap.data().imageUrl || '';
          } else {
            console.warn("Attempted to edit a dish that no longer exists in DB for image retention.");
            finalImageUrl = '';
          }
        } else { // New dish, 'upload' selected, but no file provided
          showDishFormError("Please select an image to upload.");
          hideLoadingScreen();
          return;
        }
      }
      
      itemData.imageUrl = finalImageUrl; // Assign the determined URL or base64 string

      if (currentEditingDishId) {
        await db.collection("menuItems").doc(currentEditingDishId).update(itemData);
        console.log("Dish updated successfully:", currentEditingDishId);
      } else {
        itemData.createdAt = window.firebase.firestore.FieldValue.serverTimestamp();
        const docRef = await db.collection("menuItems").add(itemData);
        console.log("Dish added successfully with ID:", docRef.id);
      }
      closeAddEditModal();
      await loadMenuItemsFromFirebase();
    } catch (error) {
      console.error("Error saving dish: ", error);
      let errorMessage = "Failed to save dish. Please try again.";
      if (error.code === 'storage/unauthorized') {
        errorMessage = "Image upload failed: Permission denied. Check Firebase Storage rules.";
      } else if (error.code === 'storage/object-not-found') {
        errorMessage = "Image upload failed: File not found. Please try re-uploading.";
      } else if (error.message) {
        errorMessage = "Failed to save dish: " + error.message;
      }
      showDishFormError(errorMessage); // Display general errors in the modal too
    }
    hideLoadingScreen();
  }

  async function handleEditDish(event) {
    const dishId = event.target.closest('.edit-btn').dataset.id;
    showLoadingScreen();
    try {
      const doc = await db.collection("menuItems").doc(dishId).get();
      if (doc.exists) {
        openAddEditModal({ id: doc.id, ...doc.data() });
      } else {
        console.error("Dish not found for editing");
        alert("Error: Dish not found.");
      }
    } catch (error) {
      console.error("Error fetching dish for edit:", error);
      alert("Error fetching dish details.");
    }
    hideLoadingScreen();
  }

  async function handleRemoveDish(event) {
  const removeButton = event.target.closest('.remove-btn');
  if (!removeButton) return;

  dishIdToRemove = removeButton.dataset.id;
  const menuItemElement = removeButton.closest('.menu-item');
  const dishName = menuItemElement ? (menuItemElement.querySelector('.menu-item-name')?.textContent || 'this dish') : 'this dish';

  if (removeDishNameConfirmSpan) {
    removeDishNameConfirmSpan.textContent = dishName;
  }
  if (removeDishConfirmModal) {
    removeDishConfirmModal.style.display = "flex"; // Or 'block', depending on your modal CSS
  }
}

async function proceedWithDishRemoval() {
  if (!dishIdToRemove) return;
  showLoadingScreen();
  try {
    await db.collection("menuItems").doc(dishIdToRemove).delete();
    console.log("Dish removed successfully:", dishIdToRemove);
    await loadMenuItemsFromFirebase(); // Refresh list
  } catch (error) {
    console.error("Error removing dish:", error);
    alert("Error removing dish. Please try again.");
  } finally {
    if (removeDishConfirmModal) removeDishConfirmModal.style.display = "none";
    dishIdToRemove = null;
    hideLoadingScreen();
  }
}
  
  // --- UI Interactions (Category Toggles, Modals, Sign Out) ---
  function initializeUIInteractions() {
    // Category toggles
    document.querySelectorAll('.category-header').forEach(header => {
      header.addEventListener('click', () => {
        const categoryBox = header.closest('.category-box');
        categoryBox.classList.toggle('open');
      });
    });
    // Initially open all categories for vendor view
    document.querySelectorAll('.category-box').forEach(box => box.classList.add('open'));

    // Add New Dish button
    if (addNewDishBtnHeader) { 
      addNewDishBtnHeader.addEventListener("click", () => openAddEditModal());
    }
    // Modal close buttons
    if(closeAddEditDishModalBtn) closeAddEditDishModalBtn.addEventListener("click", closeAddEditModal);
    if(cancelSaveDishBtn) cancelSaveDishBtn.addEventListener("click", closeAddEditModal);
    if(dishForm) {
    console.log("Attaching submit listener to dishForm:", dishForm); // DEBUG
    dishForm.addEventListener("submit", handleSaveDish);
  }
  // Remove Dish Confirmation Modal Listeners
  if (closeRemoveDishModalBtn) {
    closeRemoveDishModalBtn.addEventListener("click", () => {
      if (removeDishConfirmModal) removeDishConfirmModal.style.display = "none";
      dishIdToRemove = null;
    });
  }
  if (cancelRemoveDishBtn) {
    cancelRemoveDishBtn.addEventListener("click", () => {
      if (removeDishConfirmModal) removeDishConfirmModal.style.display = "none";
      dishIdToRemove = null;
    });
  }
  if (confirmRemoveDishBtn) {
    confirmRemoveDishBtn.addEventListener("click", proceedWithDishRemoval);
  }
 else {
    console.error("dishForm element not found!"); // DEBUG
  }

    // Sign Out Modal Listeners
    if (sideMenuSignoutBtn) {
      sideMenuSignoutBtn.addEventListener("click", (e) => {
        e.preventDefault();
        if (signoutModal) signoutModal.style.display = "flex";
      });
    }
    if (closeSignoutModalBtn) { // Check if element exists
        closeSignoutModalBtn.addEventListener("click", () => {
            if (signoutModal) signoutModal.style.display = "none";
        });
    }
    if (cancelSignoutBtn) {
        cancelSignoutBtn.addEventListener("click", () => {
            if (signoutModal) signoutModal.style.display = "none";
        });
    }
    if (confirmSignoutBtn) {
      confirmSignoutBtn.addEventListener("click", async () => {
        try {
          await auth.signOut();
          console.log("User signed out successfully");
          if (signoutModal) signoutModal.style.display = "none";
          window.location.href = "CustomerLogin/UserLogin/UserLogin.html"; // Redirect to login page
        } catch (error) {
          console.error("Error signing out:", error);
          // Handle error (e.g., show a message to the user)
        }
      });
    }

    // Clicking outside modal to close
    window.addEventListener('click', (event) => {
      if (event.target === addEditDishModal) closeAddEditModal();
      if (event.target === signoutModal) signoutModal.style.display = "none";
    });
  }

  // --- Side Menu Functionality ---
  function toggleSideMenu() {
    const isOpen = document.body.classList.toggle('drawer-open');
    const overlay = document.querySelector('.overlay');
    
    if (isOpen) {
      // Menu is opening
      if (overlay) {
        overlay.style.display = 'block';
        // Trigger reflow
        void overlay.offsetWidth;
        overlay.style.opacity = '1';
      }
      // Disable body scroll on mobile
      if (window.innerWidth <= 1024) {
        document.body.style.overflow = 'hidden';
      }
      // Update hamburger icon
      if (hamburger) {
        hamburger.innerHTML = '<i class="fas fa-times"></i>';
      }
      localStorage.setItem('sideMenuOpen', 'true');
    } else {
      // Menu is closing
      if (overlay) {
        overlay.style.opacity = '0';
        // Remove overlay after transition
        setTimeout(() => {
          if (overlay) overlay.style.display = 'none';
        }, 300);
      }
      // Re-enable body scroll
      document.body.style.overflow = '';
      // Update hamburger icon
      if (hamburger) {
        hamburger.innerHTML = '<i class="fas fa-bars"></i>';
      }
      localStorage.removeItem('sideMenuOpen');
    }
  }

  function initSideMenu() {
    const overlay = document.querySelector('.overlay');
    
    // Initialize hamburger button
    if (hamburger) {
      hamburger.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleSideMenu();
      });
      
      // Add keyboard support
      hamburger.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleSideMenu();
        }
      });
      
      // Set initial ARIA attributes
      hamburger.setAttribute('aria-expanded', 'false');
      hamburger.setAttribute('aria-label', 'Toggle menu');
      hamburger.setAttribute('tabindex', '0');
      hamburger.setAttribute('role', 'button');
    }
    
    // Close menu when clicking on overlay
    if (overlay) {
      overlay.addEventListener('click', () => {
        if (document.body.classList.contains('drawer-open')) {
          toggleSideMenu();
        }
      });
    }
    
    // Close menu when pressing Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('drawer-open')) {
        toggleSideMenu();
      }
    });
    
    // Initialize side menu state on page load
    if (localStorage.getItem('sideMenuOpen') === 'true') {
      document.body.classList.add('drawer-open');
      if (overlay) {
        overlay.style.display = 'block';
        overlay.style.opacity = '1';
      }
      if (hamburger) {
        hamburger.innerHTML = '<i class="fas fa-times"></i>';
        hamburger.setAttribute('aria-expanded', 'true');
      }
      // Disable body scroll on mobile
      if (window.innerWidth <= 1024) {
        document.body.style.overflow = 'hidden';
      }
    }
  }

  // Initialize UI interactions and side menu are called within onAuthStateChanged
  // initSideMenu(); // Called inside onAuthStateChanged after successful vendor auth
  // initializeUIInteractions(); // Called inside onAuthStateChanged after successful vendor auth
});
