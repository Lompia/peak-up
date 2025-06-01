// Firebase configuration object
const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.appspot.com",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

// Initialize Firebase
let auth;
let db;
let currentUser = null;

// DOM Elements
const editButtons = document.querySelectorAll('.edit-btn');
const saveButtons = document.querySelectorAll('.save-btn');
const cancelButtons = document.querySelectorAll('.cancel-btn');
const formInputs = document.querySelectorAll('.info-input');
const passwordInput = document.getElementById('password');
const confirmPasswordInput = document.getElementById('confirm-password');
const passwordToggle = document.querySelector('.password-toggle');
const passwordRules = document.getElementById('password-rules');
const passwordStrength = document.getElementById('password-strength');
const authModal = document.getElementById('auth-modal');
const reauthForm = document.getElementById('reauth-form');
const reauthPassword = document.getElementById('reauth-password');
const reauthError = document.getElementById('reauth-error');

// Toggle password visibility
window.togglePasswordVisibility = function(inputId, toggleButton) {
  const input = document.getElementById(inputId);
  const icon = toggleButton.querySelector('i');
  
  if (input && icon) {
    if (input.type === 'password') {
      input.type = 'text';
      icon.classList.replace('fa-eye-slash', 'fa-eye');
    } else {
      input.type = 'password';
      icon.classList.replace('fa-eye', 'fa-eye-slash');
    }
  }
};

// Show error message
function showError(input, message) {
  if (!input) return;
  
  const errorElement = input.nextElementSibling;
  if (errorElement && errorElement.classList.contains('error-message')) {
    errorElement.textContent = message;
    errorElement.style.display = 'block';
  }
  
  input.classList.add('error');
}

// Clear error message
function clearError(input) {
  if (!input) return;
  
  const errorElement = input.nextElementSibling;
  if (errorElement && errorElement.classList.contains('error-message')) {
    errorElement.style.display = 'none';
  }
  
  input.classList.remove('error');
}

// Check password strength
function checkPasswordStrength(password) {
  if (!password) return {
    length: false,
    upper: false,
    lower: false,
    number: false,
    special: false,
    score: 0,
    isValid: false,
    feedback: 'Password is required.'
  };
  
  const strength = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password)
  };
  
  const score = Object.values(strength).filter(Boolean).length;
  const strengthText = ['Weak', 'Fair', 'Good', 'Strong', 'Very Strong'][Math.min(4, score)];
  const strengthColor = ['#dc3545', '#ffc107', '#28a745', '#20c997', '#198754'][Math.min(4, score)];
  
  return {
    ...strength,
    score,
    strengthText,
    strengthColor,
    isValid: score >= 3 // At least 3 out of 5 rules must pass
  };
}

// Toggle edit mode
function toggleEditMode(section, isEditing) {
  const inputs = section.querySelectorAll('input, textarea, select');
  const editBtn = section.querySelector('.edit-btn');
  const saveBtn = section.querySelector('.save-btn');
  const cancelBtn = section.querySelector('.cancel-btn');
  
  inputs.forEach(input => {
    input.disabled = !isEditing;
    if (isEditing) {
      input.classList.add('editing');
    } else {
      input.classList.remove('editing');
    }
  });
  
  if (editBtn) editBtn.style.display = isEditing ? 'none' : 'flex';
  if (saveBtn) saveBtn.style.display = isEditing ? 'flex' : 'none';
  if (cancelBtn) cancelBtn.style.display = isEditing ? 'flex' : 'none';
  
  // Special handling for password section
  if (section.id === 'account-section') {
    const passwordFields = section.querySelector('.password-fields');
    if (passwordFields) {
      passwordFields.style.display = isEditing ? 'block' : 'none';
    }
  }
}
  
// Validate form section
function validateSection(section) {
  let isValid = true;
  const inputs = section.querySelectorAll('input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled])');
  
  inputs.forEach(input => {
    clearError(input);
    
    // Skip validation for empty password fields if they're not required
    if (input.type === 'password' && !input.value && !input.required) {
      return;
    }
    
    if (input.required && !input.value.trim()) {
      showError(input, 'This field is required');
      isValid = false;
    } else if (input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value)) {
      showError(input, 'Please enter a valid email address');
      isValid = false;
    } else if (input.id === 'confirm-password' && input.value !== passwordInput.value) {
      showError(input, 'Passwords do not match');
      isValid = false;
    }
  });
  
  return isValid;
}

// Save section data
async function saveSection(section) {
  if (!validateSection(section)) {
    return false;
  }
  
  const sectionId = section.id;
  const data = {};
  const inputs = section.querySelectorAll('input:not([type="hidden"]):not([type="password"]), textarea, select');
  
  // Define field mappings for each section
  const fieldMappings = {
    'personal-section': {
      'familyName': 'personal.familyName',
      'givenName': 'personal.givenName',
      'middleInitial': 'personal.middleInitial',
      'age': 'personal.age',
      'birthDate': 'personal.birthDate',
      'sex': 'personal.sex'
    },
    'store-section': {
      'storeName': 'store.name',
      'storeDescription': 'store.description'
    },
    'account-section': {
      'email': 'account.email'
    }
  };
  
  // Get the current vendor data to preserve existing nested structure
  const vendorDoc = await db.collection('vendors').doc(currentUser.uid).get();
  const currentData = vendorDoc.exists ? vendorDoc.data() : {};
  const updateData = { ...currentData };
  
  // Initialize nested objects if they don't exist
  if (!updateData.personal) updateData.personal = {};
  if (!updateData.store) updateData.store = {};
  if (!updateData.account) updateData.account = {};
  
  // Process each input field
  inputs.forEach(input => {
    const value = input.type === 'checkbox' ? input.checked : input.value.trim();
    
    // Find the field in our mappings
    const sectionMappings = fieldMappings[sectionId];
    if (sectionMappings && sectionMappings[input.name]) {
      const fieldPath = sectionMappings[input.name].split('.');
      
      // Navigate the nested structure and set the value
      let current = updateData;
      for (let i = 0; i < fieldPath.length - 1; i++) {
        if (!current[fieldPath[i]]) {
          current[fieldPath[i]] = {};
        }
        current = current[fieldPath[i]];
      }
      current[fieldPath[fieldPath.length - 1]] = value;
    }
  });
  
  // Add/update timestamps
  updateData.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
  
  // Handle password update if in account section
  if (sectionId === 'account-section' && passwordInput && passwordInput.value) {
    try {
      await currentUser.updatePassword(passwordInput.value);
      showNotification('Password updated successfully', 'success');
    } catch (error) {
      console.error('Error updating password:', error);
      showNotification('Failed to update password. ' + error.message, 'error');
      return false;
    }
  }
  
  // Update user profile in Firestore
  try {
    await db.collection('vendors').doc(currentUser.uid).set(updateData, { merge: true });
    toggleEditMode(section, false);
    showNotification('Profile updated successfully', 'success');
    return true;
  } catch (error) {
    console.error('Error updating profile:', error);
    showNotification('Failed to update profile. Please try again.', 'error');
    return false;
  }
}

// Show notification
function showNotification(message, type = 'info') {
  // Create notification element if it doesn't exist
  let notification = document.querySelector('.notification');
  if (!notification) {
    notification = document.createElement('div');
    notification.className = `notification ${type}`;
    document.body.appendChild(notification);
  }
  
  notification.textContent = message;
  notification.className = `notification ${type} show`;
  
  // Remove notification after 5 seconds
  setTimeout(() => {
    notification.classList.remove('show');
  }, 5000);
}

// Load vendor data from Firestore
async function loadVendorData(user) {
  try {
    console.log('Loading vendor data for user:', user.uid);
    const vendorRef = db.collection('vendors').doc(user.uid);
    const vendorDoc = await vendorRef.get();
    
    if (!vendorDoc.exists) {
      console.log('No vendor data found, creating new document');
      // Create a new vendor document with default values
      const defaultVendorData = {
        personal: {
          familyName: '',
          givenName: '',
          middleInitial: '',
          age: 0,
          birthDate: '',
          sex: ''
        },
        store: {
          name: '',
          description: ''
        },
        account: {
          email: user.email || '',
          uid: user.uid,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          status: 'active',
          userType: 'vendor'
        },
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      
      console.log('Creating new vendor document with data:', defaultVendorData);
      await vendorRef.set(defaultVendorData);
      console.log('New vendor document created successfully');
      return defaultVendorData;
    }
    
    const vendorData = vendorDoc.data();
    console.log('Raw vendor data from Firestore:', vendorData);
    
    // Ensure all fields exist with proper structure
    const completeVendorData = {
      personal: {
        familyName: vendorData.personal?.familyName || '',
        givenName: vendorData.personal?.givenName || '',
        middleInitial: vendorData.personal?.middleInitial || '',
        age: vendorData.personal?.age || 0,
        birthDate: vendorData.personal?.birthDate || '',
        sex: vendorData.personal?.sex || ''
      },
      store: {
        name: vendorData.store?.name || '',
        description: vendorData.store?.description || ''
      },
      account: {
        email: vendorData.account?.email || user.email || '',
        uid: user.uid,
        status: vendorData.account?.status || 'active',
        userType: 'vendor',
        createdAt: vendorData.account?.createdAt || firebase.firestore.FieldValue.serverTimestamp()
      },
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    
    console.log('Processed vendor data:', completeVendorData);
    
    // Update the document with the new structure if needed
    await vendorRef.set(completeVendorData, { merge: true });
    console.log('Vendor document updated with complete structure');
    
    return completeVendorData;
  } catch (error) {
    console.error('Error loading vendor data:', error);
    throw error;
  }
}

// Format date string for input[type="date"]
function formatDateForInput(dateString) {
  if (!dateString) return '';
  
  try {
    // If it's a Firebase Timestamp
    if (dateString.toDate) {
      return dateString.toDate().toISOString().split('T')[0];
    }
    
    // If it's a date string
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
  } catch (error) {
    console.error('Error formatting date:', error);
    return '';
  }
}

// Populate form fields with vendor data
function populateForm(form, vendorData) {
  if (!vendorData) {
    console.error('No vendor data provided to populateForm');
    return;
  }
  
  console.log('Populating form with data:', vendorData);
  
  // Set default values if data is missing
  const data = {
    personal: vendorData.personal || {},
    store: vendorData.store || {},
    account: vendorData.account || {}
  };

  console.log('Normalized data for form population:', data);

  // Helper function to set element value
  const setElementValue = (id, value) => {
    const element = document.getElementById(id);
    if (element) {
      if (element.type === 'select-one') {
        element.value = value || '';
      } else {
        element.value = value || '';
      }
      console.log(`Set ${id} to:`, element.value);
    } else {
      console.warn(`Element with ID ${id} not found`);
    }
  };

  // Personal Information
  console.log('Setting personal information fields...');
  setElementValue('familyName', data.personal.familyName);
  setElementValue('givenName', data.personal.givenName);
  setElementValue('middleInitial', data.personal.middleInitial);
  setElementValue('age', data.personal.age);
  setElementValue('birthDate', data.personal.birthDate ? formatDateForInput(data.personal.birthDate) : '');
  setElementValue('sex', data.personal.sex);

  // Store Information
  console.log('Setting store information fields...');
  setElementValue('storeName', data.store.name);
  setElementValue('storeDescription', data.store.description);

  // Account Information
  console.log('Setting account information fields...');
  setElementValue('email', data.account.email);
}

// Set up event listeners
function setupEventListeners() {
  // Edit buttons
  document.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const section = e.target.closest('.settings-section');
      if (section) {
        toggleEditMode(section, true);
      }
    });
  });
  
  // Save buttons
  document.querySelectorAll('.save-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const section = e.target.closest('.settings-section');
      if (section) {
        await saveSection(section);
      }
    });
  });
  
  // Cancel buttons
  document.querySelectorAll('.cancel-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const section = e.target.closest('.settings-section');
      if (section) {
        toggleEditMode(section, false);
      }
    });
  });
  
  // Password strength indicator
  const passwordInput = document.getElementById('password');
  const passwordStrength = document.getElementById('password-strength');
  
  if (passwordInput && passwordStrength) {
    passwordInput.addEventListener('input', function() {
      const { strengthText, strengthColor } = checkPasswordStrength(this.value);
      passwordStrength.textContent = `Strength: ${strengthText}`;
      passwordStrength.style.color = strengthColor;
    });
  }
}

// Initialize the page
document.addEventListener('DOMContentLoaded', function() {
  // Show loading state
  document.body.classList.add('loading');
  
  // Initialize Firebase
  try {
    // Check if Firebase is already initialized
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
    auth = firebase.auth();
    db = firebase.firestore();
    console.log('Firebase initialized successfully');
    
    // Check authentication state
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      try {
        if (!user) {
          console.log('No user logged in, redirecting to login page');
          window.location.href = "../VendorLogin/VendorLogin.html";
          return;
        }

        currentUser = user;
        console.log('User authenticated:', user.uid, 'Email:', user.email);
        
        try {
          console.log('Loading vendor data...');
          // Load and populate vendor data
          const vendorData = await loadVendorData(user);
          console.log('Vendor data loaded successfully:', vendorData);
          
          // Since there's no form element, we'll pass null to populateForm
          // and it will work directly with the input elements
          console.log('Populating form fields...');
          populateForm(null, vendorData);
          
          // Set up event listeners after data is loaded
          console.log('Setting up event listeners...');
          setupEventListeners();
          console.log('Page initialization complete');
          
        } catch (error) {
          console.error('Error loading vendor data:', error);
          showNotification('Failed to load vendor data. Please refresh the page.', 'error');
        }
      } catch (error) {
        console.error('Error in auth state change:', error);
        showNotification('An error occurred. Please refresh the page.', 'error');
      } finally {
        // Always remove loading state when done
        document.body.classList.remove('loading');
        if (typeof unsubscribe === 'function') {
          unsubscribe(); // Unsubscribe from auth state changes
        }
      }
    }, (error) => {
      console.error('Auth state change error:', error);
      showNotification('Authentication error. Please log in again.', 'error');
      document.body.classList.remove('loading');
    });
    
  } catch (error) {
    console.error('Error initializing Firebase:', error);
    showNotification('Failed to initialize. Please refresh the page.', 'error');
    document.body.classList.remove('loading');
  }
});

// Initialize password validation and re-authentication
function initializeFormValidation() {
  const confirmPasswordInput = document.getElementById('confirm-password');
  const passwordInput = document.getElementById('password');
  const reauthForm = document.getElementById('reauth-form');
  const reauthPassword = document.getElementById('reauth-password');
  const reauthError = document.getElementById('reauth-error');
  const authModal = document.getElementById('auth-modal');

  // Confirm password validation
  if (confirmPasswordInput && passwordInput) {
    confirmPasswordInput.addEventListener('input', function() {
      if (this.value && passwordInput.value) {
        if (this.value !== passwordInput.value) {
          showError(this, 'Passwords do not match');
        } else {
          clearError(this);
        }
      } else {
        clearError(this);
      }
    });
  }
  
  // Re-authentication form submission
  if (reauthForm && reauthPassword && reauthError && authModal) {
    reauthForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const password = reauthPassword.value.trim();
      
      if (!password) {
        reauthError.textContent = 'Please enter your password';
        reauthError.style.display = 'block';
        return;
      }
      
      try {
        const credential = firebase.auth.EmailAuthProvider.credential(
          currentUser.email,
          password
        );
        
        await currentUser.reauthenticateWithCredential(credential);
        authModal.style.display = 'none';
        reauthForm.reset();
        reauthError.style.display = 'none';
        
        // Enable the form for editing
        document.querySelectorAll('.settings-section').forEach(section => {
          toggleEditMode(section, true);
        });
        
        showNotification('Authentication successful. You can now edit your profile.', 'success');
      } catch (error) {
        console.error('Re-authentication failed:', error);
        reauthError.textContent = 'Incorrect password. Please try again.';
        reauthError.style.display = 'block';
      }
    });
  }
  
  // Show re-authentication modal when trying to edit sensitive sections
  if (authModal && reauthPassword) {
    document.querySelectorAll('.settings-section').forEach(section => {
      const editBtn = section.querySelector('.edit-btn');
      if (editBtn) {
        editBtn.addEventListener('click', () => {
          // Only require re-auth for sensitive sections like account settings
          if (section.id === 'account-section') {
            authModal.style.display = 'flex';
            reauthPassword.focus();
          }
        });
      }
    });
  }
  
  // Close modal when clicking outside
  if (authModal && reauthForm && reauthError) {
    window.addEventListener('click', (e) => {
      if (e.target === authModal) {
        authModal.style.display = 'none';
        reauthForm.reset();
        reauthError.style.display = 'none';
      }
    });
  }
}

// Call the initialization function when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  initializeFormValidation();
});

// Save section data to Firestore
async function saveSection(section) {
  const saveButton = section.querySelector('.save-btn');
  
  try {
    // Show loading state
    if (saveButton) {
      saveButton.disabled = true;
      saveButton.innerHTML = '<span class="loading-spinner"></span> Saving...';
    }
    
    // Initialize form data with updated timestamp
    const formData = {
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    
    // Get section ID to determine which fields to save
    const sectionId = section.id || '';
    
    // Process fields based on section
    if (sectionId === 'personal-section') {
      // Personal Information
      formData.givenName = document.getElementById('givenName')?.value.trim() || '';
      formData.familyName = document.getElementById('familyName')?.value.trim() || '';
      formData.middleInitial = document.getElementById('middleInitial')?.value.trim() || '';
      formData.age = document.getElementById('age')?.value.trim() || '';
      formData.birthDate = document.getElementById('birthDate')?.value || '';
      formData.sex = document.getElementById('sex')?.value || '';
      
      // For backward compatibility
      formData.ownerName = `${formData.familyName}, ${formData.givenName} ${formData.middleInitial}`.trim();
    } 
    else if (sectionId === 'store-section') {
      // Store Information
      formData.storeName = document.getElementById('storeName')?.value.trim() || '';
      formData.description = document.getElementById('storeDescription')?.value.trim() || '';
    } 
    else if (sectionId === 'account-section') {
      // Account Information
      const email = document.getElementById('email')?.value.trim() || '';
      const password = document.getElementById('password')?.value || '';
      const confirmPassword = document.getElementById('confirm-password')?.value || '';
      
      // Update email if changed
      if (email && email !== currentUser.email) {
        try {
          await currentUser.updateEmail(email);
          formData.email = email;
        } catch (error) {
          console.error('Error updating email:', error);
          throw new Error('Failed to update email. ' + error.message);
        }
      }
      
      // Update password if provided
      if (password || confirmPassword) {
        if (password === confirmPassword) {
          try {
            await currentUser.updatePassword(password);
            showNotification('Password updated successfully!', 'success');
          } catch (error) {
            console.error('Error updating password:', error);
            throw new Error('Failed to update password. ' + error.message);
          }
        } else {
          throw new Error('Passwords do not match');
        }
      }
    }
    
    // Update Firestore with the collected data
    await db.collection('vendors').doc(currentUser.uid).set(formData, { merge: true });
    
    // Show success message
    showNotification('Profile updated successfully!', 'success');
    
    // Toggle back to view mode
    toggleEditMode(section, false);
    
    // Reload the vendor data to ensure UI is in sync
    try {
      const updatedData = await loadVendorData(currentUser);
      const form = document.getElementById('vendorEditForm');
      if (form) populateForm(form, updatedData);
    } catch (error) {
      console.error('Error reloading vendor data:', error);
    }
    
  } catch (error) {
    console.error('Error saving section:', error);
    showNotification('Error: ' + (error.message || 'Failed to save changes. Please try again.'), 'error');
    
    // Re-throw the error to be caught by the caller if needed
    throw error;
  } finally {
    // Reset save button state
    if (saveButton) {
      saveButton.disabled = false;
      saveButton.textContent = 'Save';
    }
    
    // Ensure loading state is removed
    document.body.classList.remove('loading');
  }
}

// Toggle edit mode for a section
function toggleEditMode(section, isEdit) {
  const inputs = section.querySelectorAll('input, select, textarea');
  const editButton = section.querySelector('.edit-btn');
  const saveButton = section.querySelector('.save-btn');
  const cancelButton = section.querySelector('.cancel-btn');
  
  inputs.forEach(input => {
    input.disabled = !isEdit;
  });
  
  if (editButton) editButton.style.display = isEdit ? 'none' : 'inline-block';
  if (saveButton) saveButton.style.display = isEdit ? 'inline-block' : 'none';
  if (cancelButton) cancelButton.style.display = isEdit ? 'inline-block' : 'none';
  
  // Focus first input when entering edit mode
  if (isEdit && inputs.length > 0) {
    inputs[0].focus();
  }
}

// Show notification message
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.textContent = message;
  
  document.body.appendChild(notification);
  
  // Auto-remove after 5 seconds
  setTimeout(() => {
    notification.classList.add('fade-out');
    setTimeout(() => notification.remove(), 300);
  }, 5000);
}

// Initialize password visibility toggles
document.querySelectorAll('.password-toggle').forEach(toggle => {
  toggle.addEventListener('click', (e) => {
    const input = e.target.previousElementSibling;
    const type = input.type === 'password' ? 'text' : 'password';
    input.type = type;
    e.target.classList.toggle('fa-eye');
    e.target.classList.toggle('fa-eye-slash');
  });
});

// Handle form submission
document.getElementById('vendorEditForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  // Find the first visible save button and click it
  const activeSaveButton = document.querySelector('.save-btn[style*="display: inline"]');
  if (activeSaveButton) {
    activeSaveButton.click();
  }
});

// Initialize tooltips
const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
tooltipTriggerList.map(function (tooltipTriggerEl) {
  return new bootstrap.Tooltip(tooltipTriggerEl);
});